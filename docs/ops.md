# Ops: accounts, environments, env vars, database, deploy, the founder's tools, compliance

## Accounts and limits (D-147, D-215)
The code names no account: every address and key comes from the variables below, the GitHub secrets and the Vault, so
an account is a set of values, never a code change.

| Service | What runs there | Plan, and the limits that matter | Since |
|---|---|---|---|
| **Vercel** (second account, **Pro**) | the website `apps/web`, region `iad1`; the deploy hook the daily deploy calls | Pro (founder 2026-11-07, D-191): usage is drawn from the plan's monthly credit, then billed on demand (page-cache writes about $4 per 1M, function invocations $0.60 per 1M, image transformations $0.05 per 1,000; read the real numbers on Usage). Budget: **no on-demand charges** (`monitoring.md` §2), a Spend Management cap set to the plan's price | 2026-10-21 (Pro 2026-11-07) |
| **Supabase** (second project, **free**) | Postgres (every listing, order, account), Auth, Realtime, pg_cron timers, Vault | 500 MB database, 5 GB egress (plus 5 GB cached), 1 GB storage (only uploads in the minutes before their move to R2), 50,000 monthly active users, shared CPU with 500 MB of memory, **no backups**, paused after a week without requests. The tightest limits IWC has: budgets at about half | 2026-10-21/22 |
| **Cloudflare R2** (bucket `iwc-photos`, **paid tier**) | every photo as two AVIF copies, read through `/media/s/` on the site (D-141) | 10 GB stored, 1M writes and 10M reads a month free, then about $0.015 per GB-month, $4.50 per 1M writes, $0.36 per 1M reads; traffic never charged. 10.44 GB on 2026-11-17 (D-200): the founder pays past 10 GB | 2026-10-20 |
| **Cloudflare DNS** | `indianwholesaleclub.com` and `www` (308 to the apex at Vercel) | records **DNS-only** (grey cloud): proxied, every visitor would arrive from Cloudflare's addresses and the rate limits (`apps/web/lib/rate-limit.ts`) would throttle all customers together | go-live |
| **Resend** + **Google Workspace** | the store's emails from the domain (`RESEND_FROM_EMAIL`, Supabase Auth's SMTP through Resend); the team's mailboxes and the support address (`NEXT_PUBLIC_CONTACT_EMAIL`) on Workspace | Resend's plan limits per day and month (Resend → Usage) | go-live |
| **GitHub** `yobslob/The-Indian-Wholesale-Club` | the code, CI (`ci.yml`), the Deploy and Daily website deploy workflows | Actions minutes of the account's plan (2,000 a month free for a private repository) | 2026-09-23 |
| **Stripe**, **EAS** | payments (live keys); the Android build (EAS free plan: builds run out monthly) | per use | 2026-10-06 |
| **Google Analytics** | the website's visits, shopping steps and sales (property tag `GTM-P2KNV8Q9` = measurement ID `G-TKZ5N5G5KC`, web stream 16551275228); its tag never runs on the admin, sign-in, account, bag, checkout or order pages (D-228, D-223; §Search and metrics) | free | once `NEXT_PUBLIC_GA_ID` is set |
| **Vercel Web Analytics, Speed Insights** (free tier) | the same visits without cookies, Europe included (D-223) | $0.03 per 1,000 events from the Pro credit; Speed Insights 10,000 events a month, then it pauses | once `NEXT_PUBLIC_VERCEL_ANALYTICS` is `on` |
| **Google Merchant Center, Search Console** | free listings from `/feeds/google.tsv`; how Google sees the site (D-223) | free | setting up, 2026-12 |

### History: why these are the second accounts (D-215, the one full telling; other docs point here)
1. **The first Vercel account and Supabase project** (production from 2026-10-06) ran out of their free limits within
   two weeks: Vercel's image optimisation (5,000 a month; photos answered 402 on 2026-10-18), then its page-cache writes
   (208K of 200K by 2026-10-21: every admin edit and each of about 70 deploys rewrote all 5,852 product pages and the
   2 MB state pages), and Supabase's storage (7.9 GB of photos against 1 GB) with its egress.
2. **Saving them with our own Cloudflare R2:** no resizer, fixed AVIF copies (D-140); every photo in R2 (D-141); each
   picture once (D-142); narrow page refreshes, a daily deploy and card options on demand (D-145).
3. **Finally a new Vercel account and a new Supabase project** (2026-10-21/22, §Moving), both starting near zero. Vercel
   went to Pro on 2026-11-07. The first accounts are retired: nothing reads them.

**This time, by design:** a paid plan is no licence to waste. Vercel and R2 have a monthly spend budget, Supabase a
budget at about half of each free limit, all read weekly (`monitoring.md`); a change that adds page-cache writes,
database size, egress or R2 storage says so in its commit (CLAUDE.md).

## Environments
| Env | Web | DB | Notes |
|---|---|---|---|
| dev | `pnpm dev` on the founder's machine | **local Supabase** (Docker) via `apps/web/.env.local` | `next build` reads the DB (static pages), so the DB it points at must have the schema. `apps/web/.env` still points at the first hosted dev project (D-013), unused since local Supabase |
| prod | `https://indianwholesaleclub.com` (the second Vercel account; its `*.vercel.app` names move pages to the domain, `LEGACY_HOSTS`) | the second Supabase project, US East | hosted in the US (D-003). The Android app is built by EAS; iOS waits for an Apple Developer account |

