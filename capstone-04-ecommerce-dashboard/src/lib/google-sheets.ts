import dns from "node:dns";
import fs from "node:fs";
import path from "node:path";
import { google } from "googleapis";
import {
  EXPECTED_HEADERS,
  type DashboardPayload,
  type HealthCheckResult,
  type Order,
  type OrderStatus,
} from "./types";
import { loadSeedOrders, parseOrderRows } from "./seed";
import { extractSpreadsheetId, maskSpreadsheetId } from "./utils";

// Prefer IPv4 on Windows/Node to avoid intermittent IPv6 TLS disconnects against googleapis.com
try {
  dns.setDefaultResultOrder("ipv4first");
} catch {
  // Ignore if unsupported by runtime
}

const SHEETS_SCOPE = ["https://www.googleapis.com/auth/spreadsheets"];

// Preserve the last healthy live fetch across transient TLS/network blips
let lastLiveOrders: Order[] | null = null;
let lastLiveFetchedAt: string | null = null;

interface ResolvedConfig {
  spreadsheetId: string | null;
  tabName: string;
  authMethod: "inline-env" | "credentials-file" | "none";
  serviceAccountEmail: string | null;
  privateKey: string | null;
  keyFilePath: string | null;
  configured: boolean;
}

function getConfig(): ResolvedConfig {
  const rawSheetId = process.env.GOOGLE_SHEET_ID?.trim() ?? "";
  const spreadsheetId = rawSheetId ? extractSpreadsheetId(rawSheetId) : null;
  const tabName = process.env.GOOGLE_SHEET_TAB?.trim() || "Orders";

  const inlineEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim() || null;
  const rawKey = process.env.GOOGLE_PRIVATE_KEY?.trim() || null;
  const privateKey = rawKey ? rawKey.replace(/\\n/g, "\n") : null;
  const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim() || null;

  if (inlineEmail && privateKey && !inlineEmail.includes("your-project-id")) {
    return {
      spreadsheetId,
      tabName,
      authMethod: "inline-env",
      serviceAccountEmail: inlineEmail,
      privateKey,
      keyFilePath: null,
      configured: Boolean(spreadsheetId && !spreadsheetId.includes("your_google_spreadsheet_id")),
    };
  }

  if (credPath) {
    const resolvedPath = path.isAbsolute(credPath) ? credPath : path.resolve(process.cwd(), credPath);
    let email: string | null = null;
    if (fs.existsSync(resolvedPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(resolvedPath, "utf-8")) as { client_email?: string };
        email = parsed.client_email ?? null;
      } catch {
        email = null;
      }
    }
    return {
      spreadsheetId,
      tabName,
      authMethod: "credentials-file",
      serviceAccountEmail: email,
      privateKey: null,
      keyFilePath: resolvedPath,
      configured: Boolean(spreadsheetId && !spreadsheetId.includes("your_google_spreadsheet_id")),
    };
  }

  return {
    spreadsheetId,
    tabName,
    authMethod: "none",
    serviceAccountEmail: null,
    privateKey: null,
    keyFilePath: null,
    configured: false,
  };
}

function createSheetsClient(config: ResolvedConfig) {
  if (config.authMethod === "inline-env" && config.serviceAccountEmail && config.privateKey) {
    const auth = new google.auth.JWT({
      email: config.serviceAccountEmail,
      key: config.privateKey,
      scopes: SHEETS_SCOPE,
    });
    return google.sheets({ version: "v4", auth });
  }

  if (config.authMethod === "credentials-file" && config.keyFilePath) {
    if (!fs.existsSync(config.keyFilePath)) {
      throw new Error(`Service account JSON key file not found at ${config.keyFilePath}`);
    }
    const auth = new google.auth.GoogleAuth({
      keyFile: config.keyFilePath,
      scopes: SHEETS_SCOPE,
    });
    return google.sheets({ version: "v4", auth });
  }

  throw new Error("Google Sheets credentials are not configured.");
}

