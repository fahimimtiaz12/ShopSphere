import { redirect } from "next/navigation";
import { identity, db, must } from "@/lib/db";
import { settings } from "@/lib/catalog";
import { Checkout } from "@/components/checkout";
import type { Address } from "@/lib/types";
export default async function CheckoutPage() {
  const u = await identity();
  if (!u) redirect("/auth?next=/checkout");
  const a = must(
    await (await db()).from("addresses").select("*").eq("user_id", u.id),
  );
  return (
    <Checkout
      cfg={await settings()}
      user={u}
      addresses={a as (Address & { id: string })[]}
    />
  );
}
