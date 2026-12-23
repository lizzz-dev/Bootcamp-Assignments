import fs from "node:fs";
import path from "node:path";
import type { Order, OrderStatus } from "./types";

export function normalizeStatus(raw: string): OrderStatus {
  const clean = raw.trim().toLowerCase();
  if (clean === "completed" || clean === "complete" || clean === "fulfilled" || clean === "paid") {
    return "Completed";
  }
  if (clean === "cancelled" || clean === "canceled" || clean === "refunded") {
    return "Cancelled";
  }
  return "Pending";
}

export function parseAmount(raw: string | number | undefined): number {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : 0;
  if (!raw) return 0;
  const cleaned = raw.replace(/[^0-9.-]/g, "");
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function parseDate(raw: string | undefined): string {
  const clean = (raw ?? "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean;
  const parsed = new Date(clean);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

// Minimal RFC-4180 CSV line parser
export function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      cells.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current);
  return cells;
}

export function parseOrderRows(rows: string[][]): Order[] {
  if (rows.length <= 1) return [];
  const headerIndex = new Map<string, number>();
  rows[0].forEach((header, idx) => {
    headerIndex.set(header.trim().toLowerCase(), idx);
  });

  const getCell = (row: string[], key: string, fallbackIdx: number): string => {
    const idx = headerIndex.get(key.toLowerCase()) ?? fallbackIdx;
    return (row[idx] ?? "").trim();
  };

  const orders: Order[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.every((c) => !c || !c.trim())) continue;

    const orderId = getCell(row, "Order_ID", 0);
    if (!orderId) continue;

    orders.push({
      orderId,
      customerName: getCell(row, "Customer_Name", 1) || "Unknown Customer",
      productName: getCell(row, "Product_Name", 2) || "Untitled Product",
      category: getCell(row, "Category", 3) || "Uncategorized",
      amountUsd: parseAmount(getCell(row, "Amount_USD", 4)),
      status: normalizeStatus(getCell(row, "Status", 5)),
      orderDate: parseDate(getCell(row, "Order_Date", 6)),
      rowNumber: i + 1,
    });
  }

  return orders;
}

export function loadSeedOrders(): Order[] {
  const csvPath = path.join(process.cwd(), "data", "orders-seed.csv");
  const raw = fs.readFileSync(csvPath, "utf-8");
  const lines = raw.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").filter((l) => l.trim().length > 0);
  const rows = lines.map(parseCsvLine);
  return parseOrderRows(rows);
}
