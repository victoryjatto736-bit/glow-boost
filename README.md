# GlowBoost — social boosting panel

Next.js 14 (App Router) + Neon Postgres + Tailwind. Customers sign up, fund a naira wallet with
Paystack or Flutterwave, and order followers / likes / views. Orders go to your SMM provider's API
automatically, and canceled or partial orders refund the wallet automatically.

## What's inside

**Home page** — hero, platform marquee, price-per-platform cards, a live price calculator (real prices
from your service list), how-it-works, features, FAQ, CTA. The announcement banner and site name come
from Admin › Settings.

**Sign up / log in** — email + password (bcrypt), username, phone, password-strength meter, show/hide
password, terms checkbox. Sessions are signed, http-only cookies. The email in `ADMIN_EMAIL` becomes admin
when it signs up.

**Customer dashboard**
- Overview: balance, total spent, orders, active orders, 14-day spending chart, order health, recent orders
- New order: platform tabs → category → service, search every service, live charge, min/max checks, top-up prompt
- Mass order: up to 100 orders at once (`service_id | link | quantity`)
- My orders: status tabs with counts, search, pagination, start count / remains, refunds shown, refill button
- Services: full price list grouped by category, search and sort, one-click "Order"
- Add funds: quick amounts, Paystack / Flutterwave, payment history; verify page after paying
- Transactions: every credit/debit with balance after
- Support tickets with chat-style threads
- Reseller API page: personal API key, regenerate, docs
- Account: profile and password change

**Admin panel**
- Overview: today's revenue, estimated profit, deposits, orders, sign-ups; 30-day deposit chart;
  top services; provider balance; latest orders
- Orders: filters (needs attention / active / partial / canceled), search by ID, link, username, provider ID;
  send to provider, mark in progress / completed, cancel & refund; refresh all statuses
- Users: search and sort; user page with stats, add/deduct balance (logged, customer sees the reason),
  suspend / reactivate, make or remove admin, recent orders and transactions
- Services & pricing: sync from provider, markup + exchange-rate repricing, margin per service,
  lock a custom price, live/hidden toggle, bulk show/hide, inline edit, manual services
- Payments, tickets (reply / close), activity log, site settings (provider API, markup, FX, minimum
  top-up, gateways, announcement, support contact)

**APIs**
- `POST /api/v2` — reseller API in the standard SMM format (`services`, `add`, `status`, `refill`, `balance`)
- `POST /api/webhooks/paystack` and `/api/webhooks/flutterwave` — credit wallets (signature-checked, idempotent)
- `GET /api/cron/orders` — pulls order statuses from the provider and refunds canceled/partial orders

## Setup

1. **Database** — create a Neon project, copy the connection string, then:
   ```bash
   npm install
   DATABASE_URL="postgresql://..." npm run db:setup
   ```
2. **Environment** — copy `.env.example` to `.env.local` (and add the same variables in Vercel).
3. **Run** — `npm run dev`, open http://localhost:3000, sign up with the `ADMIN_EMAIL` address.
4. **Provider** — Admin › Settings: paste the provider API URL and key, set markup and exchange rate.
   Then Admin › Services › *Sync services*, and turn on the services you want to sell.
5. **Payments** — put your secret keys in the env vars, then set the webhook URLs shown in
   Admin › Settings in the Paystack and Flutterwave dashboards. For Flutterwave, set the
   "secret hash" there to the same value as `FLUTTERWAVE_SECRET_HASH`.
6. **Order status updates** — statuses refresh whenever a customer opens *My orders* and when the admin
   presses *Refresh statuses*. `vercel.json` also runs the cron once a day (the most Vercel's free plan
   allows). For updates every 10 minutes, create a free job on cron-job.org calling
   `https://yourdomain.com/api/cron/orders?secret=YOUR_CRON_SECRET`.

## Notes

- Prices are in naira. Provider rates are converted with the exchange rate in Settings.
- Wallet changes use guarded SQL updates (`balance >= amount`, `status = 'pending'`, `refund_done = false`),
  so double clicks, webhook + redirect races and repeated cron runs can't double-charge or double-credit.
- Buying engagement is against most platforms' rules; the FAQ and terms say so plainly.
