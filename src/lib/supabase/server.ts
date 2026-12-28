import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export class SupabaseConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SupabaseConfigError";
  }
}

/**
 * Server-only Supabase admin client using `SUPABASE_SERVICE_ROLE_KEY`.
 * Never import this module into Client Components.
 */
export function createSupabaseServerClient(): SupabaseClient<Database> {
  if (typeof window !== "undefined") {
    throw new Error("createSupabaseServerClient must only run on the server.");
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url) {
    throw new SupabaseConfigError(
      "Missing NEXT_PUBLIC_SUPABASE_URL environment variable.",
    );
  }

  if (!serviceRoleKey) {
    throw new SupabaseConfigError(
      "Missing SUPABASE_SERVICE_ROLE_KEY environment variable. Add your Supabase secret/service_role key to .env.local.",
    );
  }

  return createClient<Database>(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
