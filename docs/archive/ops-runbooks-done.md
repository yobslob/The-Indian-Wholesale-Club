# Ops runbooks already done (history, moved from `docs/ops.md` on 2026-12-02)

Kept for the record and for a full rebuild from nothing; today's ops are in `docs/ops.md`.

## Going live the first time (the founder runs every step; Claude never touches production)
1. **Supabase:** create the production project in a US region. Database → Extensions: `pg_cron` and `pg_net` are
   created by the migrations. Auth → URL configuration: the site URL.
2. **GitHub → Settings → Secrets → Actions:** `SUPABASE_PROJECT_REF`, `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`,
   `VERCEL_DEPLOY_HOOK_URL` (and `EXPO_TOKEN` once the app is built, step 9).
3. **Vercel:** import the repo, root directory `apps/web`, region US (Washington, D.C., `iad1`). Environment variables:
   every web row of the table above with **production** values: the production Supabase URL and keys, Stripe **live**
   keys, `RESEND_*`, a new long random `EMAIL_OUTBOX_CRON_SECRET` (never a dev one), `ADMIN_EMAILS`, the site URLs (the
   `*.vercel.app` address until the domain, Q-9). Create a deploy hook (Settings → Git → Deploy Hooks) for step 2.
4. **Deploy:** Actions → Deploy → `deploy` (migrations to production, then the Vercel build). The first build reads the
   empty catalogue; that is fine.
5. **Data, once:** `pnpm prod:seed --url=<production DB URL> --allow-remote` (dry run), then again with `--apply`: the 36
   states (text as drafts), the categories and the pilot numbers. Never `seed/demo.sql`.
6. **Vault (SQL editor):** the two `vault.create_secret` lines of §Email timer, with the production site URL and the
   same secret as `EMAIL_OUTBOX_CRON_SECRET`.
7. **Stripe:** add the webhook endpoint `<site>/api/webhooks/stripe` for the live account (event `payment_intent.succeeded`) and put its signing secret in
   `STRIPE_WEBHOOK_SECRET` on Vercel (redeploy).
8. **In the admin:** sign up, then the admin bootstrap of §Database workflow; approve and switch on the launch states
   (Regions); fill Settings → Business and compliance details; import or source the first listings.
   The first admin account: Supabase → Authentication → Users → Add user → Create new user (tick "Auto Confirm User"),
   then in the SQL editor (the email in lowercase) `insert into public.admin_emails (email, note) values ('<email>', 'founder');` and
   `update public.profiles set role = 'admin', desk = 'us' where id = (select id from auth.users where email = '<email>');`,
   and the same email in `ADMIN_EMAILS` on Vercel (redeploy). Sign in at `<site>/admin`. Supabase → Authentication →
   URL configuration: the site URL is the production website, so sign-up and password emails link there.
   `pnpm launch:check --url=<production DB URL> --allow-remote` must then end "Ready to launch".
   **Sign-in emails (D-091, B4):** in the hosted project's Authentication settings, add `<production website>/**` to
   the Redirect URLs (the reset link comes back to `/auth/callback`), and paste the two templates from
   `supabase/templates/`: `sign-in-code.html` into **Magic Link** (subject "Your sign-in code"; it must show
   `{{ .Token }}`, the six digits) and `reset-password.html` into **Reset Password** (subject "Set a new password").
   Their wording is a draft (D-059 voice); local Supabase reads them from `supabase/config.toml`.
9. **The app** is not on Vercel: EAS builds it (the Deploy workflow's last job, Android only until there is an Apple
   Developer account). EAS cloud builds never see `apps/app/.env`: the four public settings live in the EAS
   "production" environment, set once from `apps/app` (`eas login` first):
   `eas env:create --environment production --visibility plaintext --name EXPO_PUBLIC_SUPABASE_URL --value <production Supabase URL>`,
   then the same for `EXPO_PUBLIC_SUPABASE_ANON_KEY` (the production anon key), `EXPO_PUBLIC_API_URL` (the production
   website) and `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY` (the live publishable key). All four are public by design (they ship
   inside the app). The Deploy workflow's `android_profile` input picks `preview` (an APK to install on a phone from the
   EAS build page) or `production` (an AAB for Google Play). The app's id is `com.indianwholesaleclub.app` (`app.json`,
   set by the founder on 2026-10-07); Google Play never lets it change after the first upload.

## Going live on the domain (the founder runs every step; launch QA DOM-1, E-1, L-1 – L-3, L-8, L-9, C-4)
`indianwholesaleclub.com` is the only address customers, Stripe, Supabase and the app should use: it survives any
Vercel or Supabase move. Check after each block with `node scripts/domain-check.mjs` (add
`--legacy=<old host>` for every old `*.vercel.app` name still up): it fails on any regression of the launch plan's
§0 table. Ids are the launch plan's (`docs/archive/launch-qa-plan.md`).
1. **Stripe webhook (DOM-1).** Stripe → Developers → Webhooks: the live endpoint is
   `https://indianwholesaleclub.com/api/webhooks/stripe` (events `payment_intent.succeeded` plus the refund, dispute
   and failed-payment events of F-3). A new endpoint has a new signing secret: Vercel `STRIPE_WEBHOOK_SECRET`, redeploy.
   Keep the old endpoint **disabled, not deleted**, for 7 days, then delete it.
