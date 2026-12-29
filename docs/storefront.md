# Storefront: customer web, the app's customer side, and the design system

> **The website's look is `docs/brand.md` since D-248** (not live). Where a line below describes how a web page looks (Home's
> order, colours, fonts, the season's dress, struck prices, stamps, the rail), `brand.md` and the code win. Routes, data, copy rules and the app stand.

The web exists since R5 and the app since R6. Both carry the approved design since C1 (§Design system): the web all pages,
the app Home, Region and Product (other app screens use the restyled shared parts). The code is the truth for what
exists (`apps/web/app/(store)/`, `apps/app/app/`).

## What a customer may see (whitelist, D-003 + D-004 + D-008)
Anything not on this list stays off customer surfaces: pages, app, emails, API responses, meta tags, page source, and
JSON sent to the browser.
- **Region:** name, greeting (approved text only, D-019), tagline, story, image, accent colour.
- **Product:** name, summary, description, story, craft/style name (e.g. "Kanjeevaram silk"), type, category, attributes
  (fibre and care, or food's net quantity as its label states it ("400 g", D-133), ingredients, allergens and shelf
  life), photos, price, variants (one row of choices per option that differs: colour, flavour, type, pack, size;
  each variant can have its own price, D-118), availability count, and
  **"Made in India" / "Imported"**, and its state when it has one (D-121: an all-India listing names no state; nothing
  says "no state" either). A piece made outside India (D-171: Savana's, NEWME's made in China) says only "Imported":
  no "Made in India" and no "Made in" row in Details (`store_products.made_in_india`; the country stays admin-only).
- **Delivery:** the term "delivery days" on store pages (food 7, clothing and home & gifts 12 – 16; D-187, plan §10 Y-5), never a calendar date there; the order's estimated window at checkout and on the order page (D-008). Already in the US keeps its dates on its product page.
- **Own orders:** number, items, totals, customer-facing status (`flows.md` §8), delivery window, US carrier + tracking link.

**Never shown:** shop anything, the shop's town, shop price or cost, pickups, the hub or the buying, export or AWB
details, admin names, the COO, or anything about India-side operations.
Enforcement: customer code reads catalog and order data only through `store_*` (D-017), and INV-1/INV-8 tests (`data-model.md`).

