import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/http/responses";
import { getPublicOrderByToken } from "@/lib/orders/service";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await context.params;
    const result = await getPublicOrderByToken(token);

    if (result.state === "invalid") {
      return NextResponse.json(
        { error: "Order link not found or invalid.", code: "INVALID" },
        { status: 404 },
      );
    }

    if (result.state === "expired") {
      return NextResponse.json(
        {
          error: "This QR order link has expired.",
          code: "EXPIRED",
          orderNumber: result.orderNumber,
        },
        { status: 410 },
      );
    }

    return NextResponse.json({ order: result.order });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
