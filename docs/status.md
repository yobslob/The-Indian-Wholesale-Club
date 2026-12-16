# Status: where things stand, what is next

Short on purpose (the audit warns past 10 KB): **replace** lines when something changes, don't append. History is
`git log` and `docs/archive/` (`status-to-2026-11-04.md`, `status-to-2026-12-02.md` and older).

## Live today
- **https://indianwholesaleclub.com** (web, real customers since 2026-10-06; the simple store, D-187, since 2026-11-04).
  Every merged pull request through **#33** (2026-11-30: recipe photo credits) is on `main`; the website deploys once a
  day from a green `main` (D-145), migrations only through the Deploy workflow, which the founder runs.
- **What it sells and how:** 36 states, clothing, food and home & gifts bought from Indian online shops and resold (made
  to order); food in 7 – 12 delivery days, the rest 12 – 16 (D-207); free shipping from $49.99; 5% of every bag saved,
  sent home by IWC or kept as Coins (D-208, D-210, D-211); open in 233 countries with each country's freight (D-208,
  D-209); Home's band "Aapka Order, Gharwalo ka profit" (D-212); Cook at home, recipes with a one-tap kit (D-203,
  D-204, D-214).
- **Checked on the live site 2026-12-02 (Claude, in a browser):** `/api/health` healthy; Home, Food, a state and
  `/recipes` served from Vercel's CDN (HIT); photos HIT with a year's cache; every security header present; no
  operations words (shops, sourcing) in Home, Food, a state, two product pages or `/recipes`; no console errors on Home,
  Food, a recipe or a product page. `/recipes` holds 505 live recipes.
- **Read on the dashboards 2026-12-02 (Claude, signed in as the founder; `monitoring.md` §8):** every migration applied
  (`20261203090000`); all five timers running; no server errors in 7 days; Vercel $6.00 of usage inside Pro's $20 credit
  (547K page-cache writes, mostly rebuilding after deploys, §9); Supabase 263 – 291 MB of 500 (over its budget), egress
  0.87 GB, memory commitment still "severe"; 6 orders in all, 4 in 30 days.
- **Accounts (D-215, `ops.md` §Accounts and limits):** Vercel Pro (second account), Supabase free (second project),
  Cloudflare R2 on the paid tier and DNS, Resend with Google Workspace. Budgets and the weekly check: `monitoring.md`.
- **Catalogue:** about 8,000 listings on the copy of 2026-10-21, much more since (food alone 11,330 live in late
  November); R2 at 10.44 GB on 2026-11-17.

## Next for the founder
1. **D-220, prices by the whole rupee and the home decor sheet** (branch `feat/rupee-rate-markups`, once merged): the Deploy
   workflow (migration `20261210090000`), then `pnpm home:markups -- --env=C:\iwc\move.env --allow-remote`, read its
   report beside `_local/claude-outputs/home-decor-v1.csv`, then the same with `--apply` (`ops.md` §Sourcing runner 6).
   Frankfurter read ₹92.50 on 2026-12-09, so prices stay at ₹92 until the rupee reaches 91 or 93. Answer Q-75.
2. **Metrics, guides, the Merchant file, every country's map, the picture hero and the new logo (D-222 – D-226)**, built 2026-12-16 on
   branch `feat/metrics-maps-logo`, not pushed or live: approve the privacy words (Q-77), skim the guides (Q-78), then `ops.md` §Search and metrics, steps 1 – 9.
3. **Monitoring set-up once** (`monitoring.md` §5): Vercel Spend Management, Supabase usage emails, the uptime service,
   `CHECK_LIVE_SITE`, the alert webhook, Stripe's webhook events, **make the GitHub repository private**, Resend DMARC.
   Then the Monday 15 minutes (§4) and the first row of §8.
4. **D-213, food truth** (2026-12-10 the first try stopped on a busy Supabase's "Gateway Timeout"; the runner now tries
   the sign-in again): on the India PC, `pnpm sourcing verify --type food --dry --limit 100`, read
   `out/verify-food-*.csv`, then `pnpm sourcing verify --type food --fix-weights --fix-names` (resumes after a stop).
