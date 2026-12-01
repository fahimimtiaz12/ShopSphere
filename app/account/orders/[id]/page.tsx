import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { identity, db } from "@/lib/db";
import { money } from "@/lib/types";
import { ActionForm } from "@/components/forms";
import { OrderStatus } from "@/components/order-status";
import { resumePayment } from "@/app/actions";
export default async function Order({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const u = await identity();
  if (!u) redirect("/auth");
  const r = await (
    await db()
  )
    .from("orders")
    .select("*,order_items(*),payments(state,paid_at)")
    .eq("id", id)
    .eq("user_id", u.id)
    .maybeSingle();
  if (r.error) throw Error("Order lookup failed");
  const o = r.data;
  if (!o) notFound();
  const a = o.address,
    items = o.order_items as {
      id: string;
      name: string;
      variant: string;
      variant_id: string;
      quantity: number;
      unit_price: number;
    }[];
  return (
    <div className="wrap page">
      <div className="crumb">
        <Link href="/account">My account</Link> / Order details
      </div>
      <h1>Order #{id.slice(0, 8).toUpperCase()}</h1>
      <OrderStatus
        state={o.state}
        requestId={o.request_id}
        lines={items.map((i) => ({ id: i.variant_id, quantity: i.quantity }))}
      />
      <div className="account-grid">
        <section className="panel">
          <h2>Order tracking</h2>
          <p className="status">
            {o.state === "pending" ? "Awaiting payment confirmation" : o.state}
          </p>
          <p>
            {o.state === "paid"
              ? "Payment confirmed. Your order is being prepared."
              : o.state === "expired"
                ? "This checkout expired. Start a new checkout from your bag."
                : o.state === "pending"
                  ? "This page updates while we wait for Stripe."
                  : o.state === "shipped"
                    ? "Your order is on its way."
                    : "Your order has been delivered."}
          </p>
          {o.tracking && (
            <p>
              <strong>Tracking reference</strong> {o.tracking}
            </p>
          )}
          {o.state === "pending" && (
            <ActionForm action={resumePayment} button="Continue to payment">
              <input type="hidden" name="id" value={id} />
            </ActionForm>
          )}
          <hr />
          <h3>Delivery address</h3>
          <p>
            {a.name}
            <br />
            {a.line1} {a.line2}
            <br />
            {a.city}, {a.region} {a.postal}
            <br />
            {a.country}
          </p>
          <p>
            {o.shipping_method} shipping · {o.email}
          </p>
        </section>
        <section className="panel">
          <h2>Order summary</h2>
          {items.map((i) => (
            <div className="sum-line" key={i.id}>
              <span>
                {i.name}
                <small>
                  {i.variant} × {i.quantity}
                </small>
              </span>
              <b>{money(i.quantity * i.unit_price, o.currency)}</b>
            </div>
          ))}
          {(["subtotal", "discount", "shipping", "total"] as const).map((k) => (
            <div key={k} className="sum-line">
              <span>{k}</span>
              <b>
                {k === "discount" ? "−" : ""}
                {money(o[k], o.currency)}
              </b>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
