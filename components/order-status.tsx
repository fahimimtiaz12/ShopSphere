"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "./cart";
export function OrderStatus({
  state,
  requestId,
  lines,
}: {
  state: string;
  requestId: string;
  lines: { id: string; quantity: number }[];
}) {
  const cart = useCart(),
    router = useRouter();
  useEffect(() => {
    if (state === "pending") {
      const timer = setInterval(() => router.refresh(), 10000);
      return () => clearInterval(timer);
    }
    if (cart.ready && ["paid", "shipped", "delivered"].includes(state))
      cart.clearPaid(requestId, lines);
  }, [state, cart, router, requestId, lines]);
  return null;
}