5. **Recipes (D-204, D-214):** Admin → Recipes → **Add drafts from a file** for any of `catalogue/recipes-drafts-1.json` …
   `-47.json` not yet added; **Publish all**; check a few cheapest picks; pin the dish that leads Home's row (Q-63);
   **Add photos by name** with `credits.csv` once `pnpm photos:recipes` (Ollama running) has filled
   `tools/recipe-photos/out`.
6. **Food weights (D-202):** after each import of new food, `pnpm weights labels` (Ollama at one slot), then
   `pnpm weights prices`; answer Q-62.
7. **Looks backfill (D-194):** `pnpm sourcing looks --type all --site amazon.in --until-done --photo-gb 10` on the hub PC
   (`tools/sourcing-runner/README.md`).
8. **When there is time** (each still open from the archived status, not re-checked): the photo redo (D-164,
   `tools/photo-redo/README.md`), the description redo (D-178), Savana then NEWME (D-171, Q-51 first), fast-shop sources
   (D-162, `pnpm quick:sources`), Admin's backlog (Weights to check, Drafts, Categories to check, For: not set yet), Names
   to tidy (plan Y-11), and a new Android build (EAS builds are back from 2026-12-01) carrying D-191's bill and Popular.
9. **Christmas (D-219):** merge the branch `season/new-year` and deploy on **Dec 30** (fireworks, "New Year"); say
   when the dress comes off (Q-73). A Kerala plum cake, achappam or kulkuls recipe marked **On Home** leads Cook at home.
10. **Answer when convenient:** `questions.md`, above all Q-46 (nothing to pay at the door?), Q-63, Q-67, Q-73 and Q-74.

11. **Every listing to choose from on a recipe (D-221, branch `feat/recipe-choices` on top of `feat/metrics-maps-logo`, not pushed or live):** once both are merged, the Deploy workflow (migrations
   `20261214090000`, `20261216090000`). Then the short ingredients (D-227): Admin → Import → Auto-sourcing → Add targets from a
   CSV → `tools/sourcing-runner/targets/recipe-short.csv`, run the runner, publish, Admin → Recipes → **Pick again by relevance**. Blinkit's recipes are read into `tools/blinkit-recipes/out/`; its products are imported only for ingredients with few or no options (D-227); answer Q-76 for the dishes.

## Not built yet
- **Recipes (D-203, D-204):** `admin.spec.ts` covers only Publish all; the pick (D-216) reads listing names and categories only;
  "Other packs" opens the product page; recipes in the app (`docs/archive/plan-recipes.md` §9).
- **Send home (D-205, D-208):** the app's card (Phase 4); Phase 3 waits on Q-67 (`docs/archive/plan-send-home.md`).
- **D-202:** barcodes and Open Food Facts; the label reader inside the new-listing pipeline.
- **D-194:** the orphan report, the Looks-without-a-photo filter; the app ignores look tags until its next build.
- **App:** the bag's one bill (D-191, D-192), push notifications for new orders, the card's − n +, the For filter.
- **Admin:** "Select all n matching" bulk actions; search on Reviews and Returns; "Orders to ship" counts only
  `arrived` (a hub order ready to go has no queue).
- Size charts from the shops (Q-39); invoice A with the confirmation email; the Expo SDK 52 upgrade (B-9); checkout's
  round-trip budget (B-21); review photos through fixed copies (B-24). Deferred: US labels (Q-3), Stripe Tax, offline
  drafts, "Ask for it from home", notify-me, gift boxes.

## Built on 2026-12-02 (D-219, branch `fix/after-34`, not pushed): dressed for Christmas
- **Hero:** the founder's two posters (AVIF 80 KB wide, 73 KB on phones; one per device), three layouts, "Dear Santa,
  skip the socks. Send namkeen.", the wreath's bulbs and candles breathing. **Store pages:** Diwali's string lights under
  the navbar, a pine garland on the footer, holly on the empty bag and the 404; none on sign-in, account, orders, product
  pages, the filled bag, checkout or admin. **Home:** the band's pine garland and baubles, the dusk a Christmas night
  with snow. No new client JS or request but the hero; transform and opacity only.
