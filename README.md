
<div align="center">

<img src="https://readme-typing-svg.demolab.com?font=Space+Grotesk&weight=700&size=42&duration=2600&pause=900&color=5B8DEF&center=true&vCenter=true&width=760&height=75&lines=Welcome+to+ShopSphere;A+modern+full-stack+storefront;Built+with+Next.js%2C+Supabase+%26+Stripe" alt="Animated ShopSphere title" />

<p><strong>A thoughtfully engineered e-commerce experience — from product discovery to verified checkout.</strong></p>

<p>
  <img src="https://img.shields.io/badge/Next.js-16.4.6-000000?logo=next.js&logoColor=white" />
  <img src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white" />
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?logo=supabase" />
  <img src="https://img.shields.io/badge/Stripe-Test_Mode-635BFF?logo=stripe" />
  <img src="https://img.shields.io/badge/Node.js-24-339933?logo=node.js" />
  <img src="https://img.shields.io/badge/QA-19_tests_passed-2ea44f" />
</p>

<p>
  <a href="#-get-started">Get started</a> ·
  <a href="#-supabase-setup">Supabase setup</a> ·
  <a href="#-stripe-test-payments">Stripe setup</a> ·
  <a href="#-deployment">Deployment</a> ·
  <a href="QA.md">QA report</a>
</p>

</div>

---

## ✨ What is ShopSphere?

ShopSphere is a full-stack online store built with **Next.js App Router, TypeScript, Supabase and Stripe Checkout**. It includes a responsive storefront, searchable catalogue, product variants, persistent shopping bag, server-priced orders, customer accounts, an administration workspace, product image uploads and payment lifecycle handling.

The project is designed to be understandable and reproducible: the database structure is versioned in SQL migrations, the environment template documents required configuration, and the test suite covers important pricing, inventory, authorization and payment behaviors.

<div align="center">
  <img src="public/images/homepage screenshot.png" alt="ShopSphere storefront hero preview" width="100%" />
  <sub>Storefront preview from the bundled project artwork.</sub>
</div>

## 🧭 Table of contents

