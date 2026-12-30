# Product: The Indian Wholesale Club (IWC)

Last reviewed 2026-11-05 for D-187 (the glossary is at the end). Every rule cites `decisions.md`. Unknowns live in `questions.md`, not here.

## The problem [D-001, D-022]
Indians living in the US miss home, and specifically the clothing, food and things of *their* region. Today they either:
- wait for international couriers, which take a long time and are very expensive for Indians living abroad, or
- ask a relative or friend travelling from India, and carry the feeling of owing them a favour.

## Who it's for [D-001]
- **Primary:** Indians living in the US.
- **Secondary:** US citizens who love India.

## What we sell [D-001, D-002]
- **The feeling of home**, through each region's own clothing, food, and home & gifts.
- **36 regions:** all 28 states and 8 union territories, presented identically. There is no "state vs UT" anywhere in the UI.
- **Product types:** `clothing`, `food` (masalas, namkeen, sweets, pickles, staples) and `home` (D-106, D-110). New types only by founder decision.

## How it works

**What the customer sees** (the whole customer-side story, D-003):
1. Pick your home region.
2. Browse its clothing, food and gifts, then order and pay in USD.
3. Receive it in the US: food in 7 – 12 delivery days (D-207), clothing and home & gifts in 12 – 16. Checkout shows the estimated dates
   before payment (D-008, D-187).

**What happens behind the scenes** (admin only, never on a customer surface, D-003 and D-187):
1. Listings are imported from Indian online shops by the admin's importer and the sourcing runner; prices follow the
   shop's price by the founder's beta rules (D-128).
2. When a piece sells, the India desk buys it from that online shop, to the hub (1 – 10 days).
3. It is weighed at the hub and flown to the customer's door (8 – 11 days), food as its own shipment.

## Team [D-007]
| Person | Side | Owns |
|---|---|---|
| Founder | US | customers, returns, US clearance stock |
| COO | India | buying from the online shops, the hub, weighing, sending the parcels |

## Brand [D-009]
Name: **The Indian Wholesale Club** (short: IWC). A US-based site, hosted in the US (D-003).
Retail to consumers. "Wholesale Club" is only the name, with no B2B or membership (D-025). Voice and look: `storefront.md`.

## Principles
1. **Emotion first.** Each region page should feel like that place: its greeting, its colours, its story. (D-002)
2. **Honest.** Real origin (D-004), real delivery windows (D-008).
3. **Seamless for customers.** IWC is the seller, and operations stay invisible (D-003).
4. **Instant.** Speed was the founder's first complaint about the old code (D-011). Budgets are in `engineering.md`.
5. **Built for two operators.** The admin must let two people run everything, often from a phone (D-006, D-007).

## Surfaces [D-006, D-010]
| Surface | Who | Notes |
|---|---|---|
| Web storefront | everyone | `storefront.md` |
| Mobile app (iOS/Android) | everyone | the same app; admin mode unlocks after an admin signs in |
| Web admin `/admin` | founder, COO | hidden, loaded only after admin sign-in (`admin.md`) |
| App admin mode | founder, COO | Today, Orders, Listings, More: the buying and shipping jobs on a phone (`admin.md`) |

## Not decided yet (see `questions.md`)
US carrier (Q-3) · returns policy (Q-5) · food compliance details (D-074).

## Later ideas (not scheduled, founder must approve)
- **"Ask for it from home":** a customer requests an item from a region and the team sources it. This directly replaces asking a relative.
- **Notify me** when a region gets new pieces.
- **Gift boxes** per region.

## Prices and numbers: every price and charge number, and where to change it (formerly `pilot-numbers.md`)

**Prices are never changed unasked (CLAUDE.md, D-128, D-140).** The paused full formula, its settings and its daily
exchange rate went with D-187 (plan §10 Y-2): their text is in `docs/archive/pricing-full-formula.md`. D-220 brought back a
rate that moves, by whole rupees only.

