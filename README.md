# Doculand

**StartupHR Africa's HR Document Store** — professional HR documents for African workplaces, sold directly by the team that writes them.

Doculand is a single-merchant document store — like a merch store, but for documents. StartupHR Africa staff sign in to an admin panel to upload and manage HR documents (contracts, policies, onboarding kits, handbooks, and more). Buyers browse the public storefront and purchase as guests — no account needed, just an email at Stripe checkout, with an instant download after payment.

---

## Table of Contents

- [How It Works](#how-it-works)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Setup](#setup)
- [Environment Variables](#environment-variables)
- [Database](#database)
- [Seeding](#seeding)
- [Running Locally](#running-locally)
- [Stripe Webhooks](#stripe-webhooks)
- [Project Structure](#project-structure)
- [Purchase Flow](#purchase-flow)
- [Admin Panel](#admin-panel)
- [File Storage](#file-storage)
- [Testing](#testing)
- [Scripts](#scripts)
- [Known Limitations](#known-limitations)

---

## How It Works

There are two sides to Doculand:

**The storefront** (public, no accounts) — anyone can browse the catalog at `/browse`, filter by category, open a document's detail page, and buy it via Stripe Checkout as a guest. After payment they land on `/success`, which verifies the purchase and serves the download. The success link stays valid for re-downloads.

**The admin panel** (`/admin`, StartupHR staff only) — staff sign in at `/admin/login` to upload documents, edit or delete listings, watch sales and revenue, review the full purchase history with buyer emails, and manage staff accounts. Public registration is disabled at the auth layer; the only way to get an account is for an existing staff member to create one from the Staff page.

---

## Features

### Storefront
- Browse and search HR documents by category, popularity, price, or newest — served from the database
- 8 document categories: Policies, Performance, Onboarding, Contracts, Benefits, Retention, Handbooks, Code of Conduct
- Guest checkout via Stripe — buyers pay with just an email, no account
- **No buyer sign-in anywhere** — the storefront has no Sign In / Get Started affordances at all; the only auth entry point is a "Staff Sign In" link in the footer
- Instant, verified download on the success page (re-downloadable via the same link)
- Fully responsive — mobile, tablet, and desktop

### Admin
- Staff sign-in with email/password (better-auth); public signup disabled server-side
- Dashboard: total revenue, sales count, documents listed, unique buyers, recent sales feed
- Document management: upload (real file + metadata), edit, replace file, delete — with per-document sales and revenue
- Sales history: every purchase with buyer email, document, amount, and date
- Staff management: add teammates (name, email, temp password), remove access (never yourself)
- Every mutation re-checks the staff session, because server actions are reachable by direct POST — not just through the UI

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript 5 |
| Styling | Tailwind CSS 4 |
| Database | PostgreSQL + Drizzle ORM |
| Auth | better-auth (admin plugin, staff-only) |
| Payments | Stripe Checkout (guest) |
| File storage | Local disk (`uploads/`, entitlement-gated) |
| Testing | Vitest + Testing Library (jsdom) |
| Icons | Lucide React |
| Fonts | Geist (via `next/font`) |

---

## Prerequisites

- [Node.js](https://nodejs.org/) v20 or higher
- [npm](https://www.npmjs.com/) v10 or higher
- A PostgreSQL database (local via [Postgres.app](https://postgresapp.com/) or hosted on [Supabase](https://supabase.com/), [Neon](https://neon.tech/), etc.)
- A [Stripe](https://stripe.com/) account with test mode keys
- [Stripe CLI](https://stripe.com/docs/stripe-cli) (for local webhook testing)

---

## Setup

### 1. Clone and install

```bash
git clone https://github.com/your-username/doculand.git
cd doculand
npm install
```

### 2. Configure environment variables

Copy `.env.local.example` to `.env.local` (or use the template below) and fill in your values:

```env
# Database
DATABASE_URL=postgresql://user:password@host:5432/doculand

# Auth
BETTER_AUTH_SECRET=your-random-secret-string
BETTER_AUTH_URL=http://localhost:3000
NEXT_PUBLIC_BETTER_AUTH_URL=http://localhost:3000

# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# App
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

> Generate a strong `BETTER_AUTH_SECRET` with: `openssl rand -base64 32`

### 3. Set up the database

```bash
npm run db:push
```

### 4. Seed the admin account and catalog

```bash
npm run seed:admin   # creates the StartupHR owner account, prints credentials
npm run seed:docs    # seeds 8 sample documents with placeholder PDFs
```

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | Secret key for signing auth sessions |
| `BETTER_AUTH_URL` | Server-side base URL for better-auth |
| `NEXT_PUBLIC_BETTER_AUTH_URL` | Client-side base URL for better-auth |
| `STRIPE_SECRET_KEY` | Stripe secret key (from Stripe dashboard) |
| `STRIPE_PUBLISHABLE_KEY` | Stripe publishable key |
| `STRIPE_WEBHOOK_SECRET` | Webhook signing secret (from `stripe listen` or Stripe dashboard) |
| `NEXT_PUBLIC_BASE_URL` | Base URL of the app (used for post-payment redirects) |
| `ADMIN_EMAIL` | (seed only) email for the seeded owner account |
| `ADMIN_PASSWORD` | (seed only) password for the seeded owner account; generated if unset |

---

## Database

PostgreSQL with [Drizzle ORM](https://orm.drizzle.team/). Schema in [lib/db/schema.ts](lib/db/schema.ts).

**Core tables:**

- `user` — **StartupHR staff only** (managed by better-auth + admin plugin). Buyers never have rows here.
- `documents` — the catalog: metadata, price, file reference, sales counter
- `purchases` — one row per completed checkout: **buyer email**, document, amount, Stripe session id (unique, for idempotency and re-downloads)

**Useful commands:**

```bash
npm run db:push       # Sync schema to the database (no migration files)
npm run db:generate   # Generate SQL migration files
npm run db:migrate    # Apply pending migrations
npm run db:studio     # Open Drizzle Studio — a visual DB browser
```

---

## Seeding

```bash
npm run seed:admin
```
Creates the owner account (email from `ADMIN_EMAIL`, password from `ADMIN_PASSWORD` or generated and printed). Idempotent — skips if the email already exists. This is the only way to bootstrap the first account, since public signup is disabled.

```bash
npm run seed:docs
```
Inserts the 8 sample documents with generated placeholder PDFs in `uploads/`. Idempotent by title.

---

## Running Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the storefront, [http://localhost:3000/admin](http://localhost:3000/admin) for the staff panel.

---

## Stripe Webhooks

Purchases are recorded by webhook (with a fallback on the success page). For local development:

```bash
stripe listen --forward-to localhost:3000/api/webhook
```

Copy the signing secret printed by the CLI into `STRIPE_WEBHOOK_SECRET` in `.env.local`.

The handler at `/api/webhook` listens for `checkout.session.completed` and:
1. Records the purchase (buyer email from Stripe, amount, session id) — idempotent on session id
2. Increments the document's sales counter

The `/success` page independently verifies the session with Stripe and records the purchase if the webhook hasn't landed yet, so a slow or missing webhook never strands a paying buyer.

---

## Project Structure

```
├── app/
│   ├── admin/
│   │   ├── login/            # Staff sign-in
│   │   ├── (panel)/          # Auth-guarded admin panel (layout checks session + role)
│   │   │   ├── page.tsx      # Dashboard: revenue, sales, buyers, recent activity
│   │   │   ├── documents/    # Document table, upload form, edit form
│   │   │   ├── sales/        # Full purchase history
│   │   │   └── staff/        # Team list, add/remove staff
│   │   └── actions.ts        # Server actions (each re-checks staff session)
│   ├── api/
│   │   ├── auth/[...all]/    # better-auth catch-all handler
│   │   ├── checkout/         # Creates Stripe Checkout sessions (price from DB)
│   │   ├── download/         # Entitlement-checked file download
│   │   └── webhook/          # Handles Stripe webhook events
│   ├── auth/                 # Legacy routes → redirect to /admin/login
│   ├── dashboard/            # Legacy routes → redirect to /admin
│   ├── browse/               # Storefront catalog (DB-backed)
│   ├── documents/[id]/       # Document detail page + guest Buy button
│   ├── success/              # Verifies payment, serves the download
│   ├── layout.tsx            # Root layout (storefront chrome; admin brings its own)
│   └── page.tsx              # Landing page
├── components/               # Navbar, Footer, DocumentCard, SiteChrome
├── lib/
│   ├── db/schema.ts          # Drizzle ORM table definitions
│   ├── admin.ts              # requireStaff() auth boundary
│   ├── auth.ts               # better-auth config (signup disabled, admin plugin)
│   ├── documents.ts          # Catalog queries for the storefront
│   ├── purchases.ts          # recordPurchase() — the one place a sale is written
│   ├── storage.ts            # Local-disk file storage helpers
│   ├── validation.ts         # isUuid() + document field parsing
│   └── stripe.ts             # Stripe client singleton
├── scripts/                  # seed-admin.ts, seed-documents.ts
├── tests/                    # Vitest suites (see Testing)
├── uploads/                  # Document files (gitignored, never served statically)
└── proxy.ts                  # Optimistic /admin redirect (not the security boundary)
```

---

## Purchase Flow

1. Buyer finds a document on `/browse` and opens its detail page
2. Clicks **Buy Now** — `/api/checkout` looks up the real price in the database and creates a Stripe Checkout Session (the client sends only the document id)
3. Buyer pays on Stripe's hosted page, entering their email there
4. Stripe fires `checkout.session.completed` → `/api/webhook` records the purchase and bumps the sales counter
5. Buyer lands on `/success?session_id=…`, which verifies the purchase (recording it itself if the webhook is late) and shows the download button
6. `/api/download?session_id=…` streams the file only for verified, paid sessions

**Two writers, one record.** The webhook and the success page race each other, and either may arrive first. Both call `recordPurchase()` in [lib/purchases.ts](lib/purchases.ts), the single place a sale becomes a row. A unique constraint on `stripe_session_id` makes the loser a no-op, so the sales counter moves exactly once. That function never throws on bad input either — an unpaid session, tampered metadata, or a document deleted mid-checkout returns an `ignored` result. A 500 here would make Stripe retry the webhook forever and show a paying buyer an error page.

**The price is never taken from the client.** `/api/checkout` accepts only a document id and reads title and price from the database, so a crafted request can't buy a $29.99 document for one cent. It also refuses (409) to sell a document with no file attached.

---

## Admin Panel

| Page | What staff can do |
|------|-------------------|
| `/admin/login` | Sign in (accounts are created by other staff — no self-registration) |
| `/admin` | Revenue, sales, catalog size, unique buyers, recent sales |
| `/admin/documents` | Table with per-document sales & revenue; edit, delete, download |
| `/admin/documents/new` | Upload: title, description, category, single/bundle, price, file (.pdf/.docx/.xlsx, ≤20 MB) |
| `/admin/documents/[id]/edit` | Update metadata or replace the file |
| `/admin/sales` | Every purchase: buyer email, document, amount, date |
| `/admin/staff` | Add staff (name/email/temp password), remove staff (not yourself) |

Security model: `proxy.ts` gives a fast redirect for cookie-less visitors, but the real boundary is `requireStaff()` — called in the panel layout **and** inside every server action and mutation route, since actions are reachable by direct POST. Public signup is disabled in the better-auth config (`disableSignUp`), verified to also block server-side signup calls.

---

## File Storage

Files live on local disk in `uploads/` (gitignored), named by document id. They are **never** served statically — the only path to a file is `GET /api/download`, which requires either a paid Stripe session id or a staff session. Swap `lib/storage.ts` for S3/Supabase Storage when moving beyond a single server.

Uploads are capped at 20 MB and restricted to `.pdf`, `.docx`, `.xlsx`, `.xls`. The stored filename is derived from the document's uuid, never from the uploaded name, so a name like `../../etc/passwd.pdf` can't escape the directory. Filenames are sanitised again on the way out, before they reach the `Content-Disposition` header.

---

## Testing

```bash
npm test           # run the suite once
npm run test:watch # re-run on change
```

[Vitest](https://vitest.dev/), 202 tests across 13 files in `tests/`. Node environment by default; component specs opt into jsdom with a `@vitest-environment jsdom` docblock. No database or Stripe account is needed — `@/lib/db` and `@/lib/stripe` are mocked per suite.

| Area | File | What it pins down |
|------|------|-------------------|
| Validation | `validation.test.ts` | uuid guard (rejects legacy `1` ids, injection strings, traversal), price bounds, category allow-list |
| Storage | `storage.test.ts` | extension allow-list, size cap, traversal safety, header-injection sanitising |
| Checkout | `api-checkout.test.ts` | price comes from the DB not the client; 400/404/409 paths; malformed JSON |
| Webhook | `api-webhook.test.ts` | signature verification, idempotent replay, 200-not-500 on bad events |
| Purchases | `purchases.test.ts` | the shared record path: recorded / duplicate / ignored |
| Catalog | `documents.test.ts` | DB row → display shape: numeric price, null `createdAt`, uuid guard |
| Download | `api-download.test.ts` | forged session ids get 403; auth is checked *before* id validity |
| Auth boundary | `admin-guard.test.ts` | `requireStaff()` rejects anonymous, non-admin, and role-less users |
| Server actions | `admin-actions.test.ts` | every mutation calls the guard first; you can't remove yourself; upload rolls back on file-write failure |
| Storefront chrome | `StorefrontChrome.test.tsx` | no buyer Sign In / Get Started; no links to removed routes |
| Browse UI | `BrowseClient.test.tsx` | search, category filter, all four sort orders, empty state |
| Admin UI | `AdminForms.test.tsx` | form prefill, error surfacing, delete confirmation |
| Proxy | `proxy.test.ts` | `/admin` gate, including the `__Secure-` cookie prefix used over HTTPS |

Server actions get particular attention because they are reachable by direct `POST`, not only through the forms that render them — so each one is tested to call `requireStaff()` before it touches the database.

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run the test suite once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run db:push` | Push schema changes to the database |
| `npm run db:generate` | Generate Drizzle migration files |
| `npm run db:migrate` | Run pending migrations |
| `npm run db:studio` | Open Drizzle Studio (visual DB browser) |
| `npm run seed:admin` | Create the StartupHR owner account |
| `npm run seed:docs` | Seed the catalog with sample documents |

---

## Known Limitations

- **Landing page featured documents 404.** `app/page.tsx` still renders `lib/mock-data.ts`, so its featured cards link to `/documents/1`…`/documents/6` — ids that no longer exist now that documents use uuids. The page was deliberately left untouched pending a redesign; `/browse` is the live, database-backed catalog. Fixing it means making `page.tsx` a server component that calls `getAllDocuments()` from [lib/documents.ts](lib/documents.ts), the same way `/browse` does, then deleting `lib/mock-data.ts`.
- **Local-disk file storage** works on a single server only; use S3/Supabase Storage for multi-instance deploys
- **Search** on `/browse` filters client-side; fine at catalog scale, revisit if the catalog grows large
- **Password reset** is not implemented — an admin must recreate the account
- **No email receipts** beyond Stripe's own; the success-page link is the buyer's re-download path
- **No `bundleCount`** — bundles are flagged by `type` but the document count isn't stored
- **Tests mock the database**; there is no integration suite running against real Postgres

---

## License

Private — © StartupHR Africa
