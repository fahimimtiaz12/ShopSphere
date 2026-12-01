import type { Metadata } from "next";
import Link from "next/link";
import { Header, Brand } from "@/components/header";
import { CartProvider } from "@/components/cart";
import { identity } from "@/lib/db";
import { settings } from "@/lib/catalog";
import { money } from "@/lib/types";
import "@fontsource-variable/inter/wght.css";
import "@fontsource/baskervville/latin-400.css";
import "@fontsource/baskervville/latin-400-italic.css";
import "./globals.css";
export const metadata: Metadata = {
  title: {
    default: "ShopSphere | The Everyday Edit",
    template: "%s | ShopSphere",
  },
  description:
    "Shop considered essentials for home, wardrobe and everyday life.",
};
export const dynamic = "force-dynamic";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [u, cfg] = await Promise.all([identity(), settings()]);
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <CartProvider key={u?.id || "guest"} user={u?.id || "guest"}>
          <Header signed={!!u} shipping={money(cfg.free_over, cfg.currency)} />
          <main id="main">{children}</main>
          <footer>
            <div className="wrap footer-inner">
              <Brand />
              <nav aria-label="Footer">
                <Link href="/shop">All products</Link>
                <Link href="/account">My account</Link>
                <Link href="/account#orders">Track an order</Link>
                <Link href="/cart">Shopping bag</Link>
              </nav>
              <small>© {new Date().getFullYear()} ShopSphere</small>
            </div>
          </footer>
        </CartProvider>
      </body>
    </html>
  );
}