### Prices: beta pricing (D-128, the founder's exact rules; fixed in code)
Every automatic price = (shop ₹ ÷ 0.90 + weight g × ₹2) ÷ the category's divisor (food 0.80, clothing 0.60, home & gifts
0.50) ÷ the price rate, to the cent (no price ending). ₹100 · 100 g food at ₹92 is $4.23.
- **The price rate (D-220, `pricing_settings.price_inr_per_usd`):** whole rupees a dollar, ₹92 until it moves. Send
  home's daily check (03:15 UTC, the ECB rate through Frankfurter, D-206) offers it the day's rate with its fraction
  dropped (₹92.50 → 92): a new whole number moves it and every listing priced by the rules is re-priced (500 a minute),
  then the store's pages refresh once. The barrier: a day's rate outside ₹40 – ₹250 or 10% from the last week's is
  refused (D-206); a whole number 10% from the price rate is held for an admin (Admin → Send home, Use it). Orders keep
  the rate they were placed at.
- **Markups (D-220, D-237; `products.markup_pct`, % on cost):** a listing with one is priced as finance's sheet prices it:
  (shop ₹ ÷ 0.90 + priced weight × ₹2) × (1 + markup) ÷ the price rate, to the cent (₹899 · 620 g at 10%: $26.77; by the
  divisor $48.67). It stays when the shop price moves. `pnpm finance:prices` sets them for home & gifts and clothing from
  finance's sheets of December 2026. New listings have none until finance prices them (Q-75).
- **Food's margins (D-238, `products.price_margin_pct`, % of the selling price):** (shop ₹ ÷ 0.90 + weight × ₹2) ÷ (1 − margin) ÷ the
  price rate, by the kind of food on finance's sheet: 25%, 30%, or none (20%, the divisor's own).
- **Heavy cookware (D-155):** a piece ticked as a heavy item (every home piece named a cooker) is priced on half its
  weight; the other half is **Heavy-item shipping** in the bag (₹1,800 · 3 kg cooker: $108.70 + $65.21 = the $173.91 the
  rules give on 3 kg), 20% off from the $99.99 line (Settings → Bag charges).
- **A bottle or lunch box** without a weight in grams on its page is priced on 500 g or 700 g (the founder's ranges, 450 –
  550 g and 600 – 800 g), never on its litres.
- **Home & gifts without a weight (D-121):** priced at shop ₹ × 1.5 g (at least 200 g, at most the category's typical
  weight). Footwear without a weight: 600 g (D-122).
