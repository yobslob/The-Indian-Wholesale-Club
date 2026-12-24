# Engineering: performance, tests, layout, conventions

Stack (kept, D-015): Turborepo + pnpm · Next.js (storefront + admin) · Expo (app) · Supabase · Stripe · Resend · Tailwind /
NativeWind · zustand · zod. Exact versions: each `package.json` (don't restate them here).

## Diagnosis of the old code's slowness (D-011)
From reading baseline `d5342ae` on 2026-09-27. **Timings are not measured yet** (npm is blocked for Claude, D-021).
Baseline numbers come from the founder's first `node scripts/check.mjs` run and get recorded in `status.md`.
| # | Cause | Where |
|---|---|---|
| P1 | Middleware runs on almost every request and calls `supabase.auth.getUser()`, a network call to Supabase Auth, for signed-in users on every page, API call and navigation | `apps/web/middleware.ts`, `apps/web/lib/supabase/middleware.ts:29` |
| P2 | Storefront pages build the Supabase client via `cookies()`, which forces dynamic rendering. Their `revalidate = 3600` therefore never applies, and every page view hits the DB | `apps/web/lib/supabase/server.ts:9`, used by `app/(public)/page.tsx:32` etc. |
| P3 | Query waterfalls + over-fetching. The product page fetches the product twice (metadata l.20-21 and page l.52-53), then variants/images/category, then related products (l.56), then their images (l.63): about 6 round trips, 4 of them sequential. The category page is 4 sequential, the home page 2. `select('*')` everywhere, `count: 'exact'` on lists | `apps/web/app/(public)/product/[slug]/page.tsx`, `apps/web/app/(public)/category/[slug]/page.tsx`, `apps/web/lib/queries/products.ts` |
| P4 | A Framer Motion page transition wraps every storefront page: client JS everywhere, delayed first paint | `app/(public)/layout.tsx:14` |
| P5 | In dev, the machine is in India and the DB is in the US (the old docs said US-East, unverified), so every round trip above is intercontinental | — |
| P6 | Tests don't test behaviour. The "RLS tests" assert on migration SQL *text*, and they passed while customers could edit their own orders. Route tests mock the DB | `apps/web/tests/rls-and-triggers.test.ts` (deleted in R3, replaced by `supabase/tests/`) |
| P7 | `next build` re-runs ESLint and the type-check after turbo already ran them (not disabled in `next.config.js`). Cost to be measured | `apps/web/next.config.js` |
| P8 | (correctness) The rate limiter is an in-memory `Map`: per instance, reset on cold start, ineffective on serverless | `apps/web/lib/rate-limit.ts:14` |

## Performance rules (apply from R5 on; where each lives in the web code since R5)
- **PR-1 Cacheable storefront:** storefront reads use a cookie-less anon client with no `cookies()`. They are cached and tagged
  (§Caching). Only cart, checkout, account, order, search, login and signup pages are dynamic. *Web:* `lib/supabase/store.ts` +
  `features/catalog/data.ts` (`unstable_cache`, tag `store` plus one tag per page, 1-hour fallback since D-171). Region pages are built at build time,
  product pages on first visit. So **`next build` reads the database** (the new schema must be there). Since
  2026-10-18 the build prerenders at most two pages at a time per worker and retries a failed page three times
  (`experimental.staticGenerationMaxConcurrency`, `staticGenerationRetryCount`): many pages at once against the
  production database hit the anon role's 3 s statement timeout and failed deploys. Next's retries come straight after
  each other, inside one busy spell, so during a build alone a store read past the limit waits 5, 15, then 30 s and
  tries again (`patientInBuild`, `features/catalog/data.ts`; a page has 240 s, `staticPageGenerationTimeout`). Reading a page's data in `generateStaticParams` does not
  protect its build, whose own read can still fail (2026-11-04). Reproduce a busy database by wrapping a `store_*`
  function locally in `pg_sleep(4)` for spells of minutes: `57014` as anon, and build from an empty `.next`.
  The same limit stops a customer's
  read: a `store_*` function that takes 1 s alone fails when a few run at once (a state's Food tab, 2026-11-03), so
  measure a new read on a production-sized copy, and mark a CTE `materialized` when it must run once (Postgres
  otherwise inlines a function into every row, as `store_browse`'s size spellings did).
- **PR-2 One round trip per page:** each storefront page or endpoint gets its data from one `store_*` view or function returning exactly
  what it renders. Checkout allows at most 2.
  Read-only functions (STABLE) are called with `{ get: true }` (a GET): the API gateway retries a GET when PostgREST
  drops the connection under it, never a POST, and a dropped POST crashed the admin Today page now and then (found
  2026-10-08). Writes and calls with personal data (`guest_order_lookup`: the email) or structured arguments
  (`checkout_context`) stay POST.
- **PR-3 No over-fetching:** explicit column lists, never `select('*')`, no `count: 'exact'` on customer paths.
  Counts and sums are made in SQL (a head count or a function), never by fetching rows and counting them: the API
  returns at most 1,000 rows (`supabase/config.toml` `max_rows`), so a count of fetched rows is silently wrong past
  that (the admin's chips and Today, fixed in migration 31, D-099).
  **Row-level security asks once per query:** an admin policy is `using ((select public.is_admin()))`, never bare
  `is_admin()`: the function is SECURITY DEFINER, so Postgres cannot inline it and ran it for every row it looked at
  (the admin's Products page: 8,078 products and their 72,884 options, 1.45 s of database time locally, near the free
  plan's 8 s limit beside the sourcing runner; 0.15 s once per query, migration `20261106090000_admin_rls_once`,
  checked by `admin_rls_once.test.sql`). The same goes for any new policy calling a function.
- **PR-4 Narrow middleware:** runs only on `/admin`, `/account`, `/checkout` and `/orders` (`apps/web/middleware.ts`; there
  are no admin API routes). It uses `getClaims()`: a local JWT check with asymmetric signing keys, one Auth call with the
  legacy shared secret (local Supabase and old hosted projects use the shared secret). Rate limits run inside the routes.
- **PR-5 Server-first:** Server Components by default. Client components only for real interaction (add to cart, variant
  picker, the checkout). No animation libraries on the storefront (framer-motion removed in R5, Lenis with D-187: the browser's own scrolling). Fonts
  (D-079, D-080, since 2026-10-08): Cinzel, Syne and Karla via `next/font`, self-hosted Latin variable files (about 85 KB
  in all); Georgia as the system font for the logo text with Gelasio, loaded only where Georgia is missing.
  Click-only parts load on the click (`next/dynamic`), never with the page: the product page's photo viewer (its
  download starts when a photo is pointed at), the review panel's form and sign-in card (D-099).
- **PR-6 Assets (D-140, D-141, D-142):** no image resizer anywhere (`images.unoptimized`, `apps/web/next.config.js`):
  Vercel's allows 5,000 photos a month, then answers 402. Photos live in the photo store, Cloudflare R2
  (`apps/web/lib/photo-store.ts`, any S3 bucket), as two AVIF copies, 640 and 1200 px wide (quality 60 / 55, effort 2:
  a third of the shops' JPEG bytes at the same look, checked on 60 live photos; never upscaled), recorded with an `s/`
  path (`products/<id>/s/<name>.jpg`; names in `packages/shared/src/domain/media.ts`); the original is not kept.
  Writers: the web's uploads (`storePhoto` / `withCopies`, `apps/web/lib/photo-copies.ts`), the phone through
  `POST /admin/photo-copies`, the sourcing runner itself (`tools/sourcing-runner/src/photo-store.ts`); photos added in
  the last 3 days still in Supabase's storage move after admin pages are sent (`features/admin/photo-sweep.ts`, 24 at
  a time, at most every 5 minutes); older ones with `pnpm photos:move` (ops.md §Photos). A listing keeps each picture
  once (D-142, `packages/shared/src/domain/same-picture.ts`): imports and the runner drop a shop's repeat before
  storing it, `photos:move` while moving. Pages draw
  `/media/s/<bucket>/<path>`, rewritten to R2's public address and kept by Vercel's CDN a year; `StorePhoto`
  (`features/catalog/store-photo.tsx`) is a `<picture>` with the AVIF `srcset` and, for a browser without AVIF, the
  same copy as a JPEG from `app/media/jpeg` (an address ending in .jpg; made once per CDN region, then cached; read signed from the bucket, then through its public address; a busy store answers 503 and is never cached, D-231; only at the widths in `JPEG_WIDTHS`, 160 – 1200, any other width or query is a cached redirect to the next one up, so a script can't make the server convert one photo at a thousand widths); emails use that JPEG at 160 px. A photo still in
  Supabase's storage shows as it is from `/media/<bucket>/…` (Supabase sets a cookie, so the CDN never keeps those).
  Every upload gets a new random path and is never overwritten, so a year's cache is always right. Removing a photo
  removes its copies (`removePhotos`). The home hero is a static AVIF (120 KB) with the WebP as fallback. With
  `CHECK_LIVE_SITE` set, the `http` step also fetches the live site's first /clothing photo and fails on anything but 200. Fonts via
  `next/font`, subset. Script fonts only on their region page. (D-068)
  The India map's paths are written compactly (each point relative to the one before, `scripts/build-india-map.mjs`):
  the same points in 44 KB instead of 76 KB, which counts twice on Home and States (the HTML and React's copy of it). (D-099)
- **PR-7 Realtime only where it matters:** the admin's orders feed (`features/admin/live-feed.tsx`, the app's Today). Since D-187 no store page opens a live connection (plan Y-3).
  **Metrics (D-223)** follow the same rule: a page only calls `track()` (a list in memory); the engine is a plain `import()` after the page is
  interactive (`next/dynamic` there cost every page 2 KB), Google's 558 KB tag waits for an idle browser, private pages never run it.
- **PR-8 Dependencies cost:** every new dependency is justified in its commit message (size + reason).

- **PR-9 Checkout concurrency (D-068):** `create_order` runs orders side by side and reserves pieces in variant-id order (no deadlocks between two bags holding the same
  pieces in a different order). INV-3 stays one conditional `UPDATE` per piece.

## Caching (D-068)
| What | Cached? | Tags | Refreshed by |
|---|---|---|---|
| Home, region page, product page | yes (`unstable_cache` + the page's static render) | `store` + `store:home` / `store:region:<slug>` (and `store:regions` on every state page) / `store:product:<region>/<slug>` | a sale (`revalidateAfterSale`: the products sold, their regions, Home), an admin change to listings (D-145, `features/admin/refresh-listings.ts`: their own pages, their state pages, Home, See all; a draft's edit nothing; over 100 listings everything), a cancel (its own pieces' pages, D-189), a piece weighed, a quantity confirmed, a review or a source's price (`refreshProductPages`: the listing's own page and its state's), a bulk publish, Settings or a state's content (everything), else a day (D-189; an hour from D-171, 5 minutes before that) |
| See all (`/clothing`, `/food`, `/home-and-gifts`) | yes | `store` + `store:listings` | admin changes, else a day (D-189). Light cards without stock, so a sale never changes them. Each address with its filters is a cached page (rewritten to `app/(store)/see-all/…`, not rendered per request: 61 – 169 ms before, 7 – 13 ms after, 2026-10-15); a filter combination nobody opened yet is built on its first visit. D-136: the filters and the endless scroll (D-166) fetch `GET /api/browse` (CDN-kept a minute; each filter set and page within the first 480 pieces is its own `store_browse()` entry in the data cache, deeper pages are read fresh so scrolling far never grows it) and swap or append only the cards, never touching the address |
| Search | no (per query; one `store_search_page()` read, 6 – 40 ms on 7,200 listings, D-160). Its suggestions' list (`/api/search/hints`) is CDN-kept an hour, never per keystroke | | |
| Cart, checkout, orders, account, every API route, admin | **never** (session or service clients, `cookies()`, POST routes) | | |
- A sale is refreshed from `features/checkout/finalize.ts` once the order exists (browser or webhook, whichever is first),
  from the product pages stored with the priced checkout (`features/checkout/pricing.ts` → `pending_orders`). On-demand
  revalidation purges, so the very next request renders fresh: E2E flow 8 checks that the product and region pages say
  "Sold out" right after the last piece is bought. Similar items on *other* product pages catch up within the fallback; their Add is
  checked at checkout (plan Y-3).
- Cancels (`app/api/orders/choice/route.ts`, admin refunds) put pieces back: everything is refreshed (rare).
- App admin writes go straight to the database and name what moved in `POST /admin/revalidate` (B-17, D-189): `listings`, `products` or `pickups`. An empty body refreshes nothing, and most admin work (shipping, tracking, picking) names nothing. It used to refresh the whole store after every admin action.
- Bump `SHAPE` in `features/catalog/data.ts` whenever a cached store_* result changes shape.
- D-145: Vercel counts page-cache writes by size (8 KB units, 200,000 a month free), and every page is stored twice
  (its HTML and its data). Cached store reads keep a card's options out (`slim-cards.ts`: their number and whether all are
  sold out; one option stays), and the + reads them from `GET /api/card-options`: D-166, while a several-option card
  comes near the screen, every such card of that moment in one `?ids=` request (up to 48), so the + opens at once.
  ProductCard passes the + only the fields it uses, not the whole card. Its links prefetch on focus or a finger or mouse resting
  250 ms on them (D-189: a scroll that starts on a card reads nothing ahead; `card-link.tsx`, `intent-link.tsx`, 2026-11-03: a mouse crossing a grid built a product page per card
  it passed, several at once, more than the free database could answer in 8 s), never for every card in view (each
  viewport prefetch was a product page's request). The website deploys once a day (ops.md §Deploy): each deploy starts the page
  cache afresh. The same for every See all read: its Size / Pack list is kept to the 60 biggest when it runs past 100
  (`size-facet.ts`: Food's 1,687 packs were 540 KB of /food's HTML).
- Public, visitor-free JSON answers carry `s-maxage` so Vercel's CDN answers repeats without running a function (free;
  not the page cache): `/api/browse` an hour, `/api/card-options` 5 minutes (D-189), `/api/goes-well` a minute, `/api/bag-charges` a minute,
  `/api/search/hints` an hour (D-160), `/api/zip` a year. Never on an answer that depends on the session or carries personal data.
- The saved hearts (`features/account/saved-store.ts`) load Supabase's browser client only when a session cookie is
  there: a signed-out visitor (most of them) never downloads it (about 70 KB of script on every store page before).

**Budgets (targets. Verified only by `check.mjs` numbers, never by assumption):**
DB round trips per page: storefront ≤ 1, checkout ≤ 2 · storefront first-load JS ≤ 160 KB gzip · cached storefront
response ≤ 100 ms on a local production build · `turbo build --filter=web` ≤ 2 min clean · typecheck + lint ≤ 60 s · unit tests ≤ 15 s.
**Smooth scrolling (C2, measured):** no `backdrop-blur` on anything sticky (it re-blurs the page on every scroll
frame), the scroll reveal only on the first five cards of a row, and long lists drawn 24 at a time.
**Enforced since C1:** the `http` step fails when a cached storefront page's median is over 100 ms (search and
`/api/health` read the DB per request and are exempt) or when any page's first-load JS is over 160 KB gzip, measured
from the script tags the page actually loads (`nomodule` polyfills skipped; lazily imported code not counted), so it
matches Next's own build table. The step times (build, typecheck, lint, tests) are recorded, not enforced: CI runners
are slower than the founder's machine and would fail at random.

## Testing strategy (replaces the old suites)
A test must **fail when the rule it protects breaks**. Never assert on source-code or SQL text.
| Layer | Tool | What | Where |
|---|---|---|---|
| Unit | `node:test` via `tsx` (D-037) | pure logic: pricing, delivery window, status labels, attribute schemas, token preset, the web's email/site/rate-limit helpers, the app's bag and checkout request | `packages/shared/tests`, `packages/tokens/tests`, `apps/web/tests`, `apps/app/tests` |
| DB | plain SQL (`supabase/tests/*.test.sql`), run by `check.mjs db` → `scripts/db-test.mjs` against local Supabase (D-031) | invariants INV-1…INV-9 and the business functions, as anon / customer / admin (`request.jwt.claims`), each file rolled back | `supabase/tests/` |
| E2E smoke | Playwright (`check.mjs e2e`, after `build`) | (1) region → product → bag → checkout (Stripe test card) → thank-you → order page after the email check · (2) admin sign-in → a draft made with the service client → publish on its page → visible on the storefront; To order's three views, Settings' values, 404s on removed pages · (3) signed out, `/admin` → its sign-in page with `noindex`; a signed-in customer gets a plain 404 (no "admin" in page or title); no admin link, robots or sitemap entry; customer pages carry no cost or operations fields; `/vendor` → 308 to `/` · (4) motion and keyboard (C1): with reduced motion nothing hidden, no parallax; with motion a card below the fold reveals when scrolled to; skip link first, the hidden Home logo shows when focused, Pick your home search + focus highlight, product page +/− and heart by keyboard · (5) rows (D-062): a row scrolls sideways and its arrow moves it, See all opens that state's category, See all pages draw 24 then 48 · (6) customer choices (C4, C5): cancel with the refund and its email, a later delivery date then keep my order · (7) Insights + live (C7): a search that finds nothing shows in Insights, an order change appears on Today without a reload (Realtime), `/admin/revalidate` refuses visitors and customers and works for an admin's token (B-17) · (8) a sale refreshes the cache (D-068): with one piece left, the cached product page says "Only 1 left"; once it is bought, the server's HTML of the product page and the region card say "Sold out" on the next request | `apps/web/e2e` |
| App bundle | Expo CLI (`check.mjs bundle`) | the app bundles for Android and iOS: every import resolves in Metro and every file compiles with Babel (bugs `tsc` can't see) | `apps/app` |

The E2E run starts its own production server (`next start`, port 3101) and refuses anything but local Supabase and
Stripe test keys (`apps/web/e2e/env.ts`). Its setup creates two local accounts (`e2e-admin@iwc.test`, an admin for that
server process only, and `e2e-customer@iwc.test`) and tops up the demo product's stock; teardown archives the products
it listed. Without Stripe test keys the checkout flow is skipped, not failed. The old suites (stealth, SQL-text RLS,
mocked routes) are deleted. Everything runs through `node scripts/check.mjs`, and CI runs the same script (§Tooling).

**Claude Code on the founder's machine** runs all of this directly: `node scripts/check.mjs` is the one command.
The two paragraphs below describe how a **cloud-sandbox session** (no npm, no Docker) verified work before that.

**Cloud sandbox, SQL:** its sandbox has plain PostgreSQL 16 but no Docker/npm. `supabase/tests/_stub/supabase_stub.sql`
emulates the few Supabase pieces the schema needs (roles, `auth.uid()`, storage tables, realtime publication). Apply stub →
migrations → seeds → `_helpers.sql` → each `*.test.sql` with `psql -v ON_ERROR_STOP=1`. After adding a test, break the rule
on purpose and confirm the test fails (mutation check). The founder's run on real local Supabase (Postgres 15) is still
the evidence of record. Keep SQL PG15-compatible.
**Cloud sandbox, TypeScript and lint:** the founder's `node_modules/.pnpm` holds real package folders. Since R5 Claude copies
the web's whole dependency closure (computed from `pnpm-lock.yaml`), rebuilds the pnpm links in its sandbox and runs the
repo's own `tsc` (web, app, packages) and ESLint (web, app), runs the unit tests with its own `tsx`, bundles the app with
the repo's Expo CLI and loads the Playwright specs (`playwright test --list`). Not possible there: `next build` (no Linux
SWC binary), so no E2E run, and running the app on a device: the founder's runs are the evidence for those. The founder's `check.mjs`
stays the evidence of record. After a migration, Claude patches `database.types.ts` by hand to match and the founder's
`pnpm db:types` regenerates it (the diff should be formatting only).
**Migrations:** never edit an applied migration. A new one's timestamp sorts after the newest file in `supabase/migrations/` (two are dated ahead, `20261102090000` and `20261103090000`; `supabase migration new` would date one before them on 2026-10-30 – 11-02): the Deploy workflow's `supabase db push` refuses a migration that sorts before one production already has. Every new function gets explicit grants (Supabase grants all by default), or `schema.test.sql` fails.

## Layout (web: actual since R5; app: actual since R6)
```
apps/web/app/(store)/…     customer routes (storefront.md)       apps/web/app/admin/…   hidden admin (admin.md)
                           (no vendor screens since D-187)      tools/photo-worker/    the Python GPU face swap and refresh (D-163)
apps/web/features/<name>/  shell (header, footer), home, catalog, regions (incl. the India map), cart, checkout,
                           orders, account, auth, info, admin (guard, actions, ui)
apps/web/lib/              infra: env, supabase (store / session / browser / service clients), stripe, email, logger, rate limit
apps/app/app/(customer)/…  customer tabs; region/, product/, checkout, order/, auth/, addresses (storefront.md)
apps/app/app/admin/…       admin mode, mounted only after is_admin() (admin.md)
apps/app/features/<name>/  home, regions, catalog, reviews, cart, checkout, orders, auth, admin
apps/app/lib/              supabase, api, session, use-query, fonts, stripe (+ web stand-ins)
packages/db       generated DB types (`pnpm db:types`) + typed queries: store/* (customer-safe, zod) · admin/* · server/*
packages/shared   pure domain logic + zod schemas (no I/O)
packages/tokens  design tokens → Tailwind + NativeWind
supabase/migrations  one baseline (R3) + small increments          supabase/seed/  regions, categories, demo (dev only)
scripts/build-india-map.mjs  regenerates packages/shared/src/india-map/india-map.json (web + app) from DataMeet's boundaries (D-052)
tools/sourcing-runner/  auto-sourcing on the hub PC (D-118)     tools/weight-estimator/  packed weights on the laptop GPU (D-131)
```

## App specifics (since R6)
- The app calls the website's server for anything that needs a secret (D-043): checkout, order confirmation, guest order lookup
  (`apps/app/lib/api.ts` → `EXPO_PUBLIC_API_URL`). A signed-in user's access token goes along as `Authorization: Bearer`,
  verified on the server only to link the order to the account (`apps/web/lib/request-user.ts`). The HTTP contract is typed
  once in `packages/shared/src/domain/checkout-api.ts`.
- Metro resolves `@repo/<pkg>/<entry>` through each package's `exports` (`apps/app/metro.config.js`), because the packages
  ship TypeScript sources. The same file maps `@/…` to the app folder and sends every `react`, `react-dom` and
  `react-native` import to the app's own copy: the web uses React 19, the app React 18, and a bundle must hold one React.
- Metro's tsconfig-paths support is off (`app.json` `experiments.tsconfigPaths`): the app's `tsconfig.json` maps `react`
  to its React 18 type package for `tsc`, and Metro would follow that mapping to a package with no code.
- pnpm hoists every package to the root `node_modules` (`.npmrc` `shamefully-hoist=true`): Expo SDK 52's own packages load
  packages they don't declare (`babel-preset-expo`, `expo-asset`, `@babel/plugin-transform-react-jsx`), and expo-router 4.0
  needs `query-string`, which newer React Navigation no longer installs (so the app declares it).
- Expo Router typed routes are off (they need files generated by a dev-server run); hrefs are plain strings.
- Claude bundles the app in its sandbox with the repo's own Expo CLI (`expo export --platform android|ios`), using the
  app's dependency closure copied from the founder's `node_modules/.pnpm` and root-level links that mimic the hoisting.
  Its sandbox has no Linux build of `lightningcss`, so CSS comes out empty there: the check proves that every import
  resolves and compiles, not how screens look.
- Screens load data with `lib/use-query.ts` (one `@repo/db` call per screen, pull to refresh) and never show raw errors to
  customers; admin screens show the SQL refusal code (`features/admin/use-action.ts`). The hook keeps the last result
  of the 40 most recent screens in memory: a screen opened again shows at once and refreshes quietly (no spinner); the
  memory is emptied on sign-in and sign-out (`lib/session.tsx`). JSON compression is left to the transport: the phone's
  HTTP stack asks for gzip by itself and the hosts compress (their documented behaviour; not measured from the app).
- **Look and motion (C1 1.4):** the same tokens and font roles as the website (`tailwind.config.js`, `lib/fonts.ts`). A
  native font file is one weight, so weights are classes (`font-ui-semibold`). Cinzel, Syne and Karla come from the
  `@expo-google-fonts` packages (D-079, D-080); the logo text uses Georgia on iOS and Gelasio on Android. The splash screen stays until the fonts are loaded.
  Motion is Reanimated (Home hero word fade on scroll, cards fading in), off when the phone asks for reduced motion.
  Icons are imported one set at a time (`@expo/vector-icons/Ionicons`, never the package root): the root brings every
  set's font file into the app package, 19 fonts where one is used (D-099).
  The India map is shared with the website (`@repo/shared/india-map`) and drawn with `react-native-svg`. Photos use
  `expo-image` (cached in memory and on disk) through `components/photo.tsx`: a stored photo's AVIF copy for the width
  it is drawn at times the screen's pixel ratio (D-141), from the website's `/media/` address, else the same copy as
  a JPEG; a photo still in Supabase's storage as it is (D-068). A 164-point card on a 3× phone gets the 640 px copy. Product lists are
  horizontal `FlatList` rows (fixed-width cards, `getItemLayout`) and the Browse grid is a virtualized `FlatList`, so only
  the cards near the screen exist; cards are memoised. No entry animation on cards: dozens animating at once made scrolling stutter.
  The admin's camera flow (C3) uses `expo-image-picker` (camera and photo library) and `expo-image-manipulator`
  (shrinks to 2,400 px JPEG before upload); uploads are labelled by their real format, since the manipulator's web
  version returns PNG.
- **Web preview** (`.claude/launch.json` `app-web`, port 8081): lets Claude check screens in a browser. It is not a
  product. `lib/stripe.web.tsx` and `lib/auth-storage.web.ts` stand in for Stripe and the keychain there (payment works only
  on phones). The preview reads local Supabase (`127.0.0.1`) instead of the phone's LAN address in `.env`. Two traps:
  a platform file must share its sibling's extension (`stripe.tsx` + `stripe.web.tsx`), because Metro tries every
  platform variant of one extension before the next extension; and `nativewind/theme`'s `platformSelect` gives no CSS on
  web, so `tailwind.config.js` gives the web a plain font stack.

## Code conventions
- Names come from `product.md`. One concept = one word across DB, code, routes.
- **Import boundaries (lint-enforced):** storefront code and customer app screens can't import `features/admin`,
  `app/admin` or `@repo/db/admin` (`no-restricted-imports` overrides in `apps/web/.eslintrc.js` and
  `apps/app/.eslintrc.js`; the app also blocks `@repo/db/server`). Server-only modules
  start with `import 'server-only'` (Next.js resolves it; never import such a module from a unit test). A `'use client'`
  module's exports are client references on the server: shared constants live in plain modules (e.g. `features/cart/limits.ts`).
- Validate with zod at every boundary (forms, API input, JSON attributes). No `any`. Files ≤ ~250 lines. Split by feature.
- Money: integers (`*_cents`, `*_paise`). Time: `timestamptz`, ISO strings in JSON.
- Errors: structured logger (`lib/logger.ts`, kept). User-facing messages are generic. No silent `.catch(() => {})`.
- Every commit leaves typecheck + lint + tests green (verified by `check.mjs` at step boundaries).

## Tooling (since R7)
- **One list of cases, two languages (D-233):** a rule that lives in TypeScript and in SQL (food weights, tidy names) reads its cases
  from one file, `packages/shared/tests/fixtures/quality-words.json`: `quality-words.test.ts` and `quality_words.test.sql` both run it.
  A customer promise has one source, `packages/shared/src/domain/claims.ts`; `policy-text.test.ts` fails on a second copy.
- **A real account (D-234):** `apps/web/e2e/account.spec.ts` signs up, reads the email from local Supabase's mailbox
  (http://127.0.0.1:54324; the website sends there when Resend is not configured and the database is local) and types its code.
- **Rehearse a migration that touches the catalogue on a catalogue's size** (D-236): `npx supabase@2.122.1 db reset --version <the last
  one applied>`, load the live feed, `migration up --local`. A small test database hides a statement that runs for minutes.
- **The live audit (D-233):** `pnpm live:audit` (rules in `packages/shared/src/audit/`, unit-tested) reads the live store as a customer
  does; `.github/workflows/live-audit.yml` runs it every night.
- `node scripts/check.mjs` runs, in this order: docs (`scripts/docs-audit.mjs`: paths, decision ids, routes, schema, env
  vars in the docs still match the code), typecheck, lint, unit tests, `db` (local reset + SQL tests), build, http
  (route timings), e2e, bundle. The founder runs it; **CI runs the same script** on every push and pull request to `main`
  (`.github/workflows/ci.yml`) against a throwaway local Supabase in the runner, so CI needs no database secrets
  (Stripe test keys are optional repository secrets; without them the checkout flow is skipped).
- `next build` no longer repeats lint and typecheck (`apps/web/next.config.js`; they ran twice, P7). CI is the gate: never
  deploy a commit whose CI run isn't green.
- Deploys are manual (`.github/workflows/deploy.yml`, D-044): migrations to production, the Vercel hook, EAS builds without
  store submission.
- Test runner stays `node:test` + `tsx` (D-037: baseline test step 1.8 s, no new dependency). Biome stays a possible
  *proposal* only if lint time becomes a problem (it needs a decision entry).
