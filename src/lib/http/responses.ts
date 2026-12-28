import { NextResponse } from "next/server";
import { ValidationError } from "@/lib/orders/validation";
import { SupabaseConfigError } from "@/lib/supabase/server";

export async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new ValidationError("Request body must be a JSON object.");
    }
    return parsed as Record<string, unknown>;
  } catch (error) {
    if (error instanceof ValidationError) {
      throw error;
    }
    throw new ValidationError("Malformed JSON request body.");
  }
}

export function apiErrorResponse(error: unknown) {
  if (error instanceof ValidationError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.statusCode },
    );
  }

  if (error instanceof SupabaseConfigError) {
    return NextResponse.json(
      { error: error.message, code: "SUPABASE_NOT_CONFIGURED" },
      { status: 503 },
    );
  }

  console.error("[API Error]", error);
  return NextResponse.json(
    { error: "An unexpected server error occurred." },
    { status: 500 },
  );
}
