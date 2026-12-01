import Link from "next/link";
import { Search } from "lucide-react";
import { catalog, categories, settings } from "@/lib/catalog";
import { Card } from "@/components/products";
export const metadata = { title: "Shop the collection" };
export default async function Shop({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const p = Object.fromEntries(
    Object.entries(raw).filter(([, v]) => typeof v === "string"),
  ) as Record<string, string>;
  const price = (v: string) =>
    v && Number.isFinite(+v) ? Math.max(0, Math.round(+v * 100)) : undefined;
  const page = Math.min(10000, Math.max(1, parseInt(p.page) || 1)),
    [r, cats, cfg] = await Promise.all([
      catalog({
        q: p.q?.slice(0, 100),
        category: p.category,
        min: price(p.min),
        max: price(p.max),
        sort: p.sort,
        page,
        sale: p.sale === "1",
        featured: p.featured === "1",
      }),
      categories(),
      settings(),
    ]);
  const url = (n: number) =>
    "/shop?" + new URLSearchParams({ ...p, page: String(n) });
  const title =
    p.sale === "1"
      ? "Sale collection"
      : p.category ||
        (p.featured === "1"
          ? "Featured products"
          : p.sort === "popular"
            ? "Best sellers"
            : p.sort === "new"
              ? "New arrivals"
              : "Shop the collection");
  return (
    <div className="wrap page">
      <div className="crumb">
        <Link href="/">Home</Link> / Shop
      </div>
      <h1>{title}</h1>
      <form className="filters" action="/shop">
        {p.sale === "1" && <input type="hidden" name="sale" value="1" />}
        {p.featured === "1" && (
          <input type="hidden" name="featured" value="1" />
        )}
        <label>
          Search
          <div className="search-input">
            <Search size={16} />
            <input
              id="search"
              name="q"
              placeholder="Product name"
              maxLength={100}
              defaultValue={p.q}
            />
          </div>
        </label>
        <label>
          Category
          <select name="category" defaultValue={p.category || ""}>
            <option value="">All categories</option>
            {cats.map((c) => (
              <option key={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <label>
          Min price
          <input
            name="min"
            type="number"
            min="0"
            step=".01"
            defaultValue={p.min}
            placeholder="0"
          />
        </label>
        <label>
          Max price
          <input
            name="max"
            type="number"
            min="0"
            step=".01"
            defaultValue={p.max}
            placeholder="Any"
          />
        </label>
        <label>
          Sort by
          <select name="sort" defaultValue={p.sort || "new"}>
            <option value="new">Newest</option>
            <option value="popular">Popularity</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
        </label>
        <button className="btn">Apply</button>
      </form>
      <div className="results">
        <span>{r.count} products</span>
        <Link className="underlink" href="/shop">
          Clear filters
        </Link>
      </div>
      {r.items.length ? (
        <div className="product-grid">
          {r.items.map((x) => (
            <Card key={x.id} p={x} currency={cfg.currency} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <h2>No matching products</h2>
          <p>Try another name or a wider price range.</p>
        </div>
      )}
      <nav className="pagination">
        {page > 1 && <Link href={url(page - 1)}>Previous</Link>}
        <span>
          Page {page} of {Math.max(1, Math.ceil(r.count / 8))}
        </span>
        {page * 8 < r.count && <Link href={url(page + 1)}>Next</Link>}
      </nav>
    </div>
  );
}
