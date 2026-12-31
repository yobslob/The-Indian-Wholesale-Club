# Status: where things stand, what is next

Short on purpose (the audit warns past 10 KB): **replace** lines when something changes, don't append. History is
`git log` and `docs/archive/` (`status-to-2026-12-23.md` and older).

## Live today
- **https://indianwholesaleclub.com** (web, real customers since 2026-10-06; the simple store, D-187, since 2026-11-04).
  Every merged pull request through **#46** is on `main`; the website deploys once a day from a green `main` (D-145),
  migrations only through the Deploy workflow, which the founder runs.
- **What it sells and how:** 36 states, clothing, food and home & gifts bought from Indian online shops and resold (made
  to order); food in 7 – 12 delivery days, the rest 12 – 16 (D-207); free shipping from $49.99; the coupons and 10% off a
  first order up to $9 (D-222); 215 countries, each with its own freight (D-208, D-232); Cook at home (D-203, D-204, D-214).
- **Read on the live site 2026-12-23 (Claude, `pnpm live:audit` and `domain-check`):** healthy; pages from the CDN;
  15,574 listings. Wrong there until the branch below is deployed: sign-in by emailed code or link (D-234), "coming soon" on Contact and "being written" on About, the ended 5% saving in Terms, 10 listings naming a shop, foods weighed by their protein, 464 foods finance never checked (D-236),
  the vercel.app address serving the whole store.
- **Accounts (D-215, `ops.md` §Accounts and limits):** Vercel Pro (second account), Supabase Pro since 2026-12-12 on the
  Small compute (2 GB; on Nano it swapped 620 MB and timed out, `monitoring.md` §9) (second project),
  Cloudflare R2 on the paid tier and DNS, Resend with Google Workspace. Budgets and the weekly check: `monitoring.md`.
