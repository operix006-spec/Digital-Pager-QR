import type { Metadata } from "next";
import { CustomerDisplayScreen } from "@/components/display/CustomerDisplayScreen";
import { getActiveDisplayOrder } from "@/lib/orders/service";
import type { StationOrderView } from "@/types/order";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Customer Display",
};

export default async function CustomerDisplayPage() {
  let initialOrder: StationOrderView | null = null;
  let initialError: string | null = null;

  try {
    initialOrder = await getActiveDisplayOrder();
  } catch (err) {
    initialError =
      err instanceof Error
        ? err.message
        : "Unable to load active display order.";
  }

  return (
    <CustomerDisplayScreen
      initialOrder={initialOrder}
      initialError={initialError}
    />
  );
}
