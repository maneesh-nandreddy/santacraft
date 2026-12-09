# 🎁 SantaCraft

A mobile-first web app for a solo seller of personalised Christmas / Secret Santa gifts.
Buyers fill a short form → the order lands in your **WhatsApp** (pre-formatted) and your **dashboard**; they pay a 50 % advance by **UPI**; you track every order to delivery, manage stock, and watch profit against your goal.

Everything runs on free tiers: **Next.js 16 · Supabase (Postgres, Auth, Storage) · Vercel**. No paid WhatsApp API, no payment gateway.

| Public (no login) | Admin (login) |
|---|---|
| `/order` – order form (`?ref=CODE` pre-fills a referral) | `/admin` – dashboard & profit goal |
| `/order/done/<token>` – UPI QR + "Send on WhatsApp" | `/admin/orders` – Kanban board + table, order detail |
| `/status/<token>` – private order progress | `/admin/products` – items, gift bundles, stock history |
| | `/admin/suppliers`, `/admin/customers`, `/admin/ideas` |
| | `/admin/money` – profit, expenses, ambassadors · `/admin/settings` |

---

## 1. Run it on your computer (beginner steps)

**You need:** [Node.js 20+](https://nodejs.org) and a free [Supabase](https://supabase.com) account.

### 1.1 Create the Supabase project
1. supabase.com → **New project** (pick a region near you, save the database password).
2. **Project Settings → API**: copy the *Project URL*, the *anon public* key and the *service_role* key.
3. **Project Settings → Database → Connection string → URI**: copy it and put your password in.
4. **Authentication → URL Configuration**: set *Site URL* to `http://localhost:3000` and add `http://localhost:3000/auth/callback` under *Redirect URLs* (you'll add your Vercel URL later).

### 1.2 Configure and start
```bash
npm install
cp .env.example .env.local     # then paste the 4 values from step 1.1
npm run db:migrate             # creates tables, security rules, functions
npm run db:seed                # optional: realistic sample data
npm run dev                    # http://localhost:3000
```
Open **/login**, enter your email, click the magic link. **The first person to sign in becomes the admin.** Others can only get in if you invite them in *Settings → Team*.

### 1.3 First-time settings (2 minutes)
Admin → **Settings**: set your WhatsApp number (10 digits), UPI ID + payee name, gift tiers & prices, advance %, order cutoff date and profit goal. Share `yoursite/order` on WhatsApp. 🎉

> Prefer clicking? Instead of `db:migrate` you can paste each file in `supabase/migrations/` (in order) into Supabase → **SQL Editor** → Run.

---

## 2. Deploy to Vercel (free)
1. Push this repo to GitHub (already done if you're reading this there).
2. vercel.com → **Add New → Project** → import the repo. Framework is auto-detected.
3. **Environment Variables** – add all of:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL` (your Vercel URL, e.g. `https://santacraft.vercel.app`).
   (`DATABASE_URL` is only needed on your computer for migrations.)
4. **Deploy**.
5. Back in Supabase → **Authentication → URL Configuration**: set *Site URL* to the Vercel URL and add `https://<your-app>.vercel.app/auth/callback` to *Redirect URLs*.
6. Open the site on your phone → browser menu → **Add to Home Screen**. It now opens like an app (PWA).

Free-tier note: the Supabase free project pauses after ~1 week of inactivity – open the dashboard to wake it. During the Christmas rush you'll be using it daily, so that won't matter.

---

## 3. How it works (the important rules)
- **Order flow:** `NEW → ADVANCE_PAID → SOURCING → PACKING → READY → DELIVERED` (+ `CANCELLED`). Marking the advance paid moves `NEW → ADVANCE_PAID` automatically.
- **Stock:** moving an order to **Packing** deducts its gift-plan items; stepping back or cancelling restores them. You're warned (and can override) if stock is short. Done atomically in the database (`change_order_status`).
- **Money:** stored as integer **paise**, shown as `₹1,299`. All dates use **Asia/Kolkata**.
- **Profit** = paid revenue − cost of goods (items in orders that reached Packing) − ambassador commissions − non-stock expenses. Stock purchases show separately because they reach profit through cost of goods.
- **Security:** Row Level Security is on every table. Public visitors have *no* table access; the order form and status page run on the server (validated with Zod, rate-limited per IP/phone, honeypot field). `/status/<token>` returns only progress info through a `security definer` function. Helpers can manage orders & stock but not money, profit or settings.
- **Photos** go in the public `photos` bucket under random file names (staff-only upload).
- **WhatsApp:** buttons open `wa.me` links with filled-in templates (edit them in Settings; placeholders like `{buyer}`, `{colleague}`, `{order_no}`, `{amount}`).

## 4. Scripts
| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm test` | Vitest unit tests (money, margin, stock, UPI/WhatsApp links, profit) |
| `npm run test:e2e` | Playwright: places a real order on a 360 px phone (needs `.env.local` + `npm run db:seed`) |
| `npm run db:migrate` / `db:seed` | Apply SQL migrations / load sample data (`-- --force` wipes first) |
| `npm run assets` | Re-generate icons, logo, OG image and placeholders in `public/` |

## 5. Project layout
```
src/app/            routes (public pages, /admin/*, /api/export)
src/actions/        Server Actions (all mutations)
src/schemas/        Zod schemas shared by client forms and server actions
src/lib/            money, margin, stock, profit, upi, whatsapp, notes, time (pure + tested)
src/components/     shared UI (+ shadcn/ui in components/ui)
supabase/migrations SQL: schema, RLS, functions, default templates
scripts/            migrate, seed, generate-assets
tests/              unit (Vitest) + e2e (Playwright)
```

## 6. Troubleshooting
- **"Setup required" page** → `.env.local` is missing or the dev server wasn't restarted.
- **Magic link opens localhost / fails** → check *Site URL* and *Redirect URLs* in Supabase Auth settings.
- **"No access yet" after login** → someone else signed in first and is the admin; ask them to invite your email.
- **Order form says "Orders aren't open yet"** → run the migration (it creates the settings row) and check `SUPABASE_SERVICE_ROLE_KEY`.
