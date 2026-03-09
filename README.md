# jodAI Frontend

Modern SaaS frontend for a cloud POS and business management platform for small stores.

## Stack

- Next.js (App Router)
- React + TypeScript
- TailwindCSS
- shadcn-style UI components
- React Query
- Zustand
- Chart.js
- PWA support

## Setup

1. Install dependencies:

```bash
npm install
```

2. Configure environment variables:

```bash
cp .env.example .env.local
```

Set:

```bash
# Keep /api to use built-in mocked backend (recommended for Vercel demo)
NEXT_PUBLIC_API_URL=/api

# Optional: only for external websocket backend
NEXT_PUBLIC_WS_URL=
```

3. Start development server:

```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000)

## Mock Backend Included

This project includes a mocked backend inside Next.js route handlers under `/app/api`.
You can deploy to Vercel without a separate backend and the UI will work end-to-end.

Mock endpoints:

- `/api/products` (+ `/api/products/:id`)
- `/api/sales` and `/api/sales/today`
- `/api/analytics` (+ by-day/by-product/profit routes)
- `/api/inventory`
- `/api/purchases`
- `/api/cash-register` (+ open/close)
- `/api/ai-assistant`
- `/api/integrations/vision/invoice`
- `/api/integrations/vision/barcode`

## API client organization

All API calls live in [`/lib/api`](./lib/api):

- `GET /products`
- `POST /sales`
- `GET /analytics`
- OpenAI chat contract via `POST /ai-assistant` (`provider: "openai"`)
- Google Vision OCR/barcode via:
  - `POST /integrations/vision/invoice`
  - `POST /integrations/vision/barcode`
- plus inventory, purchases, and cash-register endpoints.

## OCR + Barcode (Mobile)

- POS supports camera barcode scan on mobile (`@zxing/browser`).
- POS supports USB keyboard-wedge scanners on desktop.
- Purchases OCR supports image upload from mobile camera.
- If Vision endpoints fail or are mocked, on-device fallback runs:
  - OCR via `tesseract.js`
  - barcode detection via `@zxing/browser`

## Realtime

- Live sales and stock updates are handled with WebSockets.
- If no `NEXT_PUBLIC_WS_URL` is configured (mock mode), the app skips socket connection and keeps data fresh via React Query invalidation.

## Vercel Deploy (Mock Backend)

Use these environment variables in Vercel:

- `NEXT_PUBLIC_API_URL=/api`
- `NEXT_PUBLIC_WS_URL` = leave empty (or do not set)

Recommended:

- Set both in **Production** and **Preview** scopes.
- Use Node 20+ (project already includes `engines.node >= 20.9.0`).

Result:

- Frontend + mocked backend routes run in one Vercel project.
- OCR and barcode scan can be tested from mobile directly in deployed URL.

## Main routes

- `/login`
- `/dashboard`
- `/pos`
- `/products`
- `/products/new`
- `/inventory`
- `/purchases`
- `/reports`
- `/ai-assistant`
- `/cash-register`
- `/settings`
