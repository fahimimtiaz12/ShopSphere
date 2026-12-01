"use client";
import Link from "next/link";
import { useState } from "react";
import {
  Orbit,
  Search,
  UserRound,
  ShoppingBag,
  Menu,
  X,
  Truck,
} from "lucide-react";
import { useCart } from "./cart";
export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="ShopSphere home">
      <Orbit strokeWidth={2.2} />
      ShopSphere<span>.</span>
    </Link>
  );
}
export function Header({
  signed,
  shipping,
}: {
  signed: boolean;
  shipping: string;
}) {
  const [open, toggle] = useState(false);
  const { items } = useCart();
  const count = items.reduce((s, v) => s + v.quantity, 0);
  return (
    <>
      <div className="announcement">
        <Truck size={15} /> Free standard shipping on orders {shipping} and up
      </div>
      <header>
        <div className="wrap header-row">
          <Brand />
          <nav
            className={open ? "main-nav open" : "main-nav"}
            aria-label="Main navigation"
            onClick={() => toggle(false)}
          >
            <Link href="/shop">Shop all</Link>
            <Link href="/shop?sort=new">New arrivals</Link>
            <Link href="/shop?sort=popular">Best sellers</Link>
            <Link className="sale-link" href="/shop?sale=1">
              Sale
            </Link>
          </nav>
          <div className="header-tools">
            <form action="/shop" className="quick-search">
              <button aria-label="Search catalogue">
                <Search size={17} />
              </button>
              <input
                name="q"
                aria-label="Search products"
                placeholder="Search products"
              />
            </form>
            <Link
              className="mobile-search"
              aria-label="Search products"
              href="/shop#search"
            >
              <Search />
            </Link>
            <Link
              aria-label={signed ? "My account" : "Sign in"}
              href={signed ? "/account" : "/auth"}
            >
              <UserRound />
            </Link>
            <Link
              href="/cart"
              className="bag-link"
              aria-label={"Shopping bag, " + count + " items"}
            >
              <ShoppingBag />
              {count > 0 && <b>{count}</b>}
            </Link>
            <button
              className="menu"
              aria-expanded={open}
              aria-label="Toggle navigation"
              onClick={() => toggle(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
