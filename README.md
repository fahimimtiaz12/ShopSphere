# ShopSphere

A Next.js and TypeScript store with a Supabase PostgreSQL database, email authentication, product-image storage, server-priced orders, and Stripe-hosted test checkout.

## Run the project

Use Node.js 24 and run these commands in the folder containing `package.json`.

```sh
npm ci
npm test
npm run dev
```

Open [the local storefront](http://localhost:3000). With empty environment settings, the store uses the bundled 12-product sample catalogue for browsing and bag estimates. Connecting Supabase enables accounts, the database catalogue, addresses, orders, and administration. Connecting Stripe enables test card checkout. [Complete setup and deployment instructions](DEPLOYMENT.md).

## Store and administration

| Route | Purpose |
| --- | --- |
| `/` | Collections, categories, featured items, new arrivals, best sellers and sale offers |
| `/shop` | Name search, category and price filters, sorting and pagination |
| `/product/[slug]` | Image gallery, options, availability, quantities and related products |
| `/cart` | Persistent bag, quantity controls, coupon and shipping estimate |
| `/checkout` | Authenticated shipping details, saved addresses, total review and Stripe handoff |
| `/auth` | Email registration, sign-in and password recovery |
| `/account` | Profile, address book and purchase history |
| `/account/orders/[id]` | Order lines, verified payment status, tracking reference and fulfillment status |
| `/admin` | Sales by currency, monthly revenue, products, stock, categories, customers, orders, coupons and store settings |
| `/api/webhook` | Stripe-signed checkout notifications |
| `/api/reconcile` | Authenticated recovery of stale payment reservations |

The bag persists per account on the current browser. Signing in merges that browser’s guest bag. The quoted total and line prices come from the server. Order rows snapshot the customer’s address, product options, quantities, currency, prices, discount, and shipping. Product deletion archives the listing and preserves existing purchases.

## Code map

- `app/` contains pages, server actions and HTTP handlers.
- `components/` contains storefront forms, the cart, checkout and product editor.
- `lib/` contains database clients, verified identity checks, validation, catalogue queries, payment processing and image decoding.
- `supabase/migrations/` contains relational schema, grants, RLS, pricing, inventory reservation, payment transitions and reporting.
- `supabase/seed.sql` and `data/sample.json` contain corresponding sample catalogue data. Seed ratings illustrate the interface. Best-seller rankings use quantities from confirmed orders.
- `public/images/` contains bundled product photography and source credits.
- `tests/` contains database, image, connected-service and route acceptance checks. [QA results and scope](QA.md).

The sample store begins in USD with a $5.95 standard fee, $12.95 express fee and free standard shipping from $100 after discounts. The seeded coupon `WELCOME10` gives 10% off merchandise. An administrator can change these values. The six configured currencies use two minor decimal units. The store uses the entered selling prices with no separate tax line or automatic currency conversion.