function isTransientNetworkError(error: unknown): boolean {
  const msg = (error instanceof Error ? error.message : String(error ?? "")).toLowerCase();
  return (
    msg.includes("socket disconnected") ||
    msg.includes("econnreset") ||
    msg.includes("etimedout") ||
    msg.includes("enotfound") ||
    msg.includes("eai_again") ||
    msg.includes("fetch failed") ||
    msg.includes("network")
  );
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (!isTransientNetworkError(error) || attempt === maxAttempts) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 350 * attempt));
    }
  }
  throw lastError;
}

function friendlySheetsError(error: unknown, config: ResolvedConfig): { message: string; hint: string; code: string } {
  const errObj = error as { code?: number; status?: number; message?: string; response?: { status?: number } };
  const status = errObj?.code ?? errObj?.status ?? errObj?.response?.status;
  const rawMessage = errObj?.message ?? "Unknown Google Sheets API error.";

  if (status === 403 || rawMessage.toLowerCase().includes("permission")) {
    return {
      code: "PERMISSION_DENIED",
      message: "Google Sheets rejected access (403 Permission Denied).",
      hint: config.serviceAccountEmail
        ? `Share your Google Sheet with ${config.serviceAccountEmail} as Editor (The Golden Permission Rule).`
        : "Open your Google Sheet, click Share, paste your Service Account email, and assign Editor permission.",
    };
  }

  if (status === 404 || rawMessage.toLowerCase().includes("not found")) {
    return {
      code: "SHEET_NOT_FOUND",
      message: "Spreadsheet not found (404). Check your GOOGLE_SHEET_ID.",
      hint: "Copy the ID between /d/ and /edit in your Google Sheet URL into .env.local.",
    };
  }

  if (rawMessage.toLowerCase().includes("unable to parse range")) {
    return {
      code: "TAB_NOT_FOUND",
      message: `Tab "${config.tabName}" was not found in the spreadsheet.`,
      hint: `Rename your first sheet tab to "${config.tabName}" or update GOOGLE_SHEET_TAB in .env.local.`,
    };
  }

  if (isTransientNetworkError(error)) {
    return {
      code: "NETWORK_BLIP",
      message: "Temporary connection hiccup talking to Google Sheets.",
      hint: "Click Refresh in a moment to retry the live sync.",
    };
  }

  return {
    code: "SHEETS_ERROR",
    message: rawMessage,
    hint: "Verify your Service Account JSON key, enabled Google Sheets API, and network connection.",
  };
}

