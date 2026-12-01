import type Stripe from "stripe";
import { timingSafeEqual } from "node:crypto";
import { stripe, settle } from "@/lib/payment";
import { service, must } from "@/lib/db";
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET,
    token = req.headers.get("authorization") || "",
    expected = "Bearer " + secret;
  if (
    !secret ||
    Buffer.byteLength(token) !== Buffer.byteLength(expected) ||
    !timingSafeEqual(Buffer.from(token), Buffer.from(expected))
  )
    return new Response("Unauthorized", { status: 401 });
  const s = service(),
    provider = stripe();
  const stale = must(
    await s
      .from("orders")
      .select("id,total,currency,created_at,expires_at,payments(session_id)")
      .eq("state", "pending")
      .lt("expires_at", new Date(Date.now() - 300000).toISOString())
      .order("expires_at")
      .limit(50),
  );
  for (const row of stale) {
    const pay = Array.isArray(row.payments) ? row.payments[0] : row.payments;
    let session: Stripe.Checkout.Session | null = pay?.session_id
      ? await provider.checkout.sessions.retrieve(pay.session_id)
      : null;
    if (!session) {
      for await (const candidate of provider.checkout.sessions.list({
        created: {
          gte: Math.floor(Date.parse(row.created_at) / 1000) - 60,
          lte: Math.ceil(Date.parse(row.expires_at) / 1000) + 60,
        },
        limit: 100,
      })) {
        if (
          candidate.client_reference_id === row.id &&
          candidate.metadata?.order_id === row.id
        ) {
          session = candidate;
          break;
        }
      }
    }
    if (session) {
      await settle(session);
    } else {
      must(
        await s.rpc("apply_payment", {
          oid: row.id,
          sid: "unissued_" + row.id,
          outcome: "expired",
          amount: row.total,
          cur: row.currency,
          intent: null,
        }),
      );
    }
  }
  return Response.json({ checked: stale.length });
}
