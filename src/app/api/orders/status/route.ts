import { NextResponse } from "next/server";
import { apiErrorResponse, readJsonBody } from "@/lib/http/responses";
import { updateOrderStatus } from "@/lib/orders/service";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  try {
    const body = await readJsonBody(request);
    const result = await updateOrderStatus(body.orderId, body.status);
    return NextResponse.json(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
