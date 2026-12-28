import { NextResponse } from "next/server";
import { apiErrorResponse, readJsonBody } from "@/lib/http/responses";
import { registerPushSubscriptionForToken } from "@/lib/orders/service";
import { parsePushPlatform, ValidationError } from "@/lib/orders/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);
    const token = typeof body.token === "string" ? body.token : "";
    const subscriptionId =
      typeof body.subscriptionId === "string" ? body.subscriptionId : "";
    const platform = parsePushPlatform(body.platform);

    if (!token || !subscriptionId) {
      throw new ValidationError(
        "Both token and subscriptionId are required.",
      );
    }

    const result = await registerPushSubscriptionForToken(
      token,
      subscriptionId,
      platform,
    );

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
