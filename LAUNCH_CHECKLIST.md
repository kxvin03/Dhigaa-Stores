# Launch checklist

These are the launch tasks that need a person: accounts, dashboards and real devices. The code-side
work (security headers, rate limits, SEO, sitemap, error pages, webhook, health check) is
already in the app. Setup details are in `DEPLOYMENT_GUIDE.md`.

## Do first
- [ ] Rotate every secret from the old committed `.env`: `JWT_SECRET`, Razorpay key secret, webhook secret. The old values are still in the GitHub history.
- [ ] Commit the security and SEO changes; the removal of `.env` from git is already staged
- [ ] Run `npm run prisma:push` to apply the new database indexes locally; on production they're created when you push the schema
- [ ] Check that your local `.env` has a `JWT_SECRET` of at least 32 characters, otherwise sign-in fails under `npm start`

## Follow-ups from the security pass
- [ ] Decide on the Next.js 15 upgrade: `npm audit` reports Next.js 14 advisories that have no 14.x fix
- [ ] Upgrade `jspdf` to clear the `dompurify` advisory (major version; re-test invoice PDFs afterwards)
- [ ] Add ESLint (`npm i -D eslint eslint-config-next@14`), then run `npm run lint` and fix what it finds
- [ ] Add Playwright tests for checkout, admin login and the mobile layout
- [ ] Pay one order with real Razorpay **test** keys and `ALLOW_TEST_PAYMENTS=false`, so the real signature check runs end to end. So far only simulated payments have been tested.
- [ ] Enforce stock at checkout: orders don't currently check or reduce `stock`, so a sold-out saree can still be ordered
- [ ] Load the full catalogue locally (`npm run prisma:seed`); the local DB has only 2 test products
- [ ] Gift Finder links to three hard-coded product slugs; make it pick products from the database so renaming a product can't break it

## Security
- [ ] Set all production environment variables in Vercel (see `.env.example`)
- [ ] Admin and staff have changed their seed passwords; delete any test accounts
- [ ] Upstash Redis is connected, so rate limits hold across serverless instances

## Payments
- [ ] Razorpay account KYC is approved and **live** keys are set (`rzp_live_…`)
- [ ] Razorpay webhook is created (`/api/webhooks/razorpay`; events `payment.captured`, `order.paid`, `payment.failed`)
- [ ] One real ₹1–₹10 order is paid end to end with live keys, appears as PAID in Admin → Orders, and is then refunded
- [ ] COD and store-pickup orders work, if they are enabled in Admin → Settings

## Domain, email and search
- [ ] `dhigaafashions.com` and `www` both resolve; one redirects to the other; HTTPS padlock shows
- [ ] `NEXT_PUBLIC_APP_URL` matches the final domain, because canonical links and the sitemap use it
- [ ] A domain email (e.g. `hello@dhigaafashions.com`) is set up, and the store email in Admin → Settings uses it
- [ ] Google Search Console: domain verified, `sitemap.xml` submitted
- [ ] Bing Webmaster Tools: sitemap submitted
- [ ] Google Business Profile is claimed for the Erode boutique and links to the site
- [ ] Google Analytics 4 is created and `NEXT_PUBLIC_GA_ID` is set; a test visit shows in Realtime
- [ ] Shared links show the right preview (test in WhatsApp and with https://www.opengraph.xyz)

## Content and quality
- [ ] Every product has real photos, a real description and correct prices
- [ ] Typo pass on the home, shop, product, policy and contact pages
- [ ] `npm run check:links` reports no broken links
- [ ] The contact form, bridal booking, home trial and stitching form each arrive in Admin
- [ ] The WhatsApp button opens a chat with the right number
- [ ] Privacy policy, terms, and shipping & returns describe what the store actually does

## Devices
- [ ] Phone (Android Chrome, iPhone Safari): home, shop, product, cart, checkout, payment popup
- [ ] Desktop Chrome, Safari and Edge
- [ ] Lighthouse (Chrome DevTools) on home and product pages: Performance, Accessibility, SEO ≥ 90 on mobile

## Operations
- [ ] Postgres backups / point-in-time recovery are on, and one test restore has been done
- [ ] An uptime monitor checks `/api/health` every 5 minutes and alerts by email or WhatsApp
- [ ] Product images are uploaded to Cloudinary rather than stored in the database once the catalogue grows past a few hundred photos
- [ ] Someone is named to watch Admin → Orders and WhatsApp during launch week
