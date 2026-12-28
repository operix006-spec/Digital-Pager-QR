import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/http/responses";
import { getActiveDisplayOrder } from "@/lib/orders/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const order = await getActiveDisplayOrder();
    return NextResponse.json({ order });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