- Products → Download Excel gives name, Indian price, category, weight, US price and margin.
- **Struck-through prices (D-190):** Settings → Prices, 55% of the listings priced by the rules (0 = none; picked from the listing's id). The struck figure = price × 1.2 food, × 1.4 clothing, × 1.5 home & gifts, the price plus its margin. Display only: what is charged is the price.

### Prices abroad (D-208, Admin → Countries; currencies: the daily check, D-255)
- **Freight by country (D-208):** a piece's price in a country = its US price + its priced weight × (that country's ₹ a kg − ₹2,000) ÷ (10 × the price rate × the category's divisor; a markup: × (1 + markup) ÷ (10 × the price rate)), to the cent: the ₹2 a gram inside D-128's formula becomes the country's ShipGlobal rate (the cheapest 1 kg quote, rounded up to the next ₹500, read 2026-11-24; `catalogue/shipglobal-rates-2026-11-24.csv`). The US stays at ₹2,000 (founder); Singapore and Malaysia ₹500, the UK and UAE ₹1,000, most of the EU, Canada, Australia and Japan ₹1,500, most of Africa, Latin America and the islands ₹3,500 – ₹4,000. Heavy-item shipping takes the same freight. Shipping ($18.62 a billed kg), the free and bulk lines, retailer charges, Coins and the 5% are the same everywhere. 215 countries open (D-209, D-232). Checkout charges the country's price, in US dollars, with no US sales tax abroad; duties are paid by IWC (D-209).
- **Currencies (D-255):** 196 of the 215 countries see their country's prices × the day's rate in their own currency (`fx_rates`, checked daily; Admin → Countries shows each). The 14 that use the US dollar, and Botswana, Ghana, Seychelles, Eritrea and Turkmenistan (rates not to be trusted yet), see US$; so does a country whose rate is over a week old. The free line, coupons and savings convert too (D-244); they are estimates: the rules compare US cents and the card is charged in US dollars.

### The bag's charges (Settings → Bag charges)
| Number | On production | Notes |
|---|---|---|
| **Free shipping from** | $49.99, every bag (D-187) | `free_shipping_min_cents`, on the bag before any coupon or coins (D-191). At and over it, Shipping shows struck through at $0.00 |
| **Shipping** below the line | $18.62 × the bag's billed kg (D-154, D-190) | its heaviest piece at least 1 kg, then by the half kg, and every other piece its own weight, food at 110% of its label, never under the whole bag by the half kg; one parcel for the whole bag even when it ships as two. One piece $18.62; 5 masalas of 100 g $26.81; 2 kurtas of 450 g $27.00; a 1 kg piece and a 100 g piece $27.93. The same figure shows struck through from the free line up |
| **Retailer charges** on every bag from India, never struck (D-191) | at least $0.99, or the retailer % of the goods | Settings. The % was 1.5 on the 5 Nov copy: $2.99 on a $199 bag; empty it for the fixed amount |
| **Bulk saving and heavy-item discount from** | $99.99 (D-187: "Keep them at $99.99") | `bulk_saving_from_cents`. Its own line since D-187, money unchanged |
| **Bulk saving** | 10% of the amount over that line, up to $25 (D-119) | a $120 bag saves $2.00 |
| **Coupons** (D-191, off with D-208, back with D-222) | WELCOME10: 10% of the bag's subtotal, food included, up to $9, for an account or email with no paid order; SAVE7 $7 from $99; SAVE12 $12 from $150; SAVE20 $20 from $199 (each on the subtotal) | Admin → Promotions (`promo_codes`, `is_public` fills the bag's list). One coupon a bag; it replaces the bulk saving, and one worth no more stays off. Abroad shown in the shopper's currency (D-244) |
| **Your 5%** (D-208; **off since D-222**) | none: Settings `save_pct` empty. When on, that % of the goods (after the coupon or bulk saving, before shipping, charges, Coins and tax), to the cent | Paid by IWC, never in the total: sent home in rupees at the day's rate (no % kept, `send_home_keep_pct` 0) or kept as Coins. Coins already kept stay the customer's |
| **Coins** (D-191, accounts only) | 30 – 90 to start, 1 coin = 1 cent; after a paid order the wallet holds what it held plus 1 – 8; the rate is not shown to customers (D-192) | all used on every order, before tax. `profiles.coins`; the part from kept savings (`saved_coins`, D-208) is spent by the next order, the D-191 part never |
| **Heavy-item shipping** | 20% off from that line (D-155) | below it, paid in full |

### Delivery (Settings → Delivery; D-187, `flows.md` §1)
| Number | Value | Notes |
|---|---|---|
| Food delivery days | 7 – 12, business days (D-207; 7 – 7 until then) | Monday to Friday, from the order day. Empty = checkout cannot quote a date |
| Clothing and home & gifts delivery days | 12 – 16, business days | the same |
| Already in the US: days to the door | Settings, **calendar days** | US clearance stays as it was (`domestic_days_*`); the only delivery number not in business days |


### When a price waits for a person (D-233; `quality_settings`, no screen: ask Claude)
Food over **$150** and anything else over **$400** does not sell until an admin approves it (Products → Check before live), nor does a food
whose shop price a kilo is under a tenth of its shelf's middle or over fifteen times it. **No price is changed by this.**

### Listings (Settings → Listings)
| Variable | Value | Notes |
|---|---|---|
| Re-check shop quantities after | 14 days (`stale_listing_days`) | Today always shows the count now; imported listings are re-checked by the runner |
| Leaving soon lists pieces with at most | 2 (D-056) | |

