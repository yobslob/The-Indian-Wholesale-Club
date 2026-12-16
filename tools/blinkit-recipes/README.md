# Blinkit's recipes (D-221)

Reads every recipe on [blinkit.com/recipes](https://blinkit.com/recipes) (1,084 on 2026-12-14) into local files:
each recipe's name, its photo's file name and address, words, prep and cook time, servings, steps, nutrition and tags
(cuisine, diet, meal time, course), and under each ingredient ("200 g of Poha") **every product Blinkit offers for
it**, in Blinkit's order, with its pack ("500 g") in grams, price, MRP, stock, image and the same product's other packs.

Nothing here writes to the store, the database or R2, and none of it is a customer surface (non-negotiable 1): the
files are the founder's working input. Blinkit's photos are not downloaded: their file names and addresses are kept
for reference only (D-221: the store's recipe photos still come from `tools/recipe-photos`, D-214).

## How it reads
- Chrome in a real window, off-screen (never headless: Blinkit's Cloudflare refuses it, D-151), with its own profile in
  `tools/blinkit-recipes/.profile` (git-ignored). The delivery location is set by cookie: Gurugram by default;
  `--lat`/`--lon` (and `--locality` when known) for the hub's spot, as products follow the nearest dark store.
- The page is opened once; then Blinkit's own JSON API is called from inside it: the list (`POST /v1/usecases`, 200 a
  call, 6 calls) and one call per recipe (`POST /v1/layout/usecase/<id>`). No page is rendered per recipe and photos,
  fonts and media are never fetched.
- One recipe every 1.5 – 2.25 s (`--pace`, at least 0.8 s). A refusal (429, 403, 5xx, a broken answer) waits 30 s,
  then 60, 120 … up to 10 min, reopening the page from the second try; after six in a row the run stops, and the next
  run carries on. No answer at all (the internet is down) is tried every 30 s for two hours. The tables are written
  however a run ends. Three recipes in a row without products stop it too (Blinkit does not deliver to that location).
- **Blinkit leaves an ingredient out when the nearest store has none of it** (khoya in Gurugram, not in Mumbai). The
  fill pass (`--fill`) reads only the recipes with such a gap again from Mumbai and Bengaluru and adds only the missing
  ingredients, marked with the city (`seen_in`). What no city had stays in `without_products` (hing, on 2026-12-16; some
  are only another name for a line that is there).
- The reader is `packages/shared/src/sourcing/auto/readers/blinkit-recipes.ts` (tests: `blinkit-recipes.test.ts`).

## Each run (from `C:\kod\root`)
| Command | What it does |
|---|---|
| `pnpm recipes:blinkit --limit 5` | a first try: five recipes |
| `pnpm recipes:blinkit` | every recipe not read yet (about 40 min for all; it carries on where it stopped; Ctrl+C stops after the recipe in hand) |
| `pnpm recipes:blinkit --again` | every recipe once more (prices and stock change; the later reading wins) |
| `pnpm recipes:blinkit --again --only 53949,52063` | these recipes again (Blinkit's ids, from the address `/recipe/<id>`) |
| `pnpm recipes:blinkit --fill` | after a full run: the missing ingredients from Mumbai, then Bengaluru (`--fill delhi` for another) |
| `pnpm recipes:blinkit --lat 19.07 --lon 72.88` | read at another location |
| `pnpm recipes:blinkit --export` | only make the tables again from what was read |

## What it leaves in `tools/blinkit-recipes/out/` (git-ignored)
| File | One row per |
|---|---|
| `recipes.csv` | recipe: id, name, page, `photo_file` (the list's photo, e.g. `chowmein_01.png`), `banner_file` (the page's), times, servings, nutrition, tags, ingredient names, `without_products`, counts, words |
| `recipe-lines.csv` | product offered under an ingredient: the recipe, line, heading, amount, item, option number, product id and address, name, brand, pack, `pack_grams` with `unit` (g or ml, empty when the pack gives no weight: "3 pcs", "1 pack"), price and MRP in ₹, in stock, other packs, image, `seen_in` (the fill pass's city) |
| `products.csv` | product, once (other packs included): how many recipes use it and for which ingredients; `only_as_other_pack_of` marks a pack Blinkit lists only behind another |
| `recipes.json` | recipe, whole (for IWC's own drafts) |
| `recipes.jsonl`, `list.json` | the run's own record (what was read; delete `recipes.jsonl` to start over) |
