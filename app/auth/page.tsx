import Link from "next/link";
import { authAction } from "@/app/actions";
import { ActionForm } from "@/components/forms";
import { configured } from "@/lib/db";
export default async function Auth({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; next?: string; notice?: string }>;
}) {
  const p = await searchParams,
    m = ["signup", "forgot", "reset"].includes(p.mode || "")
      ? p.mode!
      : "login",
    n = ["/checkout", "/admin"].includes(p.next || "") ? p.next! : "/account";
  const title = {
    signup: "Create an account",
    login: "Welcome back",
    forgot: "Recover your password",
    reset: "Choose a new password",
  }[m];
  return (
    <div className="narrow page">
      <div className="eyebrow">
        <i />
        ShopSphere account
      </div>
      <h1>{title}</h1>
      {!configured && (
        <p className="notice">
          Account services are awaiting the store’s Supabase connection.
        </p>
      )}
      {p.notice === "expired" && (
        <p className="error">
          This email link has expired. Request a new one below.
        </p>
      )}
      <ActionForm
        action={authAction}
        button={
          m === "login"
            ? "Sign in"
            : m === "signup"
              ? "Create account"
              : m === "forgot"
                ? "Send recovery email"
                : "Update password"
        }
      >
        <input type="hidden" name="mode" value={m} />
        <input type="hidden" name="next" value={n} />
        {m !== "reset" && (
          <label>
            Email address
            <input name="email" type="email" autoComplete="email" required />
          </label>
        )}
        {m !== "forgot" && (
          <label>
            Password
            <input
              name="password"
              type="password"
              minLength={m === "login" ? 1 : 10}
              autoComplete={m === "login" ? "current-password" : "new-password"}
              placeholder={m === "login" ? "" : "At least 10 characters"}
              required
            />
          </label>
        )}
      </ActionForm>
      <div className="auth-links">
        <Link
          href={
            "/auth?mode=" +
            (m === "login" ? "signup" : "login") +
            "&next=" +
            encodeURIComponent(n)
          }
        >
          {m === "login" ? "Create an account" : "Back to sign in"}
        </Link>
        {m === "login" && (
          <Link href="/auth?mode=forgot">Forgot password?</Link>
        )}
      </div>
    </div>
  );
}