## Environment variables
Names only. Values live in `.env` files that are **never committed**. The templates are `apps/web/.env.example` and `apps/app/.env.example`.
Reading `process.env.X` for a variable not listed here = add it here in the same commit.
| Variable | Used by | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | web | Supabase client (public) |
| `SUPABASE_SERVICE_ROLE_KEY` | web server only | service client for webhooks/jobs. Never in client code |
| `CHECK_LIVE_SITE` | `scripts/check.mjs` (`http` step) | optional: the live site's address; the step then fails when its first /clothing photo does not answer 200 (D-140) |
| `SUPABASE_TEST_DB_URL` | `scripts/db-test.mjs` | optional; defaults to local Supabase. Non-local hosts are refused unless `--allow-remote` is passed (never do that against production) |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | web | payments (test-mode keys in dev) |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `EMAIL_OUTBOX_CRON_SECRET` | web | email + outbox job (`POST /api/internal/email-outbox` with `Authorization: Bearer <secret>`; without email keys, emails wait in the outbox). The same secret guards the payment sweep (`POST /api/internal/payment-sweep`, F-2). The sender's domain is verified in Resend (D-215: orders come from the domain). For local tests before that, Resend accepts `onboarding@resend.dev` as the sender, delivering only to the Resend account's own address |
| `PHOTO_STORE_S3_URL`, `PHOTO_STORE_KEY_ID`, `PHOTO_STORE_SECRET`, `PHOTO_STORE_PUBLIC_URL` (`PHOTO_STORE_REGION`, default `auto`) | web (server only) | the photo store, Cloudflare R2 (D-141, §Photos). Without them photos stay in Supabase's storage (local development). Locally, Supabase's own S3 endpoint can stand in: the `web-photo-store` preview in `.claude/launch.json` |
| `VERCEL_ENV` | web (build) | set by Vercel; a `production` build without `PHOTO_STORE_PUBLIC_URL` stops (§Photos) |
| `NEXT_PHASE` | web (build) | set by Next; during a build a store read past the database's limit waits and tries again (`features/catalog/data.ts`) |
| `VERCEL_GIT_COMMIT_SHA` | web server | set by Vercel; the release (first 7 characters) in server-error alerts (`instrumentation.ts`, launch QA F-4, `monitoring.md` §5 step 5) |
| `ADMIN_EMAILS` | web server | admin email allowlist (D-006, INV-7) |
| `ADMIN_ALERT_WEBHOOK_URL` | web server | optional ops alerts |
| `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SITE_URL` | web | absolute URLs |
| `LEGACY_HOSTS` | web middleware (run time) | optional, comma separated host names (e.g. `the-indian-wholesale-club.vercel.app,<new project>.vercel.app`): their **pages** send GET/HEAD with 308 to `NEXT_PUBLIC_SITE_URL`, carrying the bag (E-1, `docs/archive/ops-runbooks-done.md` §Going live on the domain); `/api/*`, `/media/*`, `/auth/*`, `/_next/*`, files and every POST are served there as they are. Only `*.vercel.app` names reach the middleware; never list a preview address. Since D-233 every `*.vercel.app` name of the **production** deployment moves without being listed (`VERCEL_ENV`, once `NEXT_PUBLIC_SITE_URL` is the domain), so this can stay unset |
| `NEXT_PUBLIC_LOOK_PHOTOS` | web | optional; `off` turns off each look's own photos (D-194). Read at build time, so it needs a redeploy |
| `NEXT_PUBLIC_CONTACT_EMAIL` | web | support address shown on /contact and in emails (D-215: on Google Workspace). `CONTACT_EMAIL` is no longer read since R5 |
| `NEXT_PUBLIC_GA_ID` | web (build) | Google Analytics' measurement ID, `G-…` (D-228). Vercel's **Production** environment only: unset, there is no tag, no Google in the Content-Security-Policy and the privacy page says so. Anything but a `G-` ID stops the build. Read at build time, so it needs a redeploy |
| `GA_API_SECRET` | web server | Google Analytics' Measurement Protocol API secret (D-223): checkout steps and paid orders told by our server (`lib/measure.ts`). Production only. Unset: Google sees visits and the bag up to the bag page, no checkout and no sales |
| `NEXT_PUBLIC_VERCEL_ANALYTICS` | web (build) | `on` = Vercel Web Analytics and Speed Insights (D-223). Production only, after both are enabled in the Vercel project (else every visit asks for a script that is not there). Read at build time |
| `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY` | app | app clients |
| `STORE_PREVIEW` | browser tests | never set. The design work's own copy used it to open test pages that are not in this code; `e2e/storefront-refinements.spec.ts` reads it to check that `/preview/…` answers 404 (D-247) |
No longer read by any code (safe to delete from your own `.env` files): `CARRIER_WEBHOOK_SECRET`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`,
`RAZORPAY_KEY_SECRET`, `TRACKING_PROXY_API_URL`, `TRACKING_PROXY_API_KEY`, `DIRECT_URL`, `DATABASE_URL`, `CONTACT_EMAIL`.

**Pointing the web app at local Supabase:** create `apps/web/.env.local` (never committed; Next.js reads it before `.env`)
with `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321` and the local `anon key` / `service_role key` printed by
`npx supabase status`. Delete the file to go back to the hosted project.

**Running the app (dev, since R6):** copy `apps/app/.env.example` to `apps/app/.env` (never committed). A phone can't reach
the computer's `127.0.0.1`, so both addresses use the computer's LAN IP (`ipconfig` → IPv4 address): Supabase
`http://<LAN IP>:54321` with the local anon key, and the website `http://<LAN IP>:3000` (`pnpm --filter web dev`, which
serves checkout for the app). In development a local address in that file (localhost or a LAN IP) follows the
computer Metro is served from (`apps/app/lib/local-host.ts`), so a new Wi-Fi network or hotspot needs no edit; the Metro
terminal prints the addresses in use (`[iwc] Supabase: …`). Phone and computer on the same Wi-Fi; Windows may ask to allow Node.js and Docker on private
networks. Stripe: the same test publishable key as the web. Then `pnpm --filter app dev` and open it in Expo Go.
The app pins `@stripe/stripe-react-native` to the version Expo Go carries for SDK 52 (the JavaScript and Expo Go's native
module must match; B-9). After changing dependencies or `.npmrc`, start with `npx expo start --clear` (in `apps/app`) so
Metro drops its cache. The app's web target is not used (customers get the Next.js website); test on a phone.

