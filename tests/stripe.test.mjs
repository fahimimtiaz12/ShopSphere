import test from "node:test";
import assert from "node:assert/strict";
import Stripe from "stripe";
import { checkoutSession } from "../lib/stripe-checkout.ts";
const order = {
  id: "421447c6-bef8-4549-a32d-894a64331bd3",
  email: "qa@example.test",
  currency: "EUR",
  total: 6355,
  expires_at: new Date(Date.now() + 3600000).toISOString(),
  payments: { session_id: null },
};
function transport() {
  const requests = [];
  const provider = new Stripe("sk_test_fixture", {
    httpClient: Stripe.createFetchHttpClient(async (url, options) => {
      requests.push({ url, options });
      return Response.json({
        object: "checkout.session",
        id: "cs_test_fixture",
        status: "open",
        payment_status: "unpaid",
        url: "https://checkout.example.test/fixture",
      });
    }),
  });
  return { requests, provider };
}
test("Stripe SDK sends server total, test card flow, expiry, ownership reference and stable retry key", async () => {
  const { requests, provider } = transport();
  for (let i = 0; i < 2; i++) {
    const s = await checkoutSession(
      provider,
      order,
      "https://shop.example.test",
    );
    assert.equal(s.payment_status, "unpaid");
  }
  assert.equal(requests.length, 2);
  for (const { options } of requests) {
    const body = new URLSearchParams(options.body);
    assert.equal(body.get("line_items[0][price_data][unit_amount]"), "6355");
    assert.equal(body.get("line_items[0][price_data][currency]"), "eur");
    assert.equal(body.get("payment_method_types[0]"), "card");
    assert.equal(body.get("metadata[order_id]"), order.id);
    assert.equal(body.get("client_reference_id"), order.id);
    assert.equal(
      body.get("expires_at"),
      String(Math.floor(Date.parse(order.expires_at) / 1000)),
    );
    assert.equal(
      body.get("success_url"),
      "https://shop.example.test/account/orders/" + order.id,
    );
    assert.equal(
      new Headers(options.headers).get("idempotency-key"),
      "shopsphere-session-" + order.id,
    );
  }
});
test("resume retrieves the existing Stripe session", async () => {
  const { requests, provider } = transport();
  await checkoutSession(
    provider,
    { ...order, payments: { session_id: "cs_test_fixture" } },
    "https://shop.example.test",
  );
  assert.equal(requests.length, 1);
  assert.equal(requests[0].options.method, "GET");
  assert.match(String(requests[0].url), /checkout\/sessions\/cs_test_fixture/);
});
test("expired reservation cannot issue a new Stripe session", async () => {
  const { requests, provider } = transport();
  await assert.rejects(
    checkoutSession(
      provider,
      { ...order, expires_at: new Date().toISOString() },
      "https://shop.example.test",
    ),
    /closing/,
  );
  assert.equal(requests.length, 0);
});