- [✨ What is ShopSphere?](#-what-is-shopsphere)
- [🛍️ Features](#️-features)
- [🧱 Architecture](#-architecture)
- [🧰 Technology stack](#-technology-stack)
- [🚀 Get started](#-get-started)
- [🔐 Environment variables](#-environment-variables)
- [☁️ Supabase setup](#️-supabase-setup)
- [💳 Stripe test payments](#-stripe-test-payments)
- [▶️ Run the application](#️-run-the-application)
- [🧪 Testing and verification](#-testing-and-verification)
- [🌍 Deployment](#-deployment)
- [🗂️ Project structure](#️-project-structure)
- [🛠️ Troubleshooting](#-troubleshooting)
- [🔒 Security notes](#-security-notes)
- [📚 Useful documentation](#-useful-documentation)

## 🛍️ Features

### Storefront

- Responsive home page with collections, categories, featured products, new arrivals, best sellers and sale offers.
- Product catalogue with name search, category and price filters, sorting and pagination.
- Product details with image gallery, variant selection, stock availability, quantity controls and related products.
- Shopping bag with quantity updates, item removal, coupon entry, shipping estimates and persisted state.
- A bundled 12-product sample catalogue for browsing when Supabase is not configured.

### Accounts and customer experience

- Email/password registration, sign-in, sign-out and password recovery through Supabase Auth.
- Customer profile and saved address book.
- Customer-only order history and order detail pages.
- Order details preserve the purchased product name, selected variant, quantity, unit price, currency, address, discount and shipping at the time of purchase.
- A guest shopping bag is merged into the signed-in customer's bag.

### Checkout and order integrity

- Checkout requires an authenticated customer.
- The server and database calculate prices; browser-provided totals are not trusted.
- Inventory is reserved transactionally when an order is created.
- Repeated checkout requests with the same request key return the existing order instead of reserving stock again.
- Stripe Checkout is configured for **test mode and card payments**.
- Signed Stripe webhooks settle successful or expired sessions.
- Expired reservations restore inventory through the database payment transition.

### Administration

- Sales overview and monthly revenue grouped by currency.
- Product, category, variant and inventory management.
- Product image upload and gallery management.
- Customer and order administration, fulfillment status and tracking reference.
- Coupon management and store settings for currency and shipping fees.
- Product removal archives a listing so existing order history remains intact.

## 🧱 Architecture

```mermaid
flowchart TD
    CUSTOMER[Customer browser] --> NEXT[Next.js 16 storefront]
    ADMIN[Administrator browser] --> NEXT
    NEXT --> SSR[Server Components / Server Actions / Route Handlers]
    SSR --> AUTH[Supabase Auth]
    SSR --> DB[(Supabase PostgreSQL)]
    SSR --> STORAGE[Supabase Storage]
    SSR --> STRIPE[Stripe Checkout - Test Mode]
    STRIPE --> WEBHOOK[Signed Stripe webhook]
    WEBHOOK --> SSR
    DB --> RLS[PostgreSQL grants and Row Level Security]
    RLS --> SSR
```

**Request lifecycle:** the browser interacts with Next.js; server-side code validates the request and current identity; Supabase enforces database permissions and row-level policies; checkout functions calculate totals and reserve stock in PostgreSQL; Stripe hosts the payment page; and a signed webhook is the source of truth for payment settlement.

## 🧰 Technology stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 16.4.6 (App Router, Webpack) |
| UI | React 19, Tailwind CSS 3.4, Lucide React |
| Language | TypeScript 5.9 |
| Backend/data access | Next.js Server Actions and Route Handlers, Supabase JS |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth with `@supabase/ssr` cookie sessions |
| Authorization | PostgreSQL grants, Row Level Security and server-side role checks |
| File storage | Supabase Storage (`product-images` bucket) |
| Payments | Stripe Checkout and signed webhooks (test mode) |
| Validation | Zod |
| Image processing | Sharp |
| Regression tests | Node.js test runner and PGlite |
| Deployment target | Vercel + Supabase |

## 🚀 Get started

### 1. Prerequisites

Install these before starting:

| Requirement | Version / notes |
| --- | --- |
| Node.js | **24.x** (required by `package.json`) |
| npm | Included with Node.js; use the version installed with Node 24 |
| Git | Required to clone the repository |
| Supabase account | Required for real authentication, database-backed catalogue, accounts, orders and administration |
| Stripe account | Optional for local browsing; required for hosted test checkout |
| Docker Desktop | Optional for the local Supabase stack; not needed when using a hosted Supabase project |
| Supabase CLI | Needed only for the CLI migration/local Supabase workflow described below; `npx` can invoke it |

> **Node version matters.** This repository declares `"node": "24.x"`. Use Node.js 24 for the documented setup and test commands.

### 2. Clone the repository

```bash
git clone https://github.com/fahimimtiaz12/ShopSphere.git
cd ShopSphere
```

If you downloaded the source as a ZIP instead, extract it and open a terminal in the folder that contains `package.json` and `package-lock.json`.

### 3. Install dependencies

```bash
npm ci
```

`npm ci` installs the exact dependency versions from `package-lock.json`. Prefer it over `npm install` when setting up a clean checkout or CI environment.

### 4. Create your private environment file

Copy the tracked example file to a private local file:

**Windows PowerShell**

```powershell
Copy-Item .env.example .env.local
```

**Windows Command Prompt**

```cmd
copy .env.example .env.local
```

**macOS / Linux**

```bash
cp .env.example .env.local
```

Open `.env.local` in your editor. The next sections explain where each value comes from and what to paste into it.

> **Do not fill real credentials into `.env.example`.** Keep `.env.example` as a safe template for other developers. Put your actual local credentials in `.env.local`. The `.gitignore` excludes `.env.local` and other `.env*` files while allowing `.env.example` to be committed.

## 🔐 Environment variables

The project currently reads these exact variable names. Keep the names unchanged unless you also update the application code.

| Variable | Required for | Where to get it | Secret? |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase features | Supabase project URL / Connect dialog | No |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser-safe Supabase client and SSR | Supabase publishable key (or legacy anon key) | No; public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Trusted server-side database and Storage operations | Supabase secret key (or legacy service-role key) | **Yes — server only** |
| `STRIPE_SECRET_KEY` | Creating and retrieving Checkout sessions | Stripe test-mode secret API key | **Yes — server only** |
| `STRIPE_WEBHOOK_SECRET` | Verifying Stripe webhook signatures | Stripe CLI listener or the configured webhook endpoint | **Yes — server only** |
| `SITE_URL` | Checkout return URLs and app origin | Your app URL | No |
| `CRON_SECRET` | Protecting `/api/reconcile` | Generate your own random value | **Yes — server only** |

### Example `.env.local`

Replace every placeholder with a value from your own Supabase/Stripe project. This is an example of the **private `.env.local` file**, not a replacement for the tracked `.env.example` template.

```dotenv
# Supabase project URL - example format only
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co

# Public/publishable API key. The variable name is retained for this codebase.
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_REPLACE_WITH_YOUR_KEY

# Server-only elevated key. Never add NEXT_PUBLIC_ to this variable.
SUPABASE_SERVICE_ROLE_KEY=sb_secret_REPLACE_WITH_YOUR_KEY

# Stripe TEST MODE key, not a live secret key
STRIPE_SECRET_KEY=sk_test_REPLACE_WITH_YOUR_TEST_KEY

# Signing secret from Stripe CLI or your test webhook endpoint
STRIPE_WEBHOOK_SECRET=whsec_REPLACE_WITH_YOUR_WEBHOOK_SECRET

# Local Next.js origin
SITE_URL=http://localhost:3000

# Generate a unique random value; do not reuse a Stripe or Supabase key
CRON_SECRET=REPLACE_WITH_A_LONG_RANDOM_VALUE
```

**Supabase key naming note:** the application's existing variable names are `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`. Current Supabase projects may provide the newer `sb_publishable_...` and `sb_secret_...` values; place those values in the corresponding existing variables above. Legacy `anon` and `service_role` keys are also supported by the current code. Never place the secret/service-role value in a `NEXT_PUBLIC_` variable or expose it in browser code.

Generate `CRON_SECRET` in PowerShell, Command Prompt, macOS or Linux with Node.js:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Copy the output into `CRON_SECRET` in `.env.local`.

After editing `.env.local`, save it and **restart the Next.js development server**. Next.js reads environment values when the process starts/builds.

## ☁️ Supabase setup

Supabase provides the PostgreSQL database, authentication, Row Level Security and product image storage. You can connect ShopSphere to a hosted Supabase project (simplest for first setup) or run a disposable local Supabase stack for development and connected tests.

### Option A — Hosted Supabase project

#### 1. Create a project

1. Open [Supabase](https://supabase.com/) and sign in.
2. Select **New project**.
3. Choose an organization, enter a project name such as `shopsphere`, and create a strong database password.
4. Select a region close to your expected users.
5. Wait for the project to finish provisioning.
6. Store the database password in your password manager. It is not the same as your API key.

#### 2. Retrieve the project URL and API keys

1. Open the new project in the Supabase Dashboard.
2. Open the project's **Connect** dialog to find the project URL and public/publishable key, or open **Project Settings → API Keys** to view the available keys.
3. Copy the **Project URL** into `NEXT_PUBLIC_SUPABASE_URL`.
4. Copy the **Publishable key** (commonly starts with `sb_publishable_`) into `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
5. In the API Keys settings, reveal/copy the **Secret key** (commonly starts with `sb_secret_`) into `SUPABASE_SERVICE_ROLE_KEY`.
6. If the project only shows the legacy keys, use the `anon` key for `NEXT_PUBLIC_SUPABASE_ANON_KEY` and the `service_role` key for `SUPABASE_SERVICE_ROLE_KEY`.

The environment variable names are kept for compatibility with this repository's code. The values may be the newer publishable/secret keys or the legacy anon/service-role keys. **The secret key bypasses Row Level Security: only the server may use it.**

#### 3. Apply the database migrations

The schema must exist before database-backed catalogue, accounts, checkout and admin features can work. The repository contains five migration files. Apply them **in ascending filename order**:

1. [`202612010001_store.sql`](supabase/migrations/202612010001_store.sql) — store settings, profiles, catalogue, variants, addresses, coupons, orders, payments, reviews, grants, RLS policies and the `product-images` Storage bucket.
2. [`202612010002_checkout.sql`](supabase/migrations/202612010002_checkout.sql) — server-side pricing, inventory reservation and payment state transitions.
3. [`202612010003_admin.sql`](supabase/migrations/202612010003_admin.sql) — trusted product create/update routine.
4. [`202612010004_catalog.sql`](supabase/migrations/202612010004_catalog.sql) — public catalogue view.
5. [`202612010005_reporting.sql`](supabase/migrations/202612010005_reporting.sql) — sales reporting views.

**Dashboard SQL Editor method:**

1. In Supabase, open **SQL Editor** and create a new query.
2. In your local ShopSphere folder, open `supabase/migrations/202612010001_store.sql`.
3. Copy the entire file into the SQL Editor and run it.
4. Repeat for migration `002`, then `003`, `004` and `005`, in that exact order.
5. Check that each query completes successfully before running the next one.

Use a fresh project for this process. Do not run the same migrations twice on an already-migrated database.

#### 4. Add the sample catalogue

After all five migrations complete:

1. Open `supabase/seed.sql` in your local editor.
2. Copy the complete contents.
3. Open a new query in Supabase **SQL Editor**.
4. Paste and run the seed script **once**.

The seed provides 12 sample products, categories, product variants, image records, sample ratings and the `WELCOME10` coupon. Product photos are bundled under `public/images/`; the first migration creates the public `product-images` Storage bucket for administrator-uploaded images.

> Run the seed only once on a fresh database unless you have reviewed its SQL and intentionally want to reapply it.

#### 5. Configure Supabase Authentication

1. In the Supabase Dashboard, open **Authentication → URL Configuration** (the exact menu grouping may vary as the dashboard evolves).
2. Set **Site URL** to `http://localhost:3000` for local development.
3. Add these exact **Redirect URLs**:

   ```text
   http://localhost:3000/auth/callback
   http://localhost:3000/auth/callback?recovery=1
   ```

4. Open **Authentication → Providers → Email** and ensure email/password authentication is enabled.
5. Keep email confirmation enabled if you want users to verify their email before signing in.
6. For a hosted project, configure reliable SMTP/email delivery before relying on real customer registration and password recovery. The local Supabase stack uses its local email viewer (Mailpit) for development.

The callback URLs must match the app origin exactly. When deploying, add the production HTTPS equivalents too, for example:

```text
https://YOUR_DOMAIN/auth/callback
https://YOUR_DOMAIN/auth/callback?recovery=1
```

#### 6. Configure Supabase email templates

The deployment guide uses token-hash links that point back to the ShopSphere callback route. In the Supabase Dashboard, open **Authentication → Email Templates** and update the confirmation and password recovery templates if you use the token-hash flow.

**Confirm signup template link:**

```html
<a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&amp;type=email">Confirm your email</a>
```

**Password recovery template link:**

```html
<a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&amp;type=recovery">Reset password</a>
```

Save the templates. Test both registration confirmation and password recovery before inviting customers.

#### 7. Create the first administrator

Register a normal account from ShopSphere first:

1. Start the app using `npm run dev`.
2. Open `http://localhost:3000/auth?mode=signup`.
3. Register with the email address that should own the store.
4. Confirm the email if email confirmation is enabled, then sign in.
5. In Supabase Dashboard, open **Authentication → Users** and find the account you just created.
6. Copy that user's UUID (not another user's ID).
7. Open **SQL Editor** and run the following statement, replacing the placeholder with the verified UUID:

   ```sql
   update public.profiles
   set role = 'admin'
   where id = 'REPLACE_WITH_VERIFIED_OWNER_UUID'::uuid
   returning id, email, role;
   ```

8. Verify that the returned email is your owner account and the role is `admin`.
9. Sign out and sign back in, then open `http://localhost:3000/admin`.

New accounts receive the `customer` role by default. Do not allow users to choose their own admin role from the public registration form.

#### 8. Add Supabase values to `.env.local`

Your `.env.local` should now contain:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_OR_LEGACY_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SECRET_OR_LEGACY_SERVICE_ROLE_KEY
SITE_URL=http://localhost:3000
```

Keep the Stripe values empty until you configure Stripe. Save the file and restart the app.

### Option B — Local Supabase with Docker

Use this route when you want a disposable local database and local email inbox. It requires Docker Desktop to be installed and running, plus the Supabase CLI.

From the ShopSphere project root:

```bash
npx supabase start
npx supabase status
```

The checked-in `supabase/config.toml` configures the local API at `http://127.0.0.1:54321`, PostgreSQL on port `54322`, email confirmation and the seed file. On first initialization, the local stack applies the configured migrations and seed.

Read the CLI status output and copy its local **API URL**, **publishable/anon key** and **secret/service-role key** into `.env.local` using the same environment variable names described above. The local email viewer is normally available at `http://127.0.0.1:54324` (Mailpit). If your CLI prints a different URL, use the printed value.

To reset the disposable local database and reapply migrations and seed data:

```bash
npx supabase db reset --local
```

**Warning:** resetting removes local database contents. Use this only for a disposable development database, never against production data.

### Option C — Supabase CLI linked to a hosted project

You can apply the repository migrations through the Supabase CLI instead of manually pasting SQL into the Dashboard:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

The project reference is the identifier in your Supabase project URL (`https://YOUR_PROJECT_REF.supabase.co`). The CLI may ask for the database password created when you provisioned the project. The seed is separate; run `supabase/seed.sql` once using SQL Editor if you want the sample catalogue.

> **Choose one migration workflow for a given database.** Use either the Dashboard SQL Editor route (manual execution) or the CLI migration route. Do not blindly run both against the same database; migration history must be consistent.

## 💳 Stripe test payments

Stripe is optional for browsing the sample store. It is required for the hosted card checkout flow. **This application intentionally accepts test-mode Stripe keys and rejects live-mode Checkout sessions. Do not use live payment credentials.**

### 1. Create or open a Stripe test environment

1. Create/sign in to a [Stripe account](https://dashboard.stripe.com/).
2. Switch to **Test mode** in the Stripe Dashboard.
3. Open **Developers → API keys**.
4. Reveal the test secret key. It begins with `sk_test_`.
5. Put it in `.env.local` as `STRIPE_SECRET_KEY`.

Example format only:

```dotenv
STRIPE_SECRET_KEY=sk_test_REPLACE_WITH_YOUR_TEST_KEY
```

Do not use an `sk_live_` key. The application checks for the `sk_test_` prefix and does not settle live-mode sessions.

### 2. Install and authenticate the Stripe CLI

Install the [Stripe CLI](https://docs.stripe.com/stripe-cli) for your operating system, then open a terminal and authenticate it to your Stripe test account:

```bash
stripe login
```

### 3. Forward Stripe events to your local app

Keep your Next.js development server running in one terminal. In a **second terminal**, run:

```bash
stripe listen --events checkout.session.completed,checkout.session.expired --forward-to localhost:3000/api/webhook
```

The CLI prints a webhook signing secret beginning with `whsec_`. Copy that value into `.env.local`:

```dotenv
STRIPE_WEBHOOK_SECRET=whsec_REPLACE_WITH_THE_LISTENER_SECRET
```

The listener signing secret is different from your Stripe API secret key. It is also different for each listener or endpoint. Restart Next.js after saving the environment file.

### 4. Make a test purchase

1. Open the local storefront.
2. Add an in-stock product and choose its variant.
3. Open the bag and apply `WELCOME10` if you want to test the seeded coupon.
4. Sign in or create a customer account.
5. Complete the shipping details and review the server-calculated order total.
6. Continue to the Stripe-hosted test checkout page.
7. Use Stripe's standard test card `4242 4242 4242 4242`, any future expiry date and any valid-format CVC.
8. Return to ShopSphere and open the order in the customer account.
9. Check that Stripe delivered the event and the order status changed to `paid`.
10. In `/admin`, open **Orders**, mark the order as shipped and enter a tracking reference. Verify the customer can see the update.

Use only Stripe's documented test card details in Test mode. Do not use real card information.

### 5. Configure Stripe for a deployed environment

After deploying to your own HTTPS domain, create a **test-mode webhook endpoint** in Stripe for:

```text
https://YOUR_DOMAIN/api/webhook
```

Subscribe to these events:

- `checkout.session.completed`
- `checkout.session.expired`

Copy that endpoint's signing secret (the `whsec_...` value) into the deployed environment's `STRIPE_WEBHOOK_SECRET`. Do not reuse the local Stripe CLI listener secret. Redeploy after changing environment variables.

## ▶️ Run the application

Once `.env.local` has been saved, open a terminal in the project root and run:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The actual scripts in `package.json` are:

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the Next.js development server |
| `npm run build` | Creates the optimized production build |
| `npm run start` | Serves the production build (run `npm run build` first) |
| `npm run typecheck` | Runs Next.js type generation and TypeScript checks |
| `npm test` | Runs the standalone automated regression suite |
| `npm run test:connected` | Runs connected Supabase and signed webhook tests against a disposable local stack |
| `npm run test:routes` | Exercises routes against a running local Next.js app and disposable local Supabase |

> There is no `dev:full` script in `package.json`. Use `npm run dev` to start the app. If the terminal says port 3000 is already in use, an existing Next.js process may already be running; open the URL printed by that process instead of launching a second copy.

### What works without credentials?

With empty Supabase environment settings, the bundled sample catalogue supports browsing and bag estimates. Supabase is needed for actual accounts, database-backed catalogue, addresses, orders, checkout and administration. Stripe test credentials and a webhook listener are needed for hosted test checkout.

## 🧪 Testing and verification

### Quick checks

Run these from the repository root:

```bash
npm ci
npm test
npm run build
npm run typecheck
```

The standalone regression suite covers database pricing and order functions using PGlite, inventory reservation and release, row-level security behavior, coupon validation, image processing and Stripe Checkout request construction. The current QA report records **19 automated regression tests passed**.

### Connected Supabase tests

The connected suite must use a **disposable local Supabase project**, not a production or shared hosted database. It creates throwaway users, products and orders and explicitly rejects external Supabase URLs.

1. Start local Supabase with `npx supabase start` and read the local values using `npx supabase status`.
2. Put the local URL, publishable/anon key and secret/service-role key in `.env.local`.
3. Confirm Docker Desktop and the local Supabase services are running.
4. The suite reads `TEST_MAILPIT_URL` if set; otherwise it checks `http://127.0.0.1:54324` for confirmation and recovery emails.
5. Build the app before the connected webhook test, because it loads the compiled Next.js webhook handler.

For this test suite only, the Stripe SDK generates signed local fixture requests and makes no external Stripe transaction. A local fixture value is sufficient:

```dotenv
STRIPE_SECRET_KEY=sk_test_local_fixture_only
STRIPE_WEBHOOK_SECRET=whsec_local_connected_test_replace_with_random_text
```

These are **test-fixture values only**. They are not Stripe-issued credentials and must never be used for hosted checkout. For the optional Mailpit override:

```dotenv
TEST_MAILPIT_URL=http://127.0.0.1:54324
```

Then run:

```bash
npm run build
npm run test:connected
```

### Next.js route acceptance tests

Keep the local Supabase stack running. Start ShopSphere in one terminal:

```bash
npm run dev
```

In a second terminal, run:

```bash
npm run test:routes
```

The route test defaults to `http://localhost:3000`. If your development server uses another port, add the matching local URL to `.env.local`:

```dotenv
TEST_APP_URL=http://localhost:3001
```

The route suite checks guest/customer/admin access boundaries, the account page, seven admin tabs, the product editor and catalogue filtering. It also requires the same disposable local Supabase environment.

### Verification summary

The checked-in [`QA.md`](QA.md) documents the test scope and results supplied with this project:

| Check | Recorded result |
| --- | --- |
| TypeScript and optimized Next.js production build | Passed |
| Automated database, image and Stripe-request regression tests | 19 passed |
| Connected PostgreSQL, Supabase Auth, PostgREST and Supabase Storage checks | Passed |
| Guest, customer and administrator Next.js route checks | Passed |
| Browser shopping flow and responsive homepage | Passed |
| Hosted Stripe sandbox transaction | Requires the operator's own Stripe test account |
| Deployment to an operator-owned Vercel/Supabase project | Deployment guide provided; deploy into your own accounts |

The hosted Stripe acceptance test and deployment to your own provider accounts are intentionally left for the operator to complete using their own credentials.

## 🌍 Deployment

The recommended hosting combination is **Vercel for Next.js** and **Supabase for database, Auth and Storage**.

### 1. Push the repository to your Git provider

Commit the source to a repository you control and import it into [Vercel](https://vercel.com/). Select the directory containing `package.json` as the project root.

### 2. Configure the Vercel build

- Framework preset: **Next.js**.
- Node.js version: **24.x**.
- Install command: `npm ci`.
- Build command: `npm run build`.
- Keep the default Next.js output configuration.

### 3. Add production environment variables

In Vercel, open **Project → Settings → Environment Variables** and add all required values from the environment-variable table. Use the production Supabase URL and server secret. Set:

```dotenv
SITE_URL=https://YOUR_DOMAIN
```

Set `CRON_SECRET` to a long random value generated for this deployment. Keep the production secret separate from local and preview environments. Add secrets to the environments that need them; do not commit them to Git.

### 4. Update Supabase Auth URLs

In Supabase **Authentication → URL Configuration**:

- Set the Site URL to your production HTTPS origin.
- Add `https://YOUR_DOMAIN/auth/callback`.
- Add `https://YOUR_DOMAIN/auth/callback?recovery=1`.
- Keep localhost URLs if you still develop locally.

### 5. Configure the Stripe production-domain test webhook

Create the test-mode endpoint at `https://YOUR_DOMAIN/api/webhook`, subscribe to `checkout.session.completed` and `checkout.session.expired`, and set its unique signing secret as `STRIPE_WEBHOOK_SECRET` in Vercel. Use a test-mode `sk_test_...` key. Redeploy after environment changes.

### 6. Verify the reconciliation job

The checked-in `vercel.json` schedules `/api/reconcile` daily at `03:00 UTC`. The endpoint requires the header `Authorization: Bearer <CRON_SECRET>`. Ensure the same `CRON_SECRET` exists in the Vercel environment used by the cron job. The handler checks up to 50 stale pending reservations per invocation and reconciles them with Stripe.

### 7. Run the deployed acceptance checklist

- Register a customer and verify confirmation email.
- Sign in and confirm account and address pages work.
- Verify guests cannot access checkout or administration.
- Promote the intended owner account to admin using the SQL procedure above.
- Create/edit a product and upload an image.
- Complete a Stripe test checkout and confirm the signed webhook settles the order.
- Update fulfillment and tracking from Admin → Orders.
- Confirm the customer sees the order status and tracking reference.

For the extended deployment workflow, see [`DEPLOYMENT.md`](DEPLOYMENT.md).

## 🗂️ Project structure

```text
ShopSphere/
├── app/                         # Next.js pages, server actions and API routes
│   ├── account/                 # Customer profile, orders and order detail
│   ├── admin/                   # Admin dashboard and product editor
│   ├── api/                     # Stripe webhook and reconciliation route
│   ├── auth/                    # Authentication and callback routes
│   ├── cart/                    # Shopping bag
│   ├── checkout/                # Checkout flow
│   ├── product/[slug]/          # Product detail
│   └── shop/                    # Catalogue and filters
├── components/                  # Storefront, forms, cart, checkout and admin UI
├── data/                        # Bundled sample catalogue
├── lib/                         # Supabase clients, validation, pricing and payment logic
├── public/images/               # Product photos and image credits
├── scripts/                     # Development server helper
├── supabase/
│   ├── migrations/              # Five ordered PostgreSQL migrations
│   ├── config.toml              # Local Supabase configuration
│   └── seed.sql                 # Sample products, variants and coupon
├── tests/                       # Regression, connected and route tests
├── .env.example                 # Safe environment-variable template
├── DEPLOYMENT.md                # Extended provider setup and deployment guide
├── QA.md                        # Verification notes and test results
├── package.json                 # Scripts and dependency versions
└── README.md                    # This guide
```

## 🛠️ Troubleshooting

<details>
<summary><strong>Supabase says the API key is missing or invalid</strong></summary>

- Confirm the URL is the project API URL, such as `https://YOUR_PROJECT_REF.supabase.co`.
- Confirm the public/publishable key is in `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Confirm the secret/service-role key is in `SUPABASE_SERVICE_ROLE_KEY`.
- Do not include quote marks around values unless they are actually part of the value.
- Restart `npm run dev` after changing `.env.local`.
- Make sure the project is active and the API keys were copied from the same Supabase project.

</details>

<details>
<summary><strong>Sign-up or password recovery returns a redirect URL error</strong></summary>

- Check Supabase Authentication → URL Configuration.
- Add the exact callback URLs, including the `?recovery=1` variant.
- Check `SITE_URL` matches the origin where the app is running.
- For deployed environments, use the exact HTTPS domain and add both callback paths.

</details>

<details>
<summary><strong>The store opens, but accounts, checkout or admin do not work</strong></summary>

- Browsing can use the bundled sample catalogue without Supabase.
- Database-backed features require both `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Trusted server operations also require `SUPABASE_SERVICE_ROLE_KEY`.
- Check that all five migrations ran successfully and that the seed was applied if you expect sample products in the database.
- A new account is a customer by default. Promote the intended owner with the admin SQL statement in the Supabase setup section.

</details>

<details>
<summary><strong>Stripe says payments are unavailable or the webhook signature is invalid</strong></summary>

- Use a Stripe test secret key beginning `sk_test_`.
- Use the `whsec_...` secret printed by the active Stripe CLI listener for local development.
- Keep the listener running and forward the two configured checkout events to `/api/webhook`.
- The Stripe CLI listener secret and a Dashboard webhook endpoint secret are different; use the secret for the endpoint that receives the event.
- Restart Next.js after changing Stripe environment values.
- Do not mark an order paid manually to work around a failed signature. Inspect Stripe event delivery and server logs first.

</details>

<details>
<summary><strong>Port 3000 is already in use</strong></summary>

A Next.js development server may already be running. Open the URL shown in the existing terminal. Avoid starting duplicate dev servers. If you intentionally need to stop the existing Windows process, inspect its PID and stop only the process you own, for example:

```powershell
Get-Process -Id YOUR_PID
Stop-Process -Id YOUR_PID
```

</details>

<details>
<summary><strong>Local Supabase does not start</strong></summary>

- Confirm Docker Desktop is installed, open and fully running.
- Run `npx supabase status` to inspect local services.
- Check whether ports 54321, 54322 and 54324 are already in use.
- Use `npx supabase db reset --local` only when you intentionally want to recreate a disposable local database and re-run migrations plus seed.

</details>

<details>
<summary><strong>The order remains pending after returning from Stripe</strong></summary>

The browser return URL does not settle payment. A valid signed `checkout.session.completed` webhook must reach `/api/webhook`. Check that the correct listener/endpoint is running, that its `whsec_...` value matches `STRIPE_WEBHOOK_SECRET`, and that the Stripe event delivery received HTTP 200. The reconciliation job can recover stale reservations, but it is not a substitute for checking webhook delivery.

</details>

## 🔒 Security notes

- Never commit `.env.local`, `.env.production`, real API keys, passwords, webhook secrets or database credentials.
- `NEXT_PUBLIC_` values are exposed to the browser. Only the Supabase publishable/anon key and project URL belong in those variables.
- `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` and `CRON_SECRET` must remain server-side.
- Supabase secret/service-role keys bypass Row Level Security. Do not expose them in client components, browser code or public logs.
- Use a separate Supabase project and Stripe test environment for development; the connected test suites deliberately require a disposable local Supabase host.
- The app uses Stripe test mode only. Do not configure live keys for this project without deliberately changing and re-auditing the payment code.
- If a secret is ever committed or shared, revoke/rotate it with the provider immediately; deleting it from the latest commit does not remove it from Git history.

## 📚 Useful documentation

- [Next.js documentation](https://nextjs.org/docs)
- [Node.js downloads](https://nodejs.org/en/download)
- [Supabase: API keys](https://supabase.com/docs/guides/getting-started/api-keys)
- [Supabase: Next.js SSR client](https://supabase.com/docs/guides/auth/server-side/creating-a-client)
- [Supabase: Local development with the CLI](https://supabase.com/docs/guides/local-development/cli/getting-started)
- [Supabase: Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
- [Supabase: Email templates](https://supabase.com/docs/guides/auth/auth-email-templates)
- [Stripe: Install and use the CLI](https://docs.stripe.com/stripe-cli)
- [Stripe: Checkout fulfillment](https://docs.stripe.com/checkout/fulfillment)
- [Stripe: Test cards](https://docs.stripe.com/testing)
- [Vercel: Deploy a Next.js app](https://vercel.com/docs/frameworks/nextjs)
- [Vercel: Cron jobs](https://vercel.com/docs/cron-jobs)

## 📄 Project ownership

This repository currently has **no `LICENSE` file**. Public visibility on GitHub does not by itself grant permission to reuse, modify, redistribute or commercially use the code. Contact the repository owner for permission before reusing the project.

<div align="center">

---

**ShopSphere** · Discover products · Shop securely · Track every order

<sub>Built with Next.js, Supabase and Stripe.</sub>

</div>
