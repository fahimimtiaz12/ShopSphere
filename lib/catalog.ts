import "server-only";
import { cache } from "react";
import { configured, db, must } from "./db";
import sample from "@/data/sample.json";
import { defaultSettings, type Product, type Settings } from "./types";
export const settings = cache(async (): Promise<Settings> =>
  configured
    ? must(await (await db()).from("store_settings").select("*").single())
    : defaultSettings,
);
export const categories = cache(
  async (): Promise<{ id: string; name: string }[]> =>
    configured
      ? must(
          await (await db()).from("categories").select("id,name").order("name"),
        )
      : sample.categories,
);
export type Filters = {
  q?: string;
  category?: string;
  min?: number;
  max?: number;
  sort?: string;
  page?: number;
  limit?: number;
  featured?: boolean;
  sale?: boolean;
};
export async function catalog(
  f: Filters = {},
): Promise<{ items: Product[]; count: number }> {
  const size = f.limit || 8,
    start = ((f.page || 1) - 1) * size,
    sort = f.sort || "new";
  if (!configured) {
    const items = sample.products.filter(
      (p) =>
        (!f.q || p.name.toLowerCase().includes(f.q.toLowerCase())) &&
        (!f.category || p.category === f.category) &&
        p.price >= (f.min ?? 0) &&
        p.price <= (f.max ?? Infinity) &&
        (!f.featured || p.featured) &&
        (!f.sale || p.compare_price),
    );
    items.sort((a, b) =>
      sort === "low"
        ? a.price - b.price
        : sort === "high"
          ? b.price - a.price
          : sort === "popular"
            ? b.sold - a.sold || a.id.localeCompare(b.id)
            : b.created_at.localeCompare(a.created_at),
    );
    return { items: items.slice(start, start + size), count: items.length };
  }
  let q = (await db()).from("catalog").select("*", { count: "exact" });
  if (f.q)
    q = q.ilike("name", "%" + f.q.replace(/[\\%_]/g, (c) => "\\" + c) + "%");
  if (f.category) q = q.eq("category", f.category);
  if (f.min !== undefined) q = q.gte("price", f.min);
  if (f.max !== undefined) q = q.lte("price", f.max);
  if (f.sale) q = q.not("compare_price", "is", null);
  if (f.featured) q = q.eq("featured", true);
  const r = await q
    .order(
      sort === "low" || sort === "high"
        ? "price"
        : sort === "popular"
          ? "sold"
          : "created_at",
      { ascending: sort === "low" },
    )
    .order("id")
    .range(start, start + size - 1);
  return { items: must(r) as Product[], count: r.count || 0 };
}
export async function product(slug: string): Promise<Product | null> {
  if (!configured) return sample.products.find((p) => p.slug === slug) || null;
  const r = await (
    await db()
  )
    .from("catalog")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (r.error) throw Error(r.error.message);
  return r.data as Product | null;
}
