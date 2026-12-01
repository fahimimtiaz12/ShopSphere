"use client";
import { useState } from "react";
import Link from "next/link";
import { Plus, Star, ShoppingBag, Minus } from "lucide-react";
import { useCart } from "./cart";
import { money, type Product } from "@/lib/types";
export function Rating({ p }: { p: Product }) {
  return (
    <span className="rating">
      <Star size={13} fill="currentColor" />
      {p.rating ? Number(p.rating).toFixed(1) : "New"}
      {p.review_count > 0 && <small>({p.review_count})</small>}
    </span>
  );
}
export function Card({ p, currency }: { p: Product; currency: string }) {
  const { add, ready } = useCart(),
    v = p.variants.find((v) => v.stock > 0);
  return (
    <article className="card">
      <div className="product-photo">
        <Link href={"/product/" + p.slug}>
          <img loading="lazy" src={p.images[0]} alt={p.name} />
        </Link>
        {p.compare_price && p.compare_price > p.price && (
          <span className="badge">
            −{Math.round(100 * (1 - p.price / p.compare_price))}%
          </span>
        )}
        {v && p.variants.length === 1 ? (
          <button
            disabled={!ready}
            className="quick-add"
            onClick={() => add(p, v, 1)}
            aria-label={"Add " + p.name + " to bag"}
          >
            <Plus size={17} />
          </button>
        ) : v ? (
          <Link
            className="quick-add"
            href={"/product/" + p.slug}
            aria-label={"Choose options for " + p.name}
          >
            <Plus size={17} />
          </Link>
        ) : (
          <span className="sold">Sold out</span>
        )}
      </div>
      <div className="card-meta">
        <span>{p.category}</span>
        <Rating p={p} />
      </div>
      <Link href={"/product/" + p.slug} className="product-name">
        {p.name}
      </Link>
      <div className="price">
        {money(p.price, currency)}{" "}
        {p.compare_price && <del>{money(p.compare_price, currency)}</del>}
      </div>
    </article>
  );
}
export function Shelf({
  sets,
  currency,
}: {
  sets: { label: string; items: Product[]; url: string }[];
  currency: string;
}) {
  const [idx, choose] = useState(0),
    s = sets[idx];
  return (
    <section className="wrap shelf">
      <div className="section-head">
        <div>
          <div className="eyebrow">
            <i />
            Handpicked for you
          </div>
          <h2>The curated edit</h2>
        </div>
        <Link className="underlink" href={s.url}>
          View collection
        </Link>
      </div>
      <div className="tabs" aria-label="Product collections">
        {sets.map((x, i) => (
          <button
            key={x.label}
            aria-pressed={idx === i}
            onClick={() => choose(i)}
          >
            {x.label}
          </button>
        ))}
      </div>
      {s.items.length ? (
        <div className="product-grid">
          {s.items.map((p) => (
            <Card key={p.id} p={p} currency={currency} />
          ))}
        </div>
      ) : (
        <p>No products in this collection yet.</p>
      )}
    </section>
  );
}
export function ProductDetail({
  p,
  currency,
}: {
  p: Product;
  currency: string;
}) {
  const [idx, select] = useState(0),
    [vid, variant] = useState(
      p.variants.find((v) => v.stock)?.id || p.variants[0]?.id,
    ),
    [qty, setQty] = useState(1);
  const { add, ready } = useCart(),
    v = p.variants.find((v) => v.id === vid);
  return (
    <div className="detail">
      <div>
        <div className="detail-photo">
          <img src={p.images[idx]} alt={p.name + " view " + (idx + 1)} />
        </div>
        <div className="thumbs">
          {p.images.map((src, i) => (
            <button
              disabled={!ready}
              key={src}
              aria-label={"Show view " + (i + 1)}
              aria-pressed={idx === i}
              onClick={() => select(i)}
            >
              <img src={src} alt="" />
            </button>
          ))}
        </div>
      </div>
      <div className="detail-info">
        <div className="eyebrow">
          <i />
          {p.category}
        </div>
        <h1>{p.name}</h1>
        <Rating p={p} />
        <div className="detail-price">
          {money(p.price, currency)}{" "}
          {p.compare_price && <del>{money(p.compare_price, currency)}</del>}
        </div>
        <p>{p.description}</p>
        <hr />
        <label>
          Choose an option
          <select
            disabled={!ready}
            value={vid}
            onChange={(e) => {
              variant(e.target.value);
              setQty(1);
            }}
          >
            {p.variants.map((v) => (
              <option value={v.id} key={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        </label>
        <p className="stock">{v?.stock ? v.stock + " in stock" : "Sold out"}</p>
        <div className="row">
          <div className="stepper">
            <button
              disabled={qty <= 1}
              onClick={() => setQty(qty - 1)}
              aria-label="Decrease quantity"
            >
              <Minus />
            </button>
            {qty}
            <button
              disabled={qty >= Math.min(20, v?.stock || 0)}
              onClick={() => setQty(qty + 1)}
              aria-label="Increase quantity"
            >
              <Plus />
            </button>
          </div>
          <button
            className="btn"
            disabled={!ready || !v?.stock}
            onClick={() => v && add(p, v, qty)}
          >
            <ShoppingBag size={17} />
            Add to bag
          </button>
        </div>
      </div>
    </div>
  );
}
