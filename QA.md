# ShopSphere verification

## Results

| Check | Result |
| --- | --- |
| TypeScript and optimized Next.js production build | Passed |
| Automated database, image and Stripe-request regression tests | 19 passed |
| Connected PostgreSQL, Supabase Auth, PostgREST and Supabase Storage checks | Passed |
| Unauthenticated, customer and administrator Next.js routes | Passed |
| Browser shopping flow and responsive homepage | Passed |
| Transaction through a merchant’s hosted Stripe sandbox | Requires the merchant’s test account |
| Deployment to a customer-owned Vercel/Supabase project | Source and guide delivered for deployment |

## What was exercised

**Catalogue and cart.** The browser loaded the database-backed catalogue, paged through 12 products, filtered to apparel, selected the XL shirt and changed gallery views. The selected option appeared in the bag with the server-priced total. Browser checks also covered adding, increasing, removing, applying a coupon, reloading a saved bag and the empty state. A $32 item with 10% off and $5.95 shipping totaled $34.75.

**Responsive layout.** The homepage was rendered at 390, 768 and 1280 CSS pixels. Content fit the viewport at each width. The narrow layout showed a single-column hero and mobile navigation. Tablet and desktop used a split hero.

**Identity and privacy.** A disposable installation of the real Supabase Auth service sent signup and recovery mail to a local test inbox. The test verified the tokens, signed in, changed a password, and checked that the old password failed. Two customers exercised profile and address ownership, private order visibility and role protection. Actual Supabase SSR cookies were used for Next.js route checks. Guests were redirected from checkout and administration, a customer could access their account, and an administrator could open seven dashboard tabs plus the product editor.

**Ordering and administration.** All five migrations and the seed ran against PostgreSQL. Two customers raced for a single available unit through separate API requests. Exactly one reservation succeeded. Retrying that reservation returned the same order. Other checks covered invalid stock, stale prices, expired coupons, private customer notes, stale inventory edits, fulfillment tracking, archiving and preserved order history.

**Payments.** The real Stripe SDK serialized the Checkout request against a test transport. Assertions covered the database amount, currency, order metadata, expiration, card-only mode, existing-session reuse and idempotency key. The compiled Next.js webhook processed signed local event fixtures. An invalid signature returned 400. A signed amount mismatch left the order pending. Repeated valid delivery settled once. Database expiration tests confirmed that reserved stock was restored once.

**Images.** The upload pipeline decoded and resized a JPEG, emitted WebP, and rejected oversized, disguised SVG and invalid files. Against the real Supabase Storage API, a customer write failed, the server upload succeeded, the public object matched the encoded bytes and the gallery URL was persisted.

## Reproduce

Run the standalone regression suite and build from a fresh checkout.

```sh
npm ci
npm test
npm run build
npm run typecheck
```

For connected tests, start a **disposable local Supabase instance** using the deployment guide. The suites create throwaway accounts, products and orders. They reject external Supabase URLs. Set the local API URL, both Supabase keys, and the app origin in `.env.local`. Use the local Mailpit URL printed by Supabase as `TEST_MAILPIT_URL` if it differs from `http://127.0.0.1:54324`.

The connected webhook suite requires a local-only `STRIPE_SECRET_KEY` beginning with `sk_test_` and a nonempty `STRIPE_WEBHOOK_SECRET`. You may use `sk_test_local_fixture_only` and a fresh random local signing value for this suite. It generates its own signed events and makes no external Stripe transaction. Use Stripe-issued credentials for the hosted checkout acceptance steps.

```sh
npm run build
npm run test:connected
```

Start the app in one terminal. Run the route checks in a second terminal using the same environment. If the app uses a port other than 3000, set `TEST_APP_URL` in `.env.local`.

```sh
npm run dev
```

```sh
npm run test:routes
```

The deployment guide includes the remaining merchant-account acceptance test, covering a hosted Stripe card payment, webhook delivery and the customer’s subsequent tracking update.
