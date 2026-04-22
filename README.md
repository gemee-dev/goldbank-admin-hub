# GoldBank Admin Hub

A production-grade web-based admin dashboard for managing a gold-backed digital savings platform. Built with TanStack Start and deployed on Netlify, this system gives administrators full control over users, transactions, payment verification, and gold price management.

## What It Does

The GoldBank Admin Hub serves as the high-authority control center for a fintech platform where users save in digital gold (ETB-backed). Admins can:

- **Monitor the platform** via a real-time dashboard showing total users, gold holdings, system balance, and pending items
- **Manage users** — view profiles, block/unblock accounts, reset balances, and change roles
- **Approve or reject transactions** — with balance updates applied automatically on approval
- **Verify payment requests** — the critical financial workflow where Telebirr/Mobile Banking deposits are reviewed and gold is credited to user accounts
- **Control gold pricing** — manually set the ETB/gram rate with full price history
- **View analytics** — charts for user growth, transaction volume, deposits vs. withdrawals, and status breakdowns
- **Manage admin security** — password changes, audit information, and system configuration

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | TanStack Start (React 19 + TanStack Router v1) |
| Build | Vite 7 |
| Styling | Tailwind CSS 4 |
| Charts | Chart.js + react-chartjs-2 |
| Icons | Lucide React |
| Database | Supabase (PostgreSQL) |
| Authentication | Supabase Auth (email/password) |
| Deployment | Netlify |

## Running Locally

### Prerequisites

- Node.js 18+
- A Supabase project with the GoldBank schema applied (see database setup)

### Setup

1. Clone the repository and install dependencies:

```bash
npm install
```

2. Set the Supabase service role key as an environment variable. Create a `.env` file:

```env
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

> The Supabase URL and anon (publishable) key are already configured in `src/lib/supabase.ts`. Only the service role key needs to be set via environment variable.

3. Start the development server:

```bash
npm run dev
```

The app runs on [http://localhost:3000](http://localhost:3000).

### Building for Production

```bash
npm run build
```

## Admin Login

Access the dashboard at `/login`. Use the bootstrap admin credentials configured in your Supabase instance.

After signing in, the system verifies the user has an `admin` or `super_admin` role in the `user_roles` table before granting access.

## Deployment (Netlify)

Set the following environment variable in your Netlify site settings:

| Variable | Value |
|----------|-------|
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase service role (secret) key |

The app deploys automatically via the Netlify + TanStack Start integration configured in `netlify.toml`.

## Architecture Notes

- **Server functions** (`src/server/*.functions.ts`) handle all financial logic server-side using the Supabase admin client — secrets never reach the browser
- **Client-side auth** uses the Supabase anon key to manage sessions via `localStorage`
- **Role-based access** is enforced at both the UI level (redirect if no session) and database level (RLS policies on admin tables)
- All financial operations (approve payment, update gold balance) are atomic and logged
