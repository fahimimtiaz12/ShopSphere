"use client";
import { useState } from "react";
import { uploadImage, saveProduct } from "@/app/admin/actions";
import type { Product } from "@/lib/types";
type Draft = {
  id?: string;
  label: string;
  stock: number;
  originalStock?: number;
};
export function ProductEditor({
  p,
  categories,
  currency,
}: {
  p: Product | null;
  categories: { id: string; name: string }[];
  currency: string;
}) {
  const [images, setImages] = useState<string[]>(p?.images || []),
    [variants, setVariants] = useState<Draft[]>(
      p?.variants.map((v) => ({ ...v, originalStock: v.stock })) || [
        { label: "Standard", stock: 0 },
      ],
    ),
    [msg, message] = useState(""),
    [busy, work] = useState(false);
  function update(i: number, field: Partial<Draft>) {
    setVariants((a) => a.map((v, n) => (n === i ? { ...v, ...field } : v)));
  }
  return (
    <form
      className="panel form product-editor"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        work(true);
        const f = new FormData(e.currentTarget);
        try {
          const r = await saveProduct({
            id: p?.id,
            name: f.get("name"),
            slug: f.get("slug"),
            category_id: f.get("category"),
            description: f.get("description"),
            price: Math.round(Number(f.get("price")) * 100),
            compare_price: f.get("compare")
              ? Math.round(Number(f.get("compare")) * 100)
              : null,
            featured: f.has("featured"),
            images,
            variants,
          });
          if (r.url) location.assign(r.url);
          else message(r.error || "Could not save product.");
        } catch {
          message("Could not save product.");
        } finally {
          work(false);
        }
      }}
    >
      <label>
        Product name
        <input name="name" defaultValue={p?.name} required maxLength={120} />
      </label>
      <label>
        URL slug
        <input
          name="slug"
          defaultValue={p?.slug}
          required
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
        />
      </label>
      <label>
        Category
        <select name="category" required defaultValue={p?.category_id}>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Description
        <textarea name="description" required defaultValue={p?.description} />
      </label>
      <div className="field-grid">
        <label>
          Selling price ({currency})
          <input
            name="price"
            type="number"
            min=".01"
            max="100000"
            step=".01"
            required
            defaultValue={p ? p.price / 100 : ""}
          />
        </label>
        <label>
          Original price (optional)
          <input
            name="compare"
            type="number"
            min=".01"
            step=".01"
            defaultValue={p?.compare_price ? p.compare_price / 100 : ""}
          />
        </label>
      </div>
      <label className="tick">
        <input type="checkbox" name="featured" defaultChecked={p?.featured} />
        Featured product
      </label>
      <h3>Images</h3>
      <div className="inline-imgs">
        {images.map((url, i) => (
          <div key={url}>
            <img src={url} alt={"Product photo " + (i + 1)} />
            <button
              type="button"
              onClick={() => setImages((a) => a.filter((x) => x !== url))}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
      <label>
        Upload JPEG, PNG or WebP (up to 4 MB)
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy || images.length >= 8}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            work(true);
            message("");
            const form = new FormData();
            form.set("file", file);
            try {
              const r = await uploadImage(form);
              if (r.url) setImages((a) => [...a, r.url]);
              else message(r.error || "Unable to upload.");
            } catch {
              message("Upload failed.");
            } finally {
              work(false);
            }
          }}
        />
      </label>
      <h3>Variants and inventory</h3>
      {variants.map((v, i) => (
        <div className="field-grid" key={v.id || i}>
          <label>
            Option name
            <input
              value={v.label}
              required
              onChange={(e) => update(i, { label: e.target.value })}
            />
          </label>
          <label>
            Available units
            <input
              required
              type="number"
              min="0"
              max="1000000"
              value={v.stock}
              onChange={(e) => update(i, { stock: Number(e.target.value) })}
            />
          </label>
        </div>
      ))}
      <button
        type="button"
        className="outline"
        disabled={variants.length >= 40}
        onClick={() => setVariants((a) => [...a, { label: "", stock: 0 }])}
      >
        Add variant
      </button>
      {msg && (
        <p className="error" role="alert">
          {msg}
        </p>
      )}
      <button className="btn" disabled={busy}>
        {busy ? "Working…" : "Save product"}
      </button>
    </form>
  );
}
