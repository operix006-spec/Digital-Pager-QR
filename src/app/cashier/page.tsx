import type { Metadata } from "next";
import { CashierConsole } from "@/components/cashier/CashierConsole";
import { listOrdersForStations } from "@/lib/orders/service";
import type { StationOrderView } from "@/types/order";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cashier Station",
};

export default async function CashierPage() {
  let initialOrders: StationOrderView[] = [];
  let initialError: string | null = null;

  try {
    initialOrders = await listOrdersForStations();
  } catch (err) {
    initialError =
      err instanceof Error ? err.message : "Unable to load initial orders.";
  }

  return (
    <CashierConsole
      initialOrders={initialOrders}
      initialError={initialError}
    />
  );
}
