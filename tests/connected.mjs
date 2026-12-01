// Runs against a disposable local Supabase stack and the compiled Next.js webhook handler.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomUUID, randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import { productImage } from "../lib/image.ts";
const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!base || !["localhost", "127.0.0.1"].includes(new URL(base).hostname))
  throw Error("Use a disposable local Supabase project.");
const opt = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
};
const customer = () =>
  createClient(base, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, opt);
const svc = createClient(base, process.env.SUPABASE_SERVICE_ROLE_KEY, opt),
  alice = customer(),
  bob = customer();
const suffix = randomUUID().slice(0, 8),
  email = "qa-" + suffix + "@example.test",
  password = randomBytes(20).toString("hex");
function ok(r) {
  assert.equal(r.error, null, r.error?.message);
  return r.data;
}
const signed = ok(await alice.auth.signUp({ email, password }));
assert.ok(signed.user);
async function mailToken(type) {
  const local = process.env.TEST_MAIL_PATH;
  const host = process.env.TEST_MAILPIT_URL || "http://127.0.0.1:54324";
  if (!["localhost", "127.0.0.1"].includes(new URL(host).hostname))
    throw Error("Use a local test mailbox.");
  for (let i = 0; i < 30; i++) {
    let html = "";
    if (local) {
      try {
        const msg = readFileSync(local, "utf8");
        if (msg.includes(email))
          html = msg.replace(/=\r?\n/g, "").replace(/=3D/gi, "=");
      } catch {}
    } else {
      const list = await (await fetch(host + "/api/v1/messages")).json();
      const m = list.messages.find((m) =>
        m.To.some((t) => t.Address === email),
      );
      if (m) {
        html = (await (await fetch(host + "/api/v1/message/" + m.ID)).json())
          .HTML;
      }
    }
    const match = html.match(/href=["']([^"']+)["']/i);
    if (match) {
      const u = new URL(match[1].replaceAll("&amp;", "&"));
      const hash =
        u.searchParams.get("token") || u.searchParams.get("token_hash");
      if (hash && u.searchParams.get("type") === type) return hash;
    }
    await new Promise((ok) => setTimeout(ok, 200));
  }
  throw Error("Confirmation email was not found in the local test mailbox.");
}
ok(
  await alice.auth.verifyOtp({
    token_hash: await mailToken("signup"),
    type: "signup",
  }),
);
ok(await alice.auth.signOut());
ok(await alice.auth.signInWithPassword({ email, password }));
console.log(
  "PASS  Supabase signup, email verification, sign-out, password sign-in",
);
await new Promise((resolve) => setTimeout(resolve, 1100));
ok(await alice.auth.resetPasswordForEmail(email));
ok(
  await alice.auth.verifyOtp({
    token_hash: await mailToken("recovery"),
    type: "recovery",
  }),
);
const newPassword = randomBytes(20).toString("hex");
ok(await alice.auth.updateUser({ password: newPassword }));
ok(await alice.auth.signOut());
ok(await alice.auth.signInWithPassword({ email, password: newPassword }));
assert.ok(
  (await customer().auth.signInWithPassword({ email, password })).error,
);
console.log(
  "PASS  Recovery token, password change and superseded password rejection",
);
const who = signed.user.id,
  otherEmail = "other-" + suffix + "@example.test",
  other = ok(
    await svc.auth.admin.createUser({
      email: otherEmail,
      password,
      email_confirm: true,
    }),
  ).user;
ok(await bob.auth.signInWithPassword({ email: otherEmail, password }));
ok(
  await alice
    .from("profiles")
    .update({ full_name: "QA Shopper" })
    .eq("id", who),
);
const destination = {
  name: "QA Shopper",
  line1: "1 Example Street",
  line2: "",
  city: "Seattle",
  region: "WA",
  postal: "98101",
  country: "US",
};
const address = ok(
  await alice
    .from("addresses")
    .insert({ ...destination, user_id: who })
    .select()
    .single(),
);
assert.equal(
  ok(await bob.from("addresses").select("*").eq("id", address.id)).length,
  0,
);
assert.ok(
  (await bob.from("profiles").update({ role: "admin" }).eq("id", other.id))
    .error,
);
console.log(
  "PASS  Authenticated profile, saved address, cross-account isolation, role protection",
);
const cat = ok(
  await svc
    .from("categories")
    .insert({ name: "QA " + suffix })
    .select()
    .single(),
);
const p = {
  name: "Test item",
  slug: "qa-" + suffix,
  category_id: cat.id,
  description: "Integration test item",
  price: 1200,
  compare_price: null,
  featured: false,
  images: ["/images/cup.webp"],
  variants: [{ label: "Black", stock: 1 }],
};
const productId = ok(await svc.rpc("save_product", { payload: p }));
const product = ok(
    await alice.from("catalog").select("*").eq("id", productId).single(),
  ),
  v = product.variants[0];
const lines = [{ id: v.id, quantity: 1 }],
  args = { lines, method: "standard", promo: "" };
