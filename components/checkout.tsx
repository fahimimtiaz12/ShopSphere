"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { ShoppingBag, Minus, Plus, Trash2, LockKeyhole } from "lucide-react";
import {
  money,
  blankAddress,
  type Address,
  type Settings,
  type Quote,
} from "@/lib/types";
import { useCart } from "./cart";
import { AddressFields } from "./forms";
import { getQuote, beginCheckout } from "@/app/actions";
function useBagOptions() {
  const [method, setMethod] = useState("standard"),
    [code, setCode] = useState(""),
    [promo, setPromo] = useState(""),
    [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("shopsphere.options") || "null",
      );
      if (saved) {
        setMethod(saved.method === "express" ? "express" : "standard");
        if (typeof saved.promo === "string") {
          setPromo(saved.promo);
          setCode(saved.promo);
        }
      }
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded)
      try {
        localStorage.setItem(
          "shopsphere.options",
          JSON.stringify({ method, promo }),
        );
      } catch {}
  }, [loaded, method, promo]);
  return { method, setMethod, code, setCode, promo, setPromo };
}
function Empty() {
  return (
    <div className="wrap page empty">
      <ShoppingBag size={36} />
      <h1>Your bag is empty</h1>
      <p>Explore the collection to find your next favourite.</p>
      <Link href="/shop" className="btn">
        Shop the collection
      </Link>
    </div>
  );
}
function Totals({ q }: { q: Quote }) {
  return (
    <>
      {(["subtotal", "discount", "shipping", "total"] as const).map((k) => (
        <div key={k} className={"sum-line " + (k === "total" ? "grand" : "")}>
          <span>{k}</span>
          <b>
            {k === "discount" && q.discount ? "−" : ""}
            {k === "shipping" && !q.shipping ? "Free" : money(q[k], q.currency)}
          </b>
        </div>
      ))}
    </>
  );
}
export function Bag({ cfg, signed }: { cfg: Settings; signed: boolean }) {
  const { items, change, ready } = useCart();
  const {
    method,
    setMethod,
    code: coupon,
    setCode: setCoupon,
    promo: applied,
    setPromo: apply,
  } = useBagOptions();
  const [quote, setQuote] = useState<Quote | null>(null),
    [err, error] = useState("");
  const lines = JSON.stringify(
    items.map(({ id, quantity }) => ({ id, quantity })),
  );
  useEffect(() => {
    let active = true;
    setQuote(null);
    error("");
    if (items.length)
      getQuote({ lines: JSON.parse(lines), method, promo: applied })
        .then((r) => {
          if (active) {
            setQuote(r.quote || null);
            error(r.error || "");
          }
        })
        .catch(() => active && error("Could not refresh the estimate."));
    return () => {
      active = false;
    };
  }, [lines, method, applied, items.length]);
  if (!ready) return <div className="wrap page">Loading your bag…</div>;
  if (!items.length) return <Empty />;
  return (
    <div className="wrap page">
      <div className="crumb">
        <Link href="/shop">Shop</Link> / Shopping bag
      </div>
      <h1>Your shopping bag</h1>
      <div className="checkout-grid">
        <div>
          {items.map((x) => (
            <div className="bag-item" key={x.id}>
              <Link href={"/product/" + x.slug}>
                <img src={x.image} alt={x.name} />
              </Link>
              <div>
                <Link className="product-name" href={"/product/" + x.slug}>
                  {x.name}
                </Link>
                <small>{x.label}</small>
                <div className="stepper">
                  <button
                    aria-label={"Decrease " + x.name}
                    disabled={x.quantity <= 1}
                    onClick={() => change(x.id, x.quantity - 1)}
                  >
                    <Minus />
                  </button>
                  {x.quantity}
                  <button
                    disabled={x.quantity >= Math.min(x.stock, 20)}
                    aria-label={"Increase " + x.name}
                    onClick={() => change(x.id, x.quantity + 1)}
                  >
                    <Plus />
                  </button>
                </div>
              </div>
              <div className="bag-end">
                <b>
                  {money(
                    (quote?.unit_prices[x.id] ?? x.price) * x.quantity,
                    quote?.currency || cfg.currency,
                  )}
                </b>
                <button
                  aria-label={"Remove " + x.name}
                  onClick={() => change(x.id, 0)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
        <aside className="panel">
          <h2>Bag estimate</h2>
          <label>
            Shipping
            <select value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="standard">Standard</option>
              <option value="express">Express</option>
            </select>
          </label>
          <form
            className="coupon"
            onSubmit={(e) => {
              e.preventDefault();
              apply(coupon.trim().toUpperCase());
            }}
          >
            <label>
              Coupon
              <input
                value={coupon}
                onChange={(e) => setCoupon(e.target.value)}
                maxLength={32}
              />
            </label>
            <button className="outline">Apply</button>
          </form>
          {err && (
            <p className="error" role="alert">
              {err}
            </p>
          )}
          {quote && <Totals q={quote} />}
          <Link
            className="btn full"
            href={signed ? "/checkout" : "/auth?next=/checkout"}
          >
            {signed ? "Checkout" : "Sign in to checkout"}
          </Link>
        </aside>
      </div>
    </div>
  );
}
export function Checkout({
  cfg,
  user,
  addresses,
}: {
  cfg: Settings;
  user: { id: string; name: string; email: string };
  addresses: (Address & { id: string })[];
}) {
  const { items, ready } = useCart();
  const {
    method,
    setMethod: methodSet,
    promo,
    setPromo: promoSet,
    code,
    setCode,
  } = useBagOptions();
  const [sel, select] = useState(""),
    [quote, setQuote] = useState<Quote | null>(null),
    [err, error] = useState(""),
    [busy, setBusy] = useState(false);
  const lines = JSON.stringify(
    items.map(({ id, quantity }) => ({ id, quantity })),
  );

  useEffect(() => {
    let current = true;
    setQuote(null);
    error("");
    if (items.length)
      getQuote({ lines: JSON.parse(lines), method, promo })
        .then((r) => {
          if (current) {
            setQuote(r.quote || null);
            error(r.error || "");
          }
        })
        .catch(() => current && error("Unable to refresh the order total."));
    return () => {
      current = false;
    };
  }, [lines, method, promo, items.length]);
  if (!ready) return <div className="wrap page">Loading checkout…</div>;
  if (!items.length) return <Empty />;
  return (
    <div className="wrap page">
      <div className="crumb">
        <Link href="/cart">Bag</Link> / Checkout
      </div>
      <h1>Checkout</h1>
      <form
        className="checkout-grid"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!quote || busy) return;
          setBusy(true);
          error("");
          try {
            const fd = new FormData(e.currentTarget);
            const address = Object.fromEntries(
              Object.keys(blankAddress).map((k) => [k, fd.get(k)]),
            );
            const input = {
              lines: JSON.parse(lines),
              method,
              promo,
              address,
              expected: quote,
            };
            const digest = await crypto.subtle.digest(
              "SHA-256",
              new TextEncoder().encode(JSON.stringify(input)),
            );
            const fp = Array.from(new Uint8Array(digest), (b) =>
                b.toString(16).padStart(2, "0"),
              ).join(""),
              cacheKey = "shopsphere.checkout." + user.id,
              stored = JSON.parse(localStorage.getItem(cacheKey) || "null");
            const key = stored?.fp === fp ? stored.key : crypto.randomUUID();
            localStorage.setItem(cacheKey, JSON.stringify({ key, fp }));
            const r = await beginCheckout({ ...input, key });
            if (r.url) {
              location.assign(r.url);
              return;
            }
            error(r.error || "Checkout could not start.");
            const fresh = await getQuote({ lines: input.lines, method, promo });
            setQuote(fresh.quote || null);
          } catch {
            error("Checkout interrupted. Your bag is saved.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <section className="panel">
          <h2>Shipping details</h2>
          <p>Contact email · {user.email}</p>
          {addresses.length > 0 && (
            <label>
              Saved address
              <select value={sel} onChange={(e) => select(e.target.value)}>
                <option value="">Enter a new address</option>
                {addresses.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} · {a.line1}
                  </option>
                ))}
              </select>
            </label>
          )}
          <AddressFields
            key={sel}
            value={
              addresses.find((a) => a.id === sel) || {
                ...blankAddress,
                name: user.name,
              }
            }
          />
          <label>
            Shipping method
            <select value={method} onChange={(e) => methodSet(e.target.value)}>
              <option value="standard">Standard delivery</option>
              <option value="express">Express delivery</option>
            </select>
          </label>
          <label>
            Payment method
            <select>
              <option>Card via Stripe · test mode</option>
            </select>
          </label>
        </section>
        <aside className="panel">
          <h2>Order summary</h2>
          {items.map((x) => (
            <div key={x.id} className="sum-line">
              <span>
                {x.name}
                <small>
                  {x.label} × {x.quantity}
                </small>
              </span>
              <b>
                {money(
                  (quote?.unit_prices[x.id] ?? x.price) * x.quantity,
                  quote?.currency || cfg.currency,
                )}
              </b>
            </div>
          ))}
          <div className="coupon">
            <label>
              Coupon code
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                maxLength={32}
              />
            </label>
            <button
              type="button"
              className="outline"
              onClick={() => promoSet(code.trim().toUpperCase())}
            >
              Apply
            </button>
          </div>
          {quote && <Totals q={quote} />}
          <button
            disabled={busy || !quote || code.trim().toUpperCase() !== promo}
            className="btn full"
          >
            <LockKeyhole size={16} />
            {busy ? "Opening Stripe…" : "Continue to payment"}
          </button>
          {err && (
            <p role="alert" className="error">
              {err}
            </p>
          )}
        </aside>
      </form>
    </div>
  );
}