function safeRange(tabName: string, range: string): string {
  const escaped = tabName.replace(/'/g, "''");
  return `'${escaped}'!${range}`;
}

export async function fetchOrdersPayload(): Promise<DashboardPayload> {
  const config = getConfig();
  const fetchedAt = new Date().toISOString();

  if (!config.configured || !config.spreadsheetId) {
    return {
      orders: loadSeedOrders(),
      source: "preview",
      fetchedAt,
      spreadsheetIdMasked: maskSpreadsheetId(config.spreadsheetId),
      tabName: config.tabName,
      warning: null,
      warningCode: null,
      serviceAccountEmail: config.serviceAccountEmail,
    };
  }

  try {
    const res = await withRetry(async () => {
      const sheets = createSheetsClient(config);
      return sheets.spreadsheets.values.get({
        spreadsheetId: config.spreadsheetId!,
        range: safeRange(config.tabName, "A:G"),
      });
    });

    const rows = (res.data.values as string[][] | undefined) ?? [];
    if (rows.length === 0) {
      return {
        orders: [],
        source: "google-sheets",
        fetchedAt,
        spreadsheetIdMasked: maskSpreadsheetId(config.spreadsheetId),
        tabName: config.tabName,
        warning: `Connected to "${config.tabName}", but the sheet is empty. Add headers in Row 1 and order rows below.`,
        warningCode: "EMPTY_SHEET",
        serviceAccountEmail: config.serviceAccountEmail,
      };
    }

    const foundHeaders = rows[0].map((h) => String(h ?? "").trim().toLowerCase());
    const missingHeaders = EXPECTED_HEADERS.filter((h) => !foundHeaders.includes(h.toLowerCase()));
    const orders = parseOrderRows(rows.map((r) => r.map((c) => String(c ?? ""))));

    // Cache last healthy live snapshot for transient TLS blip recovery
    lastLiveOrders = orders;
    lastLiveFetchedAt = fetchedAt;

    return {
      orders,
      source: "google-sheets",
      fetchedAt,
      spreadsheetIdMasked: maskSpreadsheetId(config.spreadsheetId),
      tabName: config.tabName,
      warning:
        missingHeaders.length > 0
          ? `Connected, but Row 1 is missing expected column(s): ${missingHeaders.join(", ")}.`
          : null,
      warningCode: missingHeaders.length > 0 ? "SCHEMA_MISMATCH" : null,
      serviceAccountEmail: config.serviceAccountEmail,
    };
  } catch (error) {
    const friendly = friendlySheetsError(error, config);
    const hasCache = Boolean(lastLiveOrders && friendly.code === "NETWORK_BLIP");
    return {
      orders: hasCache ? lastLiveOrders! : loadSeedOrders(),
      source: hasCache ? "google-sheets" : "preview",
      fetchedAt: hasCache && lastLiveFetchedAt ? lastLiveFetchedAt : fetchedAt,
      spreadsheetIdMasked: maskSpreadsheetId(config.spreadsheetId),
      tabName: config.tabName,
      warning: hasCache
        ? "Showing your last synced Google Sheet snapshot after a temporary network blip. Click Refresh to sync again."
        : `${friendly.message} ${friendly.hint}`,
      warningCode: friendly.code,
      serviceAccountEmail: config.serviceAccountEmail,
    };
  }
}

export async function appendOrderToSheet(
  order: Omit<Order, "rowNumber">
): Promise<{ source: "google-sheets" | "preview"; order: Order }> {
  const config = getConfig();
  if (!config.configured || !config.spreadsheetId) {
    return { source: "preview", order };
  }

  const values = [
    [
      order.orderId,
      order.customerName,
      order.productName,
      order.category,
      order.amountUsd.toFixed(2),
      order.status,
      order.orderDate,
    ],
  ];

  const res = await withRetry(async () => {
    const sheets = createSheetsClient(config);
    return sheets.spreadsheets.values.append({
      spreadsheetId: config.spreadsheetId!,
      range: safeRange(config.tabName, "A:G"),
      valueInputOption: "USER_ENTERED",
      insertDataOption: "INSERT_ROWS",
      requestBody: { values },
    });
  });

  const updatedRange = res.data.updates?.updatedRange ?? "";
  const rowMatch = /!A(\d+):/.exec(updatedRange);
  const created: Order = {
    ...order,
    rowNumber: rowMatch ? Number.parseInt(rowMatch[1], 10) : undefined,
  };
  if (lastLiveOrders) {
    lastLiveOrders = [created, ...lastLiveOrders];
  }
  return { source: "google-sheets", order: created };
}

export async function updateOrderStatusInSheet(
  orderId: string,
  newStatus: OrderStatus
): Promise<{ source: "google-sheets" | "preview"; updated: boolean }> {
  const config = getConfig();
  if (!config.configured || !config.spreadsheetId) {
    return { source: "preview", updated: true };
  }

  const res = await withRetry(async () => {
    const sheets = createSheetsClient(config);
    return sheets.spreadsheets.values.get({
      spreadsheetId: config.spreadsheetId!,
      range: safeRange(config.tabName, "A:G"),
    });
  });

  const rows = (res.data.values as string[][] | undefined) ?? [];
  if (rows.length <= 1) return { source: "google-sheets", updated: false };

  const headers = rows[0].map((h) => String(h ?? "").trim().toLowerCase());
  const idIdx = headers.indexOf("order_id") >= 0 ? headers.indexOf("order_id") : 0;
  const statusIdx = headers.indexOf("status") >= 0 ? headers.indexOf("status") : 5;
  const statusColLetter = String.fromCharCode(65 + statusIdx);

  let targetRow: number | null = null;
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i]?.[idIdx] ?? "").trim() === orderId) {
      targetRow = i + 1;
      break;
    }
  }

  if (!targetRow) return { source: "google-sheets", updated: false };

  await withRetry(async () => {
    const sheets = createSheetsClient(config);
    return sheets.spreadsheets.values.update({
      spreadsheetId: config.spreadsheetId!,
      range: safeRange(config.tabName, `${statusColLetter}${targetRow}`),
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [[newStatus]] },
    });
  });

  if (lastLiveOrders) {
    lastLiveOrders = lastLiveOrders.map((o) =>
      o.orderId === orderId ? { ...o, status: newStatus } : o
    );
  }

  return { source: "google-sheets", updated: true };
}

