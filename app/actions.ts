"use server";
import { z } from "zod";
import sample from "@/data/sample.json";
import { defaultSettings } from "@/lib/types";
import { configured, db, identity, service, siteUrl, must } from "@/lib/db";
import {
  addressSchema,
  basket,
  checkout,
  validationMessage,
} from "@/lib/validation";
import { stripe, sessionFor } from "@/lib/payment";
import type { Quote } from "@/lib/types";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
type Result = { error?: string; success?: string; url?: string };
const safePage = (v: string) =>
  ["/checkout", "/account", "/admin"].includes(v) ? v : "/account";
export async function authAction(form: FormData): Promise<Result> {
  try {
    const client = await db(),
      mode = z
        .enum(["login", "signup", "forgot", "reset"])
        .parse(form.get("mode"));
    if (mode === "reset") {
      const password = z.string().min(10).max(128).parse(form.get("password"));
      const r = await client.auth.updateUser({ password });
      if (r.error) throw r.error;
      return { url: "/account" };
    }
    const email = z
      .email()
      .max(254)
      .parse(String(form.get("email") || "").trim());
    if (mode === "forgot") {
      const r = await client.auth.resetPasswordForEmail(email, {
        redirectTo: siteUrl() + "/auth/callback?recovery=1",
      });
      if (r.error) throw r.error;
      return {
        success:
          "If that address has an account, a recovery link is on its way.",
      };
    }
    const password = z
      .string()
      .min(mode === "signup" ? 10 : 1)
      .max(128)
      .parse(form.get("password"));
    if (mode === "signup") {
      const r = await client.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: siteUrl() + "/auth/callback" },
      });
      if (r.error) throw r.error;
      return r.data.session
        ? { url: safePage(String(form.get("next"))) }
        : { success: "Check your inbox to confirm your email, then sign in." };
    }
    const r = await client.auth.signInWithPassword({ email, password });
    if (r.error) throw r.error;
    return { url: safePage(String(form.get("next"))) };
  } catch (e) {
    return { error: validationMessage(e) };
  }
}
export async function logout() {
  const r = await (await db()).auth.signOut();
  if (r.error) throw Error("Could not sign out");
  redirect("/");
}
export async function accountAction(form: FormData): Promise<Result> {
  try {
    const u = await identity();
    if (!u) throw Error("Sign in to continue.");
    const s = await db(),
      mode = String(form.get("mode"));
    if (mode === "profile") {
      must(
        await s
          .from("profiles")
          .update({
            full_name: z
              .string()
              .trim()
              .min(1)
              .max(120)
              .parse(form.get("full_name")),
          })
          .eq("id", u.id),
      );
    } else if (mode === "address") {
      const a = addressSchema.parse(Object.fromEntries(form));
      const id = form.get("id");
      if (id)
        must(
          await s
            .from("addresses")
            .update(a)
            .eq("user_id", u.id)
            .eq("id", z.uuid().parse(id)),
        );
      else must(await s.from("addresses").insert({ ...a, user_id: u.id }));
    } else if (mode === "delete-address") {
      must(
        await s
          .from("addresses")
          .delete()
          .eq("user_id", u.id)
          .eq("id", z.uuid().parse(form.get("id"))),
      );
    } else throw Error("Unknown account action");
    revalidatePath("/account");
    return { success: "Changes saved." };
  } catch (e) {
    return { error: validationMessage(e) };
  }
}
export async function getQuote(
  input: unknown,
): Promise<{ quote?: Quote; error?: string }> {
  try {
    const { lines, method, promo } = basket.parse(input);
    if (!configured) {
      const unit_prices: Record<string, number> = {};
      const subtotal = lines.reduce((sum, line) => {
        const p = sample.products.find((p) =>
          p.variants.some((v) => v.id === line.id && v.stock >= line.quantity),
        );
        if (!p) throw Error("An item is unavailable.");
        unit_prices[line.id] = p.price;
        return sum + p.price * line.quantity;
      }, 0);
      if (promo && promo !== "WELCOME10")
        throw Error("Coupon is invalid or expired");
      const discount = promo ? Math.floor(subtotal / 10) : 0;
      const shipping =
        method === "express"
          ? defaultSettings.express_fee
          : subtotal - discount >= defaultSettings.free_over
            ? 0
            : defaultSettings.standard_fee;
      return {
        quote: {
          unit_prices,
          subtotal,
          discount,
          shipping,
          total: subtotal - discount + shipping,
          currency: defaultSettings.currency,
        },
      };
    }
    return {
      quote: must(await service().rpc("price_cart", { lines, method, promo })),
    };
  } catch (e) {
    return { error: validationMessage(e) };
  }
}
export async function beginCheckout(input: unknown): Promise<Result> {
  try {
    const u = await identity();
    if (!u) throw Error("Sign in to check out.");
    stripe();
    siteUrl();
    const v = checkout.parse(input);
    const id = must(
      await service().rpc("reserve_order", {
        buyer: u.id,
        request_key: v.key,
        lines: v.lines,
        method: v.method,
        promo: v.promo,
        destination: v.address,
        expected: v.expected,
      }),
    );
    return { url: await sessionFor(id, u.id) };
  } catch (e) {
    return { error: validationMessage(e) };
  }
}
export async function resumePayment(form: FormData): Promise<Result> {
  try {
    const u = await identity();
    if (!u) throw Error("Sign in first.");
    return { url: await sessionFor(z.uuid().parse(form.get("id")), u.id) };
  } catch (e) {
    return { error: validationMessage(e) };
  }
}