## Web routes (`apps/web/app/(store)/…`, built in R5)
| Route | Purpose | Rendering (see `engineering.md`) |
|---|---|---|
| `/` | **Home, in this order (D-187):** **the hero** (D-182 – D-186, D-219, one screen at every size, behind the nav bar): the founder's Christmas posters (D-219, `public/images/home-hero-christmas-{desktop,mobile}.{avif,webp}`, no words of their own; one file per device, the whole poster a link to `/food`). Wide landscape screens (`(min-aspect-ratio: 3/2) and (min-width: 900px)`) show the 16:9 one as the whole hero; narrow landscape puts a dark panel beside the 4:5 one; portrait stacks the 4:5 one over the panel. On the poster's light wall, in dark ink and the velvet bow's red, in the poster's own type (D-185: Cormorant Garamond and Montserrat, Home only, `hero-font.ts`): the season's date ("Christmas · Fri, Dec 25" with a hairline, `homecoming-hooks.ts`), "Dear Santa, / skip the socks." and *Send namkeen.* in bow-red italic (the founder's pick of Claude's drafts, D-219, `hero-words.ts`), "From India to your door in 7 – 12 delivery days (on food)." and a small pine button that is the free line ("FREE DELIVERY" over "from $49.99", a candle-gold arrow ring; the days and the free line from Settings). A stage box covers the poster as the photo does, so the words stay on the wall at every size; the wreath's bulbs twinkle and the candles flicker (`hero-glints.tsx`, opacity and scale, paused off screen). "Indian Wholesale Club" (the page's h1) and four doors, a picture each with its words on it (D-224: Clothing, Food, Home decor, Order from your state; `hero-words.ts` DOORS, `public/images/door-*`, the founder's photos at 320 × 400, D-230): under the poster on portrait, beside it on narrow landscape, under the words on wide screens (square and lower on a window up to 800 px tall); the header's logo always shows; `e2e/home-hero.spec.ts` holds all of it inside the first screen at 320, 390, 1024 and 1440 wide and counts one hero request. → **Cook at home** (D-204, in place of the season's three arch windows, which left Home with their photo slots: `features/home/cook-at-home.tsx`): "Cook at home", "The recipe's on us.", **See all** as the pill Home's rows had (D-216), and up to 12 recipe cards from `store_home().recipes` (the one marked On Home first, then the shelf's order; the shelf's card, kadai drawing until the founder's photo comes); a sideways row on phones, six across on wide screens; hidden while no recipe is live → **the album of all of India** (the region pages' drifting mosaic; since D-169 only the founder's own Home photos, in the order set in the admin's Home photos; it opens with the clip-and-scale reveal and a gentle parallax, D-113) → **the first-order band** (D-193; its colours as the founder set them, the season's pine garland over it with two baubles, D-219; D-222: "Bohni · first sale, good price" over "Get 10% off on your first order", 10% on the shagun envelope's coin, as D-193 had it) → **Shop by category (D-195: a Traditional wear tile first, opening /clothing?state=any-state, every state's clothing and no all-India piece)** (`features/home/category-tiles.tsx`, `tile-photos.ts`: the 18 tiles (D-190: Shirts, Tops, Pants, Dresses, Kurtis, Sarees and Gifts in, Ground Spices out; Gifts is all of Home & gifts), biggest first, each with the founder's photo when set, else the category's newest piece; a tile opens `/food?category=sweets` or `/home-and-gifts?category=…`) → **the season's dusk** (a Christmas night, D-219: string lights along its top, snow falling behind the words, the flight inside, "Christmas · Fri, Dec 25", "Host your Christmas under $99." turning over with "Get 10% off on your first order.", D-222, the free line) → **Pick your home** (India map + stamps, in pages of 6 from 7 open states, + names; D-080) → **the delivery band** (L7). No product rows (D-212: What everyone missed this week, The kirana counter and Just listed left Home on 2026-11-26). | static, one cached `store_home()` |
| `/states` | Pick your home as its own page (D-083): all 36 regions, alphabetical, with no state/UT distinction (D-002) | static (same cached read as `/`) |
| `/states/[region]` | **D-247: `docs/state-pages.md` says how it is made now.** D-240: **a closed state** keeps its greeting, story and album, says it is coming soon (and when, if announced) with **Tell me when Punjab opens**, then the pieces from all of India. **the core page:** greeting in the region's script, story, accent theme, the album, Most wanted and Picked for you, then the state's inventory: Clothing · Food · Home & gifts as a switch, each with See all's filters (D-157), the state's own pieces first whatever the sort (D-181) | static per region (36 built at build time): cached `store_region_head()` and the first type's `store_browse()` page |
| See all (`/clothing`, `/food`, `/home-and-gifts`) | D-218: /home-and-gifts's two large **Cookware** · **Spiritual** tiles under the heading, like /clothing's Women · Men (`section-tiles.tsx`); Spiritual's faiths never show in another rail. **Spiritual** (its short address /spiritual, a redirect) opens on a box per faith (Hindu, Muslim, Sikh, Christian, Buddhist, Jain, Parsi, Jewish; photo, name, count; `faith-tiles.tsx`) in place of the rail; /cookware is the short address of Cookware & Kitchen. D-191: **the sub-categories' rail** down the left, small photos with their names (the first piece's until `sub-photos.ts` names one), sticky; a tap filters in place (`?sub=`); beside it a phone shows two cards a row, the state on its own line. Category stays in Filters. No sub-categories in view: no rail. D-122: a frosted-glass switch between the three types at the top, keeping the chosen state; a food card shows its pack size on its photo. D-136: the filter panel on the left from 1024 px (D-140: For first on clothing, Women · Men with counts, unisex under both, no Kids at launch; State, Price with a slider and four ranges, Size / Pack boxes grouped as Tops & kurtas, Waist, Footwear, Bangles, Kids' ages, One size, each shown only when the pieces in view use it; a list of more than 100 sizes or packs (Food and Home & gifts, whose packs come as the shops write them) shows the 60 with the most pieces plus any chosen, `size-facet.ts`, 2026-10-24; "One Size", "Free size" and a piece without a size read One size, "L-XL" reads L/XL), /clothing's two large Women · Men tiles under the heading, chips with × and Clear all, Sort by; filters and the endless scroll (D-166) change only the cards (`GET /api/browse`), never load the page, and Back from a product restores the cards and the scroll | cached `store_browse()` |
| `/states/[region]/[product]` | product page: gallery, options, price (D-221: a food piece's weight beside it, the cards' one; with several options the picked one's from `store_variants.pack`, unless the option's own name says it, `shownPack`; D-155: a heavy piece's option adds the tag "Heavy-item shipping" and "+ $65.21, added at checkout"), availability (as its cached page was built, nothing live, plan Y-3), save, the delivery days, origin line; an all-India listing lives at /states/india/<slug> (D-121; `india` is no state's slug and has no page of its own); a coming-soon piece answers 404 (plan Y-9) | static on first visit, no live connection |
| `/clothing`, `/food`, `/home-and-gifts` (D-106, D-110; the old /spices address redirects to /food) | the **See all** page behind every row (D-062): **Popular** (D-191: what sold in 90 days, then moderate prices, one of each category then the next; with a state, its own pieces before the all-India ones under every sort, D-140 L2, D-181); on Clothing with no category one of each category, then the next of each, with Accessories and Turbans & Headwear in a velvet drawer after the second row of every 24 cards (12 a drawer, See all → accessories), filters in the address (`?state=`, `?category=`, `?for=women|men` (D-140), `?min=` / `?max=` in dollars, `?size=` repeated, `?sort=price-asc|price-desc|new`), 24 cards, then the next 24 each time the screen's bottom reaches the row above the last (D-166, replacing D-136's Show more; the 24 after them read ahead; the address never changes; a loading circle if the shopper gets there first). An old `?show=` link lands on the first page. D-136 replaced D-084's state and category pill rows with the left filter panel; below 1024 px one Filter bar (a round icon once scrolled) opens the same groups in a side panel that stays open until "Show n pieces" A filter whose cards are refused is asked for once more, then the page says "These pieces did not load." with Try again; the last filter's cards never show under a new one (`use-browse.ts`, `e2e/browse-busy.spec.ts`). | built once per address and served from the cache like the state pages: `next.config.js` rewrites each address and its filters to `app/(store)/see-all/[type]/[state]/[category]/[for]` (the browser keeps `/clothing?state=…`; canonical is the public address); one cached `store_browse()` read (the cards drawn, the total, the filter counts; D-068). Price, size and sort are read in the browser (`features/catalog/use-browse.ts`), from `GET /api/browse` (the same cached read; in-memory rate limit) |
| `/recipes` | **Cook at home, the shelf (D-203, `docs/archive/plan-recipes.md` §4.2):** kicker "Cook at home", "What you'd order out, made in your kitchen", one line; **a search box** (D-216: "Search a dish or an ingredient"; name, state, kind and ingredients, best first, in the browser, `?q=`; the words from `/api/search/recipes`, CDN-cached, read when the box is first used; none found: "Search the store for it") over chips by kind (only kinds with a live recipe; in the browser, `?kind=`, D-136); a grid of recipe cards (photo 4 : 5 with the time, name, "<state> · serves n", the kit price with its struck figure beside it and the piece count) and How a kit works. No live recipe: 404 (ship dark). `features/recipes/` | static, cached (`store_recipes`, tag `store:recipes`) |
| `/recipes/[slug]` | **a recipe (D-203, plan §4.3):** the dish photo, with its credit under it when its licence asks for one (D-214, `photo-credit.tsx`: "Photo: “title” by author, CC BY-SA 4.0, cropped", linked to its page and licence), the state (a link) and kind chips, the name, Time · Serves · Effort; **the kit from IWC** (`kit-card.tsx`, the client part): food's delivery days from Settings, every piece ticked (untick what's in the kitchen), a piece already in the bag shows − n +, a sold-out one "Not available right now" (a line with no listing in the store reads as a local one, D-204); **every listing to choose from** (D-229, `kit-choices.tsx`: "n to choose from" under a piece opens a sideways row of small cards, IWC's pick first, then up to nine other relevant in-stock listings, cheapest first; one already in the bag says so; tapping one puts it in the kit in its place, keeping its tick; a sold-out pick starts on its cheapest choice); **dry swaps** (D-204: coriander powder for fresh coriander and the like) under "No fresh ones at hand?", unticked, "in place of <the fresh one>", outside the total until ticked; the total with its struck figure (`wasCents(kit, 'food')` through `Money`, every kit: answer 5; display only), the free-delivery gap in $, **Add n pieces to bag** (ordinary bag lines, never doubled); a sticky bar on phones while the card is off screen. **From your local store** (fresh things, dairy, oil, meat: no price, no link); **Method** with Cook mode (Screen Wake Lock, hidden where unsupported); **More to cook**. schema.org Recipe JSON-LD; in the sitemap | static, cached (`store_recipe`, tag `store:recipe:<slug>`; live recipes built with the site) |
| `/search` | search products and regions; D-216: a **Recipes** row (up to six of the shelf's cards whose name, state, kind or ingredients the words find, from the shelf's cached read; All n opens the shelf with the same `?q=`) above the products; 24 results at a time with "Show more" (`?show=`, D-067), through `store_search_page` (D-160: English stems, synonyms, spelling fixes, "some of the words", buyable first), which records the words (not who searched) for the admin's Insights. D-085: the count with the words, matching states as stamps (coming-soon ones by name; also a state the words name: "punjabi"), no words or no results → the open states and Just listed; phones: a round search icon in the box. D-160: "No pieces match “kurtha”. Showing pieces for “kurta”."; with some words only, those pieces under "No products match …"; the type pills with counts (`?type=`), the categories found (`?category=`), "Only from Kerala" when the words name a state (`?state=`, its all-India pieces too), Sort by (Best match, price both ways, Newest; `?sort=`), all plain links; suggestions while typing in every search box (`features/search/`, below); `noindex` and kept out of robots.txt; a caller searching faster than a person (60 a minute, per server) is asked to wait | dynamic (no auth) |
| `/cart` | the bag ("Bag" in the UI; on-device state). D-192: each shipment a card; the goal, **the coupons** (D-191, D-192, back with D-222: the best for the bag in colour with Apply, the next as "Add $x more for $7 off" beside Back to shopping, View all coupons as a sheet, usable ones in colour with Apply and the rest grey with the reason, a field for any other code; a coupon replaces the bulk saving; applying needs no request) and **the one bill**, adding up to Bag total; the 5% card (D-208, D-211) shows only while Settings has a saving, none since D-222; on a phone the total and Checkout stay under the thumb; the panel has the same. D-111, D-112: under the subtotal, Shipping (struck through at $0.00 from the free-shipping line up, $49.99) and the Retailer charges (always paid, D-191; checkout shows them from its first step); D-155: with a heavy piece, **Heavy-item shipping** (paid below $99.99; from $99.99 20% off, the whole struck through, its saving in "You're saving"; checkout the same) and how much more makes shipping free, from `GET /api/bag-charges`; every other store page shows the free-delivery bar once the bag has a piece. D-119: from $99.99 up, the **bulk saving** (a % of the amount over that line, up to a cap) shows as its own line; checkout takes it off the goods before tax. D-086: a photo on each line, − / number / + (1 – 10), an empty bag shows the open states as stamps and Just listed; the header's bag icon opens the same bag as a side panel (it stays a link to `/cart` for new tabs and without JavaScript) | static shell |
| `/checkout`, `/checkout/success` | D-192: the bag's own bill until the server prices it, when only Sales tax joins and Bag total becomes Total; "Wallet (85 [coin]) −$0.85"; no coupon box (D-192): a coupon the server refuses once it knows the customer (WELCOME10 on an email with a paid order) comes off with one sentence and "Choose another in your bag"; D-208's line above Pay ("Your $4.25 saving goes to Maa · Change") only while Settings has a saving, none since D-222; a past order's thank-you page and order page still say where its saving went; on a phone the shipment cards and the bill sit above Pay. D-114: signed in, the saved addresses are offered above the delivery form (the default picked and filled in, its phone too, so it opens at Delivery; "A new address" empties it), and a paid order's address is saved to the account (the first becomes the default). D-087: phone (+1, required, no code) → delivery (name, email, ZIP with the city and state filled in from our own list through `GET /api/zip`, D-098; street, apartment) → server-priced total with "Estimated delivery" (one window, or Shipment 1 and Shipment 2 with their pieces; standard is the only shipping, plan Y-1) → payment (Stripe) → order (D-038); finished steps fold to a line with Edit; the bag beside the steps (a bar on phones). **Stock (plan Y-3):** `POST /api/checkout/stock` when it opens (one small read a visit, 20 a minute), then every re-price: `stock-problems.tsx` at the top lists each line sold out, short or off sale with its photo, name and option, "Not available right now" or "Only 2 left", Remove or Keep 2; the form closes while a problem is open; fixing the last re-prices at once and moves the same PaymentIntent. An address outside the 48 states and DC gets one shipment and a line saying so. `/checkout` sits in the quiet frame of the `(checkout)` route group (logo and Back to bag, a one-line footer). The thank-you page adds the pieces, the total and the delivery window from this tab's priced bag (sessionStorage) | dynamic |
| `/orders/lookup`, `/orders/[number]` | order tracking. The signed-in owner sees the order directly; anyone else confirms the order email first, in a centred card (D-088). The order opens with a status card (number, status, estimated delivery, Track the parcel once shipped, D-066) holding the timeline with each reached step's date, and a photo on each item (D-088). A second shipment is named only "Shipment 2", because an old order's second shipment may hold food; an old Express order keeps its label. The customer's choices (cancel until it leaves India, D-042; keep or cancel after a delay, D-008) through `POST /api/orders/choice` (number + email, refund shown first) | dynamic |
| `/account`, `/account/saved`, `/account/addresses`, `/account/details` | the profile (D-089): the Country row on top (D-208: flag, name, Change lists the open countries; signed in or not, over the sign-in card); one page, four sections (Orders · Saved · Addresses · Your details; a list on desktop, pill tabs on phones), Sign out at the foot. Orders are cards (the first piece's photo with "+n", number, placed date and window, status label, total); Saved uses the standard cards with a filled heart that removes; addresses are cards with Default / Make default and a pencil and a minus in the corner (`?edit=`, `?add=1` open the form). Signed out, the same address shows the sign-in card. `/account/orders` redirects to `/account` ("Save for later" on product pages fills `saved`) | dynamic |
| `/account/people` | **Off since D-222** (no saving in Settings: no menu entry, the page a 404; its data stays). D-205 §4.7, Your people at home (a section of the profile, shown while Settings has a saving): the ₹ sent home (sent gifts only) in a wine panel, what the 5% put in Coins (D-208), each loved one (masked UPI, ₹ received, Edit, Remove; `?edit=`, `?add=1` open the form, with the UPI checker, D-206), the history (Sending, in their UPI, refunded). The bag switch went with D-208 (nothing is added to the bag any more). One read (`store_my_people`) | dynamic |
| `/login`, `/signup`, `/account/password` | customer auth (D-091): the profile's sign-in card centred, with an eye on passwords, "Forgot password?", "Email me a sign-in code" and Create an account all by one emailed code typed on the page (D-234: `POST /api/auth/code` sends it, `apps/web/lib/email/sign-in-code.ts`; a box per digit; after a forgotten password's code, "Set a new password" typed twice). `apps/web/app/auth/callback/route.ts` still takes links from older emails and app builds; `?link=expired` notes a used one. **No admin mention anywhere** (D-006) | dynamic (reads `?next=`), no DB call |
| `/unsubscribe` | D-240: the way out in the email about a state's opening: one button, never the link alone (mail scanners open links) | dynamic, `noindex` |
| `/about`, `/how-it-works`, `/faq`, `/contact`, `/shipping`, `/privacy`, `/terms` | info pages; their wording lives in `packages/shared/src/info/` (blocks, one source with the app's help sheet, D-095) and the numbers come from `store_policy()`. Opened from any store page they show as a glass panel over it (D-092; intercepting routes in the `@info` slot); a direct visit shows the page. `/shipping` (Shipping & replacements, D-235) and `/faq` are Claude drafts from D-070, D-072, D-073 and D-235 whose numbers come from `store_policy()` (cached, awaiting approval); `/privacy` and `/terms` are drafts from what the code does and the decisions (a lawyer reviews them); `/how-it-works` is a draft too. `/about` (the founder's story, D-234; their own words from Settings when there are any) and `/contact` (the support email, order help, "New Jersey, USA") never say they are unfinished: what is empty shows on the admins' Today (D-233). Each has its own search description | static (shipping-returns, faq: cached store read) |

**Search suggestions (D-160, `features/search/`):** the header's pill, the phone search bar and the search page's box
suggest while typing: popular searches that begin with the words, states (by name or their people: "punjabi" →
Punjab) and categories (→ their See all page), then the words with the last one completed, forgiving a slip from four
letters ("kurth" → kurta); an empty box offers the popular searches. All from one list (`GET /api/search/hints`,
`store_search_hints()`) the CDN keeps an hour and the browser reads once, on a box's first focus or hover, with the
suggestion code (`next/dynamic`): no request per keystroke, nothing added to a page's first load. The ARIA combobox
pattern: ↓ ↑ pick, Enter takes it, Escape closes the list (a second Escape closes the phone bar); the list is drawn
in its own layer under the box (the phone bar's clip would cut it); "/" anywhere puts the cursor in the header's box.
The matcher is `packages/shared/src/search` (the app uses the same).

**For search engines and assistants (D-223):** `/guides` and `/guides/[slug]` (13 guides, `apps/web/features/guides/`, drawn like the info
pages; linked from the footer's Shop column on wide screens, the sitemap and `/llms.txt`, nowhere else; numbers from `store_policy()`); `/llms.txt` (the
store in one text); `/feeds/google.tsv` (Merchant Center). Titles and lines for a type's and a category's page: `apps/web/lib/seo-categories.ts`;
structured data: `apps/web/lib/json-ld.ts` and `product-seo.ts`. `robots.txt` opens every page but a person's own (D-224), and a filtered list has its own title. A sentence about delivery names the shopper's country (`YourCountry`), never "the US only". Never words a
person cannot see. Social short links: `next.config.js` `platformAddresses()` (`/ig`, `/tt`, `/fb`, `/x`, `/yt`, `/wa`, `/pin`).

Why `/states` in URLs: it's the founder's own word for the concept. UTs live under it too (D-002). Headings that list all 36
avoid calling them "states" (e.g. "Pick your home").

**Redirects (D-187, `next.config.js` `redirects()`: permanent, no page cache, no function; tested in
`apps/web/tests/redirects.test.ts`):** `/7-day-delivery` → `/food`, `/7-day-delivery/search` → `/search`,
`/7-day-delivery/food/sweets` → `/food?category=sweets` (`all` → no query), `/7-day-delivery/:type` → `/:type`, `/vendor/:path*` → `/`.

**Removed from the old storefront:** `/shop`, `/category/[slug]`, `/size-guide` (size info moves onto product pages),
the duplicate `/wishlist` (→ `/account/saved`), `/order-lookup` + `/order-status/[id]` (→ `/orders/…`), and the
Framer Motion page transitions (speed, `engineering.md`).

**A state's opening (D-240, `apps/web/features/launch/`; every word in `words.ts`, Claude's drafts until an admin approves them):** while Admin → States shows it, Home's
picture is the state's (`launch-hero.tsx`, drawn in the page: Gujarat's Rann, bhungas and kites) with the hour, a countdown and the sign-up, and from the opening one
button to the state; the panel and its four doors stay. A kite hangs from the navbar on the states and recipes pages (`launch-ad.tsx`); the map lights the state that opens next;
a search for a closed state says so. The link to the state shares `/share/states/<state>`. What it says follows the state, never the clock: at the hour the countdown reads
"Opening any moment now." until an admin opens it. A closed piece's address says **Sold out** (`waiting-piece.tsx`). Not shown: the season's poster, as before.

