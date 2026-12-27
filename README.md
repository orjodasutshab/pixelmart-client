# PixelMart Client (`pixelmart-client`)

Standalone React 19 + Vite 8 + Tailwind CSS v4 frontend for the **PixelMart** digital marketplace.

## Structure

```text
public/              Static files and SPA rewrite (_redirects)
src/
  assets/images/     Storefront imagery bundled/copied on build
  components/        Shared UI, navigation, drawers, modals, invoices, avatars
  context/           AppContext (auth/cart/wishlist) & RealtimeContext (WebSocket)
  lib/               Backwards-compatible re-export of services/api
  pages/             Storefront, Sell on PixelMart, auth, checkout, buyer/seller/admin dashboards
  services/api.ts    Centralized API, WebSocket, and uploaded asset URL client (NEXT_PUBLIC_API_URL)
```

## Prerequisites

- **Node.js** `>= 20.0.0` (LTS recommended)
- **npm** or **bun**
- Running **`pixelmart-server`** instance

## Installation

```bash
npm install
# or
bun install
```

Copy `.env.example` to `.env` and set `NEXT_PUBLIC_API_URL` (no secrets belong in this repository).

## Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Vite dev server on `http://localhost:5173` |
| `npm run build` | Build production static bundle into `dist/` |
| `npm run preview` | Preview `dist/` locally on `http://localhost:4173` |
| `npm run typecheck` | Run TypeScript check (`tsc --noEmit`) |
| `npm run lint` | Run TypeScript check (`tsc --noEmit`) |
| `npm run clean` | Remove production build output (`dist/`) |

## Running Locally with `pixelmart-server`

1. Start `pixelmart-server` on `http://localhost:4000` with `CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173` and `FRONTEND_URL=http://localhost:5173`.
2. In `pixelmart-client/.env`, set `NEXT_PUBLIC_API_URL=http://localhost:4000` (or leave `NEXT_PUBLIC_API_URL=` empty and set `API_PROXY_TARGET=http://localhost:4000` to use the Vite dev proxy; add custom preview hosts via `ALLOWED_HOSTS`).
3. Run `npm run dev` and open `http://localhost:5173`.

## Deploying Separately

1. Deploy `pixelmart-client` to Vercel, Netlify, Cloudflare Pages, or any static host.
2. Build command: `npm run build`; Output directory: `dist`.
3. Set `NEXT_PUBLIC_API_URL=https://your-pixelmart-server-domain` (Stripe Checkout redirects via URLs issued by `pixelmart-server`; no Stripe key belongs in the client).
4. Ensure `pixelmart-server` lists your deployed client URL in `FRONTEND_URL` and `CORS_ALLOWED_ORIGINS`.
5. For Vercel SPA routing, configure a catch-all rewrite to `/index.html`. (`public/_redirects` is already included for Netlify and Cloudflare Pages.)
