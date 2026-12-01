import "server-only";
import Stripe from "stripe";
import { checkoutSession } from "./stripe-checkout";
import { service, must, siteUrl } from "./db";
export function stripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key?.startsWith("sk_test_") || !process.env.STRIPE_WEBHOOK_SECRET)
    throw Error(
      "Test payments are unavailable until the store connects Stripe.",
    );
  return new Stripe(key, { maxNetworkRetries: 2 });
}
export async function sessionFor(id: string, buyer: string) {
  const provider = stripe(),
    s = service();
  const o = must(
    await s
      .from("orders")
      .select("*,payments(*)")
      .eq("id", id)
      .eq("user_id", buyer)
      .single(),
  );
  if (o.state !== "pending")
    throw Error("This order is no longer awaiting payment.");
  let session: Stripe.Checkout.Session;
  try {
    session = await checkoutSession(
      provider,
      {
        id: o.id,
        email: o.email,
        currency: o.currency,
        total: o.total,
        expires_at: o.expires_at,
        payments: o.payments,
      },
      siteUrl(),
    );
  } catch (error) {
    if (error instanceof Stripe.errors.StripeError)
      throw Error(
        "Stripe could not open this checkout. You can retry from your order history.",
      );
    throw error;
  }
  if (!o.payments.session_id) {
    must(
      await s
        .from("payments")
        .update({ session_id: session.id })
        .eq("order_id", id)
        .or("session_id.is.null,session_id.eq." + session.id)
        .select("order_id")
        .single(),
    );
  }
  if (!session.url || session.status !== "open")
    throw Error(
      "Checkout has closed. Refresh the order to see its current status.",
    );
  return session.url;
}
export async function settle(session: Stripe.Checkout.Session) {
  const oid = session.metadata?.order_id;
  if (
    !oid ||
    session.client_reference_id !== oid ||
    session.livemode ||
    session.mode !== "payment"
  )
    throw Error("Unexpected checkout identity");
  const outcome =
    session.status === "expired"
      ? "expired"
      : session.status === "complete" && session.payment_status === "paid"
        ? "paid"
        : null;
  if (!outcome) return;
  must(
    await service().rpc("apply_payment", {
      oid,
      sid: session.id,
      outcome,
      amount: session.amount_total,
      cur: session.currency,
      intent:
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : null,
    }),
  );
}
