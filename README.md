# CAFE PAGER

Digital QR-based customer notification proof-of-concept for specialty coffee shops. Customers scan a unique QR code at the counter, leave the pickup area, and track their drink live on their phone until it is ready.

## Architecture Overview

Cafe Pager coordinates four dedicated interfaces across separate devices without relying on local browser state as the source of truth:

| Route | Device Role | Purpose |
|---|---|---|
| `/cashier` | Counter Laptop / POS | Create orders, select items/quantities, issue unique cryptographic QR tokens, view recent orders |
| `/display` | Customer-Facing Screen | Listen via Realtime for newly created orders and render a large scannable QR code (`"Scan to track your order"`) |
| `/barista` | Barista Tablet / Laptop | Process active orders (`New` → `Preparing` → `Ready`) with a prominent **Mark as Ready** control and separate completed list |
| `/order/[token]` | Customer Mobile Phone | Mobile-first read-only tracker validating the unique token, displaying live status and notification opt-in |

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, `lucide-react`
- **Backend (Phase 2–3):** Supabase PostgreSQL, Supabase Realtime, Next.js Server API routes
- **QR & Security (Phase 3):** Cryptographically random URL-safe order tokens (`order_tokens`), strict RLS, server-only service-role writes
- **Push Notifications (Phase 5):** OneSignal Web Push & PWA support for Android and iPhone
- **Hosting:** Vercel (via GitHub integration on `operix006-spec/Digital-Pager-QR`)

## Project Structure

```text
├── .env.example                 # Safe environment variable template
├── supabase/
│   └── migrations/              # SQL migrations (Phase 2)
└── src/
    ├── app/
    │   ├── layout.tsx           # Root typography & warm specialty-coffee canvas
    │   ├── globals.css          # Tailwind v4 design tokens
    │   ├── page.tsx             # Counter station launcher & demo overview
    │   ├── cashier/page.tsx     # Cashier console
    │   ├── display/page.tsx     # Customer-facing QR display
    │   ├── barista/page.tsx     # Barista prep queue
    │   └── order/[token]/page.tsx # Customer mobile tracker
    ├── components/
    │   ├── layout/              # StationHeader
    │   └── ui/                  # BrandMark, Card, Button, StatusBadge, OrderItemsList, OrderProgressTracker, StatePanel
    ├── lib/
    │   ├── constants.ts         # Status labels, coffee menu catalog, sample #1042 order
    │   └── utils.ts             # Formatting & class helpers
    └── types/
        └── order.ts             # Strict TypeScript domain models & PublicOrderView DTO
```

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
   *(On Windows PowerShell if `.ps1` script execution is restricted, use `npm.cmd install`.)*
2. Copy the environment template:
   ```bash
   cp .env.example .env.local
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Verify lint, typecheck, and production build:
   ```bash
   npm run lint
   npx tsc --noEmit
   npm run build
   ```

## Vercel Deployment

Cafe Pager deploys automatically from `main` on `operix006-spec/Digital-Pager-QR` to Vercel (`https://digital-pager-qr-kmur.vercel.app`):

1. Connect the GitHub repository in **Vercel Dashboard → Add New → Project** and select the Next.js framework preset (root directory `./`, standard `next build`).
2. Configure the following environment variables for **Production** (and Preview/Development as needed):
   - `NEXT_PUBLIC_APP_URL` — Deployed origin URL (e.g. `https://digital-pager-qr-kmur.vercel.app`)
   - `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase publishable/anon key (safe for browser Realtime Broadcast)
   - `SUPABASE_SERVICE_ROLE_KEY` — Server-only Supabase secret/service-role key (stored as a Vercel Secret; never prefix with `NEXT_PUBLIC_`)
   - `NEXT_PUBLIC_ONESIGNAL_APP_ID` — OneSignal Web Push App ID
   - `ONESIGNAL_REST_API_KEY` — Server-only OneSignal REST API key (`sensitive` secret on Vercel)
3. For customer QR scanning directly on `.vercel.app` demo URLs without a Vercel login prompt, keep Production **Deployment Protection (Vercel Authentication)** disabled.

## Security Model

- `SUPABASE_SERVICE_ROLE_KEY` and `ONESIGNAL_REST_API_KEY` are strictly server-only and never prefixed with `NEXT_PUBLIC_`.
- `.env.local` and credential files are excluded via `.gitignore`.
- Customer QR tokens never expose internal database UUIDs and grant zero mutation permissions on orders.

## Phase Roadmap

- [x] **Phase 1 — Repository & Foundation:** Git initialization, Next.js App Router + TypeScript + Tailwind v4 scaffold, design tokens, reusable UI components, `.gitignore`, `.env.example`, `README.md`.
- [x] **Phase 2 — Backend:** Supabase project `cafe-pager`, SQL migrations (`orders`, `order_tokens`, `customer_push_subscriptions`), strict RLS (`anon`/`authenticated` blocked from direct table queries), Realtime Broadcast channels, and server-side API endpoints.
- [x] **Phase 3 — Application Interfaces:** Full Cashier POS, Customer Display with live QR generation, Barista queue transitions, and live `/order/[token]` tracker verified end-to-end.
- [x] **Phase 4 — Deployment Preparation:** Production build verified, Vercel environment variables configured, public QR route access enabled, and GitHub auto-deploy connected.
- [x] **Phase 5 — Push Notifications:** OneSignal Web SDK v16, `OneSignalSDKWorker.js`, PWA manifest & PNG icons for Android/iPhone, `/api/push/subscribe`, and server-side push dispatch on order ready.
