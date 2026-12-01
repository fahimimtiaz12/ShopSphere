import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { cache } from "react";
export const configured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);
export async function db() {
  if (!configured)
    throw Error("Connect Supabase to enable account and checkout services.");
  const jar = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll: (values) => {
          try {
            values.forEach(({ name, value, options }) =>
              jar.set(name, value, options),
            );
          } catch {
            /* Read-only server component. Proxy handles refresh. */
          }
        },
      },
    },
  );
}
export function service() {
  if (!configured || !process.env.SUPABASE_SERVICE_ROLE_KEY)
    throw Error("The store database connection needs configuration.");
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
export const identity = cache(async () => {
  if (!configured) return null;
  const client = await db();
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (error || !user) return null;
  const { data } = await client
    .from("profiles")
    .select("full_name,role")
    .eq("id", user.id)
    .single();
  return {
    id: user.id,
    email: user.email || "",
    name: String(data?.full_name || ""),
    admin: data?.role === "admin",
  };
});
export function siteUrl() {
  const url = process.env.SITE_URL;
  if (!url) throw Error("Set SITE_URL for this deployment.");
  return new URL(url).origin;
}
export function must<T>(result: {
  data: T;
  error: { message: string } | null;
}): NonNullable<T> {
  if (result.error) throw Error(result.error.message);
  return result.data as NonNullable<T>;
}
