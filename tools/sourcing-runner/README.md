# Sourcing runner (D-118)

Finds listings for the admin's **targets** ("Himachali rajma", Himachal Pradesh, food) on the Indian shops the
founder named, adds only pieces that reach the hub within the delivery limit (3 days), and checks every sourced
listing's price and stock again each week. It runs on a PC **in India** whose browser has the hub's address set on
each shop: quick-commerce shops (Blinkit, Zepto, Instamart, BigBasket) show prices and stock only for an address, and
Amazon and Flipkart print their delivery dates for it.

It signs in as the **worker** account (role `worker`, never a service key) and uses only the `worker_sourcing_*`
database functions. Nothing on the internet depends on this machine: when it is off, nothing is added or checked,
and the admin sees the last run's date in **Admin → Import → Auto-sourcing**.

| File             | What                                                                                    |
| ---------------- | --------------------------------------------------------------------------------------- |
| `src/main.ts`    | `setup`, `run`, `try`                                                                   |
| `src/find.ts`    | one target: search every shop, pick, read pages, add listings with variants and backups |
| `src/check.ts`   | the weekly check of due listings, each page read once                                   |
| `src/shops.ts`   | how each shop is searched and read                                                      |
| `src/pages.ts`   | what is read inside a shop's page                                                       |
| `src/browser.ts` | the browser profile and one lane per shop (pages one after another, shops side by side) |
| `src/photos.ts`  | copies a new listing's photos into IWC's storage, each picture once (D-142)             |
| `src/budget.ts`  | the run's photo space in the store (`--photo-gb`, D-171)                                 |
| `src/redo.ts`    | new photos made again before upload by the photo redo service (D-168), a food's tile picture with them (D-259) |
| `src/db.ts`      | the worker's database functions and photo uploads                                       |

The matching, delivery, variant and listing rules are in `packages/shared/src/sourcing/auto` (tested there).

## Setup (once)

1. The repo with its packages installed (`pnpm install` at the root) and **Google Chrome** on the PC.
2. **The worker account:** the photo worker's account works (`docs/ops.md` §Photo worker), or a new Supabase user
   whose `profiles.role` is `worker`.
