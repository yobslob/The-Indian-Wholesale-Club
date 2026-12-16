# Status: where things stand, what is next

Short on purpose (the audit warns past 10 KB): **replace** lines when something changes, don't append. History is
`git log` and `docs/archive/` (`status-to-2026-11-04.md`, `status-to-2026-12-02.md` and older).

## Live today
- **https://indianwholesaleclub.com** (web, real customers since 2026-10-06; the simple store, D-187, since 2026-11-04).
  Every merged pull request through **#33** (2026-11-30: recipe photo credits) is on `main`; the website deploys once a
  day from a green `main` (D-145), migrations only through the Deploy workflow, which the founder runs.
- **What it sells and how:** 36 states, clothing, food and home & gifts bought from Indian online shops and resold (made
  to order); food in 7 – 12 delivery days, the rest 12 – 16 (D-207); free shipping from $49.99; 5% of every bag saved,
  sent home by IWC or kept as Coins (D-208, D-211) until D-222 is deployed, then coupons again (WELCOME10 10% off a
  first order up to $9, SAVE7, SAVE12, SAVE20) and the 10% on Home's band and the ads; open in 233 countries with each
  country's freight (D-208, D-209); Cook at home, recipes with a one-tap kit (D-203,
  D-204, D-214).
- **Checked on the live site 2026-12-02 (Claude, in a browser):** `/api/health` healthy; Home, Food, a state and
  `/recipes` served from Vercel's CDN (HIT); photos HIT with a year's cache; every security header present; no
  operations words (shops, sourcing) in Home, Food, a state, two product pages or `/recipes`; no console errors on Home,
  Food, a recipe or a product page. `/recipes` holds 505 live recipes.
- **Read on the dashboards 2026-12-02 (Claude, signed in as the founder; `monitoring.md` §8):** every migration applied
  (`20261203090000`); all five timers running; no server errors in 7 days; Vercel $6.00 of usage inside Pro's $20 credit
  (547K page-cache writes, mostly rebuilding after deploys, §9); Supabase 263 – 291 MB of 500 (over its budget), egress
  0.87 GB, memory commitment still "severe"; 6 orders in all, 4 in 30 days.
- **Accounts (D-215, `ops.md` §Accounts and limits):** Vercel Pro (second account), Supabase Pro since 2026-12-12 on the
  Small compute (2 GB; on Nano it swapped 620 MB and timed out, `monitoring.md` §9) (second project),
  Cloudflare R2 on the paid tier and DNS, Resend with Google Workspace. Budgets and the weekly check: `monitoring.md`.