- **New Year:** branch `season/new-year` (fireworks, "New Year"), checked, not merged.
- Checked in a browser (local, screenshots in `_local/christmas-shots/`): Home from 320 x 568 to 2560 x 1080 with the
  words on the wall and one hero file each; the lights hidden on /login and shown on /cart empty, the footer and the 404.
- Measured on a production build at 4x CPU, 10 idle seconds on Home: the decorations add no layout or style work (11
  layouts / 29 style recalcs with them, 13 / 34 without; every light shares one 12 s loop, `storefront.md` §Motion). CLS
  on phones 0.0003 – 0.0006 (the demo banner now counted before the header script runs; the headline never wraps in the
  fallback font); 0.012 at 1440 from the navbar's links when the site font arrives, older than this work.

## Built on 2026-12-02 (merged in #34, deployed with its migrations), then fixed (branch `fix/after-34`)
- **D-216 recipes:** the pick is the cheapest of the relevant pieces (no more chocos for maida); **Admin → Recipes → Pick
  again by relevance** once the migration is applied; a search box on `/recipes`; recipes in `/search`; a minimal See all.
- **D-217:** the navbar's ads each say the 5% their own way (send it home, 5% goes home, 5% back, shagun).
- **D-218:** Cookware & Kitchen and Spiritual (a box per faith) in Home & gifts as two large tiles like Women · Men,
  `/cookware` and `/spiritual`; no New tag on Home.
- **Fixed after #34 went live:** `/search?q=…` failed (500) and the recipe search broke because the data cache still held
  entries read before the migration (no ingredient words, the old category names): `SHAPE` is now v24, and the search
  treats missing words as none; Spiritual's boxes showed only after scrolling for the same reason. See all is the old
  rows' pill; Cook at home's line is "The recipe's on us." alone.
- Bakery & Biscuits' Home tile has the founder's photo (`visuals/bakery-and-biscuits.webp`); the unused `whole-spices.jpg` is gone.
- Two migrations (`20261204090000`, `20261204090100`) for the Deploy workflow.
- Checked 2026-12-02: `node scripts/check.mjs` (all) green; in a browser the shelf's search, `/search?q=masala`'s
  Recipes row, `/spiritual`'s boxes on the first tap, the ads' words inside their tags; a unit test for a recipe cached
  without its words.

## Fixed in the 2026-12-02 sweep (branch `chore/clean-repo`, not pushed)
Download Excel reads every row; `/api/bag-charges` and `/api/health` got a per-caller limit; the rest held. Details:
`archive/status-to-2026-12-02.md`.

## Known leftovers and weak spots
The production weak spots, each with its risk and fix, are `monitoring.md` §9 (Supabase memory and size, page-cache writes from
rebuilding, slow See all reads, the public repository, `/recipes`' weight, photo deletes, food names). Besides:
- **Unmerged work kept as tags, not lost:** `archive/feat-recipes` (D-204's food pack sizes from descriptions,
  `--weights --limit`, a duplicate-food archive SQL; never reached `main`) and
  `archive/fix-excel-export-all-rows` (merged here as 607b6ca). Merge the first only if the founder still wants it.
- After app 1.1.0 is the minimum: the `TODO(D-187)` shims come out.
- Stale comments: `apps/web/features/admin/ui.tsx` line 10, `packages/tokens/tokens.js` line 3;
  `shop_label` still sent by `packages/shared/src/sourcing/auto/listing.ts` and ignored.
- A clearance piece's card says the standard days (its page and checkout are right).
- `android.versionCode` is not set (`apps/app/app.json`, `eas.json`): check it at the first Play production build.
- Some imported listings are not homesick goods (dog chews, toilet rolls): look in Products before the next round.

## Last verification
<!-- The check skill replaces this row. -->
| Date | Commit | Where | Result |
|---|---|---|---|
| 2026-12-16 | branch `feat/metrics-maps-logo` (D-222 – D-226), run in the working folder with the uncommitted recipe work beside it | Claude Code, the founder's Windows machine | `node scripts/check.mjs docs typecheck lint test db build http e2e`: all OK; db 52.1 s (a fresh **local** database), build 73.6 s, http (first-load JS 137 – 150 KB), e2e 127 passed, 1 skipped in 10.6 min. `bundle` (the app) not run; no real card payment with the metrics on. |
