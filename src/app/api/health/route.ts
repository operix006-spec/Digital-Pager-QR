import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/http/responses";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = createSupabaseServerClient();
    const { error, count } = await supabase
      .from("orders")
      .select("id", { count: "exact", head: true });

    if (error) {
      throw new Error(`Supabase health query failed: ${error.message}`);
    }

    return NextResponse.json({
      ok: true,
      database: "connected",
      ordersCount: count ?? 0,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