const expected = ok(await svc.rpc("price_cart", args));
const make = (buyer) => ({
  ...args,
  buyer,
  request_key: randomUUID(),
  destination,
  expected,
});
const requests = [make(who), make(other.id)],
  res = await Promise.all(requests.map((o) => svc.rpc("reserve_order", o)));
assert.equal(res.filter((x) => !x.error).length, 1);
assert.equal(res.filter((x) => x.error).length, 1);
const index = res.findIndex((x) => !x.error),
  order = res[index].data,
  owner = index === 0 ? alice : bob,
  outsider = index === 0 ? bob : alice;
assert.equal(ok(await svc.rpc("reserve_order", requests[index])), order);
assert.equal(
  ok(await outsider.from("orders").select("*").eq("id", order)).length,
  0,
);
assert.equal(
  ok(
    await owner
      .from("orders")
      .select("*,order_items(*),payments(*)")
      .eq("id", order)
      .single(),
  ).order_items.length,
  1,
);
console.log(
  "PASS  Concurrent last-item checkout, retry, order history and private payment visibility",
);
const require = createRequire(import.meta.url);
const handler = require("../.next/server/app/api/webhook/route.js").routeModule
  .userland.POST;
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY),
  secret = process.env.STRIPE_WEBHOOK_SECRET,
  sid = "cs_test_" + suffix;
const payload = (amount = expected.total) =>
  JSON.stringify({
    id: "evt_fixture_" + suffix,
    type: "checkout.session.completed",
    livemode: false,
    data: {
      object: {
        id: sid,
        object: "checkout.session",
        mode: "payment",
        livemode: false,
        status: "complete",
        payment_status: "paid",
        amount_total: amount,
        currency: expected.currency.toLowerCase(),
        metadata: { order_id: order },
        client_reference_id: order,
        payment_intent: "pi_fixture_" + suffix,
      },
    },
  });
function request(body, signed = true) {
  return new Request("http://localhost/api/webhook", {
    method: "POST",
    body,
    headers: {
      "stripe-signature": signed
        ? stripe.webhooks.generateTestHeaderString({ payload: body, secret })
        : "invalid",
    },
  });
}
assert.equal((await handler(request(payload(), false))).status, 400);
assert.equal((await handler(request(payload(expected.total + 1)))).status, 500);
assert.equal(
  ok(await svc.from("orders").select("state").eq("id", order).single()).state,
  "pending",
);
assert.equal((await handler(request(payload()))).status, 200);
assert.equal((await handler(request(payload()))).status, 200);
assert.equal(
  ok(await svc.from("orders").select("state").eq("id", order).single()).state,
  "paid",
);
console.log(
  "PASS  Next webhook rejects bad signatures and wrong amounts and processes duplicate signed test events once",
);
const shipped = ok(
  await svc
    .from("orders")
    .update({ state: "shipped", tracking: "QA-TRACK" })
    .eq("id", order)
    .eq("state", "paid")
    .select("state,tracking")
    .single(),
);
assert.equal(shipped.tracking, "QA-TRACK");
assert.equal(
  ok(await owner.from("orders").select("state").eq("id", order).single()).state,
  "shipped",
);
ok(await svc.from("profiles").update({ admin_note: "QA note" }).eq("id", who));
assert.ok((await alice.from("profiles").select("admin_note")).error);
ok(await svc.from("products").update({ active: false }).eq("id", productId));
assert.equal(
  ok(await alice.from("catalog").select("id").eq("id", productId)).length,
  0,
);
assert.equal(
  ok(await owner.from("order_items").select("name").eq("order_id", order))[0]
    .name,
  "Test item",
);
console.log(
  "PASS  Fulfillment, customer notes, product removal and historical order snapshots",
);

const filename = randomUUID() + ".webp",
  bucket = svc.storage.from("product-images");
const input = readFileSync(
    new URL("../public/images/cup.webp", import.meta.url),
  ),
  image = await productImage(
    new File([input], "cup.webp", { type: "image/webp" }),
  );
assert.ok(
  (
    await alice.storage
      .from("product-images")
      .upload(filename, image, { contentType: "image/webp" })
  ).error,
);
ok(await bucket.upload(filename, image, { contentType: "image/webp" }));
try {
  const {
    data: { publicUrl },
  } = bucket.getPublicUrl(filename);
  const r = await fetch(publicUrl);
  assert.equal(r.status, 200);
  assert.deepEqual(Buffer.from(await r.arrayBuffer()), image);
  const catalogPhoto = {
    ...p,
    id: productId,
    images: [publicUrl],
    variants: [{ ...v, stock: 0, originalStock: 0 }],
  };
  ok(await svc.rpc("save_product", { payload: catalogPhoto }));
  assert.equal(
    ok(
      await svc
        .from("product_images")
        .select("url")
        .eq("product_id", productId)
        .single(),
    ).url,
    publicUrl,
  );
} finally {
  ok(await bucket.remove([filename]));
}
console.log(
  "PASS  Supabase Storage denies customer upload, accepts re-encoded server upload, serves identical public bytes and persists the gallery URL",
);
