# Monitoring: is production efficient, fast and resilient? (D-147, D-215)

The production plan for watching the live store and fixing what it shows. The stack and its plans are
`ops.md` §Accounts and limits: **Vercel Pro**, **Supabase free**, **Cloudflare R2 (paid tier)** and DNS,
**Resend** with Google Workspace, Stripe, GitHub, EAS. Every check here only **reads**: nothing changes production.

## 0. The loop
**Look** (on the rhythm of §4) → **notice** (a number past its budget, a health check red, an alert) → **triage** (§7:
how bad, since when, what changed) → **fix** (a commit that removes the cause, with the test that would have caught it)
→ **verify** (the same number back under its line) → **write it down** (`status.md`; a new rule in `decisions.md`; the
week's row in §8). A bug or a weak spot found is fixed the same week, or written into §9 with its owner and date.

| Severity | Examples | Respond |
|---|---|---|
| **S1: down or money wrong** | the site or checkout down, a paid payment without an order, a wrong price or charge, a data leak | the same day; roll back first (§3) and fix after |
| **S2: slow or over a budget** | a page past its speed line, a number past its budget, a timer failing, errors repeating | that week |
| **S3: cosmetic or a weak spot** | an odd listing name, a heavy page that still loads fast | with the next batch of work, listed in §9 |

## 1. Budgets: what each service may use in a month
A number past its **budget** is a warning: find the cause that week. Past the **line**, act the same day. The founder
reads them every Monday (§4); Claude can read what the founder pastes or, signed in, the dashboards themselves.

**Vercel (Pro).** Pro does not pause the site at a limit: it bills on demand instead. So the budget is money: the month
costs the plan's price and nothing on demand. Spend Management (Settings → Billing) holds a cap at the plan's price with
an alert at 50% and 75%, so a runaway (a crawler, a refresh loop) can never run up a bill. The plan's $20 includes $20 of
usage credit: the budget is that usage stays inside the credit. Re-based on the first full Pro cycle (6 Nov – 2 Dec:
$6.00 of usage, all inside the credit, read by Claude on 2026-12-02).
| What to read (Usage) | Budget a month | Line (act) | Usual causes when it climbs |
|---|---|---|---|
| Usage against the included credit (Usage, top) | under $10 of the $20 | $15 | one of the rows below ($6.00 on 2026-12-02) |
| ISR writes (about $4 per 1M) | 600,000 | 1,000,000 (547K on 2026-12-02, $2.19) | the store's daily fallback refresh (each page visited after it is written again, D-189); an admin action refreshing more than the pages it moved (`features/admin/refresh-listings.ts`, `POST /admin/revalidate`); publishing more than 100 drafts at once (the whole store); bulk edits of many live listings; many deploys in a day; **crawlers, all let in since D-224**: each listing or list a crawler opens after its day is written again (up to 2,200 lists and every listing a day at worst). If this row or the function row passes its budget, give the pages a longer fallback than a day (`STORE_REVALIDATE_SECONDS`) before closing anything in `robots.ts`; **`/recipes` is one 1.9 MB page (about 240 write units) rewritten whenever a recipe or a piece in any kit changes** (§9) |
| Web Analytics events ($0.03 per 1,000, D-223) | 100,000 ($3) | 300,000 | a bot that runs scripts; a new name in `FOR_VERCEL` (`features/shell/analytics-run.tsx`) that fires on every tap |
| Function invocations | 500,000 | 750,000 (126K on 2026-12-02) | `/api/measure` (D-223: a few calls per shopper who reaches the bag); a bot on search or `/api/browse` (rate limits; `robots.txt` lets them in since D-224); an uncached page; visitors outside the US (each page asks `/api/country/prices` once, `/api/country` once a tab, D-208) |
| Fluid active CPU | 3 h | 5 h (2 h on 2026-12-02) | a slow server render (§2 speed), image work on the server (only `/media/jpeg`, once per photo and width in each CDN region: Google reading every listing's photo is about 15,600 conversions, 35 minutes at the 0.13 s each measured on the founder's laptop, 1.8 GB sent, D-231) |
| Fast data transfer / fast origin transfer | 50 GB / 12 GB | 75 GB / 20 GB (13 GB / 9 GB on 2026-12-02) | photos served without the CDN (`x-vercel-cache` should say HIT, §2) |
| Image optimisation transformations | 0 | 1,000 | someone drew a photo with `next/image` and Vercel's loader (D-140 forbids it) |
| Build CPU minutes, production deployments | 4 h, one deploy a day | 6 h, 3 deploys in a day (4 h and 32 deploys, 3 failed, 6 Nov – 2 Dec; 11 on 3 Nov) | the daily deploy is the only one (D-145); the Deploy workflow for migrations |

**Supabase (free).** The tightest limits IWC has: a free project is restricted past them and keeps no backups.
| What to read | Budget | Line (act) | Usual causes when it climbs |
|---|---|---|---|
| Database size (Reports → Database; query A) | 250 MB | 400 MB (limit 500 MB; 263 – 291 MB on 2026-12-02: over budget, §9) | `stock_movements`, `rate_limit_hits` or `search_queries` growing without the clean-up; `product_search` grows with the catalogue (about 0.5 KB a listing, D-160); `iwc-tidy` not running (it clears run details over 7 days, done webhook events and sent emails over 30, error events and searches over 90, D-187); duplicate listings |
| Egress (Usage) | 2.5 GB | 4 GB (limit 5 GB; 0.87 GB on 2026-12-02) | `/feeds/google.tsv` (D-223: the whole catalogue, up to about 20 MB, once a day per CDN region that asks: 0.6 GB a month); photos read from Supabase instead of R2; the sourcing runner, weight or redo tools reading everything at once; big admin exports; a build reading every page (each production build prerenders every state and See all page) |
| Storage (Usage) | 100 MB | 500 MB (limit 1 GB) | uploads not moved to R2 (`pnpm photos:move -- --clean` lists and removes them) |
| Monthly active users | 25,000 | 40,000 | real growth: good news, plan the paid tier |
| Memory and swap (Reports → Database; not monthly) | committed memory under the 500 MB the plan gives, swap near 0 | the database restarts or stops answering, Food lists or a build fail with reads past the 3 s limit | the sourcing runner or bulk admin work at the same time as customers; **already over on 2026-11-04 (1.57 of 1.4 GB committed, 406 MB swap, about 45 minutes without answers)** (§9) |
| Connections (Reports → Database) | under half the pool | the pool full | a tool opening many connections; the runner and a build at once |

**Cloudflare R2 (paid tier) and DNS.**
| What to read | Budget | Line (act) | Usual causes when it climbs |
|---|---|---|---|
| Storage (R2 → bucket → Metrics) | grows only with listings: about 2 MB a new listing (and 0.6 GB once, food's tile pictures, D-259) | 15 GB (about $0.08 a month past the free 10 GB) or a jump not explained by new listings | repeats kept (D-142), originals stored, copies of deleted listings or photos (`pnpm photos:redo audit` lists them; `--delete` removes them). 10.44 GB on 2026-11-17 |
| Class A (writes) / Class B (reads) | 500K / 5M | 900K / 9M (free 1M / 10M) | reads that miss Vercel's CDN; a redo or backfill writing every photo again |
| DNS records | apex and `www` DNS-only (grey cloud) | any record proxied (orange) | proxied, every visitor arrives from Cloudflare's addresses and the rate limits throttle all customers together |

**Resend, GitHub, EAS, Stripe.**
| What to read | Budget | Line (act) | Usual causes |
|---|---|---|---|
| Resend: emails a day and a month (Resend → Usage), bounces and complaints | half the plan's daily limit; bounces under 2% | the daily limit near; bounces over 4% or any complaint spike | a loop resending the outbox; a bad address list; the domain's DKIM/SPF broken (Resend → Domains must say Verified) |
| GitHub Actions minutes (Settings → Billing) | 1,000 | 1,600 | CI's full `check.mjs` on every push to `main` (batch commits, push once a day) |
| EAS builds (expo.dev → Billing) | one Android build per release | the month's free builds gone (it happened until 2026-12-01) | Deploy runs that rebuild the app without a change to it |
| Stripe: disputes, refunds, failed payments | 0 disputes | any dispute (answer before its due date) | §3 |

## 2. Health: what "behaving well" means, and how each is checked
| Area | Healthy when | Checked by | Baseline (2026-12-02, Claude in a browser from India) |
|---|---|---|---|
| Up | `/api/health` answers 200 `{"status":"healthy"}` (503 `degraded` when the database read fails or takes over its limit); `/`, `/food` and a product page 200; `HEAD /api/webhooks/stripe` 405 | the uptime service every 5 minutes (§5 step 3); it also keeps the free Supabase project from pausing | all as expected |
| Speed | cached store pages answer from the CDN (`x-vercel-cache: HIT`) in ≤ 100 ms at the edge and ship ≤ 160 KB first-load JS (D-011, D-182, `engineering.md` §Performance); on a phone Home, a state, See all and a product page load in under 2 s | `node scripts/check.mjs http bundle` (local production build) monthly; Lighthouse (mobile) on the live pages monthly | Home, `/home-and-gifts`, a state, `/recipes` HIT; `/clothing` PRERENDER; `/food` 14 KB of scripts; `/search` and `/api/*` MISS as designed |
| Page weight | a page's HTML under 400 KB decoded | §6 J (in a browser) monthly | product pages about 180 KB, a state 340 KB, **`/recipes` 1.9 MB (93 KB over the wire; 505 recipe cards in the HTML and again in its data)** |
| Photos | every photo from `/media/s/…avif`, the second request `x-vercel-cache: HIT`, a year's `cache-control` | `CHECK_LIVE_SITE=https://indianwholesaleclub.com node scripts/check.mjs http`; `curl -I` one photo twice | HIT, `public, max-age=31536000, immutable` |
| Security | the headers of `next.config.js` on every page (HSTS, CSP, `X-Frame-Options`, `nosniff`, Referrer-Policy, Permissions-Policy), no `X-Powered-By`; no `csp.violation` lines in the logs; no operations words in any page (D-003) | §6 J; Vercel → Logs filtered by `csp.violation` monthly | all present; no shop or sourcing words in Home, Food, a state, two product pages or `/recipes` |
| Google's photos | Merchant Center → Needs attention shows no broken images; no `photo.read_failed` in Vercel's logs (the photo store refused a read, D-231) | Merchant Center monthly | 11,800 of 15,100 broken on 2026-12-17, before D-231 |
| Payments | every paid Stripe payment has its order; no unresolved `failed_reconciliations` | Admin → Today (payments to check); Stripe → Payments against Admin → Orders weekly | — |
| Emails | nothing pending over 10 minutes; Resend shows the domain Verified | Admin → Today (stuck emails); query D | — |
| Timers | `iwc-email-outbox` (every minute), `iwc-payment-sweep` (10 min), `iwc-search-words` (6 h), `iwc-send-home-rate` (daily 03:15 UTC; every currency's rate too, D-255: Admin → Countries says what is held or old) and `iwc-tidy` (daily) ran in their period, none failing; `iwc-reprice` (every minute) exists only while a new price rate is re-priced (D-220), about an hour per 30,000 listings: still there hours later = `_reprice_step` failing | query C | — |
| Errors | Today shows no new server errors, or each is understood; alerts arrive (§5 step 5) | Admin → Today; query F (`admin_error_events` is the record; Vercel's runtime logs are kept only a short time) | — |
| Catalogue | Weights to check, Drafts and Names to tidy stay small; no live listing without a weight | Admin → Products tabs; query G | — |
| Sign-in emails (D-234) | no `auth.code_failed` in the logs or alerts; a code arrives within a minute | alerts (any server error, §5 step 5); Resend → Logs; sign in with a code once a month | — |
| **What the store says** (D-233) | the night's **Live audit** run is green: no unfinished words or shop names, every promise the same everywhere, the headers, the feed's whole catalogue | GitHub → Actions → Live audit (a failed run emails; its summary lists each thing once); by hand `pnpm live:audit` | 2026-12-23, before D-233 was live: 12 to fix, all of them D-233's or empty settings |
| **Listings held** (D-233) | Products → Check before live is short; Today does not say the night check stopped | Admin → Today; `iwc-quality` (04:20 UTC) starts the pass, `iwc-quality-step` exists only while it runs (about 20 minutes) | on the first day 464 finance has not checked (D-236) and about 100 more |
| Sourcing | the runner's last run is under a day old when it should run daily | Admin → Import → Auto-sourcing (last run) | — |

## 3. Resilience: how the store fails safe, and what to do
**Built in (keep it so):** store pages are built pages kept by Vercel's CDN, so they keep showing while Supabase is
down or slow; photos live in R2 behind the CDN for a year; emails go through an outbox the timer retries; a paid
payment whose order failed is kept in `pending_orders` and finished by the webhook or the payment sweep, else written to
`failed_reconciliations` and alerted; the database checks prices, stock and money again (the browser is never trusted);
the website deploys once a day only from a green `main` (D-145), and any earlier build is one click away.

| Failure | What customers see | Detect | Do |
|---|---|---|---|
| A bad deploy | errors or a broken page | the uptime service, alerts, Today | Vercel → Deployments → the previous production deploy → **Instant Rollback**; then fix on a branch |
| Vercel past a usage line | nothing (Pro bills on demand) | Spend Management alert, §1 | find the cause in Usage (which project, path, function); cut it the same day |
| Supabase over a free limit | reads fail; checkout, account and admin show errors | §1; Supabase's usage email | cut the cause; a paused or restricted project: Supabase → Restore. Repeated: the paid tier (the founder decides) |
| Supabase down, slow or out of memory | store pages keep showing; checkout, account and admin fail | the uptime service (`degraded`), Today | Supabase status page; stop the runner and bulk admin work; nothing to repair in the code |
| R2 down | photos not yet in the CDN fail; most still show (the CDN keeps them a year) | the photo check | wait (Cloudflare status) |
| Stripe webhook failing | payments arrive without orders until the sweep runs | `failed_reconciliations`, alerts, Stripe's emails | the endpoint `https://indianwholesaleclub.com/api/webhooks/stripe` and `STRIPE_WEBHOOK_SECRET`; reconcile from Today |
| A dispute or a refund made in Stripe | — | an alert at once; Today's red count | a dispute: answer in Stripe → Disputes before its due date; a whole-order refund: cancel the order in the admin if nothing should ship |
| Email timer or Resend failing | emails wait (the site's own actions still try at once) | query C, D; Resend → Logs | the Vault secrets and `cron.schedule` lines (`ops.md` §Email timer, §Moving step 5); the domain's DNS in Resend |
| India PC or laptop off | no new listings; nothing breaks | the runner's last run | turn it on; it carries on |
| Listings with a wrong weight, price, name or a shop's name (D-233) | nothing: the listing is off the store until it is right | Today → Check before live; the live audit | fix it (it goes back by itself) or approve it. **Today says the night check stopped:** over 4% of the store would be held, so a rule or a bulk change is wrong; undo that, never raise the limit |
| Data loss or a bad write | wrong or missing rows | — | the free plan keeps **no backups**: the monthly dump (§4) is the only copy. Restore into a new project with `ops.md` §Moving steps 3 – 5, never over production |
| A leaked key | anything | GitHub secret scanning, an odd bill or log | rotate it where it was made (Stripe, Supabase, R2, Resend), update Vercel, GitHub secrets and the tools' `.env` files, redeploy |

## 4. The rhythm
- **Always (automatic):** the uptime service every 5 minutes; alerts to the founder's phone (§5 step 5); Vercel Spend
  Management; Supabase's and Resend's usage emails; Today's attention panel whenever an admin opens the panel.
- **Every night (automatic, D-233):** the database reads every live listing again; GitHub reads the live store.
- **Every Monday, 15 minutes (the founder):** the §1 numbers (Vercel Usage and Billing, Supabase Usage and Reports, R2
  Metrics, Resend Usage, GitHub Billing) into §8; Admin → Today; the Products tabs' counts; queries A – H in Supabase's
  SQL editor. Anything past a budget: tell Claude with the number and a screenshot of the screen.
- **Every month (first Monday, about an hour):** the database dump (`npx supabase db dump`: roles, schema, data, as
  `ops.md` §Moving step 3) to a folder **outside the repo**, keeping the last two; `pnpm photos:redo audit` on the laptop
  (read-only; `--delete` removes listing photos no listing shows, over a day old); `node scripts/check.mjs` on the
  Windows machine (all steps); Lighthouse (mobile) on Home, a state, See all, a product page and `/recipes`; §6 J;
  `pnpm launch:check --url=<production DB URL> --allow-remote` (read-only); the month just ended against the one before.
- **Every quarter:** restore the latest dump into a scratch Supabase project or local Supabase and open the store on it
  (a backup never restored is not a backup); review who can sign in to Vercel, Supabase, Cloudflare, Stripe, Resend,
  GitHub and Google Workspace, with two-step sign-in on each; `ADMIN_EMAILS` and `admin_emails` hold only the founding
  members; rotate `EMAIL_OUTBOX_CRON_SECRET` and the worker account's password.
- **After any big change** (a bulk publish, a sourcing round, a feature, a migration): the next day's Vercel ISR writes,
  function invocations and Supabase egress, and the uptime history.

## 5. Set-up once (the founder; tick when done)
1. [ ] **Vercel** → Settings → Billing → Spend Management: a cap at the plan's price, alerts at 50% and 75%, to the
   founder's email; Usage notifications on.
2. [ ] **Supabase** → Organization → Billing / Usage: usage emails to the founder; note the plan's limits page.
3. [ ] **An uptime service** on its free plan (Better Stack or UptimeRobot), five checks every 5 minutes, "alert after 2
   failed checks", to the founder's phone (the service's app) and email:

   | Check | Request | Up when |
   |---|---|---|
   | Health | `GET https://indianwholesaleclub.com/api/health` | 200 and the body contains `healthy` |
   | Home | `GET https://indianwholesaleclub.com/` | 200 |
   | A category | `GET https://indianwholesaleclub.com/food` | 200 |
   | A product | `GET` one live product page that will stay listed | 200 |
   | Webhook route | `HEAD https://indianwholesaleclub.com/api/webhooks/stripe` | 405 (only POST is served; 404, 307 or 5xx means it moved or broke) |

   If the free plan cannot expect a 405, leave that one out: Stripe emails the account when deliveries keep failing.
   Cost: about 17,300 function invocations and 8,600 one-row reads a month; the pages come from the CDN.
4. [ ] On the Windows machine, `apps/web/.env.local` gets `CHECK_LIVE_SITE=https://indianwholesaleclub.com`
   (`ops.md` §Environment variables), so `check.mjs http` also checks a live photo.
5. [ ] **Alerts:** an incoming webhook for the founder's phone (a Slack or Discord webhook, or a Telegram bot), its URL
   in Vercel's `ADMIN_ALERT_WEBHOOK_URL` (Production), redeploy. The site posts a title and a few `key: value` lines
   (order number, amount, reason, route; never a customer's email, address or phone; `apps/web/lib/alert.ts`) for: a
   dispute opened or closed; a Stripe-dashboard refund reaching an order; a paid order that could not be created; any
   server error the logger records (at most one per event name per 10 minutes); an uncaught error in a page or route
   (`instrumentation.ts`, at most one per route per 10 minutes, with Next's error digest and the release). Test once
   with `stripe trigger charge.dispute.created` against a test-mode deployment.
6. [ ] **Stripe** → Developers → Webhooks → the endpoint's events: `payment_intent.succeeded`, `charge.refunded`,
   `charge.dispute.created`, `charge.dispute.closed`, `payment_intent.payment_failed`.
7. [ ] **GitHub** → the repository → Settings: **make it private** (it is public: the docs name the shops, the pricing
   rules and the margins, which D-003 keeps off every customer surface); turn on secret scanning and Dependabot alerts.
8. [ ] **Resend** → Domains: Verified, with DMARC reports to `dmarc@` in Workspace; after 2 – 4 clean weeks `p=quarantine`.

## 6. Queries for Supabase's SQL editor (read-only)
```sql
-- A. size: the database and its biggest tables
select pg_size_pretty(pg_database_size(current_database()));
select relname, pg_size_pretty(pg_total_relation_size(c.oid)) from pg_class c join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public' and relkind = 'r' order by pg_total_relation_size(c.oid) desc limit 10;
-- B. the slowest work (pg_stat_statements): anything over 100 ms on average is a candidate for a fix
select calls, round(mean_exec_time::numeric, 1) as avg_ms, round(total_exec_time::numeric) as total_ms, left(query, 120)
  from pg_stat_statements order by total_exec_time desc limit 15;
-- C. the timers: each should have run in its last period (iwc-tidy once a day, the others every few hours or more often), none failing
select j.jobname, max(d.start_time) as last_run, count(*) filter (where d.status <> 'succeeded') as failed
  from cron.job j left join cron.job_run_details d on d.jobid = j.jobid and d.start_time > now() - interval '1 day'
 group by j.jobname;
-- D. emails waiting
select status, count(*), min(created_at) from public.email_outbox where status <> 'sent' group by status;
-- F. server errors this week, by kind
select event, count(*), max(created_at) from public.admin_error_events where created_at > now() - interval '7 days'
 group by event order by count(*) desc;
-- G. the catalogue's health
select status, count(*) from public.products where not is_placeholder group by status;
select count(*) as live_options_without_weight from public.product_variants v join public.products p on p.id = v.product_id
 where p.status = 'live' and v.is_active and v.weight_g is null;
-- H. search (D-160): how fast (aim: under 100 ms on average), how it answered this week, and the size of its tables
-- (the timer iwc-search-words in C refreshes the vocabulary every 6 hours; a crawl shows as one word searched a lot)
select calls, round(mean_exec_time::numeric, 1) as avg_ms from pg_stat_statements where query ilike '%store_search_page%';
select count(*) as searches, count(*) filter (where results = 0) as found_nothing, count(*) filter (where partial) as some_words,
       count(*) filter (where fixed is not null) as fixed
  from public.search_queries where created_at > now() - interval '7 days';
select pg_size_pretty(pg_total_relation_size('public.product_search')) as product_search,
       pg_size_pretty(pg_total_relation_size('public.search_words')) as words, (select count(*) from public.search_words) as n;
-- I. tables that never shrink (rows over time): any of these growing week on week without more orders is a missing clean-up
select relname, n_live_tup, n_dead_tup, last_autovacuum from pg_stat_user_tables
 where schemaname = 'public' order by n_live_tup desc limit 12;
-- K. the cache hit ratio (aim: over 99%; lower means the database is short of memory, §9)
select round(100.0 * sum(heap_blks_hit) / nullif(sum(heap_blks_hit) + sum(heap_blks_read), 0), 2) as table_hit_pct
  from pg_statio_user_tables;
```
**J. Page checks in a browser** (any browser's console on `https://indianwholesaleclub.com`, read-only):
```js
for (const u of ['/', '/food', '/clothing', '/states/kerala', '/recipes', '/api/health']) {
  const t = performance.now(); const r = await fetch(u, { cache: 'no-store' }); const h = await r.text();
  console.log(u, r.status, r.headers.get('x-vercel-cache'), Math.round(performance.now() - t) + ' ms',
    Math.round(h.length / 1024) + ' KB', ['amazon', 'blinkit', 'myntra', 'flipkart', 'shop_price', 'supplier', 'pickup']
      .filter((w) => h.toLowerCase().includes(w)));
}
```
Every line should say 200 and an empty list at the end (no operations words, D-003); store pages HIT.

## 7. From notice to fix
1. **Triage:** severity (§0); since when (§8, Vercel → Deployments, `git log`); what changed (a deploy, a migration, a
   sourcing round, a bulk admin action, traffic).
2. **Contain (S1):** roll back the deploy (§3), switch off the feature in Settings if it has a switch, stop the runner or
   bulk work.
3. **Reproduce locally** (local Supabase, `check.mjs`), fix the cause, add the test that would have caught it, verify
   (`engineering.md` §Testing), commit with what, why and its cost (page-cache writes, database size, egress); the daily
   deploy ships it (a migration waits for the Deploy workflow).
4. **Confirm** on the live site with the same check that showed it, and write the number before and after in
   `status.md`; a weak spot not fixed this week goes into §9.
5. **Never**, to find a cause: reset or write to the production database, or run anything against it that is not
   read-only (CLAUDE.md).

## 8. The weekly numbers (newest first; keep about eight weeks)
| Week of | Vercel on-demand $ / ISR writes / functions | Supabase DB / egress / memory | R2 GB | Resend sent | Actions min | Notes |
|---|---|---|---|---|---|---|
| 2026-11-30 | $6.00 of the $20 credit / 547K / 126K (cycle 6 Nov – 2 Dec) | 263 MB / 0.87 GB / committed 1.4 GB, "severe" | — | 8 in 30 days | — | read by Claude 2026-12-02; every migration applied (`20261203090000`); all five timers ran, none failed in the last day; no server errors in 7 days; no open failed reconciliations; every live option has a weight; cache hit 100%; 6 monthly active users, 4 orders in 30 days; 17 emails dead from 12 Oct – 3 Nov, all refused by Resend's test sender before the domain was verified; none since |

## 9. Watch list: weak spots known today (owner, then the fix)
| Since | Weak spot | Risk | Fix (owner) |
|---|---|---|---|
| 2026-11-04 | Supabase free's memory over its share (1.57 of 1.4 GB committed, 406 MB swap) and 45 minutes without answers that day | S1 if it recurs: checkout and admin stop | read Reports → Database weekly; never run the runner, the weight tools and bulk admin at once; if it recurs, the paid tier (founder) |
| 2026-10-24 | The GitHub repository is public, and the docs name the shops, pricing rules and margins | a competitor or customer reads how IWC sources and prices | make it private (founder, §5 step 7) |
| 2026-12-02 | `/recipes` is one 1.9 MB page (505 cards, 93 KB over the wire): heavy for a phone to parse, and about 240 page-cache write units each time any kit piece's price moves | S3 now, S2 as recipes grow | draw the first few dozen cards per kind on the server and the rest on demand, or one page per kind (Claude, with the founder's yes on the layout) |
| 2026-10-30 | A re-import's "replace details" deletes old photo copies at once while a cached page may still name them; abandoned uploads stay under `products/drafts/`; `worker_photo_redo_drop` lets the worker account remove any listing's photo | a broken photo for up to a day; R2 orphans; a stolen worker password could blank photos | delay the delete as the redo does; add drafts to the monthly audit; limit the drop to photos the redo replaced (Claude) |
| 2026-11-27 | Food names keep the shop's "\|" separators (D-213), e.g. "Ker Sangri Pickle 325g\|Rajasthani Homemade Achar\|Tang&Spicy" | looks unpolished | the founder's Names to tidy (`status.md`) |
| 2026-12-02 | **Page-cache writes come from rebuilding, not customers:** 547K ISR write units and 80,508 `store_product_page` calls (161 ms each, 3.6 h of database time) since 3 Nov, for 4 orders and 6 monthly active users. Each production deploy starts an empty page cache, so every product page a crawler or visitor opens is built again (32 deploys in the cycle, up to 11 a day on 3 Nov), and every page opened after a day is built again (D-189's fallback); all 505 recipe pages are built with each deploy | database time on the free plan's 500 MB of memory; about $2 a month on Vercel | one deploy a day at most (the daily workflow; avoid Run workflow except for a fix); the founder may choose a longer fallback than a day (D-189: prices and stock already refresh their own pages); smaller product pages (Claude) |
| 2026-12-02 | **Slow See all reads:** `store_browse` averages 390 – 960 ms (about 8,000 calls since 3 Nov), `store_region_head` 388 ms; one admin read of `product_media` storage paths averages 2 s | a slow first visit to a See all or state page; near the 3 s limit when memory is short | `explain analyze` on the local copy, then an index or a narrower read (Claude) |
| 2026-12-02 | **Timers stalled once:** `iwc-email-outbox` and `iwc-payment-sweep` failed with "job startup timeout" on 29 Nov 01:40 – 01:52 UTC; memory commitment still 1.4 GB ("severe") | the database briefly not answering, as on 4 Nov | as the first row of this list |
| 2026-12-02 | **Database over its budget** (263 – 291 MB of 500): `products` 102 MB (17,823 live, 3,306 drafts, 252 archived; 4,065 dead rows), `product_media` 36 MB, `product_variants` 33 MB, `product_sources` 23 MB, `stock_movements` 16 MB (82,265 rows) | the 500 MB limit within a few big imports | archive or delete drafts that will never go live (founder); a clean-up of old `stock_movements` (Claude, with the founder's yes) |

## 10. State by state (D-240): what to watch
- **Page-cache writes:** each closing or opening refreshes the whole store once (§1's ISR row): close all in one sitting, open the week's states in one sitting, never state by state through a day.
- **R2:** a city's shelf is thousands of listings at about 0.5 MB each; `--photo-gb` caps a run. Read §1's R2 row after each import.
- **Database:** `state_closures` about 100 bytes a waiting listing. Rehearsed on 6,000 listings: closing 0.3 s a batch at worst, opening 0.4 s, against the 8 s limit.
- **Email:** the outbox sends 20 a minute: 1,000 emails take about an hour, order emails among them; past customers (D-241) are the bigger list. Resend's daily limit is in `ops.md` §Accounts.

