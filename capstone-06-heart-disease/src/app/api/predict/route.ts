import { NextResponse } from "next/server";
import { predictHeartRisk } from "@/lib/model";
import { validatePatientInput } from "@/lib/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const validation = validatePatientInput(body);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }
    const result = predictHeartRisk(validation.data);
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Prediction failed.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
