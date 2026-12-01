import { redirect, notFound } from "next/navigation";
import { identity, service } from "./db";
export async function adminPageDb() {
  const u = await identity();
  if (!u) redirect("/auth?next=/admin");
  if (!u.admin) notFound();
  return service();
}