### Sales tax (database table `tax_rates`, D-073)
Charged only in states where IWC is registered, and only on the classes that state taxes. A category's tax class
(clothing, food, general) is set in `supabase/seed/categories.sql`.

| State | Rate | Taxed | Basis |
|---|---|---|---|
| New Jersey | 6.625% | general goods only | NJ exempts clothing, footwear and food. Accessories, fabrics and sweets count as general here, to be safe |
| Any other state | none | none | Add a row once IWC passes that state's threshold (often $100k or 200 orders a year). An accountant should confirm |

### After the sale (Settings → After the sale, D-072, D-235)
| Variable | Placeholder | Basis |
|---|---|---|
| Customer cancel once we started preparing | 0% | D-072 names no fee while the order is in India |
| Customer-care cancel after it left India | 25% of goods kept | Freight, duty, broker and US handling ≈ 20% of a clothing price at these numbers |
| Another size or colour: overseas handling fee | empty (Q-82) | D-235. Damaged or wrong is free. Empty: the store says there is one and that we email it first |
| Replacement: ask within | empty | D-235. Empty: no last day is said or checked |
| US clearance price | 30% off what was paid | A returned or cancelled piece already in the US (D-072) |

A return is collected from the customer's door by courier, the way it was delivered (D-076), in every country (D-225).

### Typical packed weight per category (used when a piece has no weight)
Change in the database (`categories.default_weight_g`) or ask Claude; listed in `supabase/seed/categories.sql`.

| Category | g | Category | g | Category | g |
|---|---|---|---|---|---|
| Lehengas | 2,500 | Fabrics | 1,200 | Jackets & Knitwear | 1,100 |
| Footwear | 1,000 | Sarees & Drapes | 900 | Suits & Sets | 900 |
| Shawls | 700 | Jeans & Trousers | 700 | Co-ords & Dresses | 600 |
| Dhotis & Mundus | 500 | Kurtas & Kurtis | 450 | Kids | 400 |
| Turbans & Headwear | 400 | Shirts, Tees & Tops | 350 | Dupattas & Stoles | 350 |
| Accessories | 300 | Noodles, Soups & Staples | 1,100 | Pickles & Chutneys | 600 |
| Sweets | 600 | Snacks & Namkeen, Bakery & Biscuits | 450 | Papad & Wadi | 400 |
| Tea & Drinks | 300 | Whole / Ground Spices, Masala Blends | 250 | | |

### Business and compliance details (Settings → Business and compliance details, D-074)
All "TO FILL" until you save them: exporter name, address, IEC, GSTIN; importer of record name, address, EIN, customs
bond; customs broker; forwarder; Incoterm (placeholder "FCA Mumbai airport"); HS codes for clothing and for food; FDA
food facility registration, FDA US agent, FSVP importer, label maker; support email (D-215: live); US return address. The packing
list and commercial invoice that printed them went with the Cycle pages (plan §7).

## Glossary: one word per concept, everywhere (was the glossary below)

Use these exact words in the DB, code, folders, routes, tests and docs. The "Don't use" column lists synonyms that cause
confusion. If you need a concept that isn't here, add it (and a decision if it's a business rule).

