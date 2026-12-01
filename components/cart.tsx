"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { CartItem, Product, Variant } from "@/lib/types";
import { Check, X } from "lucide-react";
type Store = {
  items: CartItem[];
  ready: boolean;
  add: (p: Product, v: Variant, n: number) => void;
  change: (id: string, n: number) => void;
  clearPaid: (id: string, lines: { id: string; quantity: number }[]) => void;
  note: (s: string) => void;
};
const Context = createContext<Store | null>(null);
export const useCart = () => useContext(Context)!;
export function CartProvider({
  user,
  children,
}: {
  user: string;
  children: ReactNode;
}) {
  const [items, set] = useState<CartItem[]>([]),
    [ready, loaded] = useState(false),
    [message, note] = useState("");
  const key = "shopsphere.cart." + user;
  useEffect(() => {
    try {
      let raw = localStorage.getItem(key);
      if (user !== "guest" && localStorage.getItem("shopsphere.cart.guest")) {
        const guest: CartItem[] = JSON.parse(
          localStorage.getItem("shopsphere.cart.guest")!,
        );
        const merged: CartItem[] = JSON.parse(raw || "[]");
        for (const g of guest) {
          const old = merged.find((x) => x.id === g.id);
          if (old) old.quantity = Math.min(20, old.quantity + g.quantity);
          else merged.push(g);
        }
        raw = JSON.stringify(merged);
        localStorage.setItem(key, raw);
        localStorage.removeItem("shopsphere.cart.guest");
      }
      const a = JSON.parse(raw || "[]");
      set(
        Array.isArray(a)
          ? a.filter(
              (x) =>
                x &&
                typeof x.id === "string" &&
                Number.isInteger(x.quantity) &&
                x.quantity > 0,
            )
          : [],
      );
    } catch {
      set([]);
    }
    loaded(true);
  }, [key, user]);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(key, JSON.stringify(items));
      } catch {}
  }, [items, key, ready]);
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => note(""), 3500);
    return () => clearTimeout(t);
  }, [message]);
  function add(p: Product, v: Variant, n: number) {
    const old = items.find((x) => x.id === v.id);
    if (!ready || n + (old?.quantity || 0) > Math.min(v.stock, 20)) {
      note("You have reached the available quantity.");
      return;
    }
    const item = {
      id: v.id,
      quantity: n,
      slug: p.slug,
      name: p.name,
      label: v.label,
      image: p.images[0],
      price: p.price,
      stock: v.stock,
    };
    set((a) =>
      old
        ? a.map((x) =>
            x.id === v.id ? { ...item, quantity: x.quantity + n } : x,
          )
        : [...a, item],
    );
    note(p.name + " added to your bag.");
  }
  function clearPaid(id: string, lines: { id: string; quantity: number }[]) {
    try {
      const mark = "shopsphere.cleared." + id;
      if (localStorage.getItem(mark)) return;
      const pending = JSON.parse(
        localStorage.getItem("shopsphere.checkout." + user) || "null",
      );
      if (!pending || pending.key !== id) return;
      set((a) =>
        a
          .map((x) => ({
            ...x,
            quantity:
              x.quantity - (lines.find((l) => l.id === x.id)?.quantity || 0),
          }))
          .filter((x) => x.quantity > 0),
      );
      localStorage.setItem(mark, "1");
      localStorage.removeItem("shopsphere.checkout." + user);
    } catch {}
  }
  return (
    <Context.Provider
      value={{
        items,
        ready,
        add,
        change: (id, n) =>
          set((a) =>
            n <= 0
              ? a.filter((x) => x.id !== id)
              : a.map((x) =>
                  x.id === id ? { ...x, quantity: Math.min(20, n) } : x,
                ),
          ),
        clearPaid,
        note,
      }}
    >
      {children}
      {message && (
        <div role="status" className="toast">
          <Check size={17} />
          {message}
          <button aria-label="Dismiss notification" onClick={() => note("")}>
            <X size={16} />
          </button>
        </div>
      )}
    </Context.Provider>
  );
}
