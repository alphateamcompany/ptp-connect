import { getSiteLogs, getRentalOrdersForMonitoring } from "./actions";
import { MonitoringView } from "@/components/monitoring/monitoring-view";
import { requireSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function MonitoringPage() {
  const session = await requireSession();
  const [logsRes, ordersRes] = await Promise.all([
    getSiteLogs(),
    getRentalOrdersForMonitoring(),
  ]);

  const initialLogs = logsRes.success && logsRes.data ? logsRes.data : [];
  const rentalOrders = ordersRes.success && ordersRes.data ? ordersRes.data : [];

  return (
    <MonitoringView
      initialLogs={initialLogs}
      rentalOrders={rentalOrders}
      userRole={session.role}
    />
  );
}
