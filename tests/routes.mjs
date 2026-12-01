// Optional acceptance checks on a running local Next app connected to the same disposable Supabase database.
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
const url = process.env.TEST_APP_URL || "http://localhost:3000",
  base = process.env.NEXT_PUBLIC_SUPABASE_URL;
for (const host of [url, base])
  if (!host || !["localhost", "127.0.0.1"].includes(new URL(host).hostname))
    throw Error("Route tests require local test services.");
const admin = createClient(base, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
async function session(role) {
  const email = role + "-" + randomUUID() + "@example.test",
    password = randomBytes(24).toString("hex");
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw error;
  if (role === "admin") {
    const r = await admin
      .from("profiles")
      .update({ role })
      .eq("id", data.user.id);
    if (r.error) throw r.error;
  }
  const jar = new Map();
  const s = createServerClient(
    base,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => Array.from(jar, ([name, value]) => ({ name, value })),
        setAll: (items) =>
          items.forEach(({ name, value }) => jar.set(name, value)),
      },
    },
  );
  const login = await s.auth.signInWithPassword({ email, password });
  if (login.error) throw login.error;
  return Array.from(jar, ([k, v]) => k + "=" + v).join("; ");
}
async function page(path, cookie = "") {
  const r = await fetch(new URL(path, url), {
    headers: { cookie },
    redirect: "manual",
  });
  return { r, body: await r.text() };
}
const guest = await page("/admin");
assert.ok(
  [303, 307, 308].includes(guest.r.status) ||
    guest.body.includes("NEXT_REDIRECT"),
);
assert.ok(!guest.body.includes("Monthly revenue"));
const buyer = await session("customer"),
  manager = await session("admin");
const profile = await page("/account", buyer);
assert.equal(profile.r.status, 200);
assert.ok(profile.body.includes("Address book"));
const unauthorized = await page("/admin", buyer);
assert.ok(!unauthorized.body.includes("Monthly revenue"));
assert.ok(
  unauthorized.r.status === 404 ||
    unauthorized.body.includes("Page unavailable"),
);
for (const [tab, title] of [
  ["overview", "Monthly revenue"],
  ["products", "Add product"],
  ["categories", "Add category"],
  ["orders", "Orders"],
  ["customers", "Customers"],
  ["coupons", "Create coupon"],
  ["settings", "Currency and shipping"],
]) {
  const r = await page("/admin?tab=" + tab, manager);
  assert.equal(r.r.status, 200);
  assert.ok(r.body.includes(title), "Admin tab failed: " + tab);
}
const editor = await page("/admin/product/new", manager);
assert.ok(editor.body.includes("Variants and inventory"));
const p = await page("/shop?q=shirt&min=30&max=60&sort=low");
assert.ok(p.body.includes("Cotton Check Shirt"));
assert.ok(!p.body.includes("AirPods Max"));
const cart = await page("/checkout");
assert.ok(
  [303, 307, 308].includes(cart.r.status) ||
    cart.body.includes("NEXT_REDIRECT"),
);
console.log(
  "PASS  Next.js guest and customer route guards, real session cookies, account SSR, seven admin tabs, product editor, filtered catalogue",
);
