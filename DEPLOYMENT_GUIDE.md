# Launching Dhigaa Fashions to Public Domain (dhigaafashions.com)

This guide walks you through deploying your production boutique e-commerce application to **https://dhigaafashions.com** with free SSL, global CDN, and automated zero-downtime updates.

---

## Architecture Overview

```
                      +-----------------------------+
                      |   Domain: dhigaafashions.com |
                      +--------------+--------------+
                                     |
                                     v
                        [ Vercel Edge Global CDN ]
                        (Free Auto SSL, Next.js 14)
                                     |
                +--------------------+--------------------+
                |                                         |
                v                                         v
   [ Customer Storefront ]                     [ Executive Admin Suite ]
   - 3D Floating Silk Cloth Hero               - Live Sales Dashboard
   - 24 Saree & Handloom Catalog               - Order Fulfillment & Invoicing
   - Razorpay Online Checkout                  - Tailor & Bridal Manager
   - WhatsApp Enquiries (+91 9092806555)       - Live Theme Editor
                |                                         |
                +--------------------+--------------------+
                                     |
                                     v
                       [ Cloud Serverless Postgres ]
                         (Neon.tech or Supabase.com)
```

---

## Step 1: Create a Free Cloud PostgreSQL Database (2 Minutes)

Because Vercel runs on serverless architecture across the globe, SQLite (`dev.db`) is replaced with a free cloud PostgreSQL database:

1. Go to **[Neon.tech](https://neon.tech)** (or **[Supabase.com](https://supabase.com)**).
2. Sign in with GitHub or Google and click **Create Project**.
3. Name your project: `dhigaa-fashions` (Region: `AWS Asia Pacific - Mumbai / Singapore`).
4. Copy the **Connection String** (it looks like):
   ```
   postgresql://dhigaa_owner:secret_password@ep-cold-star-123456.ap-southeast-1.aws.neon.tech/dhigaa?sslmode=require
   ```

---

## Step 2: Switch Prisma to PostgreSQL & Migrate

In your terminal or project folder:

1. Open `prisma/schema.prisma` and change line 7 from:
   ```prisma
   provider = "sqlite"
   ```
   to (and add `directUrl`, used for schema changes):
   ```prisma
   provider  = "postgresql"
   url       = env("DATABASE_URL")
   directUrl = env("DIRECT_URL")
   ```

2. Set both URLs in `.env`. On Vercel every serverless function opens its own
   connections, so the app must use the provider's **pooled** URL (Neon: the
   `-pooler` host; Supabase: port 6543) with `pgbouncer=true&connection_limit=1`.
   Without this, a traffic spike exhausts the database's connection limit.
   ```bash
   DATABASE_URL="postgresql://USER:PASSWORD@POOLED-HOST/dhigaa?sslmode=require&pgbouncer=true&connection_limit=1"
   DIRECT_URL="postgresql://USER:PASSWORD@DIRECT-HOST/dhigaa?sslmode=require"
   ```

3. Push the schema and seed the initial boutique data:
   ```bash
   npx prisma db push
   node prisma/seed.js
   ```
   *(This creates all database tables and indexes, seeds the curated products from `products.csv`, and creates the admin account `dhigaafashions@gmail.com`. Set `SEED_ADMIN_PASSWORD` first, or copy the random temporary password the seed prints — it is shown only once.)*

---

## Step 3: Deploy to Vercel (2 Minutes)

### Option A: Via GitHub (Recommended)
1. Initialize git and commit:
   ```bash
   git init
   git add .
   git commit -m "feat: launch Dhigaa Fashions production boutique"
   ```
2. Create a new repository on your GitHub account (e.g., `dhigaa-fashions`).
3. Push your repository:
   ```bash
   git remote add origin https://github.com/YOUR_USERNAME/dhigaa-fashions.git
   git branch -M main
   git push -u origin main
   ```
