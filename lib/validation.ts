import { z } from "zod";
const clean = (n: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(n)
    .regex(/^[^\u0000-\u001f\u007f]*$/);
export const addressSchema = z.object({
  name: clean(120),
  line1: clean(160),
  line2: z.string().trim().max(160),
  city: clean(100),
  region: z.string().trim().max(100),
  postal: clean(20),
  country: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/, "Use a two-letter country code"),
});
export const cartSchema = z
  .array(z.object({ id: z.uuid(), quantity: z.number().int().min(1).max(20) }))
  .min(1)
  .max(40)
  .refine(
    (a) => new Set(a.map((v) => v.id)).size === a.length,
    "Duplicate cart items",
  );
export const basket = z.object({
  lines: cartSchema,
  method: z.enum(["standard", "express"]),
  promo: z
    .string()
    .trim()
    .max(32)
    .toUpperCase()
    .regex(/^[A-Z0-9_-]*$/),
});
export const checkout = basket.extend({
  address: addressSchema,
  key: z.uuid(),
  expected: z.object({
    unit_prices: z.record(z.uuid(), z.number().int().positive()),
    subtotal: z.number().int(),
    discount: z.number().int(),
    shipping: z.number().int(),
    total: z.number().int(),
    currency: z.string().length(3),
  }),
});
export function validationMessage(e: unknown) {
  if (e instanceof z.ZodError)
    return e.issues
      .map((i) => (i.path.join(".") || "Input") + " — " + i.message)
      .join(". ");
  return e instanceof Error
    ? e.message
    : "Something went wrong. Please try again.";
}
