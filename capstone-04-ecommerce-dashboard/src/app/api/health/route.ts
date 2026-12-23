import { NextResponse } from "next/server";
import { checkSheetHealth } from "@/lib/google-sheets";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const health = await checkSheetHealth();
  return NextResponse.json(health, {
    headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
  });
}
