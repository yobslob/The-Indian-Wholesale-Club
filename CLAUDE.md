# The Indian Wholesale Club (IWC): read this first

The only file to read at the start of a session. Read other docs only when the table below sends you there.
Rules cite decision IDs (`D-xxx`, index in `docs/decisions.md`).

## What it is
- A US storefront (web + Android app, iOS later; one Supabase backend) for Indians in the US and Americans who love India,
  who miss home. [D-001] The customer picks one of India's **36 regions** (states and UTs, shown alike) and buys its
  **clothing, food and home & gifts**. [D-002, D-106, D-110]
- **We buy from Indian online shops and resell (live since 2026-10-06, made to order):** listings are imported from them
  (Myntra, Amazon India, Blinkit…) by the admin's importer and the sourcing runner; a sold piece is ordered to the hub
  (1–10 days) and flown to the US (8–11 days). Prices follow the shop's price by the founder's beta rules. Food takes 7 – 12
  delivery days, the rest 12 – 16; free shipping from $49.99. [D-110, D-115, D-118, D-128, D-187, D-207]
- **The simple store (D-187) went live on 2026-11-04:** `docs/status.md` says what is live today.
- **Mobile web first:** design and user experience aim at the website on a phone; the app complements it. [D-190]
- Two operators: the **founder** (US side) and the **COO** (India side). [D-007]
- **Hosting (D-147, D-215):** the first Vercel and Supabase accounts ran out of free limits (image optimisation,
  storage), R2 took the photos, then a **second Vercel account (Pro)** and a **second Supabase project (free)** took over
  on 2026-10-21/22, near zero usage; photos in **Cloudflare R2 (paid tier)**, the domain on Cloudflare DNS, emails by
  **Resend** with Google Workspace (`docs/ops.md` §Accounts and limits). Use them efficiently: every limit has a budget
  (`docs/monitoring.md` §1), and any change that adds page-cache writes, database size, egress or R2 storage says so in
  its commit.

## Non-negotiables (stop and ask before breaking one)
1. **No operations info on any customer surface:** no shops, sources, pickups, billed weights or India logistics in
   pages, the app, emails, API responses or page source; a piece's own pack weight shows (D-129, D-191). IWC is the seller. [D-003, D-017]
2. **Honest origin:** show "Made in India" and the state when the listing has one (an all-India listing has none);
   never invent or mask where goods come from. [D-004, D-121]
3. **Invisible admin:** no links or hints; access checked on the server (role + email allowlist). [D-006]
4. **Delivery dates come from Settings' food and standard delivery days, counted in business days (D-187); never
   hard-coded.** [D-008]
5. **Money is an integer:** USD in `*_cents`, INR in `*_paise`. Prices: never change the pricing rules unasked. [D-128, D-140]
6. **Speed and free limits are features:** read `docs/engineering.md` §Performance before adding a query, dependency
   or client component, and `docs/monitoring.md` §1 before anything that refreshes pages or reads in bulk. [D-011, D-145]

## Don't invent [D-012]
Business rules, prices, fees, delivery times, policy text, product facts and regional content come from the founder.
Unknown → `docs/questions.md`, else ask. In code: `TODO(founder): Q-xx`. Fake rows: `is_placeholder = true`.
Claude-drafted text: `content_status = 'draft'`. Code is the truth for what exists, `docs/decisions.md` for what
should be; report a mismatch instead of picking a side. "Done/works/fixed" needs a check you actually ran.

## Read only what the task needs
| Task | Read |
|---|---|
| where things stand, what's next, last verification | `docs/status.md` (short) |
| what IWC is, the words to use (glossary) | `docs/product.md` |
| schema, queries, RLS, seed | `docs/data-model.md` (+ the migration itself) |
| orders, buying from the shops, shipping, stock | `docs/flows.md` |
| the website's look: colour, type, components, pictures | `docs/brand.md` |
| customer pages (web or app), routes, voice, the app's tokens | `docs/storefront.md` |
| admin (web or app), importing, auto-sourcing | `docs/admin.md` |
| prices, fees, every pricing number and where it is set | `docs/product.md` §Prices and numbers |
| performance, tests, tooling, code style | `docs/engineering.md` |
| accounts and limits, env vars, deploy, DB, the founder's tools, legal | `docs/ops.md` |
| production metrics, budgets, health checks, failure playbook, known weak spots | `docs/monitoring.md` |
| why a rule exists | `docs/decisions.md` (index + recent in full) |
| a decision's full text, a finished feature's build plan (`plan-recipes`, `plan-send-home`, `plan-world`, `plan-look-photos`, `plan-international`), old plans ("plan F10" = `docs/archive/plan-design-v6.md`), history | search in `docs/archive/` (not read otherwise) |

## Repo map
`apps/web` Next.js store `app/(store)` + hidden admin `app/admin`, code in `features/` ·
`apps/app` Expo app · `packages/shared` pure logic (`domain`, `sourcing`, `info`) · `packages/db` typed
queries (`store`/`account`/`admin`/`server`) · `packages/tokens` design tokens · `supabase/` migrations, seed,
SQL tests · `scripts/` (`check.mjs` = verification, `docs-audit.mjs`, the founder's one-off and ops scripts) ·
`tools/` the founder's machines: `sourcing-runner` (India PC), `weight-estimator` (laptop GPU), `photo-worker` (GPU) and `photo-redo` (every listing's photos made again, D-163) and `recipe-photos` (a photo per recipe from Openverse, picked by the laptop GPU's vision model, D-214) and `blinkit-recipes` (Blinkit's recipes with every product under each ingredient, local files, D-229) ·
`catalogue/` the demo catalogue behind the local seed and the recipe drafts. `_local/` (ignored) holds working files that are not the repo: Claude's outputs, finance sheets, design sources. `docs/archive/` is history; `.ignore` keeps it out of searches. The
old mockups left the repo: `C:\kod\iwc-removed-2026-11-04\design.zip`.

## Working here
- Repo `C:\kod\root` (Windows 11, Docker Desktop, pnpm 9). Verify with `node scripts/check.mjs` (all, ~5 min) or
  named steps (`docs typecheck lint test`); it writes `.checks/latest.json`. The `db` step resets the **local**
  database (`pnpm dev:admin <email> <password>` recreates an admin). A cloud session without Docker can run the SQL
  tests on plain Postgres with `supabase/tests/_stub/supabase_stub.sql` and say what it did not run.
- **Never:** edit `.env` files, read production secrets, reset or write to a hosted database, run the Deploy workflow,
  force-push. Ask before `git push`. Allowed commands: `.claude/settings.json`. Skills: `/check`, `/record-answer`.
- Production dumps and pulled env files (`*.sql` dumps, `*.env`) never live in this folder (`ops.md` §Moving).
- Small commits that say what and why. Update `docs/status.md` (replace, don't append) and any doc whose rule
  changed in the same commit. New decision → `docs/decisions.md`; new unknown → `docs/questions.md`.

## Conventions
- Glossary words everywhere (`docs/product.md` §Glossary). An Indian state/UT is a `region` in code, "state" in UI
  copy. [D-016]
- Customer code reads only `store_*` views/functions (plus own rows under RLS). [D-017] Storefront never imports
  admin code. zod at every boundary. No `any`. Files under ~250 lines. Short comments: say why, cite the D-id once.
- Bulk admin work runs in batches the page repeats, each well inside the database's 8 s statement limit (D-146).
