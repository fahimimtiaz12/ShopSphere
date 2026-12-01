import { stripe, settle } from "@/lib/payment";
import type Stripe from "stripe";
export const runtime = "nodejs";
export async function POST(request: Request) {
  let provider;
  try {
    provider = stripe();
  } catch {
    return new Response("Payments unavailable", { status: 503 });
  }
  let event: Stripe.Event;
  try {
    event = provider.webhooks.constructEvent(
      await request.text(),
      request.headers.get("stripe-signature") || "",
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }
  if (event.livemode) return new Response("Test mode only", { status: 400 });
  if (
    ["checkout.session.completed", "checkout.session.expired"].includes(
      event.type,
    )
  ) {
    try {
      await settle(event.data.object as Stripe.Checkout.Session);
    } catch {
      console.error("Payment reconciliation failed", event.id);
      return new Response("Retry required", { status: 500 });
    }
  }
  return Response.json({ received: true });
}