export async function checkSheetHealth(): Promise<HealthCheckResult> {
  const config = getConfig();
  const checkedAt = new Date().toISOString();

  if (!config.configured || !config.spreadsheetId) {
    return {
      configured: false,
      connected: false,
      mode: "preview",
      authMethod: config.authMethod,
      spreadsheetTitle: null,
      spreadsheetIdMasked: maskSpreadsheetId(config.spreadsheetId),
      tabName: config.tabName,
      tabFound: false,
      availableTabs: [],
      rowCount: loadSeedOrders().length,
      headersFound: [...EXPECTED_HEADERS],
      missingHeaders: [],
      schemaValid: true,
      serviceAccountEmail: config.serviceAccountEmail,
      checkedAt,
      error: null,
      hint: "Add GOOGLE_SHEET_ID and Service Account credentials to .env.local to switch from Sample Preview to Live Google Sheets.",
    };
  }

  try {
    const meta = await withRetry(async () => {
      const sheets = createSheetsClient(config);
      return sheets.spreadsheets.get({
        spreadsheetId: config.spreadsheetId!,
        fields: "properties.title,sheets.properties.title",
      });
    });

    const availableTabs = (meta.data.sheets ?? [])
      .map((s) => s.properties?.title)
      .filter((t): t is string => Boolean(t));
    const tabFound = availableTabs.includes(config.tabName);

    let headersFound: string[] = [];
    let missingHeaders: string[] = [...EXPECTED_HEADERS];
    let rowCount = 0;

    if (tabFound) {
      const valuesRes = await withRetry(async () => {
        const sheets = createSheetsClient(config);
        return sheets.spreadsheets.values.get({
          spreadsheetId: config.spreadsheetId!,
          range: safeRange(config.tabName, "A:G"),
        });
      });
      const rows = (valuesRes.data.values as string[][] | undefined) ?? [];
      if (rows.length > 0) {
        headersFound = rows[0].map((h) => String(h ?? "").trim());
        const lower = headersFound.map((h) => h.toLowerCase());
        missingHeaders = EXPECTED_HEADERS.filter((h) => !lower.includes(h.toLowerCase()));
        rowCount = rows.slice(1).filter((r) => r.some((c) => String(c ?? "").trim().length > 0)).length;
      }
    }

    return {
      configured: true,
      connected: tabFound,
      mode: tabFound ? "google-sheets" : "preview",
      authMethod: config.authMethod,
      spreadsheetTitle: meta.data.properties?.title ?? null,
      spreadsheetIdMasked: maskSpreadsheetId(config.spreadsheetId),
      tabName: config.tabName,
      tabFound,
      availableTabs,
      rowCount,
      headersFound,
      missingHeaders,
      schemaValid: tabFound && missingHeaders.length === 0,
      serviceAccountEmail: config.serviceAccountEmail,
      checkedAt,
      error: tabFound ? null : `Tab "${config.tabName}" was not found in this spreadsheet.`,
      hint: tabFound
        ? missingHeaders.length > 0
          ? `Add the missing column headers in Row 1: ${missingHeaders.join(", ")}.`
          : "Live connection healthy. Edits in Google Sheets appear on Refresh."
        : `Available tabs: ${availableTabs.join(", ") || "none"}. Rename your tab to "${config.tabName}".`,
    };
  } catch (error) {
    const friendly = friendlySheetsError(error, config);
    return {
      configured: true,
      connected: false,
      mode: "preview",
      authMethod: config.authMethod,
      spreadsheetTitle: null,
      spreadsheetIdMasked: maskSpreadsheetId(config.spreadsheetId),
      tabName: config.tabName,
      tabFound: false,
      availableTabs: [],
      rowCount: 0,
      headersFound: [],
      missingHeaders: [],
      schemaValid: false,
      serviceAccountEmail: config.serviceAccountEmail,
      checkedAt,
      error: friendly.message,
      hint: friendly.hint,
    };
  }
}
