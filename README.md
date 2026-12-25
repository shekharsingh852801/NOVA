# ÉLVERA — Fashion Commerce Storefront

An editorial ÉLVERA fashion storefront built with React, Express, and SQLite. The
client includes an offline-friendly local preview; order and support persistence
are enabled when the API is configured.

**Live storefront:** [elveraclothing.vercel.app](https://elveraclothing.vercel.app)
**Tagline:** ELEGANCE X VERSTALITY

- `client/` — React 18 + Vite storefront with responsive shop, product, cart,
  wishlist, checkout, tracking, collection, journal, and account views.
- `server/` — Express + SQLite REST API for products, testimonials, newsletter,
   guest orders, order lookup, contact messages, and back-in-stock requests.

## Project structure

```
nova-landing/
├── client/                 # React frontend (Vite)
│   ├── src/
│   │   ├── api/api.js      # fetch wrapper + graceful fallbacks
│   │   ├── components/     # one component per section
│   │   ├── data/           # local fallback content
│   │   ├── App.jsx
│   │   ├── index.css       # design tokens + all styles
│   │   └── main.jsx
│   └── index.html
├── server/                  # Express backend
│   ├── config/db.js         # SQLite lifecycle and schema migration
│   ├── routes/              # products, newsletter, testimonials, orders, support
│   ├── seed/                # sample data + seed script
│   └── server.js
└── README.md
```

## Root workspace commands

Run dependency installation and project scripts from the repository root:

```bash
npm install
npm run seed       # first-time catalog setup
npm run dev:api    # start the API in one terminal
npm run dev        # start Vite in another terminal
npm test
npm run build
```

## Improvements over a static clone

While matching the original design exactly, a few professional upgrades were added:

1. **Editorial shopping flows** — structured product data powers discovery,
   filtering, product detail, quick view, size finder, shop-the-look, and
   complete-the-look experiences.
2. **Persistent bag and customer choices** — cart variants, wishlist, addresses,
   recently viewed items, preview reviews, and requests persist in browser storage.
3. **Server-owned orders** — when `VITE_API_URL` is configured, the server
   validates product variants and stock, calculates prices, and stores guest orders.
4. **Graceful local preview** — without an API URL, shopping and demo checkout
   remain usable; no real payment is claimed or processed.
5. **Responsive and accessible UI** — visible focus states, labelled controls,
   reduced-motion support, and desktop/tablet/mobile layouts.

## Getting started

### 1. Backend

```bash
cd server
cp .env.example .env
# Fill in MONGODB_URI, the Cloudinary settings, and a unique JWT_SECRET.
npm install
npm run seed               # inserts initial products + testimonials
npm run seed -- --reset     # resets only the catalog and testimonials
npm run dev                 # starts API on http://localhost:5001
```

`CLIENT_ORIGIN` accepts a comma-separated allowlist for deployed frontends.
Normal API startup connects to MongoDB through `MONGODB_URI`; `DATABASE_PATH`
is used by the SQLite migration utility, not by the server bootstrap.
`/api/health` reports liveness and `/api/health/ready` reports database
readiness. Newsletter, order, support, and return routes are rate-limited; request
bodies are limited to 10 KB (homepage content requests allow up to 128 KB).

Keep `server/.env` private and do not commit it. Generate a fresh JWT secret for
each deployment; the API refuses to start without `JWT_SECRET`.

Run backend checks with `cd server && npm test`.

See [client/COMMERCE_PLAN.md](client/COMMERCE_PLAN.md) for the staged delivery plan
and the remaining production requirements.

### 2. Frontend

```bash
cd client
cp .env.example .env       # set VITE_API_URL to the running API's /api URL
npm install
npm run dev                 # starts Vite dev server on http://localhost:5173
```

Open http://localhost:5173. `VITE_API_URL` points to the local SQLite API to
persist checkout, tracking, contact, and back-in-stock requests. Set
`VITE_BRAND_FILM_URL` to an approved ÉLVERA video URL to enable film playback.

### 3. Admin and homepage content

Start the authenticated admin application with `cd admin && npm run dev` and
open http://localhost:5175. Sign in with an existing admin account, then open
**Homepage** from the admin sidebar. The editor manages storefront homepage
sections and the site-wide footer, supports image uploads and product selection,
and provides draft preview and publish. Global navigation and the announcement
bar remain separate and retain their existing storefront content.
Draft edits are private; only published homepage sections are returned to the
storefront.

Set `VITE_API_URL` in both frontend applications to the API's `/api` URL when
the API is not running on the default host. For previewing drafts on a deployed
storefront, set `VITE_STOREFRONT_URL` in the admin app to
`https://elveraclothing.vercel.app`.
Preview links expire after 15 minutes.

## Commerce API

- `POST /api/orders` validates product slugs, sizes, colours, and quantities,
   calculates totals from SQLite, reserves stock transactionally, and creates a
   cash-on-delivery order with payment pending.
- `POST /api/orders/track` looks up an order using its number and checkout email.
- `POST /api/returns` lets an authenticated customer request a return for a
  delivered order; `GET /api/returns/mine` lists that customer's requests.
- `GET /api/returns/admin` and `PATCH /api/returns/admin/:id` let an authenticated
  admin review requests and track approval, receipt, rejection, and an externally
  issued refund reference. Refunds are recorded here, not processed by a payment
  gateway. Each order can have one return request.
- `POST /api/support/contact` and `POST /api/support/back-in-stock` validate and
   persist customer requests. Email delivery is not configured.
- Payment capture, authenticated customer accounts, tax calculation, and live
   carrier events require production providers and are not enabled in this build.

### 4. Production build

```bash
cd client && npm run build   # outputs client/dist, served by any static host
```

## Notes on assets

Photography is illustrative and loaded from Unsplash URLs. Replace these URLs in
`client/src/data/*.js` and `server/seed/seedData.js` for real product photography
before shipping to production.
