import Stripe from "stripe";
type PaymentOrder = {
  id: string;
  email: string;
  currency: string;
  total: number;
  expires_at: string;
  payments: { session_id: string | null };
};
export async function checkoutSession(
  provider: Stripe,
  order: PaymentOrder,
  origin: string,
) {
  if (order.payments.session_id)
    return provider.checkout.sessions.retrieve(order.payments.session_id);
  const deadline = Math.floor(Date.parse(order.expires_at) / 1000);
  if (!Number.isFinite(deadline) || deadline < Date.now() / 1000 + 1805)
    throw Error(
      "This checkout is closing. Please return to your order history.",
    );
  const returnUrl = origin + "/account/orders/" + order.id;
  return provider.checkout.sessions.create(
    {
      mode: "payment",
      payment_method_types: ["card"],
      client_reference_id: order.id,
      metadata: { order_id: order.id },
      customer_email: order.email,
      expires_at: deadline,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: order.currency.toLowerCase(),
            unit_amount: order.total,
            product_data: {
              name: "ShopSphere order " + order.id.slice(0, 8).toUpperCase(),
              description:
                "Includes the items, shipping and discounts in your order summary.",
            },
          },
        },
      ],
      success_url: returnUrl,
      cancel_url: returnUrl,
    },
    { idempotencyKey: "shopsphere-session-" + order.id },
  );
}
