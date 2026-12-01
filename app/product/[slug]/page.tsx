import { notFound } from "next/navigation";
import Link from "next/link";
import { product, settings, catalog } from "@/lib/catalog";
import { Card, ProductDetail } from "@/components/products";
export default async function Detail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const p = await product((await params).slug);
  if (!p) notFound();
  const [cfg, related] = await Promise.all([
    settings(),
    catalog({ category: p.category, limit: 5 }),
  ]);
  return (
    <div className="wrap page">
      <div className="crumb">
        <Link href="/">Home</Link> / <Link href="/shop">Shop</Link> / {p.name}
      </div>
      <ProductDetail p={p} currency={cfg.currency} />
      {related.items.some((x) => x.id !== p.id) && (
        <section className="shelf">
          <h2>Related products</h2>
          <div className="product-grid">
            {related.items
              .filter((x) => x.id !== p.id)
              .slice(0, 4)
              .map((x) => (
                <Card key={x.id} p={x} currency={cfg.currency} />
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