- **Catalogue:** about 8,000 listings on the copy of 2026-10-21, much more since; food 9,020 live on 2026-12-12 after
  D-221 archived 2,522 (no weight, the sheet's unclear pieces, no weight shown); R2 at 10.44 GB on 2026-11-17.

## Next for the founder
0. **D-222 (branch `feat/coupons-back`):** merge, then the Deploy workflow for `20261213090000`: no order saves 5%
   any more, the coupons are on, and each saving IWC had not yet sent home becomes that customer's Coins with an email
   (Admin → Send home → Couldn't send lists them). Then Admin → Promotions shows the four codes on.
1. **D-220 is live (2026-12-12):** the Deploy workflow applied `20261210090000`; `pnpm home:markups` set 2,319 markups
   and archived the sheet's 33 unclear pieces (4,161 prices equal the sheet's final price, 3 a cent under; 4 rows renamed
   on the site keep today's price). Prices stay at ₹92 until the rupee reaches 91 or 93. Answer Q-75.
2. **Metrics, guides, the Merchant file, every country's map, the picture hero and the new logo (D-223 – D-226, D-228)**, built 2026-12-16 on
   branch `feat/metrics-maps-logo`, in its pull request, not live: approve the privacy words (Q-77), skim the guides (Q-78), then `ops.md` §Search and metrics, steps 1 – 9.
3. **Monitoring set-up once** (`monitoring.md` §5): Vercel Spend Management, Supabase usage emails, the uptime service,
   `CHECK_LIVE_SITE`, the alert webhook, Stripe's webhook events, **make the GitHub repository private**, Resend DMARC.
   Then the Monday 15 minutes (§4) and the first row of §8.
4. **D-213, food truth:** `pnpm sourcing verify --type food` (stock only) is running since 2026-12-12 (about 18 hours
   a pass; resumes after a stop). Not `--fix-weights` while the food sheet's weights should stay (D-221): it would
   replace a shop-or-estimated weight that differs on the page. **D-221:** `20261212090000` is deployed (food goes
   live only with a weight its page shows); the Deploy workflow for `20261214090100` (every option of a listing with
   several; the product page shows the picked option's); food verify done 2026-12-14
   (`tools/sourcing-runner/out/verify-food-combined-2026-12-14.csv`); 2,105 food listings archived for showing none can come back
   once a weight is read for them (`_local/claude-outputs/food-no-weight-shown-2026-12-12.csv`).
5. **Recipes (D-204, D-214):** Admin → Recipes → **Add drafts from a file** for any of `catalogue/recipes-drafts-1.json` …
   `-47.json` not yet added; **Publish all**; check a few cheapest picks; pin the dish that leads Home's row (Q-63);
   **Add photos by name** with `credits.csv` once `pnpm photos:recipes` (Ollama running) has filled
   `tools/recipe-photos/out`. 2026-12-14: every recipe was picked again after the food stock run (1,573 lines; none
   sold out; 87 maida lines to the local shop, no real maida in stock); **Pick again by relevance** after each stock
   run keeps kits buyable. Deploy `20261214090000` (no "No Added Maida" or "0% Maida" for maida).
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
11. **Every listing to choose from on a recipe (D-229, branch `feat/recipe-choices` on top of `feat/metrics-maps-logo`, each in its pull request, not live):** once both are merged, the Deploy workflow (migrations
   `20261216080000`, `20261216090000`). Then the short ingredients (D-227): Admin → Import → Auto-sourcing → Add targets from a
   CSV → `tools/sourcing-runner/targets/recipe-short.csv`, run the runner, publish, Admin → Recipes → **Pick again by relevance**. Blinkit's recipes are read into `tools/blinkit-recipes/out/`; its products are imported only for ingredients with few or no options (D-227); answer Q-76 for the dishes.

## Not built yet
- **Recipes (D-203, D-204):** `admin.spec.ts` covers only Publish all; the pick (D-216) reads listing names and categories only;
  "Other packs" opens the product page; recipes in the app (`docs/archive/plan-recipes.md` §9).
- **Send home (D-205, D-208):** off since D-222 (Settings' saving empty; code, data and the desk kept). Were it to
  return: the app's sending (Phase 4) and Phase 3 (Q-67), `docs/archive/plan-send-home.md`.
- **D-202:** barcodes and Open Food Facts; the label reader inside the new-listing pipeline.
- **D-194:** the orphan report, the Looks-without-a-photo filter; the app ignores look tags until its next build.
- **App:** the bag's one bill (D-191, D-192), push notifications for new orders, the card's − n +, the For filter.
- **Admin:** "Select all n matching" bulk actions; search on Reviews and Returns; "Orders to ship" counts only
  `arrived` (a hub order ready to go has no queue).
- Size charts from the shops (Q-39); invoice A with the confirmation email; the Expo SDK 52 upgrade (B-9); checkout's
  round-trip budget (B-21); review photos through fixed copies (B-24). Deferred: US labels (Q-3), Stripe Tax, offline
  drafts, "Ask for it from home", notify-me, gift boxes.

## Built on 2026-12-13 (D-222, branch `feat/coupons-back`): Send home's 5% off, the coupons back
- **Off, kept:** migration `20261213090000` empties Settings' saving, so the bag's 5% card, checkout's line, the app's
  card and Account → Your people at home go (the page is a 404); the tables, the desk and the daily rate stay. Open
  IWC gifts become Coins with an email ("We've stopped sending savings home"); past orders still say where theirs went.
- **Back as D-191 – D-193 had them:** the bag's coupon card, checkout's "WELCOME10 is for a first order, so it came
  off" line, Admin → Promotions, the app's "Add a promo code"; Home's band, the season's flip and the four navbar ads
  say 10% off a first order again and hide once WELCOME10 is on or the customer has a paid order.
- The D-219 and #34 history moved to `archive/status-to-2026-12-02.md`.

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
| 2026-12-16 | branch `feat/metrics-maps-logo` (D-223 – D-226, D-228), run in the working folder with the uncommitted recipe work beside it | Claude Code, the founder's Windows machine | `node scripts/check.mjs docs typecheck lint test db build http e2e`: all OK; db 52.1 s (a fresh **local** database), build 73.6 s, http (first-load JS 137 – 150 KB), e2e 127 passed, 1 skipped in 10.6 min. `bundle` (the app) not run; no real card payment with the metrics on. |
| 2026-12-13 | `feat/coupons-back` (D-222), before its commit | Claude Code, the founder's Windows machine (Docker down) | `node scripts/check.mjs docs typecheck lint test`: docs OK 1.3 s, typecheck OK 46.3 s, lint OK 46.3 s, test OK 10.9 s. SQL tests on a scratch PostgreSQL 17 with the stub (not Supabase's 15): 78 of 81 passed, then the 3 rerun; `send_home`, `save_five` and `coupons_coins` pass, `customer_messages` and `rupee_rate_markups` need `vault` and `cron`, which the stub lacks; the migration's gift-to-Coins block checked on a real gift (scratch file). Not run: db, build, http, e2e (`coupons.spec.ts`, `first-order-ad.spec.ts`, `send-home.spec.ts` updated, unrun), no browser look. |
