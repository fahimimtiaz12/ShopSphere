import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
const db = new PGlite(),
  files = new URL("../supabase/", import.meta.url);
const a = randomUUID(),
  b = randomUUID(),
  v = "30000000-0000-4000-8000-000000000003";
const lines = [{ id: v, quantity: 2 }],
  addr = {
    name: "QA Shopper",
    line1: "123 Test Way",
    city: "Test City",
    country: "US",
    postal: "10001",
  };
async function first(sql, params = []) {
  return (await db.query(sql, params)).rows[0];
}
async function quote(items = lines, method = "standard", coupon = "WELCOME10") {
  return (
    await first("select price_cart($1,$2,$3) q", [
      JSON.stringify(items),
      method,
      coupon,
    ])
  ).q;
}
async function reserve({
  key = randomUUID(),
  user = a,
  q,
  items = lines,
  destination = addr,
} = {}) {
  return (
    await first("select reserve_order($1,$2,$3,$4,$5,$6,$7) id", [
      user,
      key,
      JSON.stringify(items),
      "standard",
      "WELCOME10",
      JSON.stringify(destination),
      JSON.stringify(q || (await quote(items))),
    ])
  ).id;
}
async function apply(
  id,
  outcome,
  sid = "cs_" + id,
  amount = 6355,
  cur = "usd",
) {
  await db.query("select apply_payment($1,$2,$3,$4,$5,$6)", [
    id,
    sid,
    outcome,
    amount,
    cur,
    outcome === "paid" ? "pi_" + id : null,
  ]);
}
const stock = async () =>
  (await first("select stock from product_variants where id=$1", [v])).stock;