**Email timer (C5, migration 17):** pg_cron calls the outbox job every minute through pg_net, but only after two Supabase
Vault secrets exist in that database (SQL editor, once per database; the values are never committed):
`select vault.create_secret('<site URL>', 'iwc_site_url');` and `select vault.create_secret('<EMAIL_OUTBOX_CRON_SECRET>',
'iwc_outbox_secret');`. The site URL is the deployed site for the hosted database, and `http://host.docker.internal:3000`
for the local one (the database runs in Docker). Without them, emails still go out right after the website's own
actions; those from the app's admin screens wait for the timer.
The same two Vault secrets drive the **payment sweep** (F-2, migration `20261108090200`): pg_cron `iwc-payment-sweep`
every 10 minutes checks (one index lookup) for an unreconciled checkout due a look and, only then, calls
`/api/internal/payment-sweep`; without the secrets it does nothing, and a paid customer whose device and webhook both
failed waits for a Stripe webhook resend. Its first run after deploy also looks at the last 2 days' unreconciled checkouts.
They also drive **Send home's daily rate** (D-206, migration `20261126090000`): pg_cron `iwc-send-home-rate` at 03:15 UTC
calls `/api/internal/send-home-rate`, which reads the day's US dollar to rupee rate from Frankfurter (the European
Central Bank's reference rate, `api.frankfurter.dev`, free, no key) and writes it with `set_send_home_rate` (refused
out of range or 10% from a recent rate). Admin → Send home shows the rate and can check it now. Without the secrets
or with the source down, the rate ages; past three days Send home closes by itself.
Since D-255 (migration `20261230090000`) the same call also reads **every currency prices are shown in** (Frankfurter's v2,
one request) and writes them with `set_fx_rates`: a jump over 10% is held, a rate over a week old is not shown (that country
sees US$). One of the two failing never stops the other. Admin → Countries shows each rate, what is held or old, and Check rates now.
The same check moves **the price rate** (D-220, migration `20261210090000`): when the day's rate reaches a new whole
rupee, `pricing_settings.price_inr_per_usd` takes it (10% away: held, Admin → Send home → Use it) and pg_cron
`iwc-reprice` is scheduled, re-pricing 500 listings a minute (`_reprice_step`) and unscheduling itself when done; its
last step calls `/api/internal/prices-moved` (the same secrets), which refreshes the store's pages once. Without the
secrets the prices still move; the pages catch up on their daily refresh.

## Search and metrics: the Google and Vercel set-up (D-228, D-223; the founder, once)
1. **Google Analytics** → Admin → Data streams → the web stream: *Configure tag settings* → automatic collection of user-provided data **off**;
   *Measurement Protocol API secrets* → Create → its value is `GA_API_SECRET`.
2. **Vercel** → the project → Analytics → Enable, and Speed Insights → Enable (the free tier, not Plus). Then Settings → Environment
   Variables, **Production only**: `NEXT_PUBLIC_GA_ID`, `GA_API_SECRET`, `NEXT_PUBLIC_VERCEL_ANALYTICS=on`. Deploy.
3. **Both founders, each browser and phone, once:** open `https://indianwholesaleclub.com/?metrics=off`.
4. **Google Analytics** → Admin → Events: mark `purchase` as a key event (also `begin_checkout`, `sign_up`). Custom definitions, event scope:
   `platform`, `area`, `button`, `link_text`, `problem`, `choice`, `filters`, `results` (a metric), `metric`, `landing_page`,
   `rating`: without them reports keep the events and hide these details. Product links: Search Console, Merchant Center.
5. **Search Console** → Sitemaps: `sitemap.xml`. Then URL inspection → Request indexing for `/`, `/food`, `/clothing`, `/home-and-gifts`, `/guides`.
6. **Merchant Center** → Data sources → Add product source → from a file at a link: `https://indianwholesaleclub.com/feeds/google.tsv`,
   fetched daily (**country: United States only**, English, free listings; D-231: the file carries the US price, and abroad the
   store's prices differ by the country's freight, so any other country is a wrong price to Google). Shipping: two services by the feed's `shipping_label` (`food`, `standard`) with Settings'
   delivery days; free from the free-shipping line, and below it the **most** a small order pays (Google allows more, never less; the
   retailer charge counts). Returns: none; `/shipping` says how a piece is replaced (D-235), so set Merchant Center's return policy to match.
