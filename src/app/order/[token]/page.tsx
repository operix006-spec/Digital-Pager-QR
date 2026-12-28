import type { Metadata } from "next";
import { CustomerOrderTracker } from "@/components/customer/CustomerOrderTracker";
import { BrandMark } from "@/components/ui/BrandMark";
import { StatePanel } from "@/components/ui/StatePanel";
import { getPublicOrderByToken } from "@/lib/orders/service";
import { formatOrderNumber } from "@/lib/utils";
import type { OrderTrackResult } from "@/types/order";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Track Your Order",
};

interface CustomerOrderPageProps {
  params: Promise<{ token: string }>;
}

export default async function CustomerOrderPage({
  params,
}: CustomerOrderPageProps) {
  const { token } = await params;

  let result: OrderTrackResult | null = null;
  let lookupError: string | null = null;

  try {
    result = await getPublicOrderByToken(token);
  } catch (err) {
    lookupError =
      err instanceof Error
        ? err.message
        : "Unable to verify order right now. Please try again.";
  }

  if (lookupError || !result) {
    return (
      <div className="min-h-screen flex flex-col bg-canvas">
        <header className="mx-auto flex w-full max-w-md items-center justify-between px-5 pt-6">
          <BrandMark />
        </header>
        <main className="mx-auto flex w-full max-w-md flex-1 items-center px-5 py-8">
          <StatePanel
            kind="error"
            title="Temporarily unable to load order"
            description={
              lookupError ?? "Please refresh this page or check at the counter."
            }
          />
        </main>
      </div>
    );
  }

  if (result.state === "invalid") {
    return (
      <div className="min-h-screen flex flex-col bg-canvas">
        <header className="mx-auto flex w-full max-w-md items-center justify-between px-5 pt-6">
          <BrandMark />
        </header>
        <main className="mx-auto flex w-full max-w-md flex-1 items-center px-5 py-8">
          <StatePanel
            kind="error"
            title="Order link not found"
            description="This QR token is invalid or unrecognized. Please scan the active QR code on the counter display."
          />
        </main>
      </div>
    );
  }

  if (result.state === "expired") {
    return (
      <div className="min-h-screen flex flex-col bg-canvas">
        <header className="mx-auto flex w-full max-w-md items-center justify-between px-5 pt-6">
          <BrandMark />
        </header>
        <main className="mx-auto flex w-full max-w-md flex-1 items-center px-5 py-8">
          <StatePanel
            kind="error"
            title="Order tracking link expired"
            description={`The QR link for Order ${formatOrderNumber(result.orderNumber)} has expired. Please check with the barista at the pickup counter.`}
          />
        </main>
      </div>
    );
  }

  return <CustomerOrderTracker initialOrder={result.order} token={token} />;
}
