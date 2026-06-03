# Jiha Studios — Operations App

Booking, client CRM, calendar, equipment checkout, staff, invoices and expense tracking for Jiha Studios (Ibadan).

Built with **Next.js 15 (App Router) + Supabase + Tailwind**. Deploys to Vercel in a few clicks.

---

## What's inside

### Public site
- `/` — landing page with service catalog
- `/book` — three-step booking flow (service → date/time → details). Picks a room automatically, blocks already-booked slots in real time, submits a pending booking.
- `/book/confirmation` — booking received page

### Admin (login required)
- `/admin` — dashboard with today's schedule and monthly revenue/expenses
- `/admin/calendar` — week-view calendar across all rooms
- `/admin/bookings` — list with one-click confirm / cancel / mark done / generate invoice + WhatsApp link
- `/admin/clients` — searchable client database with tags, history, lifetime value, WhatsApp quick-link
- `/admin/services` — manage the service catalog (price, deposit, duration, active/inactive)
- `/admin/rooms` — manage physical rooms
- `/admin/staff` — staff directory with WhatsApp links
- `/admin/equipment` — inventory + checkout/check-in log
- `/admin/invoices` — list view, detail/receipt page with print-to-PDF, record payments
- `/admin/expenses` — log expenses, see monthly P&L and breakdown by category

---

## Setup

### 1. Install
```bash
npm install
```

### 2. Supabase
1. Create a free project at https://supabase.com
2. In **SQL Editor**, paste and run [`supabase/migrations/0001_initial.sql`](./supabase/migrations/0001_initial.sql). It creates all tables, RLS policies, the room double-booking constraint, the invoice number generator, and seeds 3 rooms + 4 services.
3. In **Authentication → Providers**, enable email/password.
4. In **Authentication → Users**, click **Add user** to create your first admin (any email + password). Anyone with a Supabase Auth account can log in to the admin — keep this list short.
5. Grab your keys from **Project Settings → API**.

### 3. Environment
```bash
cp .env.local.example .env.local
```
Fill in:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (only needed if you add server-side admin tasks later)
- `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` / `PAYSTACK_SECRET_KEY` — optional for now; deposit payments are recorded manually in this MVP
- `NEXT_PUBLIC_STUDIO_NAME`, `NEXT_PUBLIC_STUDIO_PHONE`, `NEXT_PUBLIC_STUDIO_CURRENCY` (`NGN`), `NEXT_PUBLIC_STUDIO_TIMEZONE` (`Africa/Lagos`)

### 4. Run
```bash
npm run dev
```
Open http://localhost:3000. Click **Staff login** to reach `/login`.

---

## How the WhatsApp automation works (right now)

Every place the admin sees a customer phone number, there's a small WhatsApp button. Clicking it opens a pre-filled wa.me link — booking confirmations, reminders, receipt nudges. Templates live in [`lib/whatsapp.ts`](./lib/whatsapp.ts).

**Upgrading to true automation** (sending without clicking) needs Meta's WhatsApp Cloud API:
1. Register Jiha Studios as a Meta Business
2. Create a WhatsApp Business app and get a permanent access token
3. Add a Vercel cron route that runs every hour to send reminders for upcoming sessions
4. Swap the wa.me link calls for `fetch('https://graph.facebook.com/v18.0/.../messages', …)`

---

## How invoices and receipts work

- Create from a booking: **Bookings → Invoice** button. It auto-generates a numbered invoice using the `gen_invoice_number()` Postgres function (format: `INV-YYYYMM-####`).
- Open the invoice detail to record partial or full payments. Status updates to `paid` when the balance hits zero.
- Hit **Print / Save PDF** — the browser's print dialog produces a clean receipt (CSS uses `print:` Tailwind utilities to hide the chrome).

---

## How double-booking is prevented

The `bookings` table has a Postgres `EXCLUDE` constraint on `(room_id, tstzrange)`. Any insert that overlaps an existing pending/confirmed booking in the same room fails with error code `23P01`, which the booking action surfaces to the user as "Sorry, that slot was just taken."

---

## Adding Paystack deposits (when ready)

The schema has `bookings.paystack_reference` and `deposit_paid` fields ready. To wire it up:
1. Sign up at https://paystack.com and verify the business
2. Use Paystack Inline JS on the confirmation page to take a deposit immediately after booking
3. Set up a Paystack webhook (`POST /api/paystack/webhook`) that verifies the signature and sets `deposit_paid = true, status = 'confirmed'`

Until then, deposits are tracked manually — confirm a booking in `/admin/bookings` after you see the transfer.

---

## Deploying to Vercel

1. Push this folder to a GitHub repo
2. Import on https://vercel.com
3. Add the same `.env.local` values as Vercel environment variables
4. Ship it

Vercel's free tier and Supabase's free tier are both more than enough for a single studio.

---

## Known limitations / what's next

- Public booking form trusts user input (Zod-validated but not rate-limited). Add Cloudflare Turnstile or a simple per-IP throttle if spam becomes an issue.
- No file gallery yet (planned next): private Supabase Storage bucket per client with a magic link.
- No SMS fallback — WhatsApp only.
- All staff with a Supabase Auth account get full admin. For role separation, add a `staff.role` check to RLS policies.

---

## Tech notes

- Server components fetch from Supabase using cookies → SSR-friendly, no extra API layer
- Server Actions handle mutations; revalidatePath keeps lists fresh
- shadcn-style UI primitives in `components/ui/` (small hand-written set, not the full library)
- Times are stored as `timestamptz` and rendered in the user's local timezone
- All money is `numeric(12,2)` in DB and formatted as ₦ in the UI