7. **Bing Webmaster Tools** → Import from Search Console (Bing's index also feeds ChatGPT's search and Copilot).
8. **Looker Studio / Data Studio** → Create → Google Analytics and Search Console as sources: no code of ours.
9. **Bios and posts:** `indianwholesaleclub.com/ig` (Instagram), `/tt` (TikTok), `/fb`, `/x`, `/yt`, `/wa`, `/pin`; a page after it works too (`/ig/food`).
10. **One brand everywhere (D-258), on each profile:** the name exactly "The Indian Wholesale Club" (Facebook's page said "Indian Wholsale Club" on 2026-12-31), the same logo, and the store's address as the
   website link: a profile that links back is what lets Google and assistants tie it to the store. Then Search Console → URL inspection → `/` → Request indexing. A new profile goes into `SOCIAL_LINKS` (`apps/web/lib/site.ts`), nowhere else.

## Database workflow (from R3)
- Schema changes = a new file in `supabase/migrations/`. Never edit an applied migration.
- After every schema change: `npx supabase db reset`, then **`pnpm db:types`** (writes `packages/db/src/database.types.ts`,
  UTF-8), then commit it. Never edit that file by hand.
- **Local DB (Docker Desktop running):** `npx supabase start` once, then `npx supabase db reset` rebuilds it from
  migrations + seeds (`supabase/config.toml` `[db.seed]`: regions, categories, demo). Studio: http://127.0.0.1:54323.
- **DB tests:** `node scripts/check.mjs db` (= reset + `scripts/db-test.mjs`). It refuses non-local databases (the reset only ever touches local Supabase).
- **E2E tests:** `node scripts/check.mjs build e2e`. Once per machine: `pnpm --filter web exec playwright install chromium`.
  They read `apps/web/.env.local` (local Supabase URL + anon + service-role keys; Stripe **test** keys for the checkout
  flow) and refuse a non-local database or a live Stripe key. They add two accounts to the local database
  (`e2e-admin@iwc.test`, `e2e-customer@iwc.test`), test orders, and archived test products; `check.mjs db` resets it.
- **Hosted dev DB reset (done 2026-09-29 by the founder):** the hosted dev project now has the new schema and the seeds.
  To reset it again (allowed for dev, D-013; the founder runs it, Claude never does):
  `npx supabase link --project-ref <dev project ref>` (once), then `npx supabase db reset --linked`. This drops everything
  in the hosted dev DB and applies `supabase/migrations/`. The CLI output lists which seed files it ran (`--no-seed` skips
  them); the seeds include the dev demo data (placeholders, `dev_preview` on). Never run it against production.
- **Local admin in one step:** `pnpm dev:admin <email> <password> [us|india]` (`scripts/dev-admin.mjs`, local database only)
  creates or refreshes the account with the role and the `admin_emails` row. Run it again after every `check.mjs db`
  (the reset deletes local accounts). The website also needs the email in `ADMIN_EMAILS` in `apps/web/.env.local`.
- **Launch check (C8):** `pnpm launch:check` lists what still blocks going live (settings, placeholder or demo
  data, unapproved state text, the timers and Vault settings, stuck emails, open launch questions,
  TODO(founder) markers on customer pages). Read-only. For production: `pnpm launch:check --url=<db url> --allow-remote`.
- Admin bootstrap (after the person has signed up once): `insert into admin_emails (email) values ('<email>')` and
  `update profiles set role = 'admin', desk = 'us' | 'india' where email = '<email>'`, **and** add the email to the
  `ADMIN_EMAILS` env var. All three are required (INV-7). The app guard enforces role + env since R3 (the old
  code accepted either one).

## Deploy
Manual only (D-044): Actions → **Deploy** → Run workflow, type `deploy`. It pushes new migrations to the production
Supabase project (never the seeds), triggers the Vercel deploy hook and starts EAS builds (no store submission). Run it
only on a commit whose CI run is green. **The website alone** deploys once a day (D-145): Actions → **Daily website
deploy** runs at 09:00 UTC, and when `main` changed in the last day and that commit's CI run is green it calls the Vercel
deploy hook (Run workflow on it deploys now). `apps/web/vercel.json` turns off Vercel's own deploy on every push, so a
push to `main` reaches customers by the next morning. A change that needs a new migration still waits for the Deploy
workflow, run first. The Deploy workflow's secrets (`SUPABASE_PROJECT_REF`, `SUPABASE_ACCESS_TOKEN`,
`SUPABASE_DB_PASSWORD`, `VERCEL_DEPLOY_HOOK_URL`, `EXPO_TOKEN`) belong to production and are set only once it exists.
**CI** (`ci.yml`) runs `node scripts/check.mjs` on every push and pull request to `main`, on a local Supabase inside the
runner. Optional secrets: `STRIPE_TEST_PUBLISHABLE_KEY`, `STRIPE_TEST_SECRET_KEY` (test keys only, for the checkout flow).
**Live audit** (`live-audit.yml`, D-233) reads the live store every night at 10:30 UTC, no secrets (`GITHUB_STEP_SUMMARY` is
GitHub's own file for the run's summary): `monitoring.md` §2; by hand `pnpm live:audit`.
The old `NEXT_PUBLIC_SUPABASE_*` / `NEXT_PUBLIC_APP_URL` CI secrets are no longer read (B-15).