- **Catalogue:** about 8,000 listings on the copy of 2026-10-21, much more since; food 9,020 live on 2026-12-12 after
  D-221 archived 2,522 (no weight, the sheet's unclear pieces, no weight shown); R2 at 10.44 GB on 2026-11-17.

## Next for the founder
0. **The new look (D-247 – D-249) is merged (#51, 2026-12-28)** and its two migrations are deployed; the website ships it at 09:00 UTC. Yours to settle: the album photos' rights, the draft words, Punjab's line ("still working on the front") while Punjab sells, the state names in local scripts.
0-2. **D-252 and D-253 are merged (#53, 2026-12-29).** The founder reads two drafts: "Avakaya, putharekulu, Araku coffee and Venkatagiri cotton." and "Start with the pickle".
0-3. **The recipes made over (D-254) are merged and deployed (#54, 2026-12-29).** **The footer and the four profiles (D-258), branch `feat/footer-social`:** no migration. Then `ops.md` §Search and metrics, step 10 (Facebook's page name is misspelled).
0a. **D-233 – D-242 (merged 2026-12-24, #47, #48, NOT live):** Deploy stopped twice at `20261224090400` (six migrations before it are in, the website is still the old one); merge `fix/deploy-star-ratings`, then run the **Deploy workflow** again (seven migrations,
   `20261223090000` – `20261224090400`, 10 seconds on a copy of the catalogue; the website needs them, and the daily deploy
   ships it at 09:00 UTC). Then: sign up once with your own email and a code; Products → **Check before live** (464 foods
   not on finance's sheets, about 100 others: 55 are prices or weights finance's check missed); Admin → Recipes → **Pick again by relevance** (some kits lose a piece); **finance's prices:** `pnpm finance:prices --env=C:\iwc\move.env --allow-remote`, read the report, then again with
   `--apply` (D-237, D-238); Settings → After the sale → the overseas handling fee (Q-82); Merchant Center's return policy; GitHub → Actions →
   **Live audit** green the next day.
0b. **State by state (D-240 – D-242, branch `feat/state-launch`):** merge, Deploy workflow (five migrations, `20261225090000` – `20261225090400`); nothing changes until Admin → States → Close. Then `ops.md` §Opening a state, Gujarat's shelf in by 19 Jan, open 26 Jan 9:00 am ET. **Type the postal address in Settings → Business details → Emails** (D-241).
0b-2. **Gujarat's list (D-245, branch `feat/gujarat-targets`):** run 2026-12-28 for the Ahmedabad store: 606 foods, 505 home, 339 clothing and 440 of Blinkit's picks (founder's yes) wait as drafts. Next: home weights (`pnpm sourcing home --state gujarat`), then the deploy that brings **Say Gujarat on all** (D-246).
0c. **Every country in its own currency (D-243, D-244, D-255; branch `feat/world-currencies`):** merge, then the Deploy workflow for `20261230090000` **before** the website ships (without it every country abroad sees US$ and Admin → Countries fails). Then Admin → Countries → Check rates now, once; the next morning its dates should have moved by themselves. The app shows it from its next build. Q-90: Stripe Adaptive Pricing.
0d. **Finance's prices are NOT on the live store yet (D-237, D-238; read from the live site 2026-12-30, 13,250 listings):** no clothing listing follows them (2,041 of 2,050 still at the old rule), nor food's margins (12 of 2,582); home & gifts mostly does (3,513 of 3,963; 446 are at the older sheet's). Run `pnpm finance:prices` (step 0a), read its report, then with `--apply`. The list: `_local/claude-outputs/live-prices-not-on-sheet-2026-12-30.csv`. Freight abroad is right: 198 products in 12 countries follow each country's own rate.
0e. **Only traditional clothing (D-257, same branch):** the Deploy workflow for `20261230100000` takes the four Western categories off sale (about 1,299 listings) and moves 64 Indian pieces out of them first; deploy the website the same day. To undo one: Admin → Products → Categories to check → What sells. Say whether the 119 fusion kurtis and sets go too. Skip Savana and NEWME in step 7.
0f. **Every food cut out in the same place of its tile (D-259, branch `feat/food-tiles`):** the Deploy workflow for `20261231090000`, then on the laptop the four commands of `tools/photo-redo/README.md` §Food's tile pictures (about 2 hours in all, mostly unattended; about 700 to look at). Until then tiles show the photos as today, Under $5 already the new way.
1. The price rate stays at ₹92 until the rupee reaches 91 or 93 (D-220). Q-75 is open.
2. **Metrics, guides, the Merchant file, every country's map, the picture hero and the new logo (D-223 – D-226, D-228)**, merged
   into `main` (#43) and deployed 2026-12-16: approve the privacy words (Q-77), skim the guides (Q-78), then `ops.md` §Search and metrics, steps 1 – 9. **Merchant Center's errors (D-231, branch `fix/google-photos`):** the file is set to the United States only (founder, 2026-12-17); merge, deploy, and run the Deploy workflow for `20261218090000` (D-232: 18 countries closed); then Data sources → the file → Update, and look at Needs attention after 3 days. When there is time, the photos' own address (`ops.md` §Photos step 2).
3. **Monitoring set-up once** (`monitoring.md` §5): Vercel Spend Management, Supabase usage emails, the uptime service,
   `CHECK_LIVE_SITE`, the alert webhook, Stripe's webhook events, **make the GitHub repository private**, Resend DMARC.
   Then the Monday 15 minutes (§4).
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
10. **Answer when convenient:** `questions.md`, above all Q-63, Q-67, Q-73 and Q-74.
11. **The short ingredients (D-227, D-229, D-230):** the Deploy workflow for `20261216080000` and `20261216090000` if not yet run; Admin → Import → Auto-sourcing → Add targets from a CSV → `tools/sourcing-runner/targets/recipe-short.csv`, run the runner, publish, Admin → Recipes → **Pick again**; answer Q-76.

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

## Known leftovers and weak spots
The production weak spots, each with its risk and fix, are `monitoring.md` §9. Besides:
- **Unmerged work kept as tags, not lost:** `archive/feat-recipes` (D-204's food pack sizes from descriptions,
  `--weights --limit`, a duplicate-food archive SQL; never reached `main`) and
  `archive/fix-excel-export-all-rows` (merged here as 607b6ca). Merge the first only if the founder still wants it.
- After app 1.1.0 is the minimum: the `TODO(D-187)` shims come out.
- Stale comments: `apps/web/features/admin/ui.tsx` line 10, `packages/tokens/tokens.js` line 3; `shop_label` still sent by
  `packages/shared/src/sourcing/auto/listing.ts` and ignored.
- A clearance piece's card says the standard days (its page and checkout are right).
- `android.versionCode` is not set (`apps/app/app.json`, `eas.json`): check it at the first Play production build.
- Some imported listings are not homesick goods (toilet rolls): look in Products before the next round (dog food is held, D-233).

## Last verification
<!-- The check skill replaces this row. -->
| Date | Commit | Where | Result |
|---|---|---|---|
| 2026-12-31 | branch `feat/footer-social` (D-258) on `main` at `3b57a457` | Claude Code, the founder's Windows machine, throwaway databases | docs, typecheck, lint, test and build OK. e2e 152 passed, 3 skipped, 1 failed: `insights-live` (the copy has no realtime service). axe (WCAG 2.2 AA) finds no fault in the footer; eleven widths, 320 to 2560. SQL not run (no database change). **Not checked:** real phones, Safari, the live site, TikTok's page (it does not open from here) |
| 2026-12-31 | branch `feat/food-tiles`, D-259 (food's tile pictures) | Claude Code, the founder's Windows machine, the local database (migrated, not reset) | 600 live foods' main photos cut and looked at one by one: of the second 300, 271 passed the checks and 2 of those were flawed, 29 waited for a look. Margins measured on 290 pictures: within half a pixel. The whole way (fetch, make, review, publish, undo) run on 45 temporary foods in the local store, since removed; the Food list, Under $5 and an opened product seen at phone size, the list on a desktop. docs, typecheck, lint, test and build OK. SQL 90 of 93: `send_home`, `shipment_admin` and `market_rates` fail on local data only. e2e 168 passed, 3 skipped, 1 failed (Stripe's card form came late; passed alone). **Not run:** anything on the live store, the runner on a real new food, bundle, http, the app on a phone |
| 2026-12-30 | same branch, D-257 (the Western categories off sale) | Claude Code, the founder's Windows machine, the local database (migrated, not reset) | the migration rehearsed on the 2,050 live clothing names (0.5 s; 1,299 off, 64 moved, no price changed). docs, typecheck, lint, test and build OK. SQL 89 of 92: `send_home`, `shipment_admin` (old test orders here) and `market_rates` (this database's rates were refreshed) fail on local data only. e2e 166 passed, 3 skipped, 3 failed, all 3 passed again (one test's address changed, two Stripe card forms). Not run: bundle, http |
| 2026-12-30 | branch `feat/world-currencies` (D-255) on `main` at `3b57a457` | Claude Code, the founder's Windows machine, the local database (migrated, not reset) | docs, typecheck, lint, test, build, bundle and http OK (http and e2e on spare ports: 3100 and 3101 were held by servers left from 2026-12-29). SQL 89 of 91; the 2 count orders and met 48 test orders of earlier runs, and passed with those hidden. e2e 160 passed, 3 skipped, 2 failed on Stripe's card form not opening and passed alone; after the last change to Admin → Countries only its own, the market and the world-checkout tests ran again (27 passed). The daily route run against the live feed: 123 of 123 rates; all 215 countries asked for their money and a price: no error. By hand at phone size: the Philippines and Vietnam. Not checked: the app on a phone, the timer on production, the live site. |
| 2026-12-29 | branch `feat/recipes-kitchen` (D-254) on `main` at `f05af14f` | Claude Code, the founder's Windows machine, throwaway databases (one with the 132 live recipes and 6,385 live foods read from the public site) | docs, typecheck, lint, test and build OK. e2e 151 passed, 3 skipped, 1 failed: `insights-live` (the copy has no realtime service). SQL 88 of 90 on a copy of the local data; `send_home` and `shipment_admin` fail the same without the migration (that data's own orders). The migration takes 0.3 s on the catalogue copy. axe (WCAG 2.2 AA, run on the design copy only): no fault on the shelf, three recipes and Cook mode. **Not checked:** real phones, Safari, a screen reader, the live site |
| 2026-12-29 | branch `feat/home-menu-states` (D-252, D-253) on `main` at `6874b4c7` | Claude Code, the founder's Windows machine, throwaway databases | docs, typecheck, lint, test (945) and build OK. e2e 148 passed, 3 skipped, 3 failed: `insights-live` (the copy has no realtime service), a 3-D Secure payment (Stripe's test page came late) and `a state still to open` (it looked for the old heading; corrected); the last two passed on a re-run. SQL not run (no database change). **Not checked:** real phones, Safari, the live site |