4. Go to **[vercel.com](https://vercel.com)**, sign in with GitHub, and click **Add New > Project**.
5. Select the `dhigaa-fashions` repository.
6. Under **Environment Variables**, add:
   - `DATABASE_URL` = *(pooled PostgreSQL URL, see Step 2)*
   - `DIRECT_URL` = *(direct PostgreSQL URL)*
   - `JWT_SECRET` = *(a new random value of 48+ characters — generate with `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`. The app refuses to start sign-ins in production without one.)*
   - `NEXT_PUBLIC_APP_URL` = `https://dhigaafashions.com`
   - `RAZORPAY_KEY_ID` / `NEXT_PUBLIC_RAZORPAY_KEY_ID` = *(Your Razorpay Key Id)*
   - `RAZORPAY_KEY_SECRET` = *(Your Razorpay Key Secret)*
   - `RAZORPAY_WEBHOOK_SECRET` = *(the secret you set on the Razorpay webhook, Step 7)*
   - `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` = *(recommended, Step 7)*
   - `NEXT_PUBLIC_GA_ID` = *(optional, Google Analytics 4 measurement ID)*
7. Click **Deploy**. Vercel will build and assign a live URL in ~60 seconds.

### Option B: Direct CLI Deployment
If you prefer not using GitHub:
```bash
npx vercel
```
Follow the interactive prompts to log in, link the project, and deploy. Then run:
```bash
npx vercel --prod
```

---

## Step 4: Connect Domain `dhigaafashions.com` (1 Minute)

1. In your **Vercel Project Dashboard**, navigate to **Settings > Domains**.
2. Type `dhigaafashions.com` and click **Add**.
   - Vercel will also suggest adding `www.dhigaafashions.com` (Select **Redirect dhigaafashions.com to www.dhigaafashions.com** or vice versa).
3. Vercel will display the exact DNS records needed.

---

## Step 5: Configure DNS at Your Domain Registrar

Log in to wherever you purchased **dhigaafashions.com** (GoDaddy, Namecheap, Hostinger, Cloudflare, Google/Squarespace):

Go to **DNS Management / DNS Records** and add:

| Type | Name / Host | Value / Target | TTL |
| :--- | :--- | :--- | :--- |
| **A** | `@` | `76.76.21.21` | Auto / 1 Hour |
| **CNAME** | `www` | `cname.vercel-dns.com.` | Auto / 1 Hour |

> [!NOTE]
> DNS propagation typically takes between 2 to 30 minutes. Once detected, Vercel automatically generates and installs an SSL certificate for free. Your boutique will be live and secure at `https://dhigaafashions.com`!

---

## Step 6: Post-Launch Admin Verification

1. Go to `https://dhigaafashions.com/admin/login`
2. Sign in with:
   - **Email:** `dhigaafashions@gmail.com`
   - **Temporary Password:** the value of `SEED_ADMIN_PASSWORD`, or the random one printed by the seed
3. The platform will automatically prompt you to set your new permanent, secure password on first login.
4. Access the **Live Theme Editor**, review live incoming orders, manage custom tailoring requests, and inspect real-time sales metrics.

---

## Step 7: Production Hardening (do before taking real orders)

1. **Rotate every secret that was ever committed.** `.env` used to be tracked in git, so its
   values are in the repository history. Generate a new `JWT_SECRET`, roll the Razorpay key
   secret in the Razorpay dashboard, and set a new webhook secret. Never commit `.env`.
2. **Razorpay webhook.** Razorpay Dashboard → Settings → Webhooks → Add:
   - URL: `https://dhigaafashions.com/api/webhooks/razorpay`
   - Secret: same value as `RAZORPAY_WEBHOOK_SECRET`
   - Events: `payment.captured`, `order.paid`, `payment.failed`

   This marks orders paid even when a shopper closes the tab right after paying.
3. **Shared rate limiting.** Create a free Redis database at [upstash.com](https://upstash.com)
   and set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. Without them, login and
   form limits are counted per serverless instance and are only best-effort.
4. **Uptime monitoring.** Point a monitor (UptimeRobot, Better Stack) at
   `https://dhigaafashions.com/api/health`; it returns 200 only when the app and database are up.
5. **Backups.** Turn on point-in-time recovery / daily backups in your Postgres provider and
   do one test restore.
6. **Search engines.** Submit `https://dhigaafashions.com/sitemap.xml` in Google Search Console
   and Bing Webmaster Tools.

See `LAUNCH_CHECKLIST.md` for the full pre-launch list.