## Moving to new Vercel or Supabase accounts (the founder runs every step; last done 2026-10-21/22, D-215)
The code names no account: everything comes from the variables above, the GitHub secrets and the Vault. A move is
those values, nothing in the repo. The old account used 208K of Vercel's 200K page-cache writes by 2026-10-21, mostly
whole-store refreshes and deploys rewriting 2 MB state pages; D-145 cuts both, so a new account should stay under.
**Vercel (about 30 minutes, a few minutes offline):**
1. Old account: `vercel env pull C:\iwc\vercel-prod.env --environment=production` (outside the repo: the file holds
   every production secret), or copy each
   Production variable from Settings → Environment Variables.
2. New account (Pro: a site taking payments is commercial use, which Vercel's Hobby terms exclude). Import the GitHub repo: root directory `apps/web`, framework Next.js. If Vercel says the
   GitHub account is linked to another Vercel account, disconnect it in the old one (Account Settings →
   Authentication) first. Paste every variable of step 1 as Production. Settings → Functions → region `iad1`.
3. Settings → Git → Deploy Hooks → create one; put its URL in GitHub → Settings → Secrets → `VERCEL_DEPLOY_HOOK_URL`.
4. Deploy. Check the new `*.vercel.app` address: Home, a state, a product page, a photo (`/media/s/…`), `/admin`.
5. Keep the same address: delete the old project, then in the new one Settings → Domains → add
   `the-indian-wholesale-club.vercel.app`. If the name is not free, the new address must replace the old one in:
   `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_APP_URL` (redeploy), the Stripe webhook endpoint, Supabase → Authentication
   → URL configuration (site URL and Redirect URLs), the Vault's `iwc_site_url` (below), the EAS `EXPO_PUBLIC_API_URL`.
**Supabase (1 – 2 hours; only if the old project would be restricted):** the photos are in R2, so its storage holds
nothing to move. Supabase's guide "Backup and restore using the CLI" (Platform → Migrating within Supabase):
1. New account and project, US East. Its database password and connection string (Connect → Session pooler).
2. Stop changes: no imports, the sourcing runner off, for the hour.
3. `npx supabase@2.122.1 db dump --db-url <old> -f roles.sql --role-only`, then `-f schema.sql`, then
   `-f data.sql --use-copy --data-only -x "storage.buckets_vectors" -x "storage.vector_indexes"`, and the migration
   history: `npx supabase@2.122.1 db dump --db-url <old> -f history.sql --data-only --schema supabase_migrations`.
4. From the folder holding the four files (outside the repo: `data.sql` holds every account and address):
   `psql --single-transaction --variable ON_ERROR_STOP=1 --file roles.sql --file schema.sql --command "SET session_replication_role = replica" --file data.sql --command "create schema if not exists supabase_migrations; create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text); truncate supabase_migrations.schema_migrations" --file history.sql --command "NOTIFY pgrst, 'reload schema'" --dbname <new>`.
   One transaction: any error undoes it all and the new database stays empty (on 2026-10-21 `history.sql` alone
   failed, its table does not exist in a new project, and the build then said `store_home` was missing; a second time
   its rows were already there from `migration repair`, hence the truncate). Checked on a
   local Supabase 17 the same day: 8,032 listings, 82 migrations, the Realtime tables, about 5 seconds.
5. What no dump carries, in the SQL editor of the new project: the timers,
   `select cron.schedule('iwc-email-outbox', '* * * * *', 'select public._kick_email_outbox()');`, since search (D-160)
   `select cron.schedule('iwc-search-words', '17 */6 * * *', 'select public.refresh_search_words()');`, and since D-187
   `select cron.schedule('iwc-tidy', '37 8 * * *', 'select public._tidy()');` (the payment
   sweep's `iwc-payment-sweep` comes with its migration when it runs on the new project; restored after it, schedule
   it too: `select cron.schedule('iwc-payment-sweep', '*/10 * * * *', 'select public._kick_payment_sweep()');`, and
   likewise `select cron.schedule('iwc-send-home-rate', '15 3 * * *', 'select public._kick_send_home_rate()');`); check
   with `select jobname, schedule from cron.job;`. And the Vault (its key stays
   with the old project): the two `vault.create_secret` lines of §Email timer, with the new site URL.
6. Authentication: site URL, Redirect URLs, the two email templates (step 8 of `docs/archive/ops-runbooks-done.md` §Going live the first time). Accounts and passwords
   move with the data; everyone signs in again once.
7. New keys everywhere: Vercel `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY` (redeploy); GitHub secrets `SUPABASE_PROJECT_REF`, `SUPABASE_ACCESS_TOKEN`,
   `SUPABASE_DB_PASSWORD`; the hub PC's `tools/sourcing-runner/.env` (and the weight estimator's, the redo tools')
   `IWC_SUPABASE_URL`, `IWC_SUPABASE_ANON_KEY`; EAS `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, then a
   new app build; `move.env`.
8. Check: `pnpm launch:check --url=<new> --allow-remote`, then one real order (live keys refuse test cards), refunded
   from the admin. Pause the old project a week later.

**Moving to a new Vercel account (or Supabase project) after this** (the launch plan's "New Vercel account"): the order
matters, because the installed Android app has its addresses built in.
1. **First, the app:** EAS `EXPO_PUBLIC_API_URL=https://indianwholesaleclub.com` (and, if Supabase moves, the new
   `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY`), ship a build, and wait until installs have updated.
   **Never delete an old account before that:** every installed app still calling it would break.