## The region page (core experience)
1. Greeting in the region's own script, large, with its Latin transliteration and meaning beneath.
2. Tagline and a short story: why this place feels like home.
3. The accent colour re-themes the page (one CSS variable from `regions.accent_color`).
4. **The state's inventory is See all (D-157):** under the hero, the album, Most wanted and Picked for you (rows that
   scroll sideways, D-062), **Clothing · Food · Home & gifts** as the See all pages' frosted switch with each type's
   count (`features/regions/region-type-tabs.tsx`; three equal cells with the count under the name on phones; ← and →
   move). Each type is drawn as See all draws it (`browse-view.tsx`): the filter panel from 1024 px, the Filter bar
   below it, the chips, Sort by, the grid, Show more; the state is the page's (no State filter or chip; Clear all keeps
   it; the heading is the type or the chosen category). The address stays the state's and carries the type and the
   filters (`/states/punjab?type=food&category=sweets`; Clothing has no `type`), so Back, a refresh and a shared link
   open the same view (`BrowseQuery.inState`). The page is one cached build: each type's first 24 cards and counts
   from `store_region_head()` and the first type's cached `store_browse()` read, refreshed with the state (a sale shows
   "Sold out" there at once); another type is read the first time it is opened (its shape on screen meanwhile, "Try
   again" if it fails), and the other filters in the browser (`/api/browse`). Its option picker (the + ribbon and sheet) loads on the
   first touch of a +, as on every page. A
   switch is instant and brings a reader who had scrolled down back to the top of the inventory. It opens on Clothing,
   or the first type the state has.
5. **All-India listings fill every state (D-121):** a listing without a state (a Myntra kurta from no state in
   particular) shows on every state's page and under every state in See all, after the state's own pieces, with no
   state on its card. New arrivals, the first row, is the state's own pieces only (D-122).
6. Regions with no live products show "Coming soon" (`regions.is_live = false`). Anything more, like a notify-me feature, needs founder approval.
7. A **coming-soon** piece (D-135: a liquid, not sent; archived for admins) appears nowhere: every `store_*` read and search leave it out and its product page answers 404 until it is on sale (plan Y-9).
**Target (D-051; built in C1 and C2; the lists are rows, D-062; the album shows once a region has three album photos):** below the hero (greeting, tagline, story, image): Clothing / Food filter pills, then
**New arrivals → Most wanted → a photo album that scrolls sideways by itself (not interactive) → Curated for you (a card)
→ Leaving soon** (almost out of stock). Curated for you = admin picks per region, Leaving soon = 1–2 left (D-056); Most wanted = most pieces ordered in the last 30 days (D-058); the album has no pause control (founder, D-052).

## The product page
**Looks (D-194):** tapping a colour, pack, flavour or type chip swaps the gallery and the viewer to that look's photos (150 ms fade, none with reduced motion; the box keeps its size). A size never changes them. A look with no photo of its own, and a listing with one look, show every photo as before. The page opens on the main photo's look when that photo is tagged and in stock, otherwise as before. The bag line and the card's + carry the look's photo.

Gallery → name, price → variant picker → availability → **delivery days** ("7 – 12 delivery days" or "12 – 16 delivery days"; Already in the US: its date window) → add to cart → details: description,
craft, attributes, care or storage → origin line: "Made in India · from <Region>" ("Made in India" for an all-India
listing, D-121; "Imported" alone for a piece made outside India, D-171; D-179 dropped "· Imported" from the India line).
**D-100 (built):** clothing photos are Front, Back (worn by an AI-generated model, D-101) and the Material
close-up, which is always the original photo; Details (above the Size chart) say how to wash it (Care), where it is
from (Made in: India, from <Region>) and, when a photo is AI-generated, that the model photos are; one builder for the
website and the app (`@repo/shared/domain` `detailRows`). The wording is Claude's draft (D-012) until the founder
approves it.
**D-082 (built in B2):** tablets (768 – 1099 px) two columns (photos left, the small ones in a row under the big one);
any photo opens a full-size viewer over the page (swipe, arrows, arrow keys, Escape); on phones a buy bar slides up
once Add to bag has scrolled away above the screen.
**D-051:** from 1100 px one full-length photo no taller than the screen with three stacked photos beside it; a
heart beside the name saves the product; Details and Size chart open and close with + / −; then Ratings (stars from customers who received it, nothing until there is one, D-239), Similar
items and Curated for you as rows of smaller cards (D-062; Similar items' See all opens its category).
**D-140 (L3, F8):** no size (or option) is chosen until the customer taps one: the legend says "choose one", the
button says "Choose a size" and takes them to the sizes with a short glow; a colour may start chosen. The chosen
option says how many of it are already in the bag.

## Feel (D-140, plan F5, F7, L4 – L7)
- **F5:** from the free-delivery line up, Shipping shows struck through at the bag's own figure (`shown_shipping_cents`), and
  **You're saving $X** (everything taken off: struck Shipping, the bulk saving, a coupon and coins, D-192) shows under the
  total, outside the sum, in the bag, the bag panel, checkout and the thank-you page. Display only: what is charged and every price are
  unchanged (founder, D-140); the figure is never charged, stored or sent to Stripe; customers never see grams. Claude flagged
  that a struck figure never charged can read as a fictitious former price (FTC 16 CFR 233.1); the founder chose it.
- **F7:** the thank-you page sews a running stitch from India to the customer's state ending in a stitched check
  (about 1.4 s, once; finished at once with reduced motion), the message on the left and the order on the right on
  wide screens, "View your order" for everyone (guests still confirm their email there); confirming shows the stitch
  running; the order page's progress track is the same stitch. Customers print invoice A from their order page.
- **D-190:** a random 55% of the listings priced by the rules show a muted struck-through price before their price, the price in wine, on cards and the product page (`.was`, `.now`, `wasCents`). Display only; the bag, checkout and orders show the price alone.
- **L4:** a summary that is the shop's run of specs, or the description again, is not shown; such specs read as a list
  in Details; the importer and the runner pick a plain line. **L5:** the product title is 30 – 36 px, two lines at
  most. **L6:** the bag panel adds "Goes well with" (four small cards of the last piece's type from its state, each with
  its +) under its lines. **L7:** Home's band at its end: how long food and the rest take, in delivery days (no date, D-187),
  where delivery turns free and the return window, from the store's data.

## Cards (D-140, plan F6, F8, F9)
- **Tap anywhere on a card but its buttons → the product page.**
- **The delivery line (D-187):** every card has one text line under the price, about 18 px, "7 – 12 delivery days" for food (D-207) and
  "12 – 16 delivery days" for the rest (on phones in three-to-a-row, at 10 px). It adds no script: `--days-food` and
  `--days-standard`, CSS variables the store layout writes in its `<style>` from `store_policy()`. A card does not know
  `is_us_stock`, so a clearance piece's card says the standard days. No "7-day" tag anywhere, and the old brand chip on the
  photo is gone.
- **Two shipments and one bar (D-187, `bag-goal.ts`, `bag-shipments.ts`):** the bag (page and panel, web and app) groups its
  lines from `/api/bag-charges` (`food_ids`, `dates`, `shipments`; no weight leaves the database): "Shipment 1 · Food · 7
  delivery days" and "Shipment 2 · Clothing and home & gifts · 12 – 16 delivery days" for a mixed bag, one heading for a bag of
  one kind (a bag of only pieces in the US has no such line). **One bar:** "Add $X more for FREE DELIVERY" to $49.99; past it
  the bar keeps its full part to the house and grows a short second part to a price tag, from $99.99: four grey dollar signs
  that turn dollar-bill green one by one as the bulk saving fills its cap (founder 2026-10-31) ("FREE DELIVERY + saving $1.40";
  the pill widens from 440 to 520 px for the words), never back to the start (founder 2026-10-30). The line comes from Settings
  with the page (`days.tsx`), and an answer for an earlier bag never decides it (`charges.ts`, the app's `charges.tsx`). The app
  keeps the bar full past the line and says the saving in words. Checkout, after the address: one window or Shipment 1 and
  Shipment 2 with their pieces. The order page (and its emails) shows each shipment's date, status, Track the parcel and
  pieces; a late shipment's notice offers to keep it or cancel just that shipment.
- **Phones, smaller cards (founder, 2026-10-24):** below 640 px a row's cards are 148 px wide (176 px above), and See
  all's food and home grids show three to a row with a 32 px heart and +, smaller chips and words
  (`data-dense`, globals.css); clothing keeps two to a row, its photos need the width. Below 420 px (D-179)
  they stay three to a row and get smaller still: a 28 px heart and + that each keep a 44 px tap area, one-line tags
  left of the heart, 12 px names (`filters.module.css`).
- **The +:** a piece with one choice is added at once and flies to the bag; one with sizes, packs or flavours opens a
  ribbon across the bottom of the photo (frosted, unrolling from the +, chips arriving one after another; colours
  first when there are several; sold-out chips struck; a dot for "only a few left"; one tap adds and rolls it back),
  or a bottom sheet with the photo, the name and each option with its own − n + when a step has more than eight
  chips or the card is narrower than 160 px. Escape, a tap outside or the card leaving the screen closes it; arrow
  keys move between chips. Each card carries its options (`options`: variant, label, options, price, what is left;
  See all's as fresh as its cached page, checkout re-checks stock).
- **In the bag:** the + becomes − n + (n = every size of the piece in the bag, read from the bag on the device, in
  every tab); with one size − and + change it (− at 1 takes it out; + past what is left shakes and says "Only n
  left", L9), with several they open the sheet.
- **The heart, top right of every card's photo** (the product page's too): it fills the moment it is pressed with a
  short pop and is never disabled; the database follows a moment later (quick on/off sends only the last state) and
  a refusal puts it back with "Couldn't save". The page reads a signed-in visitor's saved pieces once, not once per
  card. Signed out, the piece is saved on this device ("Saved on this device. Sign in to keep them on every device",
  once) and joins the account after sign-in.

## Mobile app (customer side, `apps/app`, built in R6, redesigned in B6 on D-095)
Tabs on the app's own cream tab bar (a brand bar over the active tab, the bag count as a brand pill): **Home** (in the
website's order where the app has the section: the hero photo with "We go home so you don't have to.", Shop by category (the
newest piece's photo on each tile: the website's tile photos live in its own `public/`), What everyone missed this week, The
kirana counter, Just listed Clothing and Home & gifts, Pick
your home with stamp pages from 7) · **Explore** (search with the count, States · Clothing · Food · Home & gifts; states as stamps) ·
**Bag** (photos, − / + , the empty bag shows stamps and Just listed; the bag is a tab, so no bag panel; D-154: its lines
under their shipments' headings with the one goal and bar, as on the website; not yet the pill's notes) · **Saved** (cards
with a filled heart that removes) · **Profile** (Orders · Addresses · Your details as pill tabs, Track an order, About us &
help, Sign out; signed out, the sign-in card). Tab roots have a large Syne title, pushed screens a back bar. The screens
follow the web pages above, read the same `store_*` data through `@repo/db/store` (one call per screen, D-017) and share
the tokens (§Design system). About us & help is the D-092 panel as a sheet with the seven tabs; its wording comes from
`packages/shared/src/info/` (one source with the website's info pages).
| Screen | File (`apps/app/app/…`) | Data |
|---|---|---|
| Home, Explore, Bag, Saved, Profile | `(customer)/…` | `store_home()`, `store_type_rows()`, search, on-device bag, `wishlists` (signed in), own orders as cards (`listMyOrderCards`), `store_policy()` for the help sheet and the cards' delivery days (`features/shell/days.tsx`), `store_bag_charges()` for the Bag's charges and shipments |
| Region, product | `region/[slug]`, `product/[region]/[slug]` (same sections as the web pages above: the region photo first and jump pills; on the product page the photos edge to edge with a full-screen viewer, the buy bar, and ratings once there are any, D-239) | `store_region_page()`, `store_product_page()` (no live stock, plan Y-3) |
| Checkout | `checkout` | phone → delivery (the ZIP fills the city and state through the website's `GET /api/zip`) → payment, as on the web (D-087); the website's server API: `POST /api/checkout/stock` when it opens and when the bag changes before the payment step (`features/checkout/stock-problems.tsx`: the same list, Remove and Keep n), `POST /api/checkout` (server-priced quote; standard only, no `shippingMethod` sent) → Stripe PaymentSheet → `POST /api/orders` (D-038). The phone never sends prices |
| Order | `order/[number]` (signed-in owner, `store_my_order`) · `order/lookup` (number + checkout email via `POST /api/orders/lookup`, rate-limited, one answer for any mismatch); cancel / keep through `POST /api/orders/choice` | |
| Addresses, sign-in | `addresses` (the add / edit form), `auth/login`, `auth/signup` | own `addresses` rows · Supabase Auth: the sign-in card with the eye, Forgot password (the link opens the website's "Set a new password") and the email code (D-091) |
Every list in the app is a sideways row (a horizontal `FlatList`) with **See all** → the **Browse** screen
(`app/browse.tsx`: one type, optional region and category, a virtualized two-column grid that loads 24 at a time as it
nears the end, each page and the total from one `store_browse()` call, D-068), as on the web (D-062). Explore's Clothing and Food read only each
category's first 12 cards (`store_type_rows`); its search shows 24 with "Show more" (D-067). D-160: the website's
search (`store_search_page`): the same results, the fix line, the type pills with counts, and the same suggestions
while typing (from the website's `GET /api/search/hints`, read once per app session; a state opens its screen, a
category the Browse screen). The app versions already on phones call `store_search`, which answers the same way.
Signing in with an admin account switches the app to admin mode (`admin.md`). Nothing in the customer UI hints at this (D-006).
**App versions (D-187):** the app is 1.1.0 (`apps/app/app.json`). The website and database keep the keys app 1.0.0 reads, each
marked `TODO(D-187): drop when app 1.1.0 is the minimum`. Until then that old app's bag can show a small wrong saving on a
$50 – $99.99 bag (it works the saving out from the free line); checkout's total is right and shown before payment.

## Emails (customer)
Order confirmed (with delivery window) · preparing (optional) · shipped (tracking) · delivered · item unavailable + refund ·
delay notice with cancel option (D-008). All go through `email_outbox` and follow the same whitelist. **Built (C5):** all of
these, plus cancelled and refund, with "Shipment 1 (food)" wording for a split order. The copy is in
`apps/web/lib/email/order-update.ts` (drafted in the D-059 voice; the founder may rewrite it). Sent with Resend's test
sender until launch (D-046).
**D-094 (built in B5):** every email sits in one frame (`apps/web/lib/email/frame.ts`): the cream page, the logo as an
image (`apps/web/public/email/logo.png`, the header's logo at 2x), the message in a card under a heading, Syne / Karla
served from our own site (`apps/web/public/email/`) where the email app allows web fonts, the brand-colour button, small
photos of the pieces (the confirmation and the item-unavailable email; 128 px copies through the site's image
resizer), and a footer: Track your order · Shipping & replacements · Contact, "You're getting this because you ordered from
The Indian Wholesale Club. These emails are about your order only." and the support email (Q-9). The shipped email's
button opens our order page, which links on to the carrier (D-088).

## Design system: brand, voice, visual system (was §Design system)

> **Status:** direction set on 2026-09-29 (D-049); the mockup was approved on 2026-09-30 (D-055) and its tokens and fonts
> are in `packages/tokens` and `apps/web/app/fonts.ts`. Code uses the token roles, never raw hex.
> **Direction chosen (2026-09-30, D-050):** A, reworked: the hero keeps its format, everything below it is a symmetric
> full-width grid, no dark mode, fonts below. Tokens go into `packages/tokens` in C1 step 2.
> **Since 2026-10-08 (D-079, D-080; built in B1 and B2 of the design pass build):** the shell and the Home hero from the
> design pass: **Cinzel** (headlines), **Syne** (headings below the hero) and **Karla** (everything else) replace the five
> fonts below, the logo stays Georgia; header (D-219: string lights hang under it on store pages for the season, `header-lights.tsx`, none where a page carries `PlainPage`: signing in, the account, orders, product pages, the bag with something in it; a pine garland along the footer; holly by the empty bag's and the 404's heading) Search (a visible pill that grows into a long search bar once the page scrolls, D-113) · Clothing (Women · Men on hover or focus) · Food · Home & gifts · States (D-140; below 1024 px the types are in the menu and About us lives in the menu and footer) + saved / bag / profile icons; phone
> side panel; the hero name held on the photo's white wall at every size in #1D1A17; on the Home photo the header stays
> as before (white links over a dark band, smooth fade to cream); soft blur is fine, harsh blur is not; the card's add
> button is a round + on its photo; Open now stamps page in sixes. Where the sections below still describe the older build,
> these lines win.
> **Design pass:** the old mockups and page briefs left the repo (D-187, plan R-3): they are in
> `C:\kod\iwc-removed-2026-11-04\design.zip`. A page's design pass no longer registers in the repo; this file and the code are
> what stands.

### Direction (founder, D-049; layout below the hero and fonts changed by D-050)
**D-050 (2026-09-30):** Direction A. The hero keeps A's asymmetric, image-led format and motion; **everything below the
hero sits on a symmetric grid** (four equal columns of 3 : 4 rounded product photos with name, price and "Add" (a + on the photo since D-080), equal
two-panel rows), full width with small side gutters. **Fonts:** Helvetica Neue for the hero and the section headings
(D-051; TeX Gyre Heros where it is not installed, D-052), Georgia for the logo, product title and origin line (Gelasio
where it is not installed), Poppins for paragraphs, Montserrat for interface text (navigation, buttons, labels, product
names on cards), Inter for the footer only. No dark mode. **Replaced by D-079 / D-080 (built 2026-10-08):** Cinzel (the
Home name, state names, product titles, stamps), Syne (page and section headings), Karla (everything else), Georgia for
the logo text only.
**Home hero (D-052 – D-054):** the founder's photo fills the first screen edge to edge, behind the nav bar too; "Indian Wholesale Club" (D-077) stands on its white wall,
one word per line, right-aligned, with the label "Clothing and spices from home" under it and nothing else (D-055; **target**
D-079: "Miss local market? Start here.", the name sized and placed on the white wall at every width); the
photo is AI-generated and IWC holds the rights; scrolling fades the words out while the header logo fades in.
The D-049 bullets below still apply to the hero and to motion; their asymmetric layout rules no longer apply below it.
The storefront reads like a **premium editorial magazine / contemporary gallery wall** built from large photographs:
- **Layout:** asymmetric, image-led compositions. Large photographs at varying vertical positions, varied widths,
  offsets and overlaps; images may break the grid and extend between sections; floating compositions.
- **Density (the founder's 4th prompt refines the first three):** no large empty gaps. Bigger images, sections that fill
  more of the viewport, elements closer together, clean alignment, consistent breathing room. Immersive, not sparse.
- **Motion:** the browser's own scrolling (no smooth-scroll library since D-187, plan Y-6); images reveal as they enter the
  viewport through gentle clipping, slow scale and opacity transitions, with a gentle parallax on a few pictures. A tap on a link to another page draws a thin brand
  line along the top until that page is drawn (after 120 ms, so an instant page shows nothing; `navStart()` for the map's
  taps; founder 2026-10-30: a slow tap looked dead).
- **Typography:** minimal, clean, luxury-magazine; photographs carry the page.
**Guard rails (`apps/web/features/shell/motion.tsx`, tested in `e2e/motion-keyboard.spec.ts`):** motion is progressive enhancement. The reveal and parallax load as one small
client module after the page is interactive; with `prefers-reduced-motion` they are off entirely (no parallax, images simply visible); keyboard, find-in-page, anchor links and screen readers keep working; content is fully
readable with JavaScript off. The speed budgets still hold (`engineering.md`: first-load JS ≤ 160 KB, cached pages
≤ 100 ms). The app follows the same look with native motion (Reanimated).
**Photography dependency:** the direction lives on photographs. Until real product and region photos exist (listing, C3;
region images, C2), mockups and dev pages use clearly marked placeholders, never stock photos presented as products.

### Brand [D-009]
- Name: **The Indian Wholesale Club**. Short form **IWC**. Logo (D-226): the founder's trolley made of an "i" and
  a "w", wine `#57141b` on light and cream `#f5efe7` on dark, with "Indian Wholesale Club" beside it in Georgia in the header (`apps/web/features/shell/logo.tsx`), the trolley 1.2 times the name's type size (D-230).
- What we sell: the feeling of home (D-001). Every design choice should make a homesick person feel recognised.

### Voice
- Warm, specific and a little nostalgic, like a friend from your hometown. Never kitsch, never a stereotype.
- Specific over generic: "Kasavu mundu, the one for Onam" beats "Traditional ethnic wear".
- Honest: real origin (D-004) and real delivery windows (D-008). No fake urgency or fake scarcity.
- IWC speaks as the seller ("we"), and never about shops or India-side operations (D-003).
- Cultural facts in copy (festival names, greetings, craft history) must be accurate. Claude-written text is `draft`
  until the founder approves it (D-019).
- **The founder's rule for drafted copy (D-059):** "Not a single word should give away the AI tone or AI slop, be human,
  be relateable, be creative, be out of the box, be frank, be natural." In practice: short sentences, plain words, a
  joke where a person would make one; no "vibrant", "rich heritage", "timeless", "curated with love", no stacked
  adjectives, no "whether you're…", no em-dash asides. Read it aloud; if it sounds like an ad, rewrite it.

### The homesick promises (D-161, `docs/archive/plan-homesick.md`; the 7-day parts went with D-187)
- **The wait is the proof:** never an apology and never "fast". The promises (7 – 12 delivery days on food, 12 – 16 on the rest,
  free delivery from $49.99, duties paid and nothing to pay at your door, right to your door, the pack from back home) each
  come from Settings (`packages/shared/src/domain/homesick.ts`, `apps/web/features/shell/days.tsx`).
- **"Delivery days" is the promise (founder, plan §10 Y-5, D-187): "Just use the term "delivery days" and quietly explain it
  in faqs".** Store pages say the term and no calendar date; the FAQ's "What is a delivery day?" is the only place the
  definition is spelled out (`packages/shared/src/info/pages.ts`; the numbers from `store_policy()`). No week strip, no
  festival clock, no "open it Sat" lines.
- **One promise per screen, inside something the page already has** (a header line, a card line, the pill, a summary
  line): no banners, pop-ups or tickers (except Home's season windows, D-174 and D-196, and the first-order band and the ad under the navbar, D-193), no countdown, no blog (D-223's guides are for search and stay in the footer).
- **Pictures, not paragraphs (D-166):** a promise is drawn before it is written: the flight (founder 2026-10-30: a small
  band, India's outline and the shopper's country with its states (D-224, `public/maps/<code>.svg`), a straight dashed line between them, a side-view plane towing the
  free line across at one steady speed, again and again, on a small light cloth with a hairline wine border and wine words
  (founder 2026-10-31); paused off screen and resumed from the same spot, parked with reduced motion;
  `features/visuals/flight-art.tsx`, the maps from `scripts/build-country-maps.mjs`) and the duties stamp. No new lines of copy on
  pages; the jokes stay in the emails, the pill, the empty bag and the thank-you page. The founder's photos go in the slots of
  `features/visuals/slots.ts` (each with its size and what it wants; a slot with no photo is removed until it has one, plan
  Y-8): the empty bag, Page not found (`picture-beside.tsx`) and each of Home's season windows.
- Say "Duties paid. Nothing to pay at your door.", never "no tariffs"; every such line follows `DUTIES_PAID` (D-242: the freight pays the duty).
  Shops are "India's own shops", never named (D-003).
- The words are Claude's drafts until the founder approves them (D-019, D-059).

### Prices abroad (D-197, D-198)
D-208: IWC sells in 215 countries (D-209 and D-232 closed the rest); each country's prices carry its own freight (product.md §Prices and numbers §Prices abroad), asked for per visit (`/api/country/prices`, batched; `Money of=…`, features/shell/country-prices.ts) because a page never carries a weight (non-negotiable 1), and the bag reprices its lines for the visitor's country (`CountryBag`). The country is a pick (cookie: Profile's Country row or the footer's Change), else where the visitor is (`/api/country`: the IP's country where it keeps the device's time, else the clock's; kept for the tab, D-250), and until that answers the time zone. Every country but the US, Canada, Australia, New Zealand and Singapore (D-243) sees US$; checkout abroad has a Country field and the country's own address fields. Visitors from Canada, Australia, New Zealand and Singapore see every price in their own dollars: their country's price × the rate in Settings → Prices abroad, to the cent, as CA$, A$, NZ$ or S$; the US sees "$". **The caps convert too** (D-244): the free-delivery line, the coupons and the savings to the cent, "under $99" to the next whole dollar; a sentence with a "$" figure goes through `Dollars` or `useMoney().say`, an info page's through a `{ money }` part. The price filter reads US prices and says US$. A struck price is the shown price × its type's factor in every currency (`formatWas`), so the same products strike the same figure on cards, product pages and buy bars. Before the first paint `MARKET_SCRIPT` in `app/layout.tsx` reads a `?market=` link (it holds for the tab), the `iwc_market` cookie (a person's pick only, D-250), the tab's answer, or the device's time zone; the footer's "Prices in" switch changes it. The visitor's flag sits on the Profile icon and the phone menu opens with the flag and the same switch, in every country, the US included (D-199, D-208; `.site-flag`, CSS from `data-market`, flags in `public/flags/`); Profile's Country row changes it too. Converted prices go through `Money` or `useMoney()` (`features/shell/market.tsx`); a cached page arrives with US prices and a non-US visitor's stay hidden (`.money`) until redrawn. Checkout shows the same local amounts as the bag, then what the card is charged in US dollars with `UsdNote`'s small line (D-244); orders, emails and invoices say US$ abroad (`chargedFor`). The app follows the same rules (`features/shell/country.ts`).

### Visual system (principles)
1. **Neutral, warm base with one brand colour.** Content and photos carry the colour.
2. **Per-region accent:** each region has `accent_color`, applied through one CSS variable (`--region-accent`) on its pages.
   It must meet WCAG AA contrast against the base. **Not checked yet:** the admin form only checks the hex format; a
   contrast check comes with the design (coding phase).
3. **Scripts:** greetings render in the region's own script (Devanagari, Bengali, Gujarati, Gurmukhi, Odia, Tamil,
   Telugu, Kannada, Malayalam, Meetei Mayek, Ol Chiki, Latin for several north-eastern languages…). Use Noto Sans for
   the specific script, **subset and loaded only on that region's page** (speed, D-011).
4. **India map:** use a map consistent with **India's official boundaries**. This audience will notice immediately.
   The map must be a static SVG (no map library) and lightweight. Source: DataMeet's state boundaries (CC BY 4.0, credit shown
   under the map and in the footer), about 27 KB gzipped (approved, D-052).
5. **Photography:** real product photos taken at listing time, consistent aspect ratio (decided with the mockups). No
   stock photos presented as products.
6. **Motion:** as §Direction: the reveal and a gentle parallax, no smooth-scroll library and no framer-motion on the storefront, off for
   `prefers-reduced-motion`. Everything else CSS.
   **Polish pass (D-116, D-117):** the free-delivery bar fills sideways with a glowing head (`.fd-bar`); phones have
   Search where wider screens have Saved (`phone-search.tsx`); the page clips sideways overflow. Element motion lives in `globals.css` (`.fd-*` free-delivery meter, `.press`, `.rise-in`,
   `.draw-check`, `.quick-add`, `.live-dot`, `.write-in`, panel stagger) and `features/cart/fly-to-bag.ts` (Web Animations);
   the app uses Reanimated (`free-delivery-pill.tsx`, `meter-line.tsx`, the tab bar). Loops animate transform or opacity only.
   Many always-on loops (the season's lights, D-219) share one long cycle, started together and out of step through
   different keyframes, never per-element delays or durations: each loop's restart wakes the main thread (React listens
   for animation events), so 30 lights restarting at their own moments cost style and layout work several times a second
   (measured: 312 style recalcs in 10 idle seconds at 4× CPU, against 29 with one shared 12 s cycle).
7. **Light only:** no dark mode on customer pages (D-050).
8. **The running stitch (D-140, plan §3):** the brand's one motif, dashes like thread: the thank-you page's India-to-door
   line (`features/checkout/stitch.tsx`), "Confirming your order…", the order page's progress track, the admin's
   loading line (`.stitch-loading`). Tap feedback lands in the same frame (the heart, the card's +, − n +); micro
   motion 150 – 250 ms, reveals 300 – 600 ms; everything off with reduced motion.

### Tokens (`packages/tokens`)
One source for web (Tailwind preset) and app (NativeWind): `packages/tokens/tokens.js` → `preset.js`. Components use
roles, never raw hex. **Final values since C1 (2026-09-30)**, taken from the approved mockup (D-050 – D-055); the
unit test `packages/tokens/tests` fails if a text colour drops below WCAG AA on a page background.
| Role | Tailwind name | Use |
|---|---|---|
| page background | `canvas` | `bg-canvas` |
| panels, cards | `surface` | `bg-surface` |
| pills, inputs, lightest layer | `paper` | `bg-paper` |
| main / secondary text | `ink`, `ink-muted` | `text-ink`, `text-ink-muted` |
| borders | `line` | `border-line` |
| IWC brand + text on it | `brand`, `on-brand` | primary buttons |
| region accent (fallback) | `region` | overridden per region by `regions.accent_color` |
| map regions not open yet | `land` | the India map |
| status | `positive`, `caution`, `danger` | alerts, badges |
Also `rounded-sm/md/lg/pill`, `duration-fast/base/slow` and the font roles `font-display` (Cinzel), `font-heading`
(Syne), `font-body`, `font-ui`, `font-foot` (all Karla) and `font-logo` (Georgia) (D-079, D-080; the web maps them to its self-hosted fonts in `apps/web/app/fonts.ts`, the app to
the fonts it loads in `apps/app/lib/fonts.ts`, with one class per weight). The names
avoid the old theme's keys (`primary`, `accent`, `success`, …); a test keeps them from coming back.

### Accessibility (non-negotiable)
WCAG 2.2 AA: contrast, focus states, keyboard navigation, alt text on every product image (entered at listing),
touch targets ≥ 44 px (both admin and customer, since admins work on phones).
**Accepted exception (founder, D-052):** the region album moves by itself with no pause control (WCAG 2.2.2); it stops
for "reduce motion" only, and keeps moving off screen (D-193).

### Admin look
Plain, dense and fast. The same tokens, no brand decoration. Phone layouts for field jobs (`admin.md`).
Since B7 the web admin follows the approved admin design (D-096; the class strings in
`apps/web/features/admin/styles.ts`, the parts in `ui.tsx`, the frame in `frame.tsx`): Syne page titles (codes such as
order numbers in Karla), Karla for everything else, paper panels, ink primary buttons, plain status chips in
words and colours (`chips.tsx`), small uppercase group labels. A sidebar grouped by job with counts of what waits; a top
bar with quick find (Ctrl+K), the desk's clock in both zones and the live dot; on phones a top bar with the menu, the
page title and find. Times are in the admin's desk zone with the other zone beside them, never UTC (`time.ts`).
