import "server-only";
import { identity, service } from "./db";
export async function adminDb() {
  const u = await identity();
  if (!u?.admin) throw Error("Administrator access required.");
  return service();
}
