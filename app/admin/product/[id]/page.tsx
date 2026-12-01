import { notFound } from "next/navigation";
import Link from "next/link";
import { adminPageDb } from "@/lib/admin-page";
import { must } from "@/lib/db";
import { categories, settings } from "@/lib/catalog";
import { ProductEditor } from "@/components/product-editor";
import type { Product } from "@/lib/types";
export default async function Editor({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const s = await adminPageDb(),
    { id } = await params;
  const p =
    id === "new"
      ? null
      : (must(
          await s.from("catalog").select("*").eq("id", id).maybeSingle(),
        ) as Product | null);
  if (id !== "new" && !p) notFound();
  return (
    <div className="wrap page">
      <div className="crumb">
        <Link href="/admin?tab=products">Products</Link> / Editor
      </div>
      <h1>{p ? "Edit product" : "New product"}</h1>
      <ProductEditor
        p={p}
        currency={(await settings()).currency}
        categories={await categories()}
      />
    </div>
  );
}
