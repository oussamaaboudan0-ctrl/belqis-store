# Belqis Clothes (بلقيس)

E-commerce storefront + admin dashboard built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **MongoDB + Mongoose**, **Auth.js**, **Cloudinary** and **ExcelJS**. MongoDB is the only database.

## Prerequisites

- **Node.js 20.6 or newer** (`node -v`) — the seed script uses `--env-file`.
- A **MongoDB** database. Easiest: a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (replica set, so order transactions work). A local MongoDB also works.
- A free [Cloudinary](https://cloudinary.com) account (needed only to upload images from the admin).

## Run locally

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Create your environment file**

   ```bash
   # macOS / Linux / Git Bash
   cp .env.example .env.local
   # Windows (cmd or PowerShell)
   copy .env.example .env.local
   ```

   Open `.env.local` and fill in every value (see the table below). Generate `AUTH_SECRET` with:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

   Example `MONGODB_URI` (Atlas): `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/belqis?retryWrites=true&w=majority`
   (URL-encode special characters in the password; local: `mongodb://127.0.0.1:27017/belqis`).

3. **Seed the database** (creates indexes, the admin account and the store settings; safe to run again)

   ```bash
   npm run seed
   ```

4. **Start the dev server**

   ```bash
   npm run dev
   ```

   - Store: <http://localhost:3000>
   - Admin: <http://localhost:3000/admin> — log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

5. **First steps in the admin**
   1. **Paramètres**: brand logo, hero image, phone, WhatsApp (e.g. `212600000000`), Instagram URL, delivery fees, free-delivery threshold.
   2. **Catégories**: create categories (with images).
   3. **Produits**: add products with images, sizes/colors (variants) and stock. They appear on the store immediately.
   4. **Avis clients**: approve the reviews customers leave on product pages (they stay hidden until you click *Publier*), and add your own Instagram / WhatsApp screenshots. Tick *Afficher sur la page d’accueil* to feature a review on the home page.

### Production build locally

```bash
npm run build
npm start        # http://localhost:3000
```

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm run seed` | Indexes + admin + settings (`-- --reset-password` resets the admin password from `ADMIN_PASSWORD`) |

### Troubleshooting

- **`MONGODB_URI is not defined` / cannot connect**: check `.env.local` is in the project root and, on Atlas, that your IP is allowed under *Network Access*.
- **`ADMIN_PASSWORD must contain at least 10 characters`**: use a longer password, then re-run `npm run seed`.
- **Forgot the admin password / account locked** (5 failed logins = 15 min lock): set a new `ADMIN_PASSWORD` and run `npm run seed -- --reset-password`.
- **Image upload fails**: the three `CLOUDINARY_*` variables must be set; restart `npm run dev` after editing `.env.local`.
- **Changed `.env.local` but nothing happens**: restart the dev server.

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas (or any replica set) connection string. Replica sets enable transactions; standalone servers fall back to atomic updates with manual rollback. |
| `AUTH_SECRET` | Session signing secret — `openssl rand -base64 32` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Initial admin credentials used **only** by `npm run seed` (password ≥ 10 chars, stored as a bcrypt hash). `npm run seed -- --reset-password` resets it. |
| `CLOUDINARY_*` | Image storage (server-side only; never exposed to the browser). |

## Deploy (Vercel)

1. Create a MongoDB Atlas cluster, allow Vercel's IPs (or `0.0.0.0/0`).
2. Add the 7 environment variables in the Vercel project settings.
3. Run `npm run seed` once locally against the production `MONGODB_URI`.
4. Deploy. Log in at `/admin`, then in **Paramètres** set the logo, contact details, delivery fees and Instagram URL; add categories, then products.

## Architecture

- `app/(store)` public storefront · `app/admin` dashboard (protected by `middleware.ts` **and** server-side `requireAdmin()` checks in every action / route handler) · `app/api` REST endpoints (orders, products, categories, uploads, Excel export, Auth.js).
- `models/` Mongoose schemas (Admin, Product, Category, Order, Customer, Review, StoreSettings, Subscriber) with indexes on slugs, SKUs, order numbers, statuses and dates.
- `actions/` server actions (all validated with Zod, all admin-only except reviews/newsletter).
- `lib/order-service.ts` creates orders: prices and delivery fee are recomputed server-side from MongoDB, stock is decremented atomically (`$elemMatch` + `$inc`), product data is snapshotted into the order, and the order reference (`BQ-YYMMDD-XXXXXX`) is protected by a unique index with retry.
- Cancelling an order restocks its items exactly once (conditional update); `CANCELLED` is a terminal status.
- i18n: French (LTR, default) and Arabic (RTL) via the `belqis-locale` cookie; products and categories accept Arabic translations.
