import { identity } from "@/lib/db";
import { notFound, redirect } from "next/navigation";
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const u = await identity();
  if (!u) redirect("/auth?next=/admin");
  if (!u.admin) notFound();
  return children;
}
