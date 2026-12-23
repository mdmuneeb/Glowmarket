# Glowmarket — Botanical Skincare & Agentic E-Commerce

Full-stack Next.js (App Router) skincare e-commerce platform backed by **Supabase** (PostgreSQL + Auth + RLS), **Vercel** deployment, **live agentic commerce endpoints**, and an **OpenRouter-powered AI skincare concierge**.

## Features

- **Storefront:** Editorial homepage, category browsing, live search, skin-type & sort filters, product detail pages with key ingredients and usage steps.
- **Persistent Bag & Confirmed Checkout:** Database-backed shopping cart with slide-over drawer, `$75` free shipping threshold, and a 2-step simulated checkout requiring explicit user confirmation before payment (`create_order_from_cart` atomic Postgres RPC).
- **Customer Auth & Orders:** Sign up, sign in, protected routes, and order history with status badges.
- **Admin Dashboard (`/admin`):** KPI overview, full product CRUD (add, edit, delete, stock, featured/active toggles), and order fulfillment status management.
- **AI Skincare Chatbot (OpenRouter):** Floating **Lumi Skincare AI** widget grounded in live Supabase product data via `POST /api/chat` with recommended product cards.
- **Live Agentic Endpoints:**
  - `/agenticweb.md` — dynamic discovery manifest using the deployed URL
  - `/llms.txt` — AI-readable catalog summary
  - `/api/openapi.json` — OpenAPI 3.1 REST specification
  - `/api/mcp` — HTTP JSON-RPC 2.0 MCP server (`search_products`, `get_product`, `list_categories`)

## Setup Steps

### 1. Supabase Database & Seed Data
1. Open your Supabase Dashboard → **SQL Editor**.
2. Run [`supabase/schema.sql`](supabase/schema.sql).
3. Run [`supabase/seed.sql`](supabase/seed.sql).
4. *(Optional for easier testing)* Under **Authentication → Providers → Email**, you can disable **Confirm email** so new accounts sign in immediately.
5. `zafarmuhammadmuneeb63@gmail.com` is automatically assigned the `admin` role in `supabase/schema.sql` when signing up. To promote a different account in SQL Editor:
   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```

### 2. Environment Variables (`.env` / Vercel)
```env
OPENROUTER_API_KEY=your_openrouter_api_key
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_publishable_or_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_secret_or_service_role_key
```

### 3. Local Development
```bash
npm install
npm run dev
```

### 4. Deploy to Vercel
1. Push this repo to GitHub (`.env` is gitignored!).
2. Import into Vercel and add the same environment variables in **Project Settings → Environment Variables**.
3. Deploy — your live URL automatically powers `/agenticweb.md`, `/llms.txt`, `/api/openapi.json`, `/api/mcp`, and `/api/chat`.