async function as(role, user, fn) {
  await db.exec("set role " + role);
  try {
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
      user || "",
    ]);
    return await fn();
  } finally {
    await db.exec("reset role");
  }
}
before(async () => {
  await db.exec(`create schema auth;create schema storage;create role anon;create role authenticated;create role service_role bypassrls;
create table auth.users(id uuid primary key,email text);create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
grant usage on schema auth to anon,authenticated,service_role;`);
  for (const f of (await readdir(new URL("migrations/", files))).sort())
    await db.exec(await readFile(new URL("migrations/" + f, files), "utf8"));
  await db.exec(await readFile(new URL("seed.sql", files), "utf8"));
  await db.query("insert into auth.users values($1,$2),($3,$4)", [
    a,
    "a@example.test",
    b,
    "b@example.test",
  ]);
});
after(async () => await db.close());
test("seed exposes 12 active products, valid variants and two local images each", async () => {
  const rows = (await db.query("select * from catalog")).rows;
  assert.equal(rows.length, 12);
  for (const p of rows) {
    assert.equal(p.images.length, 2);
    assert.ok(p.variants[0].stock > 0);
    for (const src of p.images)
      assert.ok(
        (await readFile(new URL("../public" + src, import.meta.url))).length >
          100,
      );
  }
});
test("coupon, shipping and totals use database prices and minor currency units", async () => {
  assert.deepEqual(await quote(), {
    unit_prices: { [v]: 3200 },
    subtotal: 6400,
    discount: 640,
    shipping: 595,
    total: 6355,
    currency: "USD",
  });
  assert.equal((await quote([{ id: v, quantity: 4 }])).shipping, 0);
  assert.equal((await quote(lines, "express")).shipping, 1295);
});
test("unknown, expired and disabled coupons are rejected", async () => {
  for (const [code, active, expires] of [
    ["OFF", false, null],
    ["OLD", true, "2000-01-01"],
  ])
    await db.query("insert into coupons values($1,10,$2,$3)", [
      code,
      active,
      expires,
    ]);
  for (const code of ["BAD", "OLD", "OFF"])
    await assert.rejects(quote(lines, "standard", code), /invalid or expired/);
});
test("missing, duplicate, zero, excessive, unknown and null item quantities fail", async () => {
  for (const x of [
    [],
    [...lines, ...lines],
    [{ id: v, quantity: 0 }],
    [{ id: v, quantity: 19 }],
    [{ id: v, quantity: null }],
    [{ id: randomUUID(), quantity: 1 }],
  ])
    await assert.rejects(quote(x));
  await assert.rejects(quote(lines, "unknown"));
});
test("tampered client totals roll back before stock and order writes", async () => {
  const initial = await stock();
  await assert.rejects(
    reserve({ q: { ...(await quote()), total: 1 } }),
    /Prices changed/,
  );
  assert.equal(await stock(), initial);
  assert.equal((await first("select count(*) n from orders")).n, 0);
});
test("checkout retry returns same order and reserves once; payload changes fail", async () => {
  const key = randomUUID(),
    initial = await stock(),
    q = await quote(),
    id = await reserve({ key, q });
  assert.equal(await reserve({ key, q }), id);
  assert.equal(await stock(), initial - 2);
  await assert.rejects(
    reserve({ key, q, destination: { ...addr, postal: "99999" } }),
    /request has changed/,
  );
  await apply(id, "expired");
  assert.equal(await stock(), initial);
});
test("wrong currency, amount, or previously bound session cannot confirm payment", async () => {
  const id = await reserve();
  await db.query("update payments set session_id=$2 where order_id=$1", [
    id,
    "cs_" + id,
  ]);
  for (const [sid, amount, cur] of [
    ["cs_other", 6355, "usd"],
    ["cs_" + id, 1, "usd"],
    ["cs_" + id, 6355, "eur"],
  ])
    await assert.rejects(apply(id, "paid", sid, amount, cur), /does not match/);
  assert.equal(
    (await first("select state from orders where id=$1", [id])).state,
    "pending",
  );
  await apply(id, "expired");
});
test("paid confirmation is idempotent and never restocks paid orders", async () => {
  const initial = await stock(),
    id = await reserve();
  await apply(id, "paid");
  await apply(id, "paid");
  await assert.rejects(apply(id, "expired"), /transition/);
  assert.equal(await stock(), initial - 2);
  assert.equal(
    (await first("select state from payments where order_id=$1", [id])).state,
    "paid",
  );
  assert.equal(
    (
      await first("select sold from catalog where id=$1", [
        "20000000-0000-4000-8000-000000000003",
      ])
    ).sold,
    2,
  );
});
test("expiration restores stock exactly once", async () => {
  const initial = await stock(),
    id = await reserve();
  await apply(id, "expired");
  await apply(id, "expired");
  assert.equal(await stock(), initial);
  await assert.rejects(apply(id, "paid"), /transition/);
});
test("RLS scopes addresses, profiles, orders, items and payments to their owner", async () => {
  await db.query(
    "insert into addresses(user_id,name,line1,city,postal,country) values($1,'A','123 Road','City','00001','US')",
    [a],
  );
  await as("authenticated", a, async () => {
    assert.equal((await first("select count(*) n from addresses")).n, 1);
    assert.ok((await first("select count(*) n from orders")).n > 0);
  });
  await as("authenticated", b, async () => {
    for (const t of ["addresses", "orders", "order_items", "payments"])
      assert.equal((await first("select count(*) n from " + t)).n, 0);
    assert.deepEqual((await db.query("select id from profiles")).rows, [
      { id: b },
    ]);
    await assert.rejects(
      db.query(
        "insert into addresses(user_id,name,line1,city,postal,country) values($1,'X','X','X','X','US')",
        [a],
      ),
      /row-level security/,
    );
  });
});
test("customer cannot promote their role, read internal notes or write protected tables", async () => {
  await as("authenticated", b, async () => {
    for (const sql of [
      "update profiles set role='admin'",
      "select admin_note from profiles",
      "update products set price=1",
      "update orders set state='paid'",
      "update product_variants set stock=100",
      "select * from sales_totals",
      "select * from coupons",
    ])
      await assert.rejects(db.exec(sql), /permission denied/);
    await assert.rejects(quote(), /permission denied/);
    await assert.rejects(reserve(), /permission denied/);
    assert.equal((await first("select is_admin() a")).a, false);
  });
});
test("admin inventory editor rejects a stale stock count and rolls back other edits", async () => {
  const p = await first("select * from catalog where slug='planter'");
  const payload = {
    ...p,
    name: "A new name",
    variants: p.variants.map((x) => ({ ...x, originalStock: x.stock + 1 })),
  };
  await assert.rejects(
    db.query("select save_product($1)", [JSON.stringify(payload)]),
    /Inventory changed/,
  );
  assert.equal(
    (await first("select name from catalog where slug='planter'")).name,
    p.name,
  );
  payload.variants[0].originalStock = p.variants[0].stock;
  await db.query("select save_product($1)", [JSON.stringify(payload)]);
  assert.equal(
    (await first("select name from catalog where slug='planter'")).name,
    "A new name",
  );
});
test("archived products disappear from public views and cannot be purchased", async () => {
  await db.query("update products set active=false where slug='planter'");
  await as("anon", null, async () => {
    assert.equal(
      (await first("select count(*) n from catalog where slug='planter'")).n,
      0,
    );
    assert.equal(
      (await first("select count(*) n from product_variants where id=$1", [v]))
        .n,
      0,
    );
  });
  await assert.rejects(quote(), /unavailable/);
});
