# ShopSphere deployment guide

## 1. Start with the source

Extract the archive. Open a terminal in `ShopSphere`, where `package.json` and `package-lock.json` are located. Use Node.js 24.

```sh
npm ci
npm test
```

Copy `.env.example` to `.env.local` using your editor, or run `cp .env.example .env.local` on macOS/Linux and `copy .env.example .env.local` in Windows Command Prompt. Keep the lockfile committed and the environment file private.

## 2. Connect Supabase

Choose a fresh project for this store. For a hosted project, create it in Supabase, open SQL Editor and execute the five files in `supabase/migrations/` in ascending filename order. Then run `supabase/seed.sql` once if you want the sample catalogue. You can also apply the migrations using the Supabase CLI.

```sh
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

Use either the SQL Editor migration route or the CLI route for a given project. The seed script is separate from `db push`. It adds 12 products, variants, images, sample ratings and a test coupon. The first migration creates the public `product-images` bucket. Administrative uploads use a server-only key and are decoded and re-encoded as WebP.

For local development with Docker running, use the following commands from the project root.

```sh
npx supabase start
npx supabase status
```

The checked-in Supabase configuration applies its migrations and seed on first initialization. Use the URL, publishable/anonymous key, secret/service-role key and local mail viewer address printed by the CLI. The standard local API address is `http://127.0.0.1:54321`. To rebuild a disposable local database, `npx supabase db reset --local` replaces its contents with the migrations and seed.

## 3. Configure environment variables

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project API URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Project publishable key or legacy anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only project secret key or legacy service-role key |
| `SITE_URL` | Exact app origin, initially `http://localhost:3000` |
| `STRIPE_SECRET_KEY` | Stripe test secret starting with `sk_test_` |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for this environment’s webhook endpoint or CLI listener |
| `CRON_SECRET` | A separate random secret used for reconciliation |

Generate a cron secret locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Only the two values prefixed `NEXT_PUBLIC_` belong in the client bundle. Set environment variables before building and restart the development server after changing them.

## 4. Enable accounts and the first administrator

In Supabase Authentication, enable email/password and email confirmation. Set the Site URL to the app origin. For localhost allow `http://localhost:3000/auth/callback` and `http://localhost:3000/auth/callback?recovery=1`. Add the corresponding exact HTTPS URLs for your deployment. Configure email delivery for hosted registrations and recovery.

The default confirmation link supports signing up and confirming in the same browser through PKCE. For cross-device confirmation, use token-hash links in the Supabase email templates.

**Confirm signup**

```html
<a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&amp;type=email">Confirm your email</a>
```

**Recover password**

```html
<a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&amp;type=recovery">Reset password</a>
```

Run `npm run dev`, register at `/auth?mode=signup`, confirm the email and sign in. The database creates a customer profile automatically. To appoint the store owner, copy that account’s UUID from Supabase Authentication → Users. Run the following SQL in the project SQL Editor after replacing the placeholder.

```sql
update public.profiles
set role = 'admin'
where id = 'REPLACE_WITH_VERIFIED_OWNER_UUID'::uuid
returning id, email, role;
```

Confirm the returned email belongs to the intended owner. Open `/admin`. Use **Products** to add or edit listings, photographs, options and inventory. Use **Settings** for shipping and currency. Changing currency keeps numeric prices and relabels them, so review the catalogue before accepting orders in the new currency.

## 5. Exercise Stripe test checkout

Set up a Stripe sandbox/test account. Copy its test secret key into the server environment. For local development, install the Stripe CLI, authenticate it to that test account and start a listener.

```sh
stripe login
stripe listen --events checkout.session.completed,checkout.session.expired --forward-to localhost:3000/api/webhook
```

Copy the listener’s `whsec_...` into `STRIPE_WEBHOOK_SECRET`. Restart Next.js. Add a product to the bag, sign in, enter shipping details, and continue to Stripe. For a test success, enter `4242 4242 4242 4242` on Stripe’s **test** form with any future expiration and valid-format CVC. Use test data throughout.

Confirm all three outcomes:

1. The Stripe event receives HTTP 200 from `/api/webhook`.
2. The order changes from **pending** to **paid** in the customer account and appears in admin sales.
3. Mark it shipped in **Admin → Orders**, enter a tracking reference and check the customer’s order detail.

For cancellation, return to the store before paying. The pending order remains available from the account. Inventory is released when Stripe confirms expiration. To test a decline, use Stripe’s documented test cards. The app accepts card Checkout in test mode. Visiting a success URL or returning from Stripe leaves settlement to the signed webhook.

## 6. Deploy on Vercel

1. Push the extracted project to your own Git repository and import it into Vercel. Select the directory containing `package.json` as the root.
2. Select the Next.js preset and Node.js 24. Use the lockfile with `npm ci` and the build command `npm run build`. Keep the default Next.js output setting.
3. Add the environment variables from step 3 to the intended Vercel environment. Set `SITE_URL` to its stable HTTPS origin. Use separate test infrastructure for preview environments.
4. Add the final origin and callback URLs in Supabase. Deploy, then configure a **test-mode** Stripe webhook at `https://YOUR_DOMAIN/api/webhook` for `checkout.session.completed` and `checkout.session.expired`. Set this endpoint’s signing secret on Vercel and redeploy. The Stripe CLI listener and hosted endpoint have different secrets.
5. Confirm that Vercel registered the daily reconciliation job from `vercel.json`. Vercel sends the configured bearer secret. The job checks up to 50 stale reservations per invocation against Stripe. Webhooks handle normal payment and expiration delivery. Choose a more frequent supported schedule for a busier store.
6. Repeat the checkout, role checks, upload and order-tracking acceptance steps on the deployed domain.

If account features report a missing connection, check both public Supabase values and rebuild. If Stripe returns a signature error, check the environment-specific signing secret. If a payment is pending, inspect Stripe event delivery and server logs before making a fulfillment change. A missing key or a declined card cannot confirm an order.

## Provider references

- [Supabase local development](https://supabase.com/docs/guides/local-development/cli/getting-started)
- [Supabase server-side authentication](https://supabase.com/docs/guides/auth/server-side/nextjs)
- [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
- [Stripe fulfillment](https://docs.stripe.com/checkout/fulfillment)
- [Stripe test cards](https://docs.stripe.com/testing)
- [Next.js on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs)
- [Vercel cron management](https://vercel.com/docs/cron-jobs/manage-cron-jobs)