2. New Vercel project from the same repo (§Moving to new Vercel or Supabase accounts): every variable of the table
   above, `LEGACY_HOSTS` with the new project's own `*.vercel.app` name, the deploy hook in GitHub's
   `VERCEL_DEPLOY_HOOK_URL`, on Pro. Move the domain (apex and `www`, still 308) to it.
3. `node scripts/domain-check.mjs https://<new>.vercel.app` before the domain moves, then
   `node scripts/domain-check.mjs --legacy=the-indian-wholesale-club.vercel.app` after (the old project serves its
   pages as 308 while it lives). The Stripe webhook already points at the domain, so it survives.
4. Supabase, if moved: §Moving's Supabase steps, then steps 6 – 7 of the domain runbook (`docs/archive/ops-runbooks-done.md` §Going live on the domain) again for the new project.
5. Only then delete the old accounts (keep their dumps outside the repo a month).

## Tools on the founder's machines
Nothing on the website depends on them: when a machine is off, work waits in the database. Each uses the `worker`
account, whose role can only run the `worker_*` functions (`data-model.md`).

### The worker account (the founder runs every step)
`tools/sourcing-runner`, `tools/weight-estimator`, `tools/photo-redo` and `tools/description-redo` sign in with one account whose
role is `worker`. Production has one. To make one on a new project, or on the **local** database (local Supabase Studio,
http://127.0.0.1:54323, nothing else makes a local one now):
1. Authentication → Add user: an email of your choice (e.g. a `+worker` alias) and a long password, "Auto confirm".
2. SQL editor: `update public.profiles set role = 'worker' where email = '<that email>';`.
3. The tool's `.env` (you write it, never committed): `IWC_SUPABASE_URL`, `IWC_SUPABASE_ANON_KEY` (the project's public URL and
   anon key, as in the app), `IWC_WORKER_EMAIL`, `IWC_WORKER_PASSWORD`.
`tools/photo-worker` no longer signs in: `worker.py` and its Task Scheduler task went with D-187 (`redo.py` and `redo_serve.py` stay,
its README says how they run). `tools/photo-worker/.env` is unused.

