"use client";

import * as React from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Download,
  RefreshCw,
  ShieldCheck,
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
GOOGLE_SERVICE_ACCOUNT_EMAIL=my-dashboard-bot@your-project-id.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\nYOUR_KEY\\n-----END PRIVATE KEY-----\\n"`;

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
      // Clipboard blocked in some non-HTTPS contexts
    }
  };

  const downloadSeedCsv = () => {
    const csv = buildCsvContent(orders);
    triggerCsvDownload("orders-seed.csv", csv);
  };

  return (
    <div className="space-y-5">
      {/* Live Diagnostics Card */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/70 pb-4">
          <div className="flex items-start gap-3">
            <div
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                health?.connected
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : health?.configured
                    ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                    : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
              )}
            >
              <Database className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle>Connection Diagnostics</CardTitle>
                <Badge
                  variant={
                    health?.connected
                      ? "success"
                      : health?.configured
                        ? "danger"
                        : "warning"
                  }
                >
                  {health?.connected
                    ? "Live Google Sheet Connected"
                    : health?.configured
                      ? "Connection Issue"
                      : "Sample Preview Mode"}
                </Badge>
              </div>
              <CardDescription className="mt-1">
                {health?.hint ?? "Checking Google Sheets API v4 configuration…"}
              </CardDescription>
            </div>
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
            <div className="rounded-lg border border-border/80 bg-background/60 p-3">
              <div className="text-[11px] font-medium text-muted-foreground">Spreadsheet</div>
              <div className="mt-1 truncate text-[13px] font-semibold text-foreground">
                {health?.spreadsheetTitle ?? (health?.spreadsheetIdMasked ? health.spreadsheetIdMasked : "Not configured")}
              </div>
            </div>
            <div className="rounded-lg border border-border/80 bg-background/60 p-3">
              <div className="text-[11px] font-medium text-muted-foreground">Target Tab</div>
              <div className="mt-1 font-mono text-[13px] font-semibold text-foreground">
                {health?.tabName ?? "Orders"}
              </div>
            </div>
            <div className="rounded-lg border border-border/80 bg-background/60 p-3">
              <div className="text-[11px] font-medium text-muted-foreground">Auth Method</div>
              <div className="mt-1 text-[13px] font-semibold text-foreground">
                {health?.authMethod === "inline-env"
                  ? "Inline .env.local Keys"
                  : health?.authMethod === "credentials-file"
                    ? "Service Account JSON"
                    : "None (CSV Fallback)"}
              </div>
            </div>
            <div className="rounded-lg border border-border/80 bg-background/60 p-3">
              <div className="text-[11px] font-medium text-muted-foreground">Rows Loaded</div>
              <div className="mt-1 text-[13px] font-semibold text-foreground tabular-nums">
                {health?.rowCount ?? orders.length} rows
              </div>
            </div>
          </div>

          {health?.error && (
            <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/5 p-3.5 text-[12.5px] text-rose-700 dark:text-rose-400">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">{health.error}</div>
                {health.hint && <p className="mt-0.5 opacity-90">{health.hint}</p>}
              </div>
            </div>
          )}

          {/* Schema validator */}
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-foreground">
                Required Row 1 Schema (7 Columns)
              </span>
              <button
                type="button"
                onClick={() => copyText(EXPECTED_HEADERS.join("\t"), "headers")}
                className="inline-flex items-center gap-1 text-[11.5px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                {copiedHeaders ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copiedHeaders ? "Copied TSV headers!" : "Copy headers for Sheets"}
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
                        ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400"
                        : "border-emerald-500/25 bg-emerald-500/5 text-foreground"
                    )}
                  >
                    {missing ? (
                      <XCircle className="h-3.5 w-3.5 text-rose-500" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    )}
                    {header}
                  </span>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Setup Guide + Golden Permission Rule */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader className="pb-3">
            <CardTitle>Connect Your Live Google Sheet (4 Steps)</CardTitle>
            <CardDescription>
              Follow these assignment steps to turn your spreadsheet into a real-time cloud database.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-[13px]">
            {[
              {
                step: "1",
                title: "Create your Google Sheet database",
                desc: 'Create a spreadsheet named "My Dashboard Database" and name the first tab "Orders". Click "Seed CSV" above and use File → Import in Google Sheets to load all 24 sample rows.',
              },
              {
                step: "2",
                title: "Enable Sheets API & create a Service Account",
                desc: "In Google Cloud Console, create a project, enable the Google Sheets API, then go to IAM & Admin → Service Accounts → Create → Keys → Add Key (JSON) and download the file.",
              },
              {
                step: "3",
                title: "The Golden Permission Rule (CRITICAL)",
                desc: "Copy the Service Account client_email (e.g. my-dashboard-bot@project.iam.gserviceaccount.com). Open your Google Sheet, click Share, paste that email, and assign Editor permission.",
                highlight: true,
              },
              {
                step: "4",
                title: "Add credentials to .env.local & restart",
                desc: "Copy .env.example to .env.local, paste your Sheet ID and Service Account details, restart npm run dev, and click Test Connection above.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className={cn(
                  "flex gap-3.5 rounded-xl border p-3.5",
                  item.highlight
                    ? "border-amber-500/40 bg-amber-500/[0.04]"
                    : "border-border/80 bg-background/50"
                )}
              >
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11.5px] font-semibold",
                    item.highlight
                      ? "bg-amber-500 text-white"
                      : "bg-primary text-primary-foreground"
                  )}
                >
                  {item.step}
                </span>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5 font-semibold text-foreground">
                    {item.title}
                    {item.highlight && <ShieldCheck className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />}
                  </div>
                  <p className="text-[12px] leading-relaxed text-muted-foreground">{item.desc}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="xl:col-span-5 flex flex-col">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle>.env.local Template</CardTitle>
              <Button variant="outline" size="sm" onClick={() => copyText(ENV_TEMPLATE, "env")}>
                {copiedEnv ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedEnv ? "Copied" : "Copy"}
              </Button>
            </div>
            <CardDescription>
              Saved strictly locally and ignored by Git. Supports either inline keys or{" "}
              <code className="font-mono text-[11px]">GOOGLE_APPLICATION_CREDENTIALS</code>.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 space-y-3">
            <pre className="overflow-x-auto rounded-lg border border-border bg-zinc-950 p-3.5 font-mono text-[11px] leading-relaxed text-zinc-100">
              {ENV_TEMPLATE}
            </pre>
            <div className="rounded-lg border border-border/80 bg-background/60 p-3 text-[11.5px] text-muted-foreground space-y-1">
              <div className="font-semibold text-foreground">Two-way sync enabled</div>
              <p>
                Once connected, adding a new order or changing an order&apos;s status in CartPulse
                writes straight back to your Google Sheet using the official{" "}
                <code className="font-mono text-[11px]">googleapis</code> SDK.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
