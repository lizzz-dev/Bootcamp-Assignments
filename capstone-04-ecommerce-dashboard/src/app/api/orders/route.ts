import { NextResponse } from "next/server";
import {
  appendOrderToSheet,
  fetchOrdersPayload,
  updateOrderStatusInSheet,
} from "@/lib/google-sheets";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

export async function GET() {
  const payload = await fetchOrdersPayload();
  return NextResponse.json(payload, { headers: NO_STORE_HEADERS });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<{
      orderId: string;
      customerName: string;
      productName: string;
      category: string;
      amountUsd: number | string;
      status: string;
      orderDate: string;
    }>;

    const orderId = String(body.orderId ?? "").trim();
    const customerName = String(body.customerName ?? "").trim();
    const productName = String(body.productName ?? "").trim();
    const category = String(body.category ?? "").trim();
    const amountUsd = Number(body.amountUsd);
    const status = String(body.status ?? "Pending").trim() as OrderStatus;
    const orderDate = String(body.orderDate ?? new Date().toISOString().slice(0, 10)).trim();

    if (!orderId || !customerName || !productName || !category) {
      return NextResponse.json(
        { error: "Order ID, customer, product, and category are required." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(amountUsd) || amountUsd <= 0) {
      return NextResponse.json({ error: "Amount USD must be a positive number." }, { status: 400 });
    }
    if (!ORDER_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Status must be Completed, Pending, or Cancelled." }, { status: 400 });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(orderDate)) {
      return NextResponse.json({ error: "Order date must use YYYY-MM-DD format." }, { status: 400 });
    }

    const result = await appendOrderToSheet({
      orderId,
      customerName,
      productName,
      category,
      amountUsd,
      status,
      orderDate,
    });

    return NextResponse.json(result, { status: 201, headers: NO_STORE_HEADERS });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Failed to save order.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as Partial<{
      orderId: string;
      status: string;
    }>;

    const orderId = String(body.orderId ?? "").trim();
    const status = String(body.status ?? "").trim() as OrderStatus;

    if (!orderId) {
      return NextResponse.json({ error: "orderId is required." }, { status: 400 });
    }
    if (!ORDER_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Status must be Completed, Pending, or Cancelled." }, { status: 400 });
    }

    const result = await updateOrderStatusInSheet(orderId, status);
    if (!result.updated) {
      return NextResponse.json({ error: `Order ${orderId} was not found in Google Sheet.` }, { status: 404 });
    }

    return NextResponse.json(result, { headers: NO_STORE_HEADERS });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Failed to update order status.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
