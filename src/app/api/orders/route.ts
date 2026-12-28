import { NextResponse } from "next/server";
import { apiErrorResponse, readJsonBody } from "@/lib/http/responses";
import {
  createOrderWithToken,
  listOrdersForStations,
} from "@/lib/orders/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const orders = await listOrdersForStations();
    return NextResponse.json({ orders });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);
    const order = await createOrderWithToken(body.items);
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