2. **Old address (DOM-1, E-1).** Vercel → the project → Settings → Domains: the `*.vercel.app` name set to **no
   redirect** (Vercel's whole-host redirect sends the webhook and the app's API away too). Set `LEGACY_HOSTS` to that
   name (and, after a move, the new account's own `*.vercel.app` production name), redeploy. Then
   `curl -i -X POST https://<old host>/api/webhooks/stripe` → 400 "Missing signature" (served), and
   `curl -i https://<old host>/food` → 308 to the domain. A browser's first visit to an old page gets a short page that
   carries its bag to the domain (`#bag=`, `apps/web/lib/legacy-move.ts`), then 308 from then on.
3. **`www` (DOM-1).** Vercel → Domains: `www.indianwholesaleclub.com` → apex as **308 (permanent)**. Cloudflare
   records stay **DNS-only** (grey cloud): with the proxy on, every visitor's address becomes Cloudflare's and the rate
   limits (`apps/web/lib/rate-limit.ts`) would throttle all customers together.
4. **Support address (L-1).** Google Workspace: `support@indianwholesaleclub.com` (a group or alias). Vercel:
   `NEXT_PUBLIC_CONTACT_EMAIL` = it, rebuild; `/contact` must no longer say "coming soon". Stripe → Settings → Public
   details: support email, phone, website `https://indianwholesaleclub.com`, the statement descriptor (the founder's
   choice).
5. **Order emails (L-2).** Resend: the domain shows **Verified**. Vercel: `RESEND_FROM_EMAIL=orders@indianwholesaleclub.com`,
   rebuild. `pnpm launch:check` shows no stuck outbox rows (resend any that never went out). `dmarc@` exists in
   Workspace (or `rua` points at a DMARC report service); after 2 – 4 clean weeks, `p=quarantine`.
6. **Sign-in emails (L-3).** Supabase → Authentication → SMTP: Resend's SMTP (`smtp.resend.com`, sender
   `noreply@indianwholesaleclub.com`); Supabase's own mail server reaches only the team. Test sign-up, a sign-in code
   and a password reset with a Gmail and an Outlook address that are not on the team: inbox, not spam.
7. **Supabase URLs (L-8).** Authentication → URL configuration: Site URL `https://indianwholesaleclub.com`; Redirect
   URLs `https://indianwholesaleclub.com/**` and `https://www.indianwholesaleclub.com/**` (keep the vercel.app entry a
   month). Vault `iwc_site_url` = the domain (§Email timer: `vault.update_secret`, or delete and create it again).
8. **Stripe account (L-9).** Settings → Payment method domains: `indianwholesaleclub.com` and `www.` (Apple Pay needs
   them). Radar: block when the CVC fails, review when the ZIP fails. Receipts on; payouts and bank verified. Two-step
   sign-in on Stripe, Vercel, Supabase, GitHub, Cloudflare, Resend and Google Workspace.
9. **Photos (C-4).** Cloudflare R2 → the bucket → Custom domain `media.indianwholesaleclub.com` (same account). Vercel
   `PHOTO_STORE_PUBLIC_URL` = `https://media.indianwholesaleclub.com`, rebuild. Pages keep `/media/s/` (the rewrite now
   points at the custom domain), so no page and no CSP change. Check a photo twice: 200, then `x-vercel-cache: HIT`.
10. **The payment step (E-3).** On the live site: a card payment, Apple Pay (Safari), Google Pay (Chrome), Link and a
    3-D Secure card with the browser console open: no "Content Security Policy" errors. Violations also arrive in the
    runtime logs as `csp.violation` (`apps/web/app/api/csp-report/route.ts`). HSTS stays as it is: no submission to
    the preload list until every subdomain answers over HTTPS.
11. **Search engines (L-10, optional).** Google Search Console and Bing: a domain property, submit
    `https://indianwholesaleclub.com/sitemap.xml` (an index of parts of 5,000 listings).

## Demo round and placeholders (D-078, D-108; done)
Production has no placeholder listings left (checked on the copy of 2026-10-21). The demo round and the placeholder
clearing are in `docs/archive/ops-demo-round.md`; its tools left the repo with D-187 (plan R-4). `catalogue/` and
`supabase/seed/*` stay as the local test data.

## Photos: moving the older photos out of Supabase (done 2026-10-21)
**Move the older photos** (from a computer; every download counts as Supabase egress, 5 GB a month free, so each
run stops at `--max-gb`, default 2.5):
6. A file outside the repo, e.g. `C:\iwc\move.env`, with `NEXT_PUBLIC_SUPABASE_URL` (production),
   `SUPABASE_SERVICE_ROLE_KEY` (Supabase → Project Settings → API keys) and the four `PHOTO_STORE_*` lines.
7. `pnpm photos:move -- --env=C:\iwc\move.env --allow-remote --dry` (says which database and how many), then
   `pnpm photos:move -- --env=C:\iwc\move.env --allow-remote --review=30` (D-142: reads 30 live listings, changes
   nothing, and puts each photo it would drop beside the one it keeps in `.checks/photo-repeats/`; about 25 MB of
   egress), then `pnpm photos:move -- --env=C:\iwc\move.env --allow-remote`. Most needed first: live listings' main
   photos (1.1 GB), then each live listing whole (4.3 GB), drafts (1.9 GB), archived, album, state and review photos.
   A listing's repeats (Amazon's 500-pixel previews, about a third of the photos) are dropped as it moves: the
   full-size file stays, in the first one's place. It removes moved and dropped photos' old files 10 minutes later
   (cached store pages may name them until then). Check Supabase → Usage → Egress before each run; run again (next
   month if needed) until it moves 0.
8. `pnpm photos:move -- --env=C:\iwc\move.env --allow-remote --clean` downloads nothing: it removes Supabase files no
   row names and older than a day (abandoned uploads, the WebP copies of 2026-10-19; 40 files, 18 MB, on 2026-10-20; it lists 1,000 files a request, about a minute).