### Photo redo (D-163; the founder runs every step on production)
Every listing's photos made again on the laptop: `tools/photo-redo/README.md` (fetch, make, review, publish, and the R2
audit). Once: run the Deploy workflow (migration `20261102090000_photo_redo`), give the laptop the sourcing runner's
`.env` (or `tools/photo-redo/.env` with the same keys). **The models are only folders on the laptop (D-187):**
`C:\kod\iwc-photo-models\house-models\` (`IWC_MODELS` is the folder above it), `w-1\front.jpg` … for women, `m-1\front.jpg` … for men, `_…` set aside. To add a
model, add a folder with `front.jpg`; to remove one, remove its folder; any other name is skipped with a warning. With no usable
model, `redo.py --type clothing` stops before touching the work folder. Start with `--limit 30` per type and look at the review page.

### Food's tile pictures (D-259; the founder runs every step on production)
Once: the Deploy workflow for `20261231090000_food_tiles`. Then, and after any import of food without the runner's photo
service: the four commands of `tools/photo-redo/README.md` §Food's tile pictures. `undo --type cut` takes them off again.

### Description redo (D-178; the founder runs every step on production)
Every listing's summary and description written again on the laptop: `tools/description-redo/README.md` (fetch, make,
review, publish, and what the checks refuse). Once: run the Deploy workflow (migration `20261107090000_description_redo`);
the laptop needs the sourcing runner's `.env` (or `tools/description-redo/.env` with the worker account's keys) and
Ollama with `qwen2.5:7b`, as for the weight estimator (below). Start with `pnpm descriptions:redo run --limit 100` and
the review page (http://127.0.0.1:4319), then `run --limit 3000` a night (about 25 listings a minute). Before the
deploy, `pnpm descriptions:redo try --out <scratch folder>` shows new words for live listings without writing anything.

### Sourcing runner (D-118; the founder runs every step on production)
Auto-sourcing and the weekly price and stock check run on a PC **in India** by `tools/sourcing-runner` (its README has
setup and running). For production, once:
1. The worker account (above) works; the role `worker` can also run the `worker_sourcing_*` functions and add photos
   to a listing the runner made (`data-model.md`).
2. `tools/sourcing-runner/.env` (you write it, never committed): `IWC_SUPABASE_URL`, `IWC_SUPABASE_ANON_KEY`,
   `IWC_WORKER_EMAIL`, `IWC_WORKER_PASSWORD`; optionally `IWC_SOURCING_PROFILE` (the browser profile folder),
   `IWC_SOURCING_CHANNEL` (`chrome`, `msedge`, `chromium`). `IWC_SOURCING_HEADLESS` is ignored (D-151): Blinkit's
   Cloudflare blocks headless Chrome, so the runner always opens a window, off-screen.
3. `pnpm sourcing setup`, then the hub's address on every shop that opens (Blinkit, Zepto, Instamart, BigBasket: the
   address; Amazon, Flipkart, Myntra: the pincode). Then the targets: Admin → Import → Auto-sourcing → Add targets from
   a CSV (the state bestseller list).
4. Task Scheduler runs `pnpm sourcing run` daily (README). When the PC is off nothing is added or checked; listings keep
   their last checked price and stock, and the admin page shows the last run.
5. **Fast-shop sources (D-162), once after the Deploy workflow has applied `20261101090000_quick_sources`:** on any PC with
   the repo, `pnpm quick:sources -- --env=C:\iwc\move.env --allow-remote` (the same file as `photos:move`:
   `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` of production; it writes nothing and lists how many
   listings would be bought from the fast shops instead of a cheaper backup, a sample with both prices, and sites that
   look like a fast shop but are not marked one), then the same with `--apply` (batches of 100 until none is left;
   safe to run again). New and re-checked listings need nothing: the runner's database functions choose the fast shop.
6. **Finance's prices (D-220, D-237, D-238):** the sheets' rows are `_local/claude-outputs/finance-home.csv`, `finance-clothing.csv`
   and `finance-food.csv` (row, name, its tidied name, shop ₹, weight, price then, markup or margin %, final $). In the repo,
   `pnpm finance:prices --env=C:\iwc\move.env --allow-remote` writes nothing: it matches each row to its listing (name, then
   shop ₹, then weight), prints the counts (match, shop ₹ moved, was set by hand, no final price, ambiguous, not found) and
   writes a report CSV beside the sheets with each listing's price now and the one it gets. Then the same with `--apply`:
   each listing re-priced at once, 100 a call, and the store's pages refreshed once. Safe to run again.

### Opening a state (D-240; the founder runs every step on production)
One to three states a week, the same list each time; Gujarat's dates in brackets.
1. **Deploy** the five migrations of 2026-12-25 with the website. Nothing changes for customers.
2. **Admin → States → Close all** (once, for Gujarat), at a quiet US hour; keep the page open until it says so. Then Recipes → **Pick again**.
3. **Its store:** Admin → States → the state: city, latitude and longitude, carrier, its people's emails, Ready.
4. **Read the shelf** on the India PC: `pnpm sourcing shelf --shop blinkit --city ahmedabad` (about an hour for 125 shelves; goes on after a stop). First type yes beside the true brands in
   `tools/sourcing-runner/targets/gujarat-brands.csv`. Another state: its foods' words in `packages/shared/src/sourcing/auto/shelf.ts` and its own brand list.
5. **Go through the CSV:** in the founder column type `everywhere` beside the everyday pieces for the whole store (the others show on the state's page only, D-241), and own, everyday or skip where the mark is wrong.
6. **Import:** `pnpm sourcing shelf-import --city ahmedabad --file <the CSV> --reviewed --photo-gb 2` (try `--limit 5` first), then `pnpm sourcing food`, Products → **Check before live**
   (finance's check, D-236, holds every new food until it is approved) and **Publish all**: they wait for the opening. [by 19 January]
7. **Recipes:** Admin → Recipes → Add drafts from a file (`catalogue/recipes-drafts-48.json` and any not yet added), Publish all: a closed state's wait too.
8. **The site:** Admin → States: the state, the day and hour, read the words, **Approve these words and show them**.
9. **Every night from two days before:** `pnpm sourcing verify --type food --state gujarat` [from 24 January].
10. **On the hour:** **Open** [26 January, 9:00 am New York time; a few minutes for thousands of pieces, so press it about five minutes early], look at the state's page, then **Email the n who asked** and **Email all past customers too**
    (first the postal address in Settings → Business details → Emails, typed there and nowhere in this public repository, D-241). Take the announcement off, or set the next state, a week later.
Going back: Close puts the state away again as it was; **Take it off the site** brings the season's picture back.

### Weight estimator, clothing classes, food and home weights, liquids (D-131 – D-135; the founder runs them on production)
`tools/weight-estimator` gives listings a packed weight on the founder's laptop GPU (its README has setup and running).
It uses the worker account and reads `tools/sourcing-runner/.env` when it has no `.env` of its own, so on a laptop with
the runner's settings it works on **production** at once. Once: `winget install Ollama.Ollama`, `ollama pull
qwen2.5:7b`, `ollama pull nomic-embed-text`, `pnpm weights doctor`. Then `pnpm weights run --dry --limit 20` to look,
and `pnpm weights run` (any time; what it wrote stays if it is stopped). Clothing first:
`pnpm weights classes --dry` (open `tools/weight-estimator/clothing-classes.csv`), then `pnpm weights classes`. Food
(D-133, no Ollama needed): `pnpm weights food --dry` (open `tools/weight-estimator/food-weights.csv`), then, after the
Deploy workflow has applied migration `20261016160000_food_weights`, `pnpm weights food` (the replaced weights are kept
in `food-weights-before.jsonl`); the runner does the same at the end of every `pnpm sourcing run`. Home (D-134)
reads shop pages, so it runs in the sourcing runner's browser: `pnpm sourcing home --dry` (open
`tools/sourcing-runner/home-weights.csv`), then `pnpm sourcing home` after the deploy. Liquids (D-135):
`pnpm sourcing liquids --dry`, then `pnpm sourcing liquids` after migration `20261016200000_coming_soon`. Nothing on the
website depends on the laptop.

**Food labels and the price check (D-202)**, after the Deploy workflow has applied `20261120090000_weights_found`:
`ollama pull qwen3-vl:8b-instruct` once (about 6 GB; `IWC_LABEL_MODEL=qwen3-vl:4b-instruct` if 8 GB is too tight,
`IWC_OCR_MODEL` names another model for the second reader, `IWC_SITE_URL` where photos are read, default the live
site). First `pnpm weights labels --eval --limit 200` (photos of food whose weight its own words state: how often the
label agrees; `label-eval.csv`), then `pnpm weights labels --dry --limit 200` (`label-weights.csv`), then
`pnpm weights labels` (overnight; the replaced weights are kept in `label-weights-before.jsonl`). Then
`pnpm weights prices --dry` (`price-check.csv`) and `pnpm weights prices`. A written weight reprices at once (D-128).
Run labels with Ollama started as `$env:OLLAMA_NUM_PARALLEL=1; ollama serve` (the 8 slots `pnpm weights run`
wants push a third of the vision model onto the CPU: 100 – 200 s a listing instead of about 16; README, Labels: speed).

## Git
GitHub `yobslob/The-Indian-Wholesale-Club`, branch `main` (D-014). Claude commits in `C:\kod\root` and the founder pushes.
Baseline tag `pre-restructure` = the whole pre-IWC codebase (stealth layer included, for reference only).

## Compliance checklist (not legal advice. Confirm with a customs broker / US lawyer)
Recorded because they shape the data model and flows. Each needs an owner before launch.
| Area | Requirement (as understood 2026-09-27) | Where it lands in the product |
|---|---|---|
| Clothing labels | garments need country-of-origin ("Made in India"), fibre-content and care labels. Online listings must say "Imported" (FTC textile rules) | origin line on product pages (D-004). Intake records whether a label is attached |
| Spices (food) | FDA food-facility registration of the maker/packer, FDA Prior Notice for each shipment, importer duties under FSVP, English labels (ingredients, net weight, allergens, origin) | `business_details` holds the numbers (Settings → Business and compliance details). Food follows its status (D-187: the "cleared" switch went, on since D-107) |
| Delivery promises | FTC Mail/Internet Order Rule: ship within the stated time (30 days if none stated), delays need customer consent with a refund option | delivery windows + delay flow (D-008, `flows.md` §7) |
| Export from India | the exporting entity needs an IEC (Importer-Exporter Code) | `business_details`; the packing list and commercial invoice pages went with Cycles (plan §7) |
| Sales tax | US state sales tax obligations | charged per delivery state where IWC is registered (New Jersey now, `tax_rates`, D-073); every cancel refunds the tax. An accountant should confirm the rates and thresholds |
| Privacy | privacy policy + terms for a US site | info pages (founder input needed) |

## Photos: the photo store (D-140, D-141, D-142)
The move is finished (2026-10-21: 23,412 photos moved, 15,206 repeats dropped; on the copy of 2026-10-21 every listing,
album and state photo has an `s/` path). The steps below stay for a new bucket or account.
Photos live in Cloudflare R2 as two AVIF copies each (640 and 1200 px; engineering.md PR-6), not in Supabase's storage
(1 GB on the free plan; production held 7.9 GB on 2026-10-20) and not through Vercel's image resizer (5,000 a month,
then 402 on 2026-10-18). R2 is on its paid tier past 10 GB stored (D-215), with no charge for traffic.
**Set up once (the founder):**
1. Cloudflare dashboard → R2 → subscribe (a card or PayPal; nothing is charged under 10 GB
   a month) → Create bucket `iwc-photos` (Standard storage).
2. The bucket → Settings → Public access → R2.dev subdomain → Allow. Copy its address, `https://pub-<id>.r2.dev`.
   **Better (D-231, not done yet):** Custom Domains → Add `photos.indianwholesaleclub.com` and use that address in step 4:
   Cloudflare calls r2.dev a test address and refuses (429) when hundreds of photos a second are asked for. Free; its DNS record
   is proxied (orange), which is right for this one name only.
