"use client";

import * as React from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { buildCsvContent, cn, triggerCsvDownload } from "@/lib/utils";
import { EXPECTED_HEADERS, type HealthCheckResult, type Order } from "@/lib/types";

interface SheetSyncViewProps {
  orders: Order[];
  onAfterTest: () => Promise<void>;
}

const ENV_TEMPLATE = `GOOGLE_SHEET_ID=your_google_spreadsheet_id_here
GOOGLE_SHEET_TAB=Orders
GOOGLE_APPLICATION_CREDENTIALS=./secrets/service-account.json`;

export function SheetSyncView({ orders, onAfterTest }: SheetSyncViewProps) {
  const [health, setHealth] = React.useState<HealthCheckResult | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [copiedEnv, setCopiedEnv] = React.useState(false);
  const [copiedHeaders, setCopiedHeaders] = React.useState(false);

  const runHealthCheck = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      const data = (await res.json()) as HealthCheckResult;
      setHealth(data);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void runHealthCheck();
  }, [runHealthCheck]);

  const copyText = async (text: string, which: "env" | "headers") => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === "env") {
        setCopiedEnv(true);
        setTimeout(() => setCopiedEnv(false), 1800);
      } else {
        setCopiedHeaders(true);
        setTimeout(() => setCopiedHeaders(false), 1800);
      }
    } catch {
      // Clipboard blocked in restricted contexts
    }
  };

  const downloadSeedCsv = () => {
    const csv = buildCsvContent(orders);
    triggerCsvDownload("orders-seed.csv", csv);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/70 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-[15px] font-medium">Connection Diagnostics</CardTitle>
              <Badge
                variant={
                  health?.connected
                    ? "success"
                    : health?.configured
                      ? "danger"
                      : "warning"
                }
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {health?.connected
                  ? "Connected"
                  : health?.configured
                    ? "Connection Issue"
                    : "Preview Mode"}
              </Badge>
            </div>
            <CardDescription className="mt-1">
              {health?.hint ?? "Checking Google Sheets API v4 configuration…"}
            </CardDescription>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await runHealthCheck();
                await onAfterTest();
              }}
              disabled={loading}
            >
              <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
              {loading ? "Testing…" : "Test Connection"}
            </Button>
            <Button variant="outline" size="sm" onClick={downloadSeedCsv}>
              <Download className="h-3.5 w-3.5" />
              Seed CSV
            </Button>
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <div className="text-[11px] text-muted-foreground">Spreadsheet</div>
              <div className="mt-1 truncate text-[13px] font-medium text-foreground">
                {health?.spreadsheetTitle ?? health?.spreadsheetIdMasked ?? "Not configured"}
              </div>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <div className="text-[11px] text-muted-foreground">Target Tab</div>
              <div className="mt-1 font-mono text-[13px] font-medium text-foreground">
                {health?.tabName ?? "Orders"}
              </div>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <div className="text-[11px] text-muted-foreground">Auth Method</div>
              <div className="mt-1 text-[13px] font-medium text-foreground">
                {health?.authMethod === "inline-env"
                  ? "Inline .env.local Keys"
                  : health?.authMethod === "credentials-file"
                    ? "Service Account JSON"
                    : "None (CSV Fallback)"}
              </div>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <div className="text-[11px] text-muted-foreground">Rows Loaded</div>
              <div className="mt-1 text-[13px] font-medium text-foreground tabular-nums">
                {health?.rowCount ?? orders.length} rows
              </div>
            </div>
          </div>

          {health?.error && (
            <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/5 p-3.5 text-[12.5px] text-destructive">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-medium">{health.error}</div>
                {health.hint && <p className="mt-0.5 opacity-90">{health.hint}</p>}
              </div>
            </div>
          )}

          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground">
                Required Row 1 Schema (7 Columns)
              </span>
              <button
                type="button"
                onClick={() => copyText(EXPECTED_HEADERS.join("\t"), "headers")}
                className="inline-flex items-center gap-1 text-xs font-medium text-foreground hover:underline"
              >
                {copiedHeaders ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copiedHeaders ? "Copied TSV headers!" : "Copy headers"}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {EXPECTED_HEADERS.map((header) => {
                const missing = health?.missingHeaders?.includes(header) ?? false;
                return (
                  <span
                    key={header}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11.5px]",
                      missing
                        ? "border-destructive/30 bg-destructive/5 text-destructive"
                        : "border-border bg-muted/40 text-foreground"
                    )}
                  >
                    {missing ? (
                      <XCircle className="h-3.5 w-3.5 text-destructive" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5 text-green-700 dark:text-green-300" />
                    )}
                    {header}
                  </span>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader className="pb-3">
            <CardTitle className="text-[15px] font-medium">
              Service Account Setup Checklist
            </CardTitle>
            <CardDescription>
              Follow these 4 steps to connect any Google Sheet as your live cloud database.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-[13px]">
            {[
              {
                step: "1",
                title: "Create spreadsheet & Orders tab",
                desc: 'Name your Google Sheet "My Dashboard Database" and rename the first tab to "Orders". Import data/orders-seed.csv via File → Import.',
              },
              {
                step: "2",
                title: "Enable Sheets API & download JSON key",
                desc: "In Google Cloud Console, enable Google Sheets API, create a Service Account, and download its JSON key into secrets/service-account.json.",
              },
              {
                step: "3",
                title: "The Golden Permission Rule (CRITICAL)",
                desc: "Open your Google Sheet, click Share, paste the service account client_email, and assign Editor permission.",
                highlight: true,
              },
              {
                step: "4",
                title: "Configure .env.local & test",
                desc: "Paste GOOGLE_SHEET_ID and credential path into .env.local (gitignored), restart the server, and click Test Connection above.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className={cn(
                  "flex gap-3 rounded-lg border p-3.5",
                  item.highlight
                    ? "border-amber-700/30 bg-amber-500/5"
                    : "border-border bg-muted/20"
                )}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm bg-primary text-[11px] font-medium text-primary-foreground">
                  {item.step}
                </span>
                <div className="space-y-0.5">
                  <div className="font-medium text-foreground">
                    {item.title}
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">{item.desc}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="xl:col-span-5 flex flex-col">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-[15px] font-medium">.env.local Template</CardTitle>
              <Button variant="outline" size="sm" onClick={() => copyText(ENV_TEMPLATE, "env")}>
                {copiedEnv ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedEnv ? "Copied" : "Copy"}
              </Button>
            </div>
            <CardDescription>
              Stored locally and ignored by Git. Never commit service account keys.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 space-y-3">
            <pre className="overflow-x-auto rounded-lg border border-border bg-muted p-3.5 font-mono text-[11.5px] leading-relaxed text-foreground">
              {ENV_TEMPLATE}
            </pre>
            {health?.serviceAccountEmail && (
              <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs">
                <div className="text-muted-foreground">Active Service Account</div>
                <div className="mt-1 break-all font-mono text-[11.5px] font-medium text-foreground">
                  {health.serviceAccountEmail}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
