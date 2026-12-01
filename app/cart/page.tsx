import { Bag } from "@/components/checkout";
import { settings } from "@/lib/catalog";
import { identity } from "@/lib/db";
export default async function Cart() {
  return <Bag cfg={await settings()} signed={!!(await identity())} />;
}