3. **Settings** in `tools/sourcing-runner/.env` (not in git; the founder writes it): `IWC_SUPABASE_URL`,
   `IWC_SUPABASE_ANON_KEY` (the public anon key), `IWC_WORKER_EMAIL`, `IWC_WORKER_PASSWORD`; optionally
   `IWC_SOURCING_PROFILE` (the browser profile folder, default `%USERPROFILE%\iwc-sourcing-profile`),
   `IWC_SOURCING_CHANNEL` (`chrome`, `msedge` or `chromium`). `IWC_SOURCING_HEADLESS=1` is ignored (D-151): Blinkit's
   Cloudflare blocked every headless page on 2026-10-22, so the runner always opens a window, off-screen. The photo store
   (D-140, `docs/ops.md` §Photos): `IWC_PHOTO_STORE_S3_URL` (`https://<account>.r2.cloudflarestorage.com/<bucket>`),
   `IWC_PHOTO_STORE_KEY_ID`, `IWC_PHOTO_STORE_SECRET` (the same R2 token as the website's); the runner then writes
   each photo's two AVIF copies there itself. Without them photos go to Supabase's storage and wait to be moved.
4. **The hub's address on every shop:** `pnpm sourcing setup` opens Blinkit, Zepto, Instamart, BigBasket, Amazon,
   Flipkart, Myntra, NEWME and Savana. On each, set the delivery location to the hub (Amazon, Flipkart and NEWME: the pincode is enough; Savana needs none),
   then close the browser. Do it again if the hub moves. A runner started with `--type` browses with its own copy of
   this profile (made the first time it ran): `pnpm sourcing setup --type food` opens that one.

## Run

```
pnpm sourcing run              the checks that are due, then the queued targets
pnpm sourcing run --checks     only the checks
pnpm sourcing run --targets    only the targets
pnpm sourcing classes          only clothing by class (D-132): no browser, no shops, nothing added
pnpm sourcing food [--all]     only food's net weights (D-133, D-135: the label's net quantity): no browser, nothing added
pnpm sourcing liquids [--dry]  only the liquid check (D-135): liquids archived and shown as coming soon; no browser
pnpm sourcing home [--dry]     only home weights from each option's own page (D-134; --dry writes home-weights.csv,
                               --all reads weights already read, --limit 200 takes more listings than 40;
                               --state gujarat takes that state's pieces alone, each once, D-245)
pnpm sourcing run --type clothing --shops nishorama.com    one type (and one shop) only; two terminals can run
pnpm sourcing run --type food                              at once: each claims only its own targets and checks,
                               uses its own browser profile (the main one copied the first time, so the hub's
                               addresses carry over) and tags its lines in sourcing.log ([food], [clothing ...])
pnpm sourcing run --weights    only new clothing by class (D-132, by the name rules) and the weights listings
                               lack (D-129), home from its own pages (D-134), the liquid check (D-135), then food's
                               net weights (D-135);
                               every full run ends with them too
pnpm sourcing try "kasuri methi" --type food    a dry run: what it would add (nothing is written)
pnpm sourcing try "kurta set women" --type clothing --shops myntra.com --min 600 --max 1600 --listings 10
                                                 the same for one shop and a price band (D-121)
pnpm sourcing doctor           tests the road to IWC's database and the worker sign-in
```

**New listings' photos are made again before they go up (D-168):** a run that adds listings starts the photo redo
service on this laptop (`tools/photo-worker/redo_serve.py`, needs the photo worker's `.venv`) and sends it each new
listing's photos; they go up changed and marked, so `pnpm photos:redo` never needs them. Food and home: every refreshed
photo. Clothing: the whole listing (faces swapped or cut at the chin), unless a photo is a portrait or fails: then
the listing goes up as it is and waits for the review page. Without the service, with `IWC_SOURCING_REDO=off`, or
before the Deploy workflow has run migration `20261103100000`, photos go up as they are (the log says why).


Indian ISPs have answered Supabase's addresses wrongly before (Jio, Airtel and ACT in early 2026; Node says only
"fetch failed"). When the normal road fails, the runner looks Supabase up over HTTPS at Cloudflare or Google and
carries on, and says so in the log. `doctor` shows which step fails: this network's DNS, public DNS, HTTPS, sign-in.
A busy Supabase can answer the sign-in with "Gateway Timeout" (2026-12-10): the runner tries again after 10, 30 and 60
seconds before it stops (a wrong password stops at once). Every command ends by letting its connections close rather
than cutting them, since a hard exit while one closes crashed Node on Windows ("Assertion failed … async.c").

It logs to the console and `sourcing.log`. Each shop gets one page at a time with a pause of 2.5–4 seconds between
pages; the shops run side by side. How long a full run takes is not measured yet (first run at the hub).
Amazon and Flipkart searches use the shop's own price filter for a target's band and read one result page per 10
listings it wants, up to four (D-137). Run one runner per product type across all machines: targets are shared out,
but two runners of one type would both re-check the same listings. A results page that did not load counts as a
failed search (the target is searched again), and a draft's line names what it lacks ("details to finish: material").

**When a shop blocks the runner (D-149, D-158).** A shop behind Cloudflare may answer with "Just a moment…" or a block
page ("access denied … Verify you are human"). The runner gives Cloudflare's own check 20 seconds to clear by itself; it
never clicks or solves one. A refused page only fails: the run goes on, nothing rests and nothing is paced (founder,
2026-10-24: "remove the resters for these bot checks"). A target that came back empty while a shop refused goes back to
the queue at the end of the run, and a listing whose page was refused keeps its price and stock, so a block never marks
anything "nothing fit" or out of stock. The first block of each run is saved as the shop showed it in `out/blocks/` (a
screenshot and the page's words). Ctrl+C puts the run's unsearched targets back in the queue at once.

**One run takes every target (D-158).** Add the CSV (Admin → Import → Auto-sourcing), then `pnpm sourcing run
--targets --type food` once: the run claims Settings' "Targets per run" at a time and claims again until no queued
target is left, however long that takes. A target handed back during the run (a refused or failed search) waits until
the run ends, so it is not taken again in the same run. A `shop-rest.json` or `out/pace/` left from before is no longer
read: delete them.

**Long runs and memory.** `pnpm sourcing run` starts the run in a child process and watches it (`src/memory.ts`).
When the run's memory passes 60 % of Node's limit it stops between target batches, hands its unsearched targets back
and a fresh runner claims them; a crash (for example "JavaScript heap out of memory", 2026-10-26) is restarted after
60 s, three times at most. Photo downloads are released as soon as they are read and each shop's tab is replaced every
150 pages. The log's "next claim" lines show the memory in use.

To run it every day: Task Scheduler → Create Task → "Daily" at a quiet hour, action `cmd.exe` with arguments
`/c pnpm sourcing run` and "Start in" `C:\kod\root`, "Run only when user is logged on" (the browser opens
off-screen).

## Verify: stock, weight and name from each listing's own page (D-213)

One pass over every live listing that came from a shop: each of its pages is read once (as the weekly check reads it),
and what the shop shows decides three things. Needs migration `20261130090000_verify_sources` (the Deploy workflow).

- **Stock and price** (always written, except with `--dry`): through the weekly check's own rules (D-118). An option
  that no source has in stock (its shop and every backup) goes to 0 left: its card says **Sold out** and checkout
  refuses it. A page that fails twice counts as gone; a robot check changes nothing (the listing waits for the next
  pass). Before this, every food run used `--targets`, so the weekly check never ran: the log says "0 checks due" on
  every run since 2026-10-24, and D-180 had set every live piece to 10.
- **The pack's weight** (food; written with `--fix-weights`): the shop's own pack field (Blinkit's unit, Zepto's pack
  size, Instamart's quantity, BigBasket's pack, a family page's pack), else a "Net Quantity" row or a "Net Wt." line.
  Within 3% it is left alone. A weight weighed at the hub or typed by an admin is never changed. When only the title's
  numbers say otherwise, the row says `check` and nothing is written.
- **The shop's title and a cut name**: the title is kept for every listing that has none (the runner never kept it);
  with `--fix-names` a food name cut at the title's first "|" ("Samrat" → "Samrat Bikaneri Sev") is made again, only
  while the name is still the one it read.

Every option is one row of `out/verify-<type>-<time>.csv` (stored and page weight, where it was read, the verdict, in
stock or not), whatever was written. Where the pass got to is kept in `out/verify-progress.json`, so the same command
goes on after a stop (Ctrl+C finishes the page of 50 it is on); a finished pass starts over next time.

```
pnpm sourcing verify --type food --dry --limit 100                 read 100, write nothing: look at the CSV
pnpm sourcing verify --type food                                    stock and shop titles; weights and names reported
pnpm sourcing verify --type food --fix-weights --fix-names          the same, and the weights and names fixed
pnpm sourcing verify --type food --site amazon.in                   one shop's listings only (a second machine)
```

How long a pass takes is not measured yet. Shops run side by side, each one page at a time with 2.5–4 s between pages, so
Amazon (about half of food) sets the pace: expect most of a day for the first pass. Run it once
now, then every few days (Task Scheduler, as for `run`): quick-shop stock moves daily. `--drafts` takes drafts too;
`--from-start` begins again.

## Savana and NEWME (D-170, D-171)

Both shops are taken whole (founder, 2026-10-31: "I want all of savana and newme, It doesn't matter if they are made
in china"). `targets/savana.csv` (418 rows) and `targets/newme.csv` (237 rows), 40 listings a row, no price band; each
row reads a run of pages of one department or collection, best sellers first, every page once:

- **Savana:** `collection:12825 pages:1-3` is Savana's "Shop All Dresses" (activity 12825), 20 pieces a page, read from
  the JSON answer the shop's own page asks for (`readers/savana.ts`). That answer leaves out the pieces already seen,
  so the runner walks a department from its first page and keeps the walk for the department's next row within the
  run (`savana-walk.ts`). Product pages carry their data in `window.$preData`. Its pages state no wash care: the
  reader gives it from the fabric or material only where that is certain (`savanaCare`, D-172: denim, jersey, knits,
  light wovens, nylon leggings, jewellery, PU bags and belts, sunglasses, woven caps) and every other piece is left out
  ("not sure of its care"): blazers, coats, jackets, leather, suede, fur, velvet, tweed, wool, silk, anything
  sequinned or beaded. No pincode is needed.
- **NEWME:** `collection:dresses pages:1-2` reads `newme.asia/womens-collection/dresses?p=1` and `?p=2` (30 a page,
  `readers/newme.ts`, the pages' `__NEXT_DATA__`): each size's price, MRP and stock, the colour, photos, fabric, care.
- **Origin:** each page states its country. On these two shops a piece made in China is listed with it
  (`products.made_in`) and customers see "Imported", never "Made in India"; a page that says nothing is not listed;
  every other shop still lists only what is made in India (D-004).
- **10 days:** both shops' rows say 10 days to the hub, and a shop's own days are its limit when longer than Settings'
  (3), so every size in stock counts.
- **Photo space:** `--photo-gb 1.8` stops starting new listings once the run has written 1.8 GB to the photo store
  (both AVIF copies of every photo, kept in `out/photo-budget.json` across fresh runners); the targets not reached go
  back to the queue. A run without it has no cap.

After the Deploy workflow has run migrations `20261105090000_newme_shop` and `20261105100000_imported_pieces`:

```
pnpm sourcing try "collection:12825 pages:1" --type clothing --shops savana.com --listings 5     nothing written
pnpm sourcing run --targets --type clothing --shops savana.com --photo-gb 1.8
pnpm sourcing run --targets --type clothing --shops newme.asia --photo-gb 0.3                    if space is left
```

## More food from the four fast shops (D-200)

`targets/food-quick-shops.csv`: 306 targets on Blinkit, BigBasket, Zepto and Instamart, ₹1 – ₹500, up to 6,745
listings. Upload it in Admin → Import → Auto-sourcing, then:

```
pnpm sourcing try "mdh masala" --type food                  nothing written
pnpm sourcing run --targets --type food --photo-gb 5
```

Each new listing's photos go through the photo redo service and each pack's own picture is tagged to its pack, as for
every run. The run's log says when the redo service is off (photos then go up as they are: `pnpm photos:redo` later).
What arrives is a draft unless "go live by themselves" is on: **Publish the ready** in Auto-sourcing.

**The second round (D-201):** `targets/food-more.csv`, 862 targets on those four shops and Amazon and Flipkart,
₹1 – ₹600, up to 24,055 listings (the first round added about 36 % of what it asked). Upload it the same way, then:

```
pnpm sourcing try "haldiram bhujia" --type food --shops amazon.in --listings 5     nothing written
pnpm sourcing run --targets --type food --photo-gb 8
```

Amazon reads one result page per 10 listings a target wants (up to four), so this run is long: leave it running;
Ctrl+C hands the unsearched targets back and the same command goes on. Watch Supabase → Reports → Database (about
10 KB a listing) and R2's GB on the dashboard while it runs.

## Looks: each colour and pack gets its own photo (D-194)

Needs migration 20261112090000 (the Deploy workflow) and `IWC_PHOTO_STORE_*`. One type per machine, at a quiet US hour.

```bash
pnpm sourcing looks --type food --site amazon.in --limit 20 --dry-run
```

A dry run reads the pages and compares the pictures, and writes only its CSV. `method` says how each look's picture was found (`colour-map`, `swatch`, `item-page`, `page`, `item`) and `action` what would happen.

```bash
pnpm sourcing looks --type clothing --limit 200 --photo-gb 0.15
```

`--after <id>` goes on where the last run ended (it prints the id). `--per-look 2` takes a second photo. `--item-pages 8` lets a listing read up to 8 item pages (default 4, at most 10) for looks its own page doesn't show; each is one more page from the shop. A picture the listing already has only gets a tag; only a new one uses space. The page's own look never gets a new photo: when the shop's picture matches none of the listing's photos (the photo redo made them again), the main photo is tagged to it (`own-look` when the main photo is already another look's). Amazon pictures are tried at their own size first. A shop's robot check ends that shop for the run; a database timeout ends the run. `out/looks-<type>-<time>.csv` lists every action.

**Leave it running (all three types, Amazon):**

```bash
pnpm sourcing looks --type all --site amazon.in --until-done --photo-gb 10
```

It goes 200 listings at a time with a fresh browser, food, then home & gifts, then clothing. Where each type got to is kept in `out/looks-progress.json`, so the same command goes on from there after a stop. If the connection drops it waits (2 minutes at a time, up to an hour) and goes on from the last listing it finished. It stops on a shop's robot check, a database timeout or a spent `--photo-gb`; run the same command later. `--from-start` goes over every listing again.

```bash
pnpm sourcing looks --undo out/looks-clothing-<time>.csv
```

After each run: R2 GB on the dashboard (stop at 9.3 GB), Supabase Reports, and 10 of the CSV's listings on the live site.

## When a shop changes

Shops change their pages. The run log shows each shop's pages and failures, and the admin page shows each shop's
last good run and last error. A shop that fails can be switched off in the admin while its reader is fixed
(`src/pages.ts`, `src/shops.ts`, or the parsers in `packages/shared/src/sourcing/auto/readers`). Zepto and Instamart
are read from their search answer and their item pages' data (D-152, `readers/quick.ts`): a shop that renames those
fields shows 0 results on every search, a sign to look there first.

## A city's whole shelf (D-240)
For a state's own store (Admin → States). Its own browser profile per city; Blinkit answers for the store's spot, not the hub's.

| Command | What it does |
|---|---|
| `pnpm sourcing shelf --shop blinkit --city ahmedabad --limit 2` | a first try: two shelves |
| `pnpm sourcing shelf --shop blinkit --city ahmedabad` | the aisles IWC can sell from (about 125 of 305 shelves, about an hour), one call every 1.5 – 2.25 s; goes on after a stop. `--again` starts over, `--all-aisles` reads everything, `--lat`/`--lon` another spot (then no database is opened) |
| `pnpm sourcing shelf-import --city ahmedabad --file <csv> --reviewed --photo-gb 2` | the rows marked own or everyday become drafts that ship from that store; `--dry` only reads their pages, `--limit 5` tries a few |
| `pnpm sourcing verify --type food --state gujarat` | stock and prices of that state's pieces and its store's, also those waiting for the opening |

`out/shelf-blinkit-<city>-<date>.csv`: `mark` (own: the state's, listed with its state; everyday: no state, on that state's page only; skip) with `why`, and an empty `founder` column that wins over it (`everywhere`: no state, in the whole store, D-241). `targets/<state>-brands.csv`: a brand
counts only with yes in `approved`. The rules: `packages/shared/src/sourcing/auto/shelf.ts` (tests: `packages/shared/tests/blinkit-shelf.test.ts`).

## Targets for a state's own store (D-245)
The store must be saved in Admin → States first. Add the list (`targets/gujarat.csv`) in Admin → Import → Auto-sourcing, then one type after another
(the photos are the slow part, and three at once load the live database):

```
pnpm sourcing run --targets --type food --only "Gujarat:" --place <store> --pin <pincode> --photo-gb 1
pnpm sourcing run --targets --type home --only "Gujarat:" --place <store> --pin <pincode> --photo-gb 1
pnpm sourcing run --targets --type clothing --only "Gujarat:" --place <store> --pin <pincode> --photo-gb 1
```

`<store>` is the store's name as Admin → States saved it; add `--lat` and `--lon` when it has no spot there. `--only` is how the names of the
list's targets begin, and a store's run needs it: the other queued targets, the hub's own, go straight back to the queue. The shops deliver to that spot and pincode in a browser profile of the run's own, begun
empty; no street address is typed. The pieces are drafts that ship from the store: with the state when their target has it, else on
the state's page only. Afterwards `pnpm sourcing classes`, `pnpm sourcing home --state <state>` and
`pnpm sourcing food` finish the weights. `try` takes the same `--place`, `--lat`, `--lon` and `--pin` and writes nothing.