| Term | Meaning | In code / DB | Customer copy | Don't use |
|---|---|---|---|---|
| **region** | one of India's 28 states or 8 UTs, all treated the same (D-002) | `regions`, `region_id`, `/states/[region]` | the region's name; "state", "home" | `state` in code (clashes with React state and the US address field), province |
| **product** | a sellable item as customers see it ("Kasavu saree") | `products` | product name | item, listing |
| **variant** | one buyable option of a product (size/colour or weight), with its own SKU and stock | `product_variants` | size / weight picker | SKU as a synonym for variant |
| **recipe** | a dish with its steps, its kit and its local list (D-203); Claude's words stay drafts until approved | `recipes`, `/recipes/[slug]` | "recipe", "Cook at home" | dish page |
| **kit** | a recipe's pieces from IWC, added to the bag in one tap as ordinary lines; its price is their store prices added up, struck through by food's factor (display only) | `kitTotal`, `kit_cents` | "the kit from IWC", "<dish> kit" | bundle, combo, box (it is not a product) |
| **IWC line**, **local line** | a recipe's ingredient that is a food listing in the kit, or one the customer buys locally (fresh, dairy, oil, meat, liquids: D-135) | `recipe_ingredients.source` `iwc` / `local` | the kit's rows / "From your local store" | optional line (every main IWC line is in the kit) |
| **swap** | an IWC line offered in place of a fresh local one, as coriander powder for fresh coriander (D-204); unticked, outside the kit's price | `recipe_ingredients.instead_of` | "No fresh ones at hand?", "in place of …" | substitute, alternative |
| **loved one** | a person in India a customer sends a home gift to (D-205): a call name (Maa, Papa…), a UPI ID, an optional state | `loved_ones` | "your people at home", the call name | recipient, beneficiary, payee |
| **home gift** | one order's gift in rupees to one loved one: since D-208 the order's 5% saving, sent by IWC (before it, paid with the order, D-205) | `home_gifts`, `home_gift_cents` | "Send home", "Sent home" | tip, donation, remittance, transfer |
| **your 5%** | what an order saved, 5% of its goods, paid by IWC: sent home to a loved one or kept as Coins (D-208; no order saves it since D-222) | `order_savings`, `save_pct` | "You get $4.25 back", "Keep it", "Send it home" (D-211) | cashback, refund, coupon, discount |
| **look** | what a variant looks like: its options without `size` (D-194). Navy-S and Navy-M are one look; "Single" and "Family pack" are two. A photo belongs to a look through `product_media.variant_id`; an untagged photo is shared | `lookKey()`, `photosForLook()` | never shown as a word | variant photo, swatch |
| **product type** | `clothing`, `food` or `home` (D-106, D-110). Decides which attributes and options apply | `product_type` | "Clothing", "Food", "Home & gifts" | kind, spice (renamed food, D-110) |
| **category** | a browse group inside a type (Sarees, Kurtas, Masalas…) | `categories` | category name | collection |
| **source** | the online shop's product page an imported pilot listing was copied from (D-110). **Admin only** | `products.source_url`, `source_site`, `source_checked_at` | never shown | link, origin (origin is the region, D-004) |
| **pickup** | one ordered piece on the buy list, from To order to At the hub (D-187: a pickup **is** the buy list). **Admin only** | `pickups` | never shown | collection, sourcing |
| **food shipment** | the part of an order that is food: its own parcel, 7 – 12 delivery days (D-207), bought within 2 hours and shipped by the next day (D-187) | `order_shipments.kind = 'food'`, `food_ids` | "Shipment 1 · Food" | 7-day shipment, quick shipment |
| **delivery day** | a working day, Monday to Friday, counted from the order day; flight delays are not part of the promise; said on store pages instead of a date and explained only in the FAQ (D-187) | `_add_business_days`, `addBusinessDays`, `food_delivery_days_*`, `delivery_days_*` | "7 – 12 delivery days", "12 – 16 delivery days" | business day (in customer copy), working day (in customer copy) |
| **model folder** | a model for the face swap on new clothing photos: only a folder on the laptop, `IWC_MODELS/house-models/w-1…, m-1…` (w = women, m = men), with its `front.jpg` (D-187) | `tools/photo-worker` | never named | mannequin, avatar |
| **small-order charges** | below the free-shipping line, a bag's **Shipping**, struck through at $0.00 from the line up (D-111, D-112); **Retailer charges** always paid (D-191; Settings) | `store_bag_charges()`, `orders.retailer_charge_cents` | "Shipping", "Retailer charges" | small order fee, surcharge |
| **bulk saving** | from its own line up ($99.99, D-187), a % of the amount over the line taken off the bag, up to a cap; after the cap, pieces add at full price (D-119) | `bulk_saving_from_cents`, `bulk_saving_pct`, `bulk_saving_cap_cents`, `orders.bulk_saving_cents` |
| **all-India listing** | a listing with no state (`products.region_id` null): the store names no state for it, it fills every state's page after the state's own pieces and lives at `/states/india/<slug>` (D-121) | `region_id is null`, `ALL_INDIA_SLUG`, `productPath()` |
| **pack** | a food piece's pack size on its card ("200 g"), from its option or its name (D-122) | `_store_pack()`, `pack` on cards |
| **beta pricing** | the one price formula, the founder's exact rules: (shop ₹ ÷ 0.90 + weight g × ₹2) ÷ 0.80 food / 0.60 clothing / 0.50 home & gifts (or × (1 + the listing's markup), D-220) ÷ the price rate (whole rupees, D-220), to the cent (D-127, D-128). The paused full formula went with D-187 | `autoPrice`, `_auto_price_cents`, `BETA_PRICING` |
| **weight source** | where an option's weight came from: weighed, admin (typed), shop (its own page), similar (a matching item or another size), estimated (the weight estimator, when sure, D-131), class (clothing by the founder's four classes, D-132), packed (food: its label's net quantity, D-135; home: the piece's own weight plus its packing, D-134); a listing goes live only when every option has a weight (D-129), and food only when its page shows one: never on an estimate alone (D-221) | `product_variants.weight_source`, `weight_note`, `WEIGHT_SOURCES` |
| **clothing class** | the founder's four clothing weights: light 350 g, medium 750 g, pants and footwear 800 g, heavy 1.5 kg (a kids' set medium); read from the listing's name, then its category (D-132) | `classifyClothing`, `CLASS_GRAMS`, `pnpm weights classes` |
| **net quantity** | food's net quantity is what its label states ("400 g", "2 × 200 g"), shown to customers; since D-135 it is also the weight the price uses (no packaging; D-133 had added the pack) | `product_variants.net_qty`, `weighFood`, `pnpm weights food` |
| **coming soon** (piece) | a listing archived for admins and left out of every store read: today, liquids, which are not sent (D-135, D-187 plan Y-9). The admin still sees it | `products.coming_soon`, `liquidReason`, `pnpm sourcing liquids` | never shown | — |
| **weight estimator** | the laptop tool that gives listings a packed weight from a local model and the most similar known weights; a sure one becomes the weight, an unsure one a suggestion (D-131) | `tools/weight-estimator`, `pnpm weights`, `product_variants.weight_estimate_g` |
| **label reader** | the laptop tool that reads the net quantity printed on a food listing's own photos (a vision model and a transcription read by the net-words rule); written only when both agree, as the label's weight, shown and priced (D-202) | `pnpm weights labels`, `estimate/label.ts`, `worker_label_plan`, `products.label_tried_at` | never shown (its result is the shown weight) |
| **price check** | an estimate whose shop price makes a kilo cost over twice or under half what similar labelled items cost becomes price ÷ their price a gram, rounded to a pack size; stays an estimate, not shown (D-202) | `pnpm weights prices`, `estimate/price-check.ts`, `worker_food_prices` | never shown |
| **shipment** | a parcel sent to a customer, with tracking number; an order has one or two (food, then the rest) | `order_shipments`, `orders.tracking_number`, status `shipped` | "Shipment 1", "Shipped" | export |
| **delivery window** | the from/to dates of an order, shown at checkout and on the order page, never on other store pages (D-008, D-187) | `orders.est_delivery_from/_to` | "Estimated delivery" | ETA (in customer copy) |
| **desk** | which side an admin works: `us` or `india` (D-007) | `profiles.desk` | never shown | team, side |
| **store view** | a DB view or function that exposes only customer-safe columns (D-017) | `store_*` | — | public table |
| **shop price** | what IWC pays the online shop per piece, in paise. **Admin only** | `*_paise` | never shown | cost (ambiguous) |
| **draft content** | text drafted by Claude, awaiting founder approval (D-019) | `content_status = 'draft'` | hidden until approved | — |
| **placeholder** | fake dev/demo data, must never reach production | `is_placeholder = true` | — | mock, dummy |
| **founder / COO** | the two admins (D-007) | `role = 'admin'` + `desk` | never shown | staff, owner |