3. R2 → Manage API tokens → Create API token: Object Read & Write, this bucket only. Copy the Access Key ID, the
   Secret Access Key and the S3 address, `https://<account-id>.r2.cloudflarestorage.com`.
4. Vercel → the project → Settings → Environment Variables, Production: `PHOTO_STORE_S3_URL` =
   `https://<account-id>.r2.cloudflarestorage.com/iwc-photos`, `PHOTO_STORE_KEY_ID`, `PHOTO_STORE_SECRET`,
   `PHOTO_STORE_PUBLIC_URL` = the r2.dev address. Then run the Deploy workflow (it applies
   `20261020090000_photo_store`). From then on every new photo from the website or the phone goes to R2.
   `PHOTO_STORE_PUBLIC_URL` is read when the site is built (the `/media/s/` route; `turbo.json` passes it to the
   build, whose strict mode drops any variable not listed there): after changing it, deploy again. A production build
   without it stops with an error (until 2026-10-21 it was dropped, and every moved photo answered 404).
5. The hub PC: pull the code; in `tools/sourcing-runner/.env` add `IWC_PHOTO_STORE_S3_URL` (same value),
   `IWC_PHOTO_STORE_KEY_ID`, `IWC_PHOTO_STORE_SECRET`. The runner then writes its photos to R2 itself.
**Check:** a store page's photos come from `/media/s/…avif`; `curl -I` the same photo twice shows
`x-vercel-cache: HIT` the second time. If it stays MISS, turn on "honor Cache-Control for external rewrites" in the
Vercel project's settings (projects older than 2026-04-06 have it off). Supabase answers set a cookie, so photos still
in Supabase's storage are never kept by Vercel's CDN. Supabase's "Storage Size" usage is averaged over the billing
period, so it falls over days after the move.
