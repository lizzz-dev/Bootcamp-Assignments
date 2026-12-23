import { fetchOrdersPayload } from "@/lib/google-sheets";
import { DashboardShell } from "@/components/dashboard-shell";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function HomePage() {
  const initialPayload = await fetchOrdersPayload();
  return <DashboardShell initialPayload={initialPayload} />;
}
