"use server";
import { adminDb } from "@/lib/admin";
import { must } from "@/lib/db";
import { validationMessage } from "@/lib/validation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { productImage } from "@/lib/image";
const variant = z.object({
  id: z.uuid().optional(),
  label: z.string().trim().min(1).max(80),
  stock: z.number().int().min(0).max(1000000),
  originalStock: z.number().int().optional(),
});
function allowedImage(url: string) {
  if (/^\/images\/[a-z0-9-]+\.webp$/.test(url)) return true;
  try {
    const u = new URL(url),
      base = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!);
    return (
      u.origin === base.origin &&
      /^\/storage\/v1\/object\/public\/product-images\/[a-f0-9-]+\.webp$/.test(
        u.pathname,
      ) &&
      !u.search &&
      !u.hash
    );
  } catch {
    return false;
  }
}
const item = z
  .object({
    id: z.uuid().optional(),
    name: z.string().trim().min(1).max(120),
    slug: z
      .string()
      .max(130)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    description: z.string().trim().min(1).max(5000),
    category_id: z.uuid(),
    price: z.number().int().min(1).max(10000000),
    compare_price: z.number().int().max(10000000).nullable(),
    featured: z.boolean(),
    images: z.array(z.string().max(500).refine(allowedImage)).min(1).max(8),
    variants: z.array(variant).min(1).max(40),
  })
  .refine(
    (v) => !v.compare_price || v.compare_price >= v.price,
    "List price must cover the selling price",
  );
export async function uploadImage(form: FormData) {
  try {
    const s = await adminDb(),
      file = form.get("file");
    if (!(file instanceof File)) throw Error("Choose a product image.");
    const bytes = await productImage(file);
    const key = crypto.randomUUID() + ".webp";
    must(
      await s.storage
        .from("product-images")
        .upload(key, bytes, { contentType: "image/webp", upsert: false }),
    );
    return {
      url: s.storage.from("product-images").getPublicUrl(key).data.publicUrl,
    };
  } catch (e) {
    return { error: validationMessage(e) };
  }
}
export async function saveProduct(input: unknown) {
  try {
    const s = await adminDb(),
      p = item.parse(input);
    must(await s.rpc("save_product", { payload: p }));
    revalidatePath("/admin");
    return { url: "/admin?tab=products" };
  } catch (e) {
    return { error: validationMessage(e) };
  }
}
export async function manage(form: FormData) {
  try {
    const s = await adminDb(),
      v = Object.fromEntries(form),
      mode = v.mode,
      text = (name: string, max = 100) =>
        z.string().trim().min(1).max(max).parse(v[name]),
      id = () => z.uuid().parse(v.id);
    if (mode === "archive")
      must(
        await s
          .from("products")
          .update({ active: false })
          .eq("id", id())
          .select("id")
          .single(),
      );
    else if (mode === "category") {
      const name = text("name", 80);
      if (v.id)
        must(
          await s
            .from("categories")
            .update({ name })
            .eq("id", id())
            .select("id")
            .single(),
        );
      else must(await s.from("categories").insert({ name }));
    } else if (mode === "delete-category")
      must(
        await s
          .from("categories")
          .delete()
          .eq("id", id())
          .select("id")
          .single(),
      );
    else if (mode === "coupon") {
      const code = text("code", 32).toUpperCase(),
        percent = z.coerce.number().int().min(1).max(90).parse(v.percent);
      if (!/^[A-Z0-9_-]{2,32}$/.test(code))
        throw Error("Use uppercase letters, digits, dash or underscore.");
      must(
        await s.from("coupons").upsert({
          code,
          percent,
          active: v.active === "on",
          expires_at: v.expires_at
            ? new Date(String(v.expires_at) + "T23:59:59Z").toISOString()
            : null,
        }),
      );
    } else if (mode === "delete-coupon")
      must(
        await s
          .from("coupons")
          .delete()
          .eq("code", text("code", 32))
          .select("code")
          .single(),
      );
    else if (mode === "customer")
      must(
        await s
          .from("profiles")
          .update({
            full_name: z.string().trim().max(120).parse(v.full_name),
            admin_note: z.string().trim().max(2000).parse(v.note),
          })
          .eq("id", id())
          .eq("role", "customer")
          .select("id")
          .single(),
      );
    else if (mode === "shipping") {
      const from = z.enum(["paid", "shipped"]).parse(v.previous),
        state = from === "paid" ? "shipped" : "delivered";
      must(
        await s
          .from("orders")
          .update({
            state,
            tracking: z.string().trim().max(160).parse(v.tracking),
            updated_at: new Date().toISOString(),
          })
          .eq("id", id())
          .eq("state", from)
          .select("id")
          .single(),
      );
    } else if (mode === "settings") {
      const currency = z
        .enum(["USD", "EUR", "GBP", "CAD", "AUD", "BDT"])
        .parse(v.currency);
      const fee = (k: string) =>
        Math.round(z.coerce.number().min(0).max(1000).parse(v[k]) * 100);
      must(
        await s
          .from("store_settings")
          .update({
            currency,
            standard_fee: fee("standard_fee"),
            express_fee: fee("express_fee"),
            free_over: fee("free_over"),
          })
          .eq("id", true),
      );
    } else throw Error("Unknown admin action");
    revalidatePath("/admin");
    return { success: "Changes saved." };
  } catch (e) {
    return { error: validationMessage(e) };
  }
}
