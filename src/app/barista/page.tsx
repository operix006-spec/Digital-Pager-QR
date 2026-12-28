import type { Metadata } from "next";
import { BaristaDashboard } from "@/components/barista/BaristaDashboard";
import { listOrdersForStations } from "@/lib/orders/service";
import type { StationOrderView } from "@/types/order";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Barista Queue",
};

export default async function BaristaPage() {
  let initialOrders: StationOrderView[] = [];
  let initialError: string | null = null;

  try {
    initialOrders = await listOrdersForStations();
  } catch (err) {
    initialError =
      err instanceof Error ? err.message : "Unable to load barista queue.";
  }

  return (
    <BaristaDashboard
      initialOrders={initialOrders}
      initialError={initialError}
    />
  );
}
