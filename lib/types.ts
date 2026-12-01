export type Variant = { id: string; label: string; stock: number };
export type Product = {
  id: string;
  slug: string;
  name: string;
  category_id: string;
  category: string;
  description: string;
  price: number;
  compare_price: number | null;
  featured: boolean;
  created_at: string;
  images: string[];
  variants: Variant[];
  rating: number | null;
  review_count: number;
  sold: number;
};
export type Settings = {
  currency: string;
  standard_fee: number;
  express_fee: number;
  free_over: number;
};
export type Address = {
  name: string;
  line1: string;
  line2: string;
  city: string;
  region: string;
  postal: string;
  country: string;
};
export type Quote = {
  unit_prices: Record<string, number>;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  currency: string;
};
export type CartItem = {
  id: string;
  quantity: number;
  slug: string;
  name: string;
  label: string;
  image: string;
  price: number;
  stock: number;
};
export const money = (cents: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: cents % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(cents / 100);
export const defaultSettings: Settings = {
  currency: "USD",
  standard_fee: 595,
  express_fee: 1295,
  free_over: 10000,
};
export const blankAddress: Address = {
  name: "",
  line1: "",
  line2: "",
  city: "",
  region: "",
  postal: "",
  country: "US",
};
