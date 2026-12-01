import { NextResponse } from "next/server";
import { db, siteUrl } from "@/lib/db";
import type { EmailOtpType } from "@supabase/supabase-js";
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams,
    c = await db(),
    code = p.get("code"),
    hash = p.get("token_hash"),
    type = p.get("type");
  const r = code
    ? await c.auth.exchangeCodeForSession(code)
    : hash && ["email", "signup", "recovery"].includes(type || "")
      ? await c.auth.verifyOtp({ token_hash: hash, type: type as EmailOtpType })
      : null;
  const dest =
    r && !r.error
      ? p.get("recovery") === "1" || type === "recovery"
        ? "/auth?mode=reset"
        : "/account"
      : "/auth?notice=expired";
  return NextResponse.redirect(siteUrl() + dest);
}
