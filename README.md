# PixelMart — Client

PixelMart is a multi-vendor digital marketplace where independent creators publish and sell digital products, and customers discover, purchase and securely download them.

- **Live site:** https://pixelmartbd.vercel.app
- **Server repository:** https://github.com/orjodasutshab/pixelmart-server

## Key features
- Three roles (Buyer, Seller, Admin), each with a protected dashboard and charts
- Server-side search, filtering, sorting and pagination
- Seller applications and product approval by an admin
- Cart, Stripe Checkout (test mode) and private downloads after payment
- Verified purchase reviews
- AI product finder powered by Gemini
- Wishlist, product comparison, coupons, rewards, referrals and support
- Responsive layout for mobile, tablet and desktop

## Tech stack
Next.js (App Router), React, TypeScript, Tailwind CSS, DaisyUI

## npm packages
- `next`, `react`, `react-dom` — framework
- `react-router-dom` — in-app routing
- `framer-motion` — animations
- `lucide-react` — icons
- `recharts` — dashboard charts
- `sonner` — toast notifications
- `tailwindcss`, `@tailwindcss/postcss`, `daisyui` — styling
- `typescript` — type checking

## Run locally
```bash
npm install
npm run dev      # http://localhost:5173
```

## Environment variables
| Name | Purpose |
|---|---|
| `API_PROXY_TARGET` | Address of the Express server (API requests are forwarded to it) |
