import Link from "next/link";
import {
  Armchair,
  Headphones,
  Watch,
  Shirt,
  Tag,
  Truck,
  CreditCard,
  PackageCheck,
} from "lucide-react";
import { catalog, settings, categories } from "@/lib/catalog";
import { Shelf } from "@/components/products";
import { money } from "@/lib/types";
export default async function Home() {
  const [feat, recent, best, cfg, cats] = await Promise.all([
    catalog({ featured: true, limit: 4 }),
    catalog({ limit: 4 }),
    catalog({ sort: "popular", limit: 4 }),
    settings(),
    categories(),
  ]);
  const icons: Record<string, typeof Armchair> = {
    "Home & living": Armchair,
    Tech: Headphones,
    Accessories: Watch,
    Apparel: Shirt,
  };
  return (
    <>
      <section className="wrap hero-wrap">
        <div className="hero">
          <div className="hero-copy">
            <div className="eyebrow">
              <i />
              The everyday collection
            </div>
            <h1>
              Everyday,
              <br />
              <em>well chosen.</em>
            </h1>
            <p>
              Considered pieces for your home, your wardrobe, and the way you
              live.
            </p>
            <div className="hero-actions">
              <Link className="btn" href="/shop">
                Shop the collection
              </Link>
              <Link className="underlink" href="/shop?sort=new">
                New arrivals
              </Link>
            </div>
          </div>
          <div className="hero-art">
            <img
              src="/images/hero.webp"
              alt="Forest green velvet sofa in a sunlit room"
              fetchPriority="high"
            />
            <Link className="hero-tag" href="/shop?category=Home+%26+living">
              <span />
              Explore home &amp; living
            </Link>
          </div>
        </div>
      </section>
      <section className="wrap cat-section">
        <div className="section-head">
          <h2>Shop by category</h2>
          <Link href="/shop" className="underlink">
            Browse all
          </Link>
        </div>
        <div className="category-grid">
          {cats.map((c) => {
            const Icon = icons[c.name] || Tag;
            return (
              <Link
                href={"/shop?category=" + encodeURIComponent(c.name)}
                key={c.id}
              >
                <span className="cat-icon">
                  <Icon size={24} strokeWidth={1.5} />
                </span>
                {c.name}
              </Link>
            );
          })}
        </div>
      </section>
      <Shelf
        currency={cfg.currency}
        sets={[
          { label: "Featured", items: feat.items, url: "/shop?featured=1" },
          { label: "New arrivals", items: recent.items, url: "/shop?sort=new" },
          {
            label: "Best sellers",
            items: best.items,
            url: "/shop?sort=popular",
          },
        ]}
      />
      <section className="wrap">
        <div className="offer">
          <div>
            <div className="eyebrow">Special offers</div>
            <h2>Find your next favourite for less.</h2>
          </div>
          <Link href="/shop?sale=1" className="btn light">
            Shop sale
          </Link>
        </div>
        <div className="benefits">
          <span>
            <Truck />
            Free shipping from {money(cfg.free_over, cfg.currency)}
          </span>
          <span>
            <CreditCard />
            Secure card checkout
          </span>
          <span>
            <PackageCheck />
            Track your orders online
          </span>
        </div>
      </section>
    </>
  );
}
