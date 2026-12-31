# Decisions

Every rule in the docs cites one of these IDs. **This file is the index**; the full text of D-001 – D-222 (the
founder's verbatim words and what each means for the build) is in `docs/archive/decisions-full.md`: open it only for
the entry you need (search for its ID). New entries go at the end of this file in full, with the founder's words
verbatim (typos kept). When Recent holds more than about ten entries, the oldest move to the archive in full and
leave a one-line index entry here (done for D-109 – D-139 on 2026-10-22, D-140 – D-143 on 2026-10-23, D-144 – D-145 on 2026-10-24, D-146 – D-150 on 2026-10-26, D-151 – D-176 on 2026-11-05, D-177 – D-179 on 2026-11-06, D-180 – D-181 on 2026-11-07, D-183 – D-207 on 2026-12-02, D-211 on 2026-12-12, D-212 on 2026-12-13, D-213 – D-215 on 2026-12-16).

**By:** `founder` = binding · `approved` = Claude's proposal the founder approved · `proposed` = awaiting the founder.
To change a decision, add a new one (`Supersedes D-xxx`) and mark the old line `SUPERSEDED by D-yyy`.

## Index (full text in the archive)

- **D-001** 2026-09-27 · founder: Users, emotion, competition
- **D-002** 2026-09-27 · founder: Regions are the core concept, all 36 treated the same
- **D-003** 2026-09-27 · founder: No operations info on the customer side
- **D-004** 2026-09-27 · proposed: Honest origin labelling; the old "stealth origin" layer is removed forever · the state is optional since D-121
- **D-005** 2026-09-27 · founder: Order-first supply in cycles · SUPERSEDED by D-187
- **D-006** 2026-09-27 · founder: Hidden admin on web and app
- **D-007** 2026-09-27 · founder: Two operators
- **D-008** 2026-09-27 · proposed: Delivery estimates come from cycle data and are honest · its cycle half SUPERSEDED by D-187
- **D-009** 2026-09-27 · founder: Brand
- **D-010** 2026-09-27 · founder: The app shares the web's backend
- **D-011** 2026-09-27 · founder: Speed and real tests are top requirements
- **D-012** 2026-09-27 · founder: The docs must stop the model from inventing things
- **D-013** 2026-09-27 · founder: Claude may reset the hosted Supabase dev DB
- **D-014** 2026-09-27 · founder: Git
- **D-015** 2026-09-27 · proposed: Keep the stack, rebuild how it's used
- **D-016** 2026-09-27 · proposed: In code, a state or UT is a `region`
- **D-017** 2026-09-27 · proposed: Customer reads only through `store_*` views/functions
- **D-018** 2026-09-27 · proposed: Shops never get logins. · SUPERSEDED by D-102
- **D-019** 2026-09-27 · proposed: Claude-drafted content is marked `draft`
- **D-020** 2026-09-27 · proposed: Squash the 13 old migrations into one new baseline
- **D-021** 2026-09-27 · proposed: Verification runs on the founder's machine
- **D-022** 2026-09-28 · founder: Couriers are also expensive
- **D-023** 2026-09-28 · founder: The docs and all `proposed` decisions are approved
- **D-024** 2026-09-28 · founder (was Q-1): Order-first only
- **D-025** 2026-09-28 · founder (was Q-2): Retail to consumers.
- **D-026** 2026-09-28 · founder (was Q-3, first half): No fixed lead times
- **D-027** 2026-09-28 · founder (was Q-4): The COO is a full admin
- **D-028** 2026-09-28 · founder (was Q-5, first half): No returns/exchanges flow in the restructure. SUPERSEDED by D-071
- **D-029** 2026-09-28 · founder (was Q-6): Payout records
- **D-030** 2026-09-28 · founder (was Q-7): Piece unavailable at pickup
- **D-031** 2026-09-28 · founder (was Q-8): Local Supabase via Docker
- **D-032** 2026-09-28 · founder (was Q-10, first half): Spice listings stay unpublished
- **D-033** SUPERSEDED by D-073 · 2026-09-28 · founder (was Q-11): Sales tax is a flat 8% estimate for now.
- **D-034** 2026-09-28 · founder (was Q-12): "Preparing your order"
- **D-035** 2026-09-28 · founder (was Q-13): The home page may show "Order by <date>"
- **D-036** 2026-09-28 · founder (was Q-14): USD only, no compare-at prices.
- **D-037** 2026-09-28 · approved: Keep `node:test` + `tsx` as the unit-test runner
- **D-038** 2026-09-28 · approved: The order is created from the checkout the server stored, never from the browser
- **D-039** 2026-09-28 · approved: `/admin` is not named in robots.txt
- **D-040** 2026-09-28 · approved: Shipping charge is a setting, empty until the founder decides (Q-16)
- **D-041** 2026-09-28 · founder (was Q-16): Standard shipping is free, express shipping is $8
- **D-042** 2026-09-28 · founder (was Q-17): Refunds
- **D-043** 2026-09-28 · Claude, proposed (R6): what the app does itself and what goes through the website's server
- **D-044** 2026-09-29 · Claude, proposed (R7): deploys are manual, CI is the gate
- **D-045** 2026-09-29 · founder (was Q-20): Cycles close and open on their own; the admin mirrors what happened physically · SUPERSEDED by D-187
- **D-046** 2026-09-29 · founder (was Q-9, in part): Vercel until launch; domain and support email at the very end
- **D-047** 2026-09-29 · founder (was Q-15): Estimates for the pricing settings until the founder's own research
- **D-048** 2026-09-29 · founder (was Q-18): Express delivery takes 15–18 days
- **D-049** 2026-09-29 · founder: Design direction for the storefront · PARTLY SUPERSEDED by D-050
- **D-050** 2026-09-30 · founder: Direction A chosen, symmetric grid below the hero, fonts · fonts SUPERSEDED by D-079
- **D-051** 2026-09-30 · founder: Mockup v3 - map hover delay, headline options, Helvetica Neue, region and product page sections · Helvetica Neue SUPERSEDED by D-079
- **D-052** 2026-09-30 · founder (was Q-21, Q-24, Q-25; part of Q-23): Headline, photo hero, fonts fallback, album, reviews check · fonts fallback SUPERSEDED by D-079
- **D-053** 2026-09-30 · founder: Hero photo as the full background, only the name and the heading · phone fade SUPERSEDED by D-079
- **D-054** 2026-09-30 · founder: Wider hero photo, behind the nav bar too, no white space · nav on a dark fade SUPERSEDED by D-079
- **D-055** 2026-09-30 · founder (was Q-26): Hero crop and label; the hero image is AI-generated and IWC has the rights; C1 build starts · crop and label SUPERSEDED by D-079
- **D-056** 2026-09-30 · founder (part of Q-22, was Q-23): Curated for you, Leaving soon, reviews; region photos
- **D-057** 2026-09-30 · founder (was Q-27): Rights to the supplied photos; the kasavu product photos
- **D-058** 2026-09-30 · founder (was Q-22): Most wanted = most pieces ordered in the last 30 days
- **D-059** 2026-10-01 · founder: The six launch regions, the voice for drafted copy, the catalogue
- **D-060** 2026-10-01 · founder (was Q-28): Items loved in one state but made in another stay on that state's page
- **D-061** 2026-10-01 · founder (was Q-29): No brand names
- **D-062** 2026-10-01 · founder: Horizontal rows everywhere, "See all" opens the full list
- **D-063** 2026-10-03 · founder: The next cycle's dates come from a "days between cutoffs" setting
- **D-064** 2026-10-03 · founder: A piece that leaves earlier is first offered as discounted faster delivery · SUPERSEDED by D-187
- **D-065** 2026-10-03 · founder: A payment that lands seconds after the cutoff still joins that cycle · SUPERSEDED by D-187
- **D-066** 2026-10-03 · founder (narrows Q-3): Tracking links for USPS, UPS and FedEx while the carrier is undecided
- **D-067** 2026-10-06 · founder: Long lists load a page at a time
- **D-068** 2026-10-06 · Claude, under D-011 (speed is a feature), proposed: speed and concurrency rules from the audit
- **D-069** 2026-10-06 · founder: A pilot shipment first; Claude sets every number at the high end until the real costs are known
- **D-070** 2026-10-06 · founder (was Q-18, with D-048): Air only; standard goes through the US warehouse, express goes door to door
- **D-071** 2026-10-06 · founder (was Q-5): Returns: full refund for our mistakes, otherwise a deduction that grows with time
- **D-072** 2026-10-06 · founder (was Q-31): Cancel until the order leaves India; after that, customer care only, with a deduction, and the piece goes to a US clearance sale
- **D-073** 2026-10-06 · founder (was Q-19): Sales tax as the law sets it; the business is registered in New Jersey
- **D-074** 2026-10-06 · founder (was Q-10, Q-30): Spices compliance and the invoice details are in hand; placeholders until after deploy
- **D-075** 2026-10-06 · founder: Prices in dollars follow from the rupee price automatically, with live rates
- **D-076** 2026-10-06 · founder (was Q-33): A return is collected from the customer's door, the way it was delivered
- **D-077** 2026-10-07 · founder: The logo text: the I of "Indian" inside an outline of India; "Indian Wholesale Club" · its India outline on the logo SUPERSEDED by D-226
- **D-078** 2026-10-07 · founder: The first cycle is a demo round on the placeholder catalogue, then cleared
- **D-079** 2026-10-08 · founder: The shell (header, banner, footer, app tab bar) and the Home hero, from the design pass; Cinzel and Karla · header colour, "no blur" and heading font amended by D-080 · the hero's line SUPERSEDED by D-161
- **D-080** 2026-10-08 · founder: Home below the hero, the header on the photo as before, Syne for headings, stamp pages
- **D-081** 2026-10-08 · founder: The region page, from the design pass
- **D-082** 2026-10-08 · founder: The product page, from the design pass
- **D-083** 2026-10-08 · founder: The States page is Home's Pick your home; the app screens get their own pass after the website
- **D-084** 2026-10-08 · founder: Clothing and Spices (the See all page), from the design pass · pinned row's blur amended by D-098
- **D-085** 2026-10-08 · founder: The search page, from the design pass
- **D-086** 2026-10-08 · founder: The bag, from the design pass
- **D-087** 2026-10-08 · founder: Checkout as phone → delivery → payment, and the thank-you page, from the design pass
- **D-088** 2026-10-08 · founder: Order tracking, from the design pass
- **D-089** 2026-10-08 · founder: The profile (account) page, from the design pass
- **D-090** 2026-10-08 · founder: Writing a review, from the design pass
- **D-091** 2026-10-08 · founder: Signing in, from the design pass
- **D-092** 2026-10-08 · founder: The info pages as a glass panel on the same page, from the design pass
- **D-093** 2026-10-08 · founder: The not-found and error pages, from the design pass
- **D-094** 2026-10-08 · founder: The customer emails, from the design pass
- **D-095** 2026-10-08 · founder: The app's customer screens, from the design pass
- **D-096** 2026-10-08 · founder: The web admin, from the design pass
- **D-097** 2026-10-08 · founder: The app's admin mode, and building the whole design pass
- **D-098** 2026-10-08 · founder: No blur on the pinned state row; the ZIP lookup from our own list
- **D-099** 2026-10-09 · Claude, under D-011 (speed is a feature) and D-068, proposed: the second speed audit, after the design pass
- **D-100** 2026-10-10 · founder: Product photos: the close-up is the real photo; the details say the model photo is AI-generated
- **D-101** 2026-10-10 · Claude, proposed: The product photo pipeline runs on the founder's GPU, free models only
- **D-102** 2026-10-10 · founder (was Q-34): Vendors get their own sign-in; the photo pipeline is approved · Supersedes D-018 · SUPERSEDED by D-187
- **D-103** 2026-10-10 · Claude, proposed: How vendor accounts and the photo worker are built · SUPERSEDED by D-187
- **D-104** 2026-10-10 · founder: The house models are the founder's own; two poses, two photos · SUPERSEDED by D-187
- **D-105** 2026-10-10 · founder + Claude, proposed: The vendor integration as built; women_black chosen
- **D-106** 2026-10-11 · founder: A third product type, Home & gifts (amends D-002)
- **D-107** 2026-10-11 · founder: Spices are introduced on the store
- **D-108** 2026-10-11 · founder: The production inventory is replaced by the master catalogue, as placeholders · loader removed by D-110
- **D-109** 2026-10-11 · founder: The pilot price follows the shop's own price (Amazon → door) · formula SUPERSEDED by D-119
- **D-110** 2026-10-12 · founder: Pilot listings come from Indian online shops; "spice" becomes "food"
- **D-111** 2026-10-12 · founder: Margins by product type; small orders pay their charges instead of a minimum; the free-delivery bar · margins amended by D-119
- **D-112** 2026-10-12 · founder: Card fees are inside the margins; the small-order charges are fixed and show $0.00 when waived · formula SUPERSEDED by D-119; charges amended by D-123
- **D-113** 2026-10-12 · founder: Home's moving album of all of India; the header's Search grows into a search bar
- **D-114** 2026-10-12 · founder: Checkout saves the address and offers the saved ones
- **D-115** 2026-10-12 · founder: The pilot is made to order: no cycles, delivery 12 – 18 days from the order · amends D-008
- **D-116** 2026-10-12 · founder: A polish pass on every element before launch (website and app)
- **D-117** 2026-10-12 · founder: The free-delivery bar fills sideways; phones get Search for Saved; layout fixes · amends D-116, D-079
- **D-118** 2026-10-13 · founder: Auto-sourcing from targets, variants of every kind, a weekly price and stock check
- **D-119** 2026-10-14 · founder: The pilot price in two recipes, a profit guard, and a bulk saving that stops at a cap · small food amended by D-120, D-122; restored by D-125
- **D-120** 2026-10-14 · founder: Small food on $1.99 – $3.99, and every draft published
- **D-121** 2026-10-14 · founder: Myntra ₹600 – ₹1,600 clothing for every state; the state tag optional; cheap home pieces priced right
- **D-122** 2026-10-14 · founder: Food priced in step with its weight, footwear like Amazon US, the pack on food cards, See all for every type, each state's own first row, food for every state
- **D-123** 2026-10-14 · founder: The bag's charges follow the bag; food carries its weight in Shipping, not in its price · SUPERSEDED by D-125 (the food weight)
- **D-124** 2026-10-14 · founder: One Shipping number that grows with the bag, struck through and free from the line up · SUPERSEDED by D-125 (one Shipping number stays)
- **D-125** 2026-10-14 · founder: No bag ever loses: every cost in the price, heavy pieces on the founder's formula · food's price amended by D-126 (the band; Shipping still keeps every bag whole) · its Shipping top-up SUPERSEDED by D-154
- **D-126** 2026-10-15 · founder: The courier at ₹2,000 a kg; food in a strict 17–20% band, packed tighter; prices end in .69 too · paused by D-127 (beta pricing; archived)
- **D-127** 2026-10-15 · founder: Beta pricing, fixed in code; the full formula archived · beta formula SUPERSEDED by D-128 (the archive and the switch stay)
- **D-128** 2026-10-15 · founder: The beta prices by the founder's exact rules; Products → Download Excel · its fixed ₹92 CHANGED by D-220 (the day's whole rupee); home listings from the sheet take a markup (D-220)
- **D-129** 2026-10-15 · founder: Every price rests on a real weight, and every product shows its weight
- **D-130** 2026-10-15 · founder: The India desk weighs each piece when it reaches the hub
- **D-131** 2026-10-15 · founder: A weight estimator on the laptop gives every listing a realistic weight, fast · for food, matching items that agree replace its estimates, which customers no longer see: D-202
- **D-132** 2026-10-16 · founder: Clothing is weighed by class: light 350 g, medium 750 g, bottoms and footwear 800 g, heavy 1.5 kg
- **D-133** 2026-10-16 · founder: Food is priced on its packed weight: the label's net quantity plus its pack; the hub's scale, then an admin, then the system
- **D-134** 2026-10-16 · founder: Home & gifts are priced on the weight their own page states, checked, never shown to customers
- **D-135** 2026-10-16 · founder: Food weighs its label's net weight, no packaging; liquids are not sent, shown as coming soon (supersedes D-133's packing)
- **D-136** 2026-10-16 · founder: Home's Just listed switches between the types; See all gets a proper filter panel; filters and Show more never reload the page; admin Products gets filters
- **D-137** 2026-10-16 · founder: Source in bulk: food ₹1–300 without liquids or dairy, all of Amazon and Flipkart's home & gifts, thousands of listings in as few runs as possible
- **D-138** 2026-10-18 · founder: Home & gifts next: fill it with festival pieces (dandiya, Navratri, Dussehra, Diwali) and the whole range of home decor, ₹0–900, Amazon only
- **D-139** 2026-10-18 · founder: Food: every branded snack, munchie, biscuit and everyday food people order again and again, ₹1–200
- **D-140** 2026-10-18 · founder: Design & ergonomics plan v5: Home's three Just listed rows, Women · Men, order from the shop in one tap, three invoices, the struck Shipping figure, instant taps, + picks the size, − n + on cards, admin pagination
- **D-141** 2026-10-20 · approved: photos live in Cloudflare R2 as two AVIF copies; Supabase's storage keeps none
- **D-142** 2026-10-20 · approved: a listing keeps each picture once (the shop's preview copies are dropped)
- **D-143** 2026-10-21 · founder: a piece's name loses only the shop's or brand's name
- **D-144** 2026-10-21 · founder: See all opens low to high; Clothing's finishing touches in a jewellery drawer
- **D-145** 2026-10-21 · founder: stay on Vercel's free plan; fewer page-cache writes
- **D-146** 2026-10-22 · founder: every listing gets a weight, then everything is published; one press each for Weights to check, Drafts and Names to tidy
- **D-147** 2026-10-22 · founder: new Vercel and Supabase accounts, used within their free limits; a production metrics plan; one tidy set of docs
- **D-148** 2026-10-22 · founder: 7-day delivery: a page of the quick-delivery shops' pieces, Home's new line, and the first Blinkit batch · its mixed-bag rule (one normal piece makes the whole bag normal) SUPERSEDED by D-154 · Home's line SUPERSEDED by D-161 · SUPERSEDED by D-187
- **D-149** 2026-10-23 · founder: the sourcing runner rests a shop that blocks it · its rests SUPERSEDED by D-158 (knowing a robot check stays)
- **D-150** 2026-10-23 · founder: the 7-day targets search all four quick shops (answers Q-43)
- **D-151** 2026-10-23 · founder: the runner never browses headless (the cause of D-149's Blinkit block)
- **D-152** 2026-10-23 · proposed: Zepto and Instamart are read from their own search answer and item-page data
- **D-153** 2026-10-23 · founder: the runner keeps each quick-commerce shop to the pace it took without trouble · SUPERSEDED by D-158
- **D-154** 2026-10-23 · founder (was Q-41): 7-day delivery is its own store; one bag, two shipments from $49.99; Shipping at $18.62 a billed kg · its store and its $49.99 line SUPERSEDED by D-187
- **D-155** 2026-10-24 · founder: a bottle's and a lunch box's real weights; heavy cookware priced on half its weight plus Heavy-item shipping
- **D-156** 2026-10-24 · founder: ergonomics: one free-delivery bar, instant categories, a state's types in a switch, the store tabs · the state page's rows SUPERSEDED by D-157
- **D-157** 2026-10-24 · founder: a state's inventory has See all's filters, not pills
- **D-158** 2026-10-24 · founder: the sourcing runner has no rests and no hourly limits; one run takes every target
- **D-159** 2026-10-24 · founder: every listing in its own category, never shown in another's
- **D-160** 2026-10-26 · proposed: search reads words as customers write them, and costs nothing to run
- **D-161** 2026-10-26 · founder: the homesick design: the wait becomes the proof; every promise rides on what the page already has · Supersedes D-079's and D-148's Home line · its tab dates, festival line, India time, Where's home, postmarks, diary lines, away tab title and joke copy SUPERSEDED by D-166 · its 7-day parts SUPERSEDED by D-187
- **D-162** 2026-10-26 · proposed: the Diwali home & gifts list, and every listing that can be bought whole from the quick shops is bought there (its 7-day tag)
- **D-163** 2026-10-27 · founder: every listing's photos made again on the founder's laptop GPU: clothing gets a house model's face and skin, food's main photo a tempting scene, home & gifts a room · its skin recolouring, scenes by default and kids waiting SUPERSEDED by D-164
- **D-164** 2026-10-30 · founder: faces change without one photo looking wrong; every other photo only a small change of its own · Changes D-163's clothing skin and food and home scenes · its faces (drawn, cut under the chin) SUPERSEDED by D-165
- **D-165** 2026-10-30 · founder: food and home's refresh is right for every product; clothing's faces are swapped, not drawn, and a cut keeps the neck · Changes D-164's faces
- **D-166** 2026-10-30 · founder: faster cards and endless scroll; the tabs say only "IWC" and "7-day store"; the homesick design told in pictures, not text · Changes D-161, D-136's Show more, D-154's tabs · its 7-day parts SUPERSEDED by D-187
- **D-167** 2026-10-30 · proposed: the Diwali outfits list
- **D-168** 2026-10-30 · founder: one pipeline for new listings: scraped, photos made again, then uploaded · Changes D-163's order for new listings
- **D-169** 2026-10-31 · founder: Home's mosaic shows only the founder's own photos, in the founder's order · Changes D-113's album for Home
- **D-170** 2026-10-31 · founder: Savana and NEWME as sourcing shops, 3,000+ listings · Savana held by Q-49 (honest origin, D-004) · its Savana hold, NEWME's India-only and next-day rules and its targets SUPERSEDED by D-171
- **D-171** 2026-10-31 · founder: all of Savana and NEWME, made in China included; "Imported" instead of "Made in India" for them; NEWME and Savana in 10 days; R2's last 2 GB and the page cache kept in check · Answers Q-49 · Changes D-004 for these two shops, D-170, D-068's 5-minute fallback · its Savana drafts waiting for care SUPERSEDED by D-172
- **D-172** 2026-10-31 · founder: Savana's care given from its fabric where certain, the rest left out; the founder's photos in the picture slots · Answers Q-50 · Changes D-171's Savana drafts · its 7-day, Home and Sign in photos SUPERSEDED by D-173
- **D-173** 2026-10-31 · founder: only Page not found and the empty bag keep the founder's photos · Changes D-172's photos
- **D-174** 2026-10-31 · founder: Home's flight becomes a row of Diwali windows, the plane flying inside one · Changes D-161's "no banners" for Home's band
- **D-175** 2026-10-31 · founder: a photo slot in each Diwali window; the arches' prices $11.45 and $0.39 · Changes D-174's prices
- **D-176** 2026-10-31 · founder: the Diwali windows get the founder's photos and a quiet button each
- **D-177** 2026-11-02 · founder: the Diwali night across the top, the three arches under it, no sliding · Changes D-174's layout
- **D-178** 2026-11-02 · founder: every listing's description written again on the laptop, fast and checked
- **D-179** 2026-11-03 · founder (was Q-52 – Q-59): the launch QA questions answered
- **D-180** 2026-11-03 · founder: Home's hero line points to the 7-day store; every live piece in stock at 10
- **D-181** 2026-11-03 · founder: the 7-day store inside every state's Food and Home & gifts; a state's own pieces first
- **D-182** 2026-11-04 · founder: Home's hero is the Diwali poster and the two doors; the first-load JS budget is 160 KB
- **D-183** 2026-11-04 · founder: Home's hero becomes the 7-day store's poster; no "$99" on the first screen; shorter windows on phones · Supersedes D-182's poster offer, its 7-day row and its "about" line (D-182's one-screen rule and 160 KB budget stay) · its 7-day parts SUPERSEDED by D-187
- **D-184** 2026-11-04 · founder: the hero keeps the poster's lettering and its Diwali date; no seal; the $49.99 under a smaller button · Changes D-183's kicker, headline font, seal and button · its 7-day parts SUPERSEDED by D-187
- **D-185** 2026-11-04 · founder: the hero in the poster's own fonts; the button is the free line · Changes D-184's fonts and button · its 7-day parts SUPERSEDED by D-187
- **D-186** 2026-11-04 · founder: the hero says the 7 days and the $49.99 line are for food · its 7-day parts SUPERSEDED by D-187
- **D-187** 2026-11-04 · founder: Simple store: one store, food 7 and the rest 12 – 16 business days, free shipping from $49.99; no 7-day store, vendors, cycles, payouts or house-models table · Supersedes D-005, D-008's cycle half, D-045, D-064, D-065, D-102 – D-104, D-148, D-154's store and line, and the 7-day parts of D-161, D-166, D-181, D-183 – D-186 · its §10 Y-10 SUPERSEDED by D-188
- **D-188** 2026-11-05 · founder: the hidden $1 payment page stays, to test Stripe after the simple store's release · Supersedes D-187's §10 Y-10
- **D-189** 2026-11-06 · founder: almost all of the website is static; fewer page-cache writes without changing what customers see · Changes D-171's hour and D-145's refreshes
- **D-190** 2026-11-06 · founder: mobile web first; Shop by category grows; Shipping follows every piece; a rail of groups; struck-through prices in wine on 55% of listings · Changes D-154's billed kg, D-187's tiles, D-136's Category filter
- **D-191** 2026-11-07 · founder: sub-categories with photos, coupons, coins, a weight on every food piece, retailer charges always paid, Popular by default · Changes D-190's rail, D-144's sort, D-111's retailer charges and the free line's reading (D-187); D-129's weight on every product finally reaches every food card · its "About" estimates on cards SUPERSEDED by D-202 (only a weight someone read shows) · its coupons SUPERSEDED by D-208, then back with D-222
- **D-192** 2026-11-07 · founder: the coupons in the bag, one bill that adds up, a card for each shipment · Changes D-191's coupon box and coins line · its coupons SUPERSEDED by D-208, then back with D-222
- **D-193** 2026-11-07 · founder: the 10% off on Home, on the Diwali night's words and under the navbar on every page; the album faster and never paused · Changes D-161's "no banners, pop-ups or tickers" and D-052's album stopping off screen · its 10% off SUPERSEDED by D-208, then back with D-222
- **D-194** 2026-11-07 · founder: every colour, pack and style shows its own photos · The plan is `docs/archive/plan-look-photos.md`.
- **D-195** 2026-11-08 · founder: Traditional wear, every state's clothing from one tile
- **D-196** 2026-11-10 · founder: Home's theme goes from Diwali to Homecoming, for Thanksgiving; the four ads stay · Closes Y-15; narrows Q-60 · its dress changed by D-219 (Christmas)
- **D-197** 2026-11-10 · founder: Canada, Australia and New Zealand see prices in their own dollars; nothing else changes · Answers part of Q-61; the rest of `archive/plan-international.md` waits · what is converted AMENDED by D-198 (caps, coupons and savings stay in $; the struck price from the shown price) · three countries widened to every country by D-208
- **D-198** 2026-11-11 · founder: abroad, every price converts but the caps, coupons and savings; the struck price keeps its rule · Amends D-197 · its caps, coupons and savings in $ SUPERSEDED by D-244
- **D-199** 2026-11-16 · founder: abroad, the visitor's flag shows which country's prices are on · AMENDED by D-208 (the flag for every country, changed from Profile)
- **D-200** 2026-11-16 · founder: 4,000 – 6,000 more food listings from the four fast shops
- **D-201** 2026-11-17 · founder: 10,000 more food listings, the fast shops and Amazon and Flipkart
- **D-202** 2026-11-20 · founder: food weights from where they are written; a corrected weight reprices at once; customers see only a weight someone read · Changes D-191's food weights ("About …" estimates) and D-131's "matching items never over an estimate" for food
- **D-203** 2026-11-23 · founder: Cook at home, recipes with a one-tap kit in Home's middle window · Changes D-196's windows (Get snacks from your neighbourhood leaves them once a recipe is live). The plan is `docs/archive/plan-recipes.md`. · its window, photo rule and publish rule SUPERSEDED by D-204
- **D-204** 2026-11-23 · founder: Home's windows give way to a recipe row; every recipe published, the cheapest listing by default; 100 more; dry swaps for fresh herbs and spices · Changes D-203 (its middle window, "no photo, no publish" and "every kit line needs a listing") and D-196's arch windows (the season's dusk stays) · its cheapest pick SUPERSEDED by D-216 (the cheapest of the relevant pieces)
- **D-205** 2026-11-24 · founder: Send home, a small gift to someone in India with every order · its fixed rate, $100 cap and three-stop track AMENDED by D-206 · The plan is `docs/archive/plan-send-home.md` (§2 holds every rule). The number before it is taken by the open recipes branch (PR #19). · its customer-paid gift SUPERSEDED by D-208 · Send home off since D-222
- **D-206** 2026-11-24 · founder (was Q-65, part of Q-66): Send home follows the day's exchange rate, is never more than the order, IWC keeps 3%; a bar instead of a promise; a UPI checker · Changes D-205 (its fixed rate, the $100 cap, the three-stop track) · its customer-paid gift and 3% SUPERSEDED by D-208
- **D-207** 2026-11-24 · founder: food comes in 7 – 12 delivery days, not 7 · Changes D-187's food days (7 – 7).
- **D-208** 2026-11-24 · founder: no money sent for customers; 5% of every bag saved, sent home by IWC or kept as Coins; coupons go; the flag always on Profile; IWC open in every country with ShipGlobal freight by country · Supersedes D-205's and D-206's customer-paid gift, D-191's and D-192's coupons, D-193's 10% off; changes D-199 and D-197/D-198; answers Q-61's courier and countries. The plan is `docs/archive/plan-world.md`. · confirmed by D-210 · its card words and Keep-by-default changed by D-211 · its 5% saving and "coupons go" SUPERSEDED by D-222
- **D-209** 2026-11-24 · founder (was Q-68, Q-69, Q-70, Q-72): the coupon ads become a Maa–Behen ad; the closed countries as proposed; the US's delivery days in every country; duties paid everywhere · its band and dusk words changed by D-212 · the navbar's ads' words changed by D-217 · its ads SUPERSEDED by D-222 (D-193's 10% again)
- **D-210** 2026-11-24 · founder: no % is taken off the gift; the gift replaces the discount and comes out of what IWC makes on the order · Confirms D-208's "IWC pays it"
- **D-211** 2026-11-25 · founder: the 5% card asks one question with two answers; it starts on Send it home; Keep it hides the names · Changes D-208's card words and its "Keep is the default" (plan-world §2 rules 2 and 6, §4) · the card off since D-222
- **D-212** 2026-11-26 · founder: Home's band says "Aapka Order, Gharwalo ka profit", no number or %; no product rows under it · Changes D-209's words on Home's band and the season's dusk flip, and D-187's Home order (its four rows go) · its band and dusk words SUPERSEDED by D-222 (D-193's 10% again; the rows stay gone)
- **D-213** 2026-11-27 · founder: what each listing's own shop page shows decides its stock, its pack's weight and its name · Changes D-180's "every live piece in stock at 10" (stock follows the shops again) and D-143's name rule for food titles cut at "|"
- **D-214** 2026-11-27 · founder: Publish all takes the cheapest listing or moves the line to the local shop; recipe categories on Home; 500 more snack recipes; a photo runner; the kit fixed · Changes D-204's Publish all (a line with no listing no longer just waits) and Home's Cook at home (D-204) · its cheapest pick changed by D-216 (the cheapest of the relevant pieces)
- **D-215** 2026-12-02 · founder (was Q-9): the accounts' story told right; today's stack is Vercel Pro, Cloudflare R2 (paid) and the domain on Cloudflare, Resend with Google Workspace, Supabase free; the new accounts are used efficiently · Answers Q-9 (domain and support email, D-046: done) · Confirms D-147's budgets, re-based in `docs/monitoring.md`
- **D-216** 2026-12-02 · founder: a search on the recipes shelf and recipes in the store's search; the cheapest of the relevant pieces, not the cheapest match; a minimal See all · Changes D-204's and D-214's cheapest pick
- **D-217** 2026-12-02 · founder: the navbar's ads get a line of their own each in place of Maa, Behen · Changes D-209's ad words · SUPERSEDED by D-222 (D-193's 10% words again)
- **D-218** 2026-12-02 · founder: two new sections of Home & gifts, Cookware & Kitchen and Spiritual (a box for each faith)
- **D-219** 2026-12-02 · founder (was Q-60): Home and the store dressed for Christmas; a new hero line; Diwali's lights back · Changes D-196's dress (the season stays Homecoming; its files keep their names) and closes Q-60 (the hero's line is the founder's pick; the arches it asked about left Home with D-204)
- **D-220** 2026-12-10 · founder: prices follow the rupee each time it reaches a new whole number; home & gifts priced by the sheet's markups; the sheet's 33 unclear pieces archived · Changes D-128's fixed ₹92 (the rate) and its home divisor for the listings the sheet prices; keeps D-190's struck-through 1.5×
- **D-221** 2026-12-12 · founder: food goes on the website only with a weight its page shows; the food sheet's weights and unclear pieces applied · Builds on D-129 (every option has a weight) and D-202 (customers see only a weight someone read)
- **D-222** 2026-12-13 · founder: Send home's 5% comes off the store; the coupons and the 10% off a first order come back as they were · Supersedes D-208's 5% saving and its "coupons go", D-209's and D-217's ad words, D-212's band and dusk words; brings back D-191's and D-192's coupons and D-193's 10% off; Send home (D-205, D-206, D-211) off, its code and data kept

## Recent (full text)

**D-229 · 2026-12-14 · founder: Blinkit's recipes read whole, every product under each ingredient; IWC's recipes to offer every listing of an ingredient for the customer to choose, in IWC's own style** · Changes D-204/D-216's one pick per line: the pick is now the first of several; which Blinkit products are imported: D-227

Founder, verbatim: "We are going to make a very new stable smart and efficient scraper. It will scrape reciepes from https://blinkit.com/recipe/ we have to mold our working like how they show all the listings of an item instead of picking one ourselves, so the user can choose accordingly, but we gotta design it in our own style and theme. I need every recipe scraped form this link with exact image name and details. also scrape these exact products with correct weights in each recipes."

What it means for the build:
- **The reader (built, `tools/blinkit-recipes`, `pnpm recipes:blinkit`):** Chrome in a window off-screen (D-151) opens Blinkit once and reads its own JSON from inside the page: the list (`/v1/usecases`, 1,084 dishes) and each recipe (`/v1/layout/usecase/<id>`), paced, backing off on refusals, carrying on where it stopped. Each recipe's name, photo file name and address, words, times, servings, steps, nutrition and tags; under each ingredient every product Blinkit offers, with its pack in grams, price, MRP, stock and other packs. Blinkit leaves out an ingredient its nearest store has none of, so a fill pass (`--fill`) takes those from Mumbai and Bengaluru, marked with the city. Local files only (`out/`); nothing reaches the store, the database or R2.
- **Not done by the reader:** Blinkit's photos are not downloaded or pushed. They are Blinkit's, the store would use them commercially without leave (D-214's reason for Google and Pinterest), and a photo traced back to Blinkit names the shop (non-negotiable 1). Their file names are kept for reference.
- **Every listing of an ingredient on IWC's recipe page (built, founder 2026-12-14: "meanwhile start building the recipe page that shows every listing"):** each kit line offers the relevant in-stock listings IWC already sells for it (D-216's ranking), up to 10 as Blinkit shows, IWC's pick first, as a sideways row of IWC's own small cards the customer taps to choose (`kit-choices.tsx`, migration `20261216080000_recipe_choices`). A choice's price or stock on the page can be up to a day old (a recipe page refreshes daily and when its own picks change, D-145); checkout prices on the server (D-038). Blinkit's products join only where IWC has few or none (D-227); Blinkit's dishes themselves wait on Q-76.

**D-228 · 2026-12-15 · founder: Google Analytics on the website** · Changes the privacy page's "no advertising or analytics trackers" (its new words wait on Q-77) · its "nothing recorded on the bag, checkout or sales" extended by D-223

Founder, verbatim: "I was integrating google analytics in my website, after integrating insta, tiktok, x and facebook then after connecting website it gave this code", with Google's snippet (`GTM-P2KNV8Q9`), the web stream's name, address and ID, and the measurement ID.

What it means for the build (`apps/web/features/shell/analytics.tsx`, `apps/web/lib/analytics.ts`):
- **On only where `NEXT_PUBLIC_GA_ID` is set** (production). Without it: no script, no Google in the Content-Security-Policy, the old privacy words. The app has no analytics and keeps the old words.
- **Not Google's snippet as pasted:** the same tag (the GTM and G- addresses serve one file, about 558 KB before compression) is loaded after the page, when the browser is idle.
- **Nothing recorded on** sign-in, account, bag, checkout and order pages, where people type emails, phones, addresses and UPI IDs; never loaded in the admin, whose policy does not open to Google.
- **Pages are counted by the store, once each.** Google's own listener sends the previous address as the referrer, which after an order or Stripe's return is a private one (seen in a browser test, 2026-12-15); its count is dropped.
- **No ads:** consent for ads storage, user data and personalisation is denied.

*Interpretation (proposed, confirm when convenient):* no tag on European time zones (the law there asks first, and the store has no consent question) or for a browser sending Global Privacy Control; the private pages are Claude's list, so Google shows visits and pages but not the bag, checkout or sales.
**D-223 · 2026-12-16 · founder: every platform's visitor counted and everything tracked, without the shopper feeling it; pages for search engines and AI assistants; Vercel's metrics too** · Extends D-228 (its "nothing recorded on the bag, checkout or sales"); changes D-189's crawler list and D-161's "no blog" (guides, linked from the footer only) · its crawler list and "in the US" titles SUPERSEDED by D-224

Founder, verbatim: "I literally want every platform's visitor that we can count, our metrics system should be crazy. everything should be tracked. These things shouldn't affect the user's experience, write however much you want in hidden pages for seo or aeo or geo or whatever. I have logged in google workspace, analytics, search console, merchant setup 4 out of 5 tasks, data studio. do whatever is needed from our codebase, also is vercel metrics safe? if yes then add that too."

What it means for the build:
- **One way to say something happened:** pages call `track()` (`features/shell/track.ts`); only the engine (`features/shell/analytics-run.tsx`, fetched after the page is interactive) knows Google and Vercel. Counted: every page, what was tapped, filters, searches with their results, pieces seen, saved, put in and taken out of the bag (one listener on the bag's store, so a card's +, a recipe's kit and the product page alike), the bag, each checkout step, payment problems (Stripe's code only), sign-ups and sign-ins, where the 5% goes, reviews, page speed and script errors.
- **The private pages and sales:** Google's tag still never runs on sign-in, account, bag, checkout and order pages. There our own server tells Google the step and the pieces (`/api/measure`), and a paid order from the order itself (`features/checkout/tell-purchase.ts`: number, pieces, shipping, tax). No name, email, phone, address, UPI ID or payment detail; order numbers leave only as a sale's transaction number. Needs `GA_API_SECRET`.
- **Every platform:** a visit's platform is read from the link, the site before, or the app's own browser (Instagram, TikTok, Facebook, X and the rest often name no page, which Google would call "direct"). **Short addresses for bios and posts:** `/ig`, `/tt`, `/fb`, `/x`, `/yt`, `/wa`, `/pin`, each also with a page after it (`/ig/food`).
- **Vercel's metrics: safe, added** (`NEXT_PUBLIC_VERCEL_ANALYTICS`): no cookies, visitors kept a day as a hash (Vercel's docs, 2026-08-25), so Europe and Global Privacy Control browsers are in this count. $0.03 per 1,000 events from the plan's credit; Speed Insights' free tier only (Plus is $10 a month: not bought, its detail goes to Google Analytics free).
- **The founders' own visits:** any page with `?metrics=off` stops counting that browser for good, `?metrics=on` counts it again.
- **Search and AI:** 13 guides (`/guides`, `features/guides/`), titles and lines for every type, category and state, `llms.txt`, structured data for the store, the FAQ and the guides, one true price per product (no AggregateOffer), real reviews' stars, the return window. Each category's own address is open to search engines (28 pages; no other filter). AI training crawlers may read who IWC is, never the listings.
- **"Hidden pages" are quiet, not hidden:** Google removes sites that show crawlers what people cannot see, and pages made in bulk only to rank (its spam policies). So every word is on a page a person can open, reached from the footer, the sitemap and `llms.txt`.
- **Merchant Center:** `/feeds/google.tsv`, every listing with a photo and a price, read by Google once a day. Left out: heavy cookware (its second charge, D-155). No brand or barcode (D-061): Google will show a warning and may show such pieces less.
- **Cost:** about 0.2 KB of script on a page's first load; no new table. The feed reads up to about 20 MB from Supabase a day at 18,000 listings (1.1 KB a listing on the demo data; not measured on production); 28 category pages join the daily page cache; `/api/measure` is a function call a few times per shopper who reaches the bag.

*Interpretation (proposed, confirm when convenient):* "everything" stops at what a person types and who they are; Europe stays off Google (no consent question, which would touch the shopper's experience) and is counted by Vercel; no advertising pixels (Meta, TikTok), which the privacy page says we do not use; the app is not measured yet. The guides and every title are Claude's drafts (Q-78).

**D-224 · 2026-12-16 · founder (was Q-79): every page open to every crawler; the delivery line names the shopper's own country; the flight lands on the shopper's country; the hero's doors are pictures** · Changes D-189's and D-223's crawler lists, D-160's `/search` in robots.txt, D-187's four text doors and the flight's US map (2026-10-30)

Founder, verbatim: "Hover over the things you did again and see how they could've done smartly and productively, what mistakes you made, we should be giving access to everything on our website to crawlers for maximum discoverability. The AI line should say the country from where the user is asking because we deliver all over. after this generate the map for each country(the airplane flying one.) and change accordingly on the home page as country is changed. also on hero page instead of simple text change it to images clothing, food, home decor and order from your state."

What it means for the build:
- **Crawlers (`app/robots.ts`):** every store page, filtered lists and search included, for search engines, assistants, AI training and SEO tools alike. Closed: the account, bag, checkout, orders and the data calls pages do not draw from. Twelve bulk crawlers are asked to wait 5 s between pages. Filtered lists have their own titles ("Sarees from Kerala"), and each live state's three lists are in the sitemap; search results stay `noindex, follow`.
- **Where we deliver:** "in the US only" was wrong since D-208 and is gone from the FAQ, Shipping & returns, Terms, How it works, the guides and the search titles. A sentence about delivery names the country the store is set to (`features/shell/your-country.tsx`; `{ here }` in `packages/shared/src/info`); the cached page says "your country". `llms.txt`, one file for everyone, lists every open country and tells the assistant to answer for the one its person is in, with `?market=` links.
- **The flight:** 233 small maps (`public/maps/<code>.svg`, `scripts/build-country-maps.mjs`, Natural Earth, public domain; the US from us-atlas as before), the country's outline with its states. Changing the country changes the map. India's north is drawn as on the store's own map.
- **The hero:** four pictures with their words on them: Clothing, Food, Home decor, Order from your state (a coloured map of India). The menu and the pages keep the name Home & gifts.
- **Cost:** one map (2 KB) per visitor who scrolls that far, and 7 KB off Home's HTML; 38 KB of hero pictures. The open lists can add up to about 2,200 pages to the daily page cache, and more crawlers mean more product pages rebuilt: `monitoring.md` §1 says what to watch.

*Interpretation (proposed, confirm when convenient):* "everything" stops at a person's own pages and the admin, which robots.txt never names (D-006). Crimea is drawn in Ukraine, one Cyprus and one Somalia. Returns abroad: D-225.

**D-225 · 2026-12-16 · founder (was Q-80): returns are collected from every country** · Confirms D-071's windows and D-076's pickup for every country D-208 opened

Founder, verbatim, asked "Do you collect returns from every country?": "yes return from everywhere"

What it means for the build:
- The same windows, the same part kept and the same pickup from the door in all 233 countries. Nothing in `request_return()` or the order page ever looked at the country, so only the words change: the FAQ and Shipping & returns add "in every country we deliver to".
- Google's return data names 44 countries in place of the US alone (it takes at most 50): `RETURN_COUNTRIES` in `apps/web/lib/json-ld.ts`.

*Interpretation (proposed, confirm when convenient):* the pickup abroad costs the customer what it costs in the US, the part kept by days since delivery, though a courier back from most countries costs IWC more.

**D-226 · 2026-12-16 · founder: the new logo, an "i" and a "w" that make a shopping trolley** · Supersedes D-077's India outline on the logo text

Founder, verbatim: "update the logo as well, (I've put in public one for dark one for light mode)"

What it means for the build:
- **One shape, two colours**, traced from the two files as curves (1.5 KB in place of two 700 KB pictures; 0.7% of pixels differ, all on the edge): wine `#57141b` on light, cream `#f5efe7` on dark. The store has no dark mode (D-050), so "dark" is where the header lies on Home's photo, and the footer; the browser tab's icon follows the browser's own light or dark mode.
- **Where:** the header and checkout (`features/shell/logo.tsx`), the footer, the tab and phone icons (`app/icon.svg`, `app/favicon.ico`, `app/apple-icon.png`), the emails (`public/email/logo.png`) and search engines (`public/images/logo.png`).
- The gold outline of India stays on the free-delivery pill, the flight and the maps.

*Interpretation (proposed, confirm when convenient):* the name "Indian Wholesale Club" stays beside the trolley in Georgia, since a new mark alone does not say whose store it is. The app has no icon of its own yet: it waits for its next build.

**D-227 · 2026-12-16 · founder (was Q-76 a): Blinkit's products are imported only for the ingredients IWC has few or no options for** · Completes D-229's every listing to choose from

Asked: "Importing all of Blinkit's would add thousands of listings to a database already over its size budget, so I suggest importing only for ingredients where we have few or no options. Should I import Blinkit products only for those ingredients?" Founder, verbatim: "Yes, only those"

What it means for the build:
- A recipe ingredient with enough options on IWC gets nothing more. One with few or none gets Blinkit's own products for it, through the sourcing runner's usual targets (`tools/sourcing-runner/targets/`), prices and checks (D-128, D-213), never a straight copy of the scraped rows. The founder adds the targets and runs the runner.
- **The short list** (`tools/sourcing-runner/targets/recipe-short.csv`): 47 of the 177 pantry items, counted on 2026-12-16 from the live site's sitemap (15,551 products) by the recipe page's own word rule; 30 of them had no listing at all (desiccated coconut, corn flour, baking soda …). At most 5 listings each, so at most 235; the other 130 items get none. The rows are `recipe-pantry.csv`'s own.
- **Lines come back** (migration `20261216090000_recipes_lines_come_back`): an ingredient moved to the local shop had no way back into the kit; Admin → Recipes → Pick again now brings it back once the store sells it. "cornflour" never matched "Corn Flour" (80 drafted recipes) and is now "corn flour".
- Q-76 keeps its other parts: Blinkit's dishes themselves, fresh items, dishes IWC already has.

*Interpretation (proposed, confirm before the import runs):* "few" is under 3 listings to choose from in the store; fresh, chilled and frozen items are left out until Q-76 answers them, as they don't survive a 7 – 12 day trip.

**D-230 · 2026-12-16 · founder: the hero's doors in the founder's own photos; a smaller trolley beside the name** · Changes D-224's four pictures and D-226's size

Founder, verbatim: "the logo looks too big in comparison to the text besides it, balance it, it should be smaller. Also I've updated the door photos that you're supposed to put on hero section in public/images, also the colorful indian map doesn't look good, so replace it with door-state, crop it accordingly as it has a lot of whitespace"

What it means for the build:
- **The trolley** is 1.2 times the name's type size, from 1.75: 26 px beside 22 px type on wide screens, 18 px beside 15 px on a 375 px phone. Checkout and the emails' logo follow.
- **The doors:** Clothing, Food, Home decor and the state map are cut from the founder's files to 4:5 at 320 × 400 (`public/images/door-*`). The map is cut to India alone, without the list and the cloth beside it, its thin lines thickened so they show at door size. The files as given stay on the founder's machine in `_local/door-originals/`.
- **Cost:** 51 KB of hero pictures, from 38 KB; no page-cache writes, database size or R2 storage.

**D-231 · 2026-12-17 · founder: Merchant Center's three errors: only countries IWC wants, prices in the right currency, photos Google can read; within the hosting budget** · Changes D-223's Merchant file

Founder, verbatim: "In merchants.google.com, these are the issues I am facing, as solutions I will just remove all the problamatic countries where I don't even want to sell like pakistan afghanistan, korea, etc etc, for unsupported currency we can just put the exhange rate convertor of everything which updates daily, I don;t know how to solve broken image issue. Also while fixing all this keep budget of hosting in mind"

What it means for the build:
- **Currency: no converter of ours.** Google converts US dollars itself, at its own daily rates, in every country it lists except South Korea (its help pages, read 2026-12-17), so one country it can't convert for flags every product. Leaving South Korea out should clear the error.
- **Countries:** the file carries the US price. On 200 listings the store's own price differed from it in all 14 other countries checked (median: Singapore -50%, UK and UAE -34%, Canada, Australia, Germany and Japan -17%, Saudi Arabia, South Africa, Mexico and Brazil +34%, New Zealand +50%, Kenya +67%), because each carries its own freight (D-208). Google asks for the price on the page to be the file's, so a converted US price would be a wrong price.
- **Photos:** a stored photo's JPEG address ends in `.jpg` (it ended in `.avif`, which Google does not take; old addresses still work). The route reads the photo signed from the bucket, then through the public address. A refusal is a 503 "come back in 2 minutes" and kept by nobody: before, it was a "not found" that the CDN was told to keep for a year.
- **Why Google failed is not proven:** 200 of the photos opened from India and 10 from the US on 2026-12-17. The likeliest cause is Cloudflare's r2.dev address refusing thousands of photos at once; from now on a refusal is in Vercel's logs (`photo.read_failed`).
- **Cost:** no new storage, database reads or page-cache writes. The new addresses mean each photo is converted once more per CDN region: about 15,600 conversions and 1.8 GB for Google's next reading (`monitoring.md` §1).

*Interpretation (proposed, confirm when convenient):* Merchant Center set to the United States only, until another country has a file with its own prices. (Done by the founder on 2026-12-17, D-232.)

**D-232 · 2026-12-17 · founder: Merchant Center for the US only; the store closes Afghanistan, South Korea and the countries at war or under sanctions** · Changes D-209's open countries; follows D-231

Founder, verbatim: "I went in data sources and turned the file to USA only, from backend you will have to turn off problamatic countries. do whatever is needed so these errors go away". Asked which (Pakistan was already closed; Afghanistan and South Korea open, and 16 countries at war or under US sanctions), the founder chose "War or sanctions too", after naming "pakistan afghanistan, korea" in D-231.

What it means for the build:
- **Closed (migration `20261218090000`):** Afghanistan, South Korea, Iraq, Lebanon, Libya, Mali, Myanmar, Nicaragua, Somalia, South Sudan, Sudan, Venezuela, Yemen, Zimbabwe, the Central African Republic, DR Congo, Haiti and the Palestinian Territory. Like D-209's closed countries: gone from the store's list, no prices, refused at checkout, a visitor there sees the US store. Their freight stays, so Admin → Countries can open one again. 215 countries stay open.
- **Merchant Center is not changed by this:** Google reads the file's country from its own data source setting, which the founder set to the United States. The three errors clear after Google reads the file again (24 – 72 hours) and, for the photos, after D-231 is deployed.
- **Structured data:** South Korea leaves the returns countries of the product pages.

*Interpretation (proposed, confirm when convenient):* "korea" read as South Korea (North Korea was closed by D-209); "War or sanctions too" read as in addition to the two named, as the question put it.

**D-233 · 2026-12-23 · founder: the store finds its own mistakes: one judge for every listing at every door, a night check, no page that says it is unfinished, each promise written once, a nightly look at the live store** · Builds on D-129, D-213, D-221; uses D-071's and D-201's rules; changes D-208's leftover words

Founder, verbatim (with a QA report of 41 findings another agent made of the live store): "An agent made this report about the website we made. How are we so full of errors, I thought our design was very resilient and efficient. Now very smartly implement a full fledged repair design, which will stop all the leaks. Don't blindly follow the fixes, do everything on your own, from the report you can only take help to know better about stuff, Which will fix everything and this time actually makes a resilient system."

Why the errors got through: the design guarded money, stock and access, each with a rule that fails, and nothing guarded what a listing or a page **says**. A shop's words were trusted once, at import, and never read again; a rule made later (D-201, D-213, D-221) looked at new listings, not at those already live; an empty setting made a page say less without telling anyone; one promise was typed in several places and changed in some.

What it means for the build:
- **One judge (`_listing_problems`), three doors.** Codes: `nutrient` (a pack weight that is the name's "10g protein"), `weight` (the name or pack words and the weight disagree), `per_kilo` (a shop price a kilo far from its shelf's own middle), `price`, `shop_name`, `meat` (D-201), `not_food`, `duplicate`. Publishing refuses; a later change that breaks a live listing **holds** it (paused, `held_for`), and it goes back by itself once right; a pass each night reads every live listing again, so a new rule reaches old listings. Admin → Products → **Check before live** says why and approves what is right as it is (never a shop's name). `duplicate` only refuses a new listing: it never takes a live one down.
- **A brake:** a night that would hold over 4% of the store stops, holds no more and says so on Today: that many means the rule is wrong, not the listings.
- **Food weights** read from a name skip nutrient claims, in one function the page, the gate and the importer share. A name loses an empty tail ("Weight:", "|", "by Flipkart Grocery"); one word list runs against both the TypeScript and the SQL.
- **No page says it is unfinished.** Contact and About always help; what they lack (Settings → Customers see this) is on Today for the admins, not on the page. Terms names the saving only while one is on. The return windows were empty and Shipping & returns silently left them out (returns became replacements a day later, D-235).
- **Each promise once** (`packages/shared/src/domain/claims.ts`: the offer, the delivery area), and a test that finds a second copy.
- **The live audit** (`.github/workflows/live-audit.yml`, every night): the pages, their promises, the headers, the whole catalogue through the product feed, the old addresses. A failed run is an email.
- **Also:** every page its own search description and a shared picture; the project's own vercel.app names move to the domain without being listed; the opener header; a limit on `/api/zip`; a sold-out piece says so on its button and comes last in a list; a kept bag is priced again when opened.
- **Tried on the live catalogue first** (15,574 listings, 2026-12-22, a rolled-back local copy without the shops' prices for all of it): 76 would leave the store (27 meat, 14 price a kilo, 13 price, 10 shop names, 7 weights, 3 nutrient, 3 not food; some for two reasons), 159 names lose a tail.
- **Not taken from the report:** comparing the name's weight with every option (675 options, nearly all right), a price-a-gram band tight enough to hold salt, hing and saffron, and a build that stops for missing words.
- **Cost:** two short columns and a flag on `products` and two one-page tables; a night of about 20 one-second steps; no page rebuilt except those of a listing that is held or returns (its page, its lists, its recipes); 16 reads of the site a night, nearly all from the CDN.

*Interpretation (proposed, confirm when convenient):* the lines over which a listing waits for a person: food over $150, the rest over $400 (`quality_settings`; not a listing finance has checked, D-236: one 10 kg option of 103 foods on its sheet passes the line; prices themselves are not touched, so thirteen 10 – 26 kg sacks and one coffee wait for an approval); meat held because D-201 leaves it out.

**D-234 · 2026-12-24 · founder (was Q-81): the story is brothers and sisters; customers are told the support email and "New Jersey, USA" and nothing more; sign-in must work, and every customer's path is walked** · Completes D-233; changes D-091's emailed link and Supabase's emails, D-140's saves

Founder, verbatim: "generate a story around how I started helping my brothers and sisters and now we are helping all our brothers and sisters get stuff without getting ripped off by customs and extra fees. No need to disclose any information about the founder except the support maill and new jersey usa." and "Have you caught that there is issue in signin and getting otp on email. if not then why didn't you, and if you didn't catch this then there are more like this, so find each one as a customer." (The legal name, street address and phone given in the same message are left out here: this repository is public.)

Why it was missed: every browser test signed in with an account made behind the scenes, local Supabase never asked for a confirmed email while production does, and what the hosted project sends (its mail server, templates, code length, redirect list) lives only in its dashboard, which no test can see. D-233's repair read pages; it did not act.

What it means for the build:
- **One emailed code for signing in, finishing a new account and a forgotten password** (`POST /api/auth/code`). Supabase makes and checks the code; **our own server sends it**, by the same sender as the order emails. No link to open, so a phone's mail app, another browser or a mail scanner no longer breaks it. The page asks for as many digits as the code has (six fixed boxes could never take a longer one). Says so when the email did not go; an address that has an account, or has none, is told what to do next; no connection is not "wrong password".
- **A guest's order joins the account its email opens later**, once the address is confirmed. **Saved pieces** show on the Saved page before signing in and are kept after it (they looked lost, and new ones stayed on the device).
- **Found walking the store as a customer, and fixed:** a mistyped ZIP in the address book ended on the error page; "Your details" never said it saved; a wrong order number emptied both boxes; a phone photo in a review (over 4.5 MB) left the button waiting for ever; cancelling with no connection did the same; an iPhone zoomed in on every box; the bag's flying photo asked for a file that does not exist; "1 pieces".
- **Kept as a test:** `apps/web/e2e/account.spec.ts` signs up, reads the real email from the local mailbox and types its code.
- **About** tells the story with no one named; Settings → Customers see this has the support email and room for the founder's own words. No page, email or data for search engines names a person, street or phone.
- **Cost:** a few emails and function calls per sign-in; one index on guest orders; no page-cache writes.

**D-235 · 2026-12-24 · founder: no returns on the website; a replacement, with an overseas handling fee** · Supersedes D-071 (its refunds and windows), D-076 and D-225; keeps D-072's cancel and D-030's refund of a piece that never came

Founder, verbatim: "for return put nothing on website, put replacement on website that too with a exchanging stuff overseas handling fees."

What it means for the build:
- No page, email, guide, order page or search data offers a return; `/shipping-returns` moved to `/shipping`, Shipping & replacements (a test keeps the word out of the info pages).
- A delivered piece can be asked to be replaced on the order page: damaged, not what they ordered, or another size or colour (not food), with the customer's own words. They get an email; Admin → Replacements answers, and marks it sent. A return asked for before is still finished as promised.
- **Who pays (founder, 2026-12-24, verbatim: "damaged or wrong does not pay."):** a damaged or wrong piece is replaced free, and the page says so. Another size or colour has the fee (Settings → After the sale). While it is empty the store says there is one, that we email it first, and that nothing is charged before the customer says yes: nothing is charged by the site.
- **Refunds after delivery are not mentioned on the page** (founder, the same day, verbatim: "Dont say anything on the page, I'll handle it manually in the documents.").
- **Cost:** two settings, two short columns.

*Interpretation (proposed, confirm when convenient):* no last day to ask (Settings can set one).

**D-236 · 2026-12-24 · founder: only the products finance checked by hand are on the website** · Adds to D-233's judge; follows D-220 and D-221's sheets

Founder, verbatim, with three sheets (`home_decor_new.xlsx`, `IWC-finance-clothing-12-06-2026 - Final.xlsx`, `Food Pricing.xlsx`): "Only these products should be on the website. Because these were hand checked by the finance guy."

What it means for the build:
- Against the live feed of 2026-12-24 (15,574 listings): every clothing and home listing is on the sheets; **464 food listings are not** and leave the store, to Products → Check before live (`_local/claude-outputs/not-on-finance-sheets-2026-12-24.csv` lists them).
- **It stays true:** from then on nothing goes live that finance has not checked (`product_checks`), whether published, imported or sourced; approving it in Check before live is the check.
- The names are matched as prints (a sheet has no ids), so no price or margin is in this public repository.
- The sheets' prices: D-237.
- **Rehearsed** on a local copy with all 15,574 listings: the five new migrations take 15 seconds together. (The first version ran over five minutes: it would have stopped the deploy.)

**D-237 · 2026-12-24 · founder (was Q-83): the store sells at finance's prices** · Extends D-220's markups to clothing and to the new home sheet; clothing's 0.60 divisor (D-128) stays only for listings finance has not priced

Founder, verbatim, asked whether the store should use the sheets' prices: "Yes the given sheets prices should be used."

What it means for the build:
- **Home & gifts and clothing:** each row's "Final pricing" is cost × (1 + its markup), so the markup goes on the listing (`products.markup_pct`) and the price keeps following the shop's price and the rupee. `pnpm finance:prices` (it was `home:markups`) reads the sheets, writes a report first, and changes nothing without `--apply`; the founder runs it on production. It replaces a price set by hand; a row without a final price (33 home, 3 clothing, "Unclear") keeps today's.
- **Clothing changes most:** 997 rows cheaper and 1,326 dearer, 11% dearer in the middle.
- **Rehearsed** on a local copy of all 6,527 rows: 6,489 of the 6,491 with a final price come out at the sheet's to the cent, in 13 seconds; the two others are one listing twice with two markups (clothing rows 1353 and 1354), left as they are.
- **Food:** D-238.
- Shop prices and margins stay out of this public repository: the sheets' rows are in `_local/claude-outputs/` only.
- **Cost:** the store's pages are rebuilt once.

**D-238 · 2026-12-24 · founder (was Q-83): food at the margins written in finance's sheet** · Changes D-128's food divisor for the listings finance checked; follows D-237

Founder, verbatim, asked whether food should use the sheet's 25% and 30% margins: "Yes as written in sheets."

What it means for the build:
- A listing may carry a margin on its selling price (`products.price_margin_pct`; a markup, D-220, wins over it); `pnpm finance:prices` sets it for food with the other two types, by each food's kind on the sheet's **List** tab: 25% or 30%, and 20% (today's price) for the rest. The freight difference abroad takes the same margin.
- **The List tab is the rule, not the margin cells beside each food:** the Masala tab's formula looks up the row above its own (its teas show their neighbour's margin), and the Tea tab's typed margins have come loose from their rows. By the List tab black and green tea are 30%, herbal tea 20%. Black pepper, rajma and ajwain are on no tab and stay at 20%.
- **Rehearsed:** all 14,113 food options with a weight and a price come out at the rule to the cent, beside the 6,489 of D-237.
- **What finance's check missed:** about 55 of its foods have a price a kilo no food has (113 g of mustard weighed as 1 g, a 200 g pickle at ₹6,200, a pack of 9 at the price of one). The night check holds them (D-233), so they wait in Check before live for the right weight or price.
- **Cost:** one empty column.

**D-239 · 2026-12-24 · founder: no written reviews; stars, asked once of a customer who received the piece** · Supersedes D-056's and D-090's reviews, D-052's check of them and D-051's section; answers Q-84

Founder, verbatim: "No, I was thinking of removing the writing reviews and only provide one when the customer has bought and received a product once then ask. even then only take stars not in written." (The "No" answers whether the delivery email should ask.) The day before they had asked whether the shops' own ratings may be shown; Claude advised no (Q-84), and only IWC's customers' stars show.

What it means for the build:
- "Write a review" is gone from the product page, the app and the site's addresses. A **delivered order's own page** asks "How was it?" and takes one to five stars for each piece, once a customer, with an account or as a guest (`POST /api/orders/rate`, `rate_piece()`). No email asks.
- No words, names or photos, so nothing waits for an admin (Admin → Reviews is gone) and **every rating counts, low ones too**: hiding some would mislead (FTC).
- The product page shows **Ratings**, the average and the count of each star "from customers who received it", and nothing until there is one. Search engines get the same numbers.
- Reviews written before stay in the table, unseen; their stars count only when their writer had received the piece.
- **Cost:** one short column and its index; a rating rebuilds the piece's own page once.

**D-240 · 2026-12-24 · founder: state by state, Gujarat first** · Extends D-187 (one hub) with one store a state, D-118 (the runner) with a city's whole shelf, D-019 (words shown only once approved) to the campaign

Founder, verbatim, from their plan "State by state: Gujarat first": "Gujarat opens on 26 January 2027 at 9:00 am New Jersey time (7:30 pm in India, Republic Day). Until then the store shows only the global feed; every state's own pieces and recipes are archived until their turn." · "IWC's own dark store in Ahmedabad receives, packs and ships each order through ShipGlobal straight to the customer's door" · "'Sold out' unless it is in the global feed" · "One to three states a week after Gujarat". And: "implemented, without disturbing the current flow of website."

What it means for the build:
- **Nothing changes until a button is pressed.** "Closed" is its own mark (`regions.closed_at`), apart from `is_live`, which was off for most states whose pieces sell all the same. Deploying the four migrations and the website leaves every page and every order as they were.
- **Close and Open (Admin → States):** closing archives a state's own listings and recipes in batches and remembers each (`state_closures`); opening brings back exactly those, at the age they had, twins included. A piece the gates refuse by then (D-129, D-221, D-233) stays away with the reason and stops nothing else. The store refreshes once, at the end.
- **One rule at every door:** nothing of a closed state goes on sale, whoever publishes it: it is judged, then waits for the opening. So Gujarat's new shelf is published while Gujarat is closed, and 26 January is one press.
- **Sold out, not gone:** a closed piece's address says Sold out with the state's sign-up, `noindex`; the sitemap and the Merchant file list only what is on sale. A closed state's page keeps its greeting, story and album, asks for the sign-up and shows the pieces from all of India.
- **A state's own store:** a listing says where its order goes (`products.ships_from`; none = the hub). An order from two places becomes a shipment each, with the same dates and the same Shipping, split by weight. The store's people work at `/admin/desk`: their own pieces, the address until it ships, never a price, a margin or an email. No customer surface names a store or a city (D-003).
- **Honest origin (D-004):** the state is on a listing only by the food's own name or a brand the founder approved; the rest of the shelf has no state.
- **The campaign** (Home's picture, the navbar kite, the map, the share picture, the email) shows only once an admin approves its words, and follows the state, not the clock.
- **Sign-ups:** an email and a state, for one email; deleted two months after it.
- **The runner:** `pnpm sourcing shelf` reads a city's Blinkit whole into a sorted CSV; `shelf-import` makes the reviewed rows drafts of that store; `verify --state` keeps them true. Every state uses the same commands.
- **Tried:** 6,000 made-up listings closed in 30 batches (0.3 s the slowest) and opened in 60 (0.4 s); 305 Blinkit shelves found at Ahmedabad's middle and two read whole.
- **Cost:** a whole-store refresh per closing or opening; about 100 bytes a waiting listing; one small cached read more (`store_launch`); the shelf's photos about 0.5 MB a listing in R2.

Fresh, chilled and frozen food is skipped too (D-241). Where the everyday shelf shows, and who is emailed: D-241.

**D-241 · 2026-12-24 · founder (was Q-85, Q-86, Q-87, Q-88): a state's opening: the address in its email, some everyday pieces in the whole store, every past customer emailed, fresh and frozen food left out** · Follows D-240; narrows Q-89

Founder, verbatim, answering D-240's questions in order: "1. [a postal address in New Jersey, given in full; kept out of this public repository]" · "2. some of them" · "3. no send everyone" · "4. yes" · "5. 0"

What it means for the build:
- **The address (Q-85)** goes under the opening's email from Admin → Settings → Business details → Emails, typed there by the founder. It is never written in the code or the docs: the repository is public, and D-234 makes only "New Jersey, USA" public on the site.
- **Some of the everyday shelf in the whole store (Q-86):** each everyday piece is either on its state's page only (`products.state_page_only`) or everywhere. In the shelf's CSV the founder types `everywhere` for the ones for the whole store; a listing's own page in Admin switches it later. Search finds both; no page says where a piece ships from.
- **Everyone is emailed (Q-87):** on an open state's page in Admin, "Email all past customers too", once a state, with a box that says how many. Every such email has a one-press way out; whoever uses it is never added again (`email_optouts`). The email never says a past customer asked for it. The privacy page says we do this.
- **Fresh, chilled and frozen food stays out (Q-88)**, as built.
- **"0" (Q-89):** first read as a declared value of 0, which was not built; it meant that customs adds nothing to a price: D-242.
- **Cost:** one yes/no column; one lookup by key a piece in the store's lists (all pages inside their budgets); one small table.

*Interpretation (proposed, confirm when convenient):* an everyday piece the founder does not mark shows only on the state's page, as D-240's plan put it ("the rest joins Gujarat's page"). A past customer is anyone with a paid order, refunded ones too; an account that never ordered is not one. Past customers in the EU and UK gave no consent, which the law there asks for first: a lawyer should look before the button is pressed for them.

**D-242 · 2026-12-24 · founder (was Q-46, Q-89): the freight pays the duty, and new foods sell at 20%** · Confirms D-161's and D-209's "Duties paid", D-128's food margin; corrects D-241's reading of "0"

Founder, verbatim, asked whether the courier's ₹2 a gram includes US duty, how new foods from Ahmedabad are priced, and whether the store's desk should show a customs value: "customs is cleared already and duty is in rs 2 per gram and yes 20%"

What it means for the build:
- "Duties paid. Nothing to pay at your door." stays on every page: the duty is inside the ₹2 a gram every price carries. `DUTIES_PAID` (`packages/shared/src/domain/homesick.ts`) stays the one switch, should that change.
- The state store's desk shows no customs value: the courier clears customs.
- A new food is priced as finance's sheet does, at 20% on the selling price: (shop price ÷ 0.90 + grams × ₹2) ÷ 0.80, then the price rate. It is what the rule already gave (`supabase/tests/state_launch.test.sql` holds it for a store's shelf). A food finance puts under 25% or 30% follows D-238 once `pnpm finance:prices` has set it.

*Interpretation (proposed, confirm when convenient):* "yes" is read as yes to 20%, not to a value on the desk, since customs is cleared already. Should the courier's form ask the store's people what a parcel is worth, the true figure is what the customer paid (invoice A, from the order page), never 0.

**D-243 · 2026-12-26 · founder: Singapore sees prices in Singapore dollars** · Extends D-197 and D-198 to a fourth country

Founder, verbatim: "Turn on this feature for Singapore, If a user selects singapore then they wouldn't see dollars, they Will see the singaporian currency."

What it means for the build:
- A visitor who picks Singapore (or whose IP or device clock says so) sees every price as S$: Singapore's own price (its freight, D-208) × the rate in Settings → Prices abroad, to the cent.
- **The rate:** `pricing_settings.fx_usd_sgd`, seeded at 1.2991 (the European Central Bank's reference rate of 2026-12-24), changed in Settings.
- **As in Canada, Australia and New Zealand:** the caps, coupons and savings stayed in "$" (D-198) and the app in US dollars (D-197) until D-244, the same day.
- **An empty rate** now shows "US$" in all four countries, not a bare "$", which would read as the local dollar.
- **Cost:** one number on one row; no new read, page-cache write or function call.

*Interpretation (proposed, confirm when convenient):* "they wouldn't see dollars" is read as the feature the other three countries have. "S$" is the usual way to write it.

**D-244 · 2026-12-26 · founder (was Q-71): one currency for each shopper, and a small line that the card is charged in US dollars** · Supersedes D-198's "caps, coupons and savings stay in $" and D-197's "the app stays in US dollars"; extends D-243

Founder, verbatim: "* Clearly mention that local prices are estimates and payments are processed in USD. (this should be in minimilisticly small letters when the customer suddenly sees us dollars.) * Fix inconsistent currencies across coupons, free delivery thresholds and the mobile app for the particular customer. * My recommendation: Use Stripe Adaptive Pricing if your checkout integration supports it. Coordinate storefront and checkout pricing so customers see consistent amounts."

What it means for the build:
- **Everything in the shopper's dollars** in Canada, Australia, New Zealand and Singapore: the free-delivery line, coupons, the bulk saving, "You're saving" (Q-71) and the first-order offer, to the cent; "under $99" to the next whole dollar (S$129), so it stays true. Every other country abroad reads US$, never a bare "$". The rules still compare US cents (`localDollars`, `packages/shared/src/domain/markets.ts`).
- **Checkout shows the bag's amounts**, then "Charged in US dollars US$75.66", and under it, small: "Local prices are estimates. Payments are processed in US dollars (USD)." Pay says US$. The order's page, invoice and emails say US$ abroad, with "Paid in US dollars (USD)." where the store shows local dollars.
- **The app** does the same, with the rates its own read of `store_policy()` already brings. It needs a new build.
- **Stripe Adaptive Pricing: not switched on, our checkout does not support it** (Stripe's docs, read 2026-12-26). It works only with Checkout Sessions; the website takes payment with PaymentIntents and the Payment Element, the app with PaymentSheet. What moving would take, and its cost to the shopper: Q-90.
- **Cost:** no page-cache write or function call; checkout's frame reads the store policy the store pages already keep cached.

*Interpretation (proposed, confirm when convenient):* the price filter's figures stay US dollars, written US$: the filter compares US prices, and a country's own price also carries its freight (D-208), so converted ranges would be wrong.

**D-245 · 2026-12-28 · founder: Gujarat's own list on Blinkit, Amazon and Myntra, bought to the Ahmedabad store** · Follows D-240 and D-241

Founder, verbatim: "okay now we have the start the blinkit+amazon+myntra+runner for gujarat specific items, most used, most loved, most selling and widely known in gujarat and most essentials. Clothing, Edibles food, home decor, gifts, spiritual and cook ware." · "Start the runner when you are done with this address: [a street address in Ahmedabad, given in full; kept out of this public repository] … also scrape accurate weight for each items"

What it means for the build:
- **The list:** `tools/sourcing-runner/targets/gujarat.csv`, 123 targets, up to 1,585 listings: food and home on Blinkit and Amazon, clothing on Myntra and Amazon, in the bands of the earlier lists (D-121, D-138, D-201).
- **Bought to the store, not the hub:** `run --targets --only "Gujarat:" --place <store> --pin <pincode>` takes only the list's targets (the hub's own wait in the same queue), has the shops deliver there, and every new piece ships from that store (`products.ships_from`). Its own browser profile begins empty, so the hub's addresses and the shop accounts signed in there are not touched. The shops are given a spot and a pincode, never the street address.
- **Everything arrives as a draft**, whatever "go live by themselves" says.
- **The state (D-004):** on a food named after Gujarat's own (khakhra, thepla, gathiya …) and on a craft whose title names it. Everything else, brands the founder has not approved included, carries no state and shows on Gujarat's page only (D-241) until the founder puts it in the whole store.
- **Weights:** food's from its pack as it is added (D-133); home's from its own page and clothing's by class right after (D-134, D-132). `pnpm sourcing home --state gujarat` reads one state's pieces alone: the plain step goes through the whole store, oldest first, and would come to them last.
- **Two readers put right, for every run:** Blinkit's search was read before its results had come (19 of 101 searches looked empty), and Amazon's names were read as the brand alone where the card prints it on its own line.
- **Cost:** about 0.5 MB of photos a listing in R2; `--photo-gb` caps the run.

**D-246 · 2026-12-28 · founder: more from Blinkit, and eight brands that are Gujarat's own** · Follows D-240, D-241, D-245

Founder, verbatim: "I need more from blinkit" · asked whether Balaji, Gopal, Induben Khakhrawala, Jagdish Farshan, Samrat, Wagh Bakri, Jivraj and Ramdev are Gujarat's own: "Mark all eight All eight brands' foods will say Gujarat; other brands stay without a state"

What it means for the build:
- **The eight brands** say yes in `targets/gujarat-brands.csv`, so their foods are listed with the state (D-004); Vadilal and Amul were not asked about and stay without one.
- **More from Blinkit:** a search ranks by reviews, which Blinkit does not show, so 562 of the food run's 606 came from Amazon. Blinkit's own Ahmedabad shelves are read whole instead (`pnpm sourcing shelf`, D-240) and the best of them join as drafts.
- **Their foods already added without it** say it from Admin → Products → Drafts: search the brand, **Say Gujarat on all**. Drafts only, so no store page is refreshed.

**D-247 · 2026-12-28 · asked for by Jollwin (`IWC-Storefront-Refinements.md`, 13 items); amends D-248: what came back, state pages, guides, traditions** ·
- **Back as they first were:** the States directory and Pick your home on Home (D-050 – D-052, D-080), without their counts; the beige − n + on tiles; the
  wine pill with its flight path (D-111, D-116, D-161), without the shimmer and the breathing; the velvet Finishing touches (D-144); D-192's green;
  the photo album's mosaic (D-051), standing still, as **Traditional Wear** on Home.
- **Changed from D-248:** "Sizes" and "Options" are the round + again; the ink pill and the soft green are gone; an old price may show, but only a real
  one for the same option, pack, country and currency (none is on record; D-190's multiples stay out).
- **No catalogue counts** anywhere a shopper looks. The numbers still come with each read, for paging and Insights.
- **Traditional Wear** is a group of categories (`category_groups`), at `/clothing?category=traditional-wear`. `?state=any-state` (D-195) still opens, as
  "Clothing from every state".
- **Spiritual by tradition** is set by a person, piece by piece (`product_traditions`, `catalogue/traditions.csv`), no longer read from names (D-218).
  On the live store of 2026-12-27 the names had put 3 pooja mats under Muslim and 5 malas and bells under Christian, and everything else, 1,516
  pieces, under Hindu. A piece without a tradition is in All. A tradition without a piece is not shown.
- **State pages** from story files (`docs/state-pages.md`). `store_state_shelf()` reads the named pieces, the state's own only.
- **Category guides** for Food (`docs/category-guides.md`), in the page from the server. For that a Food sub-category's address is a page of its own
  (about 45 more cached pages, refreshed with the lists), and `?page=2` and on answer without JavaScript, drawn when asked and not kept. A
  sub-category's canonical address stays its category's unless it has a guide of its own.
- **Coupons:** Apply asks the server before anything comes off the bill (D-192 did it on the device alone).
- **Not touched:** prices, fees, shipping rules, checkout's own calls, order tracking, the app.

**D-248 · 2026-12-27 · asked for by Jollwin, whose design revision of that day is its source; replaces the look in D-249: IWC's own look, refined** ·
Asked, verbatim: "our original website had a stronger personality, a more inviting atmosphere and a better underlying layout. Your
responsibility now is to bring professional design discipline to that original identity." And: "Do not simply recolor your current
implementation. Do not blindly revert everything either."
- **The look** is `docs/brand.md`: the warm paper, the wine trolley and light name (D-226), the picture rail (D-191), large 3:4 photographs with the
  round + (D-080), the pack on the photo (D-122), the four picture ways on Home (D-224). Two typefaces in place of six.
- **Replaced from D-249:** the yellow boards, Anek for everything, square corners, the category strip, the Add bars, Home's board and line-up.
- **Kept from D-249:** no struck-through price, price per 100 g with its conflict check (now food only), one box per pack, clear prices, Undo, the
  keyboard's place, shipping said early, the bag's and checkout's order, the search on Page not found.
- **New:** "Sizes" and "Options" in the plus's corner, and what is held named there; packs folded; the rail folds at large text; Home's room
  without its season; the state names in local scripts stay off the live site until they are checked (`NAMES_CHECKED`).
- **Not touched:** prices, checkout, routes, data, analytics events, the app.

**D-249 · 2026-12-27 · proposed (asked for by Jollwin; awaiting the founder): the name board, a new look for the website · its look SUPERSEDED by D-248** · Replaces, on the
website only, the look of D-049 – D-055, D-079, D-080, D-113 and D-219; the logo's colours of D-226; the struck prices of D-190; Home's order of D-187 and D-212
Asked, verbatim: "Do not become emotionally attached to the existing design. Every existing visual decision is open to reconsideration."
- **The look** is `docs/brand.md`: a state as its station's yellow board in its own script, one typeface (Anek), price first on a card.
- **Not shown any more:** struck-through prices on cards, product pages and recipe kits (each was a fixed multiple of the price, never charged;
  QA report of 2026-12-22, F1). Settings and the database are unchanged; the bag still strikes a delivery charge that is waived.
- **Gone from Home:** the season's dress, the album, the hanging first-order ad. **Back on Home:** product rows (D-212 had taken them off).
- **The state album** no longer moves by itself (WCAG 2.2.2; D-052 had accepted the exception).
- **Not touched:** prices, checkout, routes, data, analytics events, the app.
- **Waiting:** a reader of each script for the 36 names (`own-names.ts`), the words on Home (`home-words.ts`).

(Numbers: the design work and its handover package call D-248 and D-249 by the two numbers before D-247. Both were taken here, so they moved on 2026-12-28 when the design was joined to this code.)

**D-250 · 2026-12-29 · founder: Home as they drew it, the shopper's country in its opening line, one Under $5 row, Profile first in the menu; Singapore is never the USA** · Changes D-247's Home (the room, Small things under $5), D-224's and D-230's four ways, D-116's phone header, D-208's way of finding the country, D-197's `?market=` link
> "I want the home section to exactly look like this. The profile section should be shifted on the top of opened menu with a pfp icon and Profile. Instead of tradition in modern form write something which include's the country's name which will be a variable, and it should pick it automatically from user's browser. […] one of my friend said it showed usa even in singapore so fix that."
>
> "Use the original text of our brand, also no need to write tradition in modern form, it is taking too much space, we had to smartly sneak in the country variable, so the user knows that the website is for them. Also food essentials and get items under $5 are not different categories, make a new one instead as 'Under $5'"
- **Home opens on their drawing:** the header on the picture; three slides one moves by hand; the ways in as pictures with their names on them (Clothing, Food,
  Home decor, Order from your state). The rest of Home follows as it was, on the same warm ground.
- **The words are the store's own:** "Pass the achaar.", then "The food, clothes and gifts you miss from India, sent to your door **in Singapore**." While the
  country is not known, or IWC does not sell there, the line ends at "door.": it never names a guess. Written before the first paint (`hero-country-script.ts`).
- **Under $5:** one row in place of the drawing's Food Essentials and Small things under $5: ten known packs cut out of their own photos (`UNDER_5` in
  `features/home/home-words.ts`), each under $5 in the US; abroad the name is in the shopper's dollars (D-244) and a pack that costs more there leaves the row.
- **Phones and tablets:** the menu's button is on the left and its panel opens from there, Profile first. The header's Profile icon stays from 768 px up. The bag is a trolley with its count, 0 too.
- **Why Singapore saw the USA**, each reproduced: (1) a fallback, and any `?market=us` link, wrote "us" into the cookie for a year; (2) a connection that
  says US (a VPN, an office network) beat the phone's own clock. Now the cookie holds only a pick on Profile ("sg.1"; an old bare "us" is
  not one), a link holds for its tab, and the connection counts only where its country keeps the device's time, else the clock says the country (`lib/visitor-country.ts`).
- **Cost:** two more small reads each time Home is refreshed (`getPickedCards`), kept with it; no migration, no new dependency.

*Interpretation (proposed, confirm when convenient):* "the original text of our brand" read as the store's own words and the logo's own lettering; slides 2 and 3 (Cook at home, Pick your home: words Home already says, over the store's own earlier pictures); Traditional Wear is where "Shop the Edit" leads.

**D-251 · 2026-12-29 · founder: Home asks "Forgot something in India?" over their own photo; quiet buttons; a black pill; the page signs off in the footer** · Changes D-250's opening words, D-116's and D-161's pill, D-193's first-order band, D-140's delivery band, D-079's footer
> "1. I've added the original woman in /images 2. Instead of Festive edit write "Write the country name", now I'm too confused between whether it should for USA, to USA, home icon and then USA. Whether there should be a line or not. 3. then instead of the current hero line, write "Forgot something in India?" and then the button : says something like get em here not this big but something like this. 4. then finally: Free delivery from $49.99 5. The bag filling pill you can make it black instead of wine, and instead of the dotted line you can use the straight line. 6. No need for that line after under $5. 7. The view all, or all the buttons like it below which look like straight from wikipedia can't you design them properly? 8. At last where page ends, remove that coupon thing and remove those lines as well, instead write India's last minute app and then iwc logo and then under the line write whole name on left. Properly design these things minimilistically without looking like ai slop"
- **The country is a house and its name, no line, no "to" or "for"** (drawn six ways and compared): "USA", "UK", "UAE", "Singapore" (`countryLabel`). While it is not known, or IWC
  does not sell there, nothing shows and its place stays.
- **The question, one button, "Free delivery from $49.99"**, the last from Settings and in the shopper's dollars. The button, "Get it here", opens Search. No slanted
  letters, spaced capitals or slide numbers: three dots.
- **The picture** is the founder's cutout at its own size on the drawing's wall, window light and circle (their file stays out of the repo; only the four made pictures are in it).
- **One quiet button** (`.soft-button`) for See all, Show more, the recipe kinds, a state's ways on and the footer's Change. Links inside a sentence stay underlined.
- **The page's end:** the first order's offer and the delivery list are gone from Home. The footer, on every page, says the sign-off with the logo, a line, the store's
  name on the left, then its links (How it works joins the phone's). The offer itself stays in the bag; the live audit no longer asks Home to say it, only that a page
  that does says it whole.

*Interpretation (proposed, confirm when convenient):* "Get it here" for "get em here" (one something); the sign-off on every page's footer. **The sign-off stays** (founder, 2026-12-29): "Keep the current line" (`SIGN_OFF` in `site-footer.tsx`).

**D-252 · 2026-12-29 · founder: one opening picture; the recipe kinds as tabs; the phone menu worked over** · Changes D-250's slides and menu, D-251's delivery line and the kinds' quiet button, D-208's Change in the menu
> "Keep only the first hero. Remove the other two slides, pagination dots and carousel functionality. […] Use a normal lining numeral for the 5 in "Under $5". […] Add small pagination circles beneath Shop by category […] Redesign the recipe category navigation. It currently looks identical to the See all buttons. Give it a distinct treatment with a clear active state. […] Rename "Just in, to wear" to "New arrivals". […] Rework the mobile menu. Give the profile header an inverted color treatment. Remove search from the drawer. Remove Women and Men beneath Clothing. Properly design the country and currency selector. […] Ensure the floating cart doesn't overlap the open menu. Preserve the existing visual identity. Keep everything minimal."
- **The opening's words stand on one edge:** the letters' own side space is taken back, the round button hangs a hair out. Delivery is a small label with the figure under a hairline.
- **The kinds of recipe** are tabs on Home and over the shelf. Home's row is every kind, so All is marked there; a kind opens the shelf with that kind marked.
- **The menu:** the country's row opens the list where it stands (`menu-country.tsx`, the list itself shared with Profile, `country-list.tsx`, fetched when asked for). Saved and About us
  moved from the large links to the small ones.
- **Cost:** none on the database or the page cache. The two other slides' six picture files left the repo.

*Interpretation (proposed, confirm when convenient):* the kinds on Home still lead to the shelf (D-214) rather than filtering Home's twelve recipes, where a kind could come up nearly empty.

**D-253 · 2026-12-29 · founder: the state pages made simple, in Home's order** · Replaces D-247's state pages (stories in sections, the plate, the comparison, the closer look, the album there) and the target in D-051 for the website
> "The current design feels overwhelming. There's too much going on, and it takes some effort to understand the page. […] I want the shopping experience to remain familiar to someone coming from our homepage, with a little personality specific to each state. […] Keep the personalization subtle. Avoid turning these pages into travel guides, cultural exhibitions or elaborate landing pages. […] Reconsider the entire page hierarchy. […] Design and implement a reusable system that works across all states, including those with limited products or imagery."
- **Four parts:** the band, the kinds, one row, everything. On a phone Andhra Pradesh's whole shelf began about 4,050 px down; now about 910. In a state nobody has written for, the first piece to buy stands higher than it did (505 to 550 px down on a phone, it was about 600 to 940).
- **Combined:** the line of kinds and the rail are the tiles; Most wanted, Picked for you and the story's rows are one row; Women and Men on a state's shelf moved into its filters.
- **Gone from the website's state pages:** the comparison, the closer look, the second rows, the photo album, the plate. The app's page and the admin's fields are as they were.
- **A closed state** (D-240) no longer lists all of India under its sign-up: it has the ways to shop, the open states and New arrivals, as every state still to open.
- **The shelf opens on what a state has most of** (it was Clothing). Old addresses with a kind or a filter still mean what they meant.
- **Cost:** one more small read each time a state's page is refreshed (`getStateOwn`, at most 120 rows of four columns, about 20 KB), kept with the page. No migration, no new dependency.

*Interpretation (proposed, confirm when convenient):* the atlas tints; the doll as Andhra Pradesh's picture; the line and the row's title there (drafts, D-019).

**D-254 · 2026-12-29 · founder: the recipes made over: straight to the dishes, every product in sight, the right product, tools, a method to cook from** · Changes D-203's shelf and page, D-204's ticks, D-216's pick, D-229's "n to choose from"
> "There's too much introductory text. […] Let users get straight to discovering recipes. […] The current design feels dated, bulky and unnecessarily boxed in. […] Users shouldn't have to open "10 to choose from" to discover their options. Present the available products upfront, grouped by ingredient, in a compact and visually appealing way. Avoid simply expanding the existing product cards. Rethink the interaction itself. Allow users to select multiple products within the same ingredient group, deselect everything and adjust quantities. Update the total and bag contents accordingly. Also review product relevance. Ready-to-eat jeera rice shouldn't be the recommended rice for cooking biryani. […] Introduce a section titled "Tools you'll need" […] Keep everything unselected by default. […] Think about someone actually using their phone while cooking. […] Retain Cook mode. […] Avoid unnecessary copy, excessive containers and decorative elements. Don't make the page excessively long."
- **Choosing:** one product of each ingredient is chosen to begin with (as D-203's ticks were); the dry swaps and the tools are not. A product in the bag follows the bag at once; anything else waits for Add. Nothing is ever added twice.
- **The right product:** the pick was the cheapest listing whose name held the ingredient's words. Of the 60 ingredients on the live recipes on 2026-12-29, atta led with instant noodles, maida with fried nimki, almonds, cashews, peanuts and pistachios with salted snacks, tamarind and curry leaves with a chutney and a powder, chai masala with tea bags.
  The rules are in one function, `_recipe_suits` (`docs/data-model.md`). What the store has nothing right for (maida, pistachios) is left to the shop near you.
- **The tools** are read from each recipe's own steps; nobody keeps a list. A serving bowl is not a tool.
- **Said differently:** "kit" and "pieces" are gone from the recipes; the cards say what the ingredients come to. "All of India" is left out where a dish has no state.
- **Cost:** one migration, no table or index; one more small cached read shared by every recipe page (about 12 KB); +3 KB of script on a recipe.

*Interpretation (proposed, confirm when convenient):* one of each ingredient still starts chosen; a recipe left with no main product keeps its page while a dry swap is in stock (three manchurians).

**D-255 · 2026-12-30 · founder: every country sees its own currency, and the daily check keeps every rate** · Widens D-197, D-243 and D-244 to every country; replaces their rates typed in Settings

Founder, verbatim: "Do this for other countries as well, if you are having any type of issues with a country then skip, if you successfully do it for a country then report, start with phillipines, make sure our exchange rate runner updates the exchange of each country that we serve"

What it means for the build:
- **196 of the 215 open countries** see prices, caps, coupons and savings in their own currency (123 currencies), as D-244 does it: an estimate, with the card charged in US dollars and the small line at checkout. The Philippines sees ₱.
- **14 use the US dollar** and keep US$ (the US "$").
- **5 skipped, still US$:** Botswana, Ghana and Seychelles (two independent sources differed by 2 to 3% on 2026-12-30; every other currency agreed within 2%), Eritrea and Turkmenistan (a fixed official rate, not one to quote a shopper).
- **The runner:** the timer that read the rupee's rate once a day (`iwc-send-home-rate`, 03:15 UTC) now reads all of them, from the same free source's newer feed (Frankfurter v2: central banks' rates, blended), into `fx_rates`. A rate that jumps over 10% is held and shown on Admin → Countries; one not renewed for a week is not used, and that country sees US$ until it is. Admin → Countries → Check rates now does the same by hand.
- **Written** with the sign shoppers know where it is unmistakable (₱, €, £, ¥, ₫, CA$), else the currency's letters (AED, KES); no decimals where a unit is worth under a US cent, three for the dinars and the rial. "Under $99" goes up to a round figure (₱6,370), so it stays true.
- **Cost:** one table of 123 short rows, rewritten daily; no page-cache writes: pages carry no rate, a browser abroad asks for its own once a tab (`/api/country/money`, kept by the CDN an hour).

*Interpretation (proposed, confirm when convenient):* "our exchange rate runner" is read as the daily rupee check, the only one there was; the five skipped stay in US$ until the founder wants them anyway.

**D-256 · 2026-12-30 · founder: everyone sees their own country's name over Home, also where IWC does not sell** · Changes D-250's and D-251's "nothing where IWC does not sell"

Founder, verbatim: "On the home page hero section there was a feature that a native will see his own country name in front of the home icon without asking location permissions, it was there before some PRs now it is gone from every version desktop, mobile web, tablet web. fix that."

What it means for the build:
- On the live site the name was there in every country IWC sells in, at every size; it was left out in the 31 it does not, India among them, where the founder looks from. Now India reads "India".
- `/api/country` also answers `here`, the country a visitor is in, sold to or not (`visitorHere`, `apps/web/lib/visitor-country.ts`), from the connection and the device's clock as before: nothing is asked of anyone. It is kept for the tab only. A pick on Profile takes its place.
- Only the name follows it. Prices, checkout and the country list go by the countries IWC sells in, so India still sees the US's prices.
- A screen reader hears "Your country: India", not "Delivering to", which would be untrue there.
- **Cost:** nothing new is read or stored.

**D-257 · 2026-12-30 · founder: only traditional Indian clothing sells; the Western categories come off the store** · Narrows D-187's clothing; makes the Savana and NEWME imports (D-171) moot

Founder, verbatim: "We are turning down almost all of the clothing except for traditional clothes, because in usa shein is already selling at $2-$4, so we will sell what is being sold which is Indian traditional wear, so turn down the non-traditional categories"

What it means for the build:
- **Off sale:** Jeans & Trousers, Shirts, Tees & Tops, Co-ords & Dresses, Jackets & Knitwear. On the live list of 2026-12-30: 1,299 of 2,050 clothing listings.
- **Moved first, so they still sell:** the 64 Indian pieces filed there. Nehru jackets, palazzos, salwars and anarkali or ethnic dresses to Suits & Sets; saree blouses to Sarees & Drapes, with a line of their own.
- **Still on sale, 751:** sarees, kurtas, suits, lehengas, dupattas, shawls, dhotis, turbans, juttis and Kolhapuris, jewellery and potlis, fabric, and the Kids pieces (all kurta sets and lehengas; Q-38 stays open).
- **A switch, not a deletion:** Admin → Products → Categories to check → What sells takes a category off sale and puts back exactly what it took. While it is off, nothing of it can go live by any door and the runner searches nothing for it. An old link to it opens Traditional Wear.
- **Cost:** a row for each listing put away (0.2 MB in all); every list, the sitemap and the product feed get smaller.

*Interpretation (proposed, confirm when convenient):* "categories" is taken at its word, so the fusion pieces inside Kurtas and Suits (corset, halter-neck and deep-back kurtis, skirt and co-ord sets; about 119) still sell.

**D-258 · 2026-12-31 · founder: the footer redesigned, with the store's four profiles, and search engines and assistants told they are ours** · Changes D-251's footer, D-079's small phone block, where D-223 links the guides on a phone
> "Redesign the footer properly and insert these links as well : 1. https://www.facebook.com/share/18w3YXujR2/ 2. https://www.instagram.com/indianwholesaleclub?dmpr=aDdraHhpeTFteGZ4 3. https://www.tiktok.com/@indianwholesaleclub?_r=1&_t=ZT-9CfXNpRgZoc 4. https://www.youtube.com/@IndianWholesaleClub-US make these available for google to crawl, so that our brand identity will be searchable and global. also ai will suggest us then"
- **Kept from D-251:** the sign-off with the logo at its end, the line, the whole name on the left. **New:** the sign-off runs the page's width in cream; what the store sells and the profiles stand under the
  name, where the left half was empty; Shop now holds what the store sells (Clothing, Food, Home & gifts, Recipes, States); a phone has every link a computer has, in two columns. Search left (it is in the header).
- **The addresses** are each platform's lasting ones, without the tracking a shared link carries. Facebook's is by the page's number, which its share link leads to, so it holds when the page is renamed.
- **For search engines and assistants:** plain links on every page (`rel="me"`, never nofollow), the four as the store's `sameAs` in Home's structured data, and "Official profiles" in `llms.txt`. The pages were already open to every crawler (D-224). This tells them the profiles and the store are one brand; whether and when they show it is theirs.
- **Cost:** nothing on the database or the page cache's size: the marks are one 2 KB file shared by every page, and the links are written once instead of twice.

*Interpretation (proposed, confirm when convenient):* the line "Clothing, food and home & gifts from every state of India." is the store's own description, shortened; Guides show in the phone's footer too.

**D-259 · 2026-12-31 · founder: every food product stands cut out in the same place of its tile, on one colour; the product's page keeps its photos** · Widens D-250's Under $5 tiles to all food; replaces "fills its frame" for food

Founder, verbatim: "I really like what you've done here with the product tile and background I want every product in this tile and every food product(because most clothing have background and home essentials too have bg) in this background. Find the most optimal solution for this, we have gpu rtx 4060 and ollama, if needed." And: "the most important task to look professional is consistency, every food product should be in a particular area of its tile and rest should be margin, the margin gap should be same for all the products, also we are not changing any image which opens when someone opens the product, we are just putting consistent images on overview tile of a product."

What it means for the build:
- **One area for all:** the product is as large as its area allows and in its middle. The margin is 9% of the tile's width left, right and under it, twice that above, where the heart is. Measured on 290 made pictures: within half a pixel of a 300 px tile.
- **A picture of its own:** `product_media.tile_path`, a transparent 3 : 4 file with the shadow in it, so the colour is the page's (`--tile`). Tiles, lists, search and the bag show it. The product's page, Google and link previews keep the photo; nothing is replaced or deleted.
- **Made on the laptop's GPU** (BiRefNet, already there for D-163; Ollama's vision model was tried and is not needed): 0.4 s a photo, about 50 minutes for the 7,237 foods. The outline is held against the photo: a bite out of a pack is filled from a plain backdrop, a caption beside a pack is left out.
- **Never a wrong one unseen:** what the checks are not sure of waits on the review page (29 of 300 live foods). One turned down, or with nothing to cut, shows its whole photo in the same area, so its margins are the same too.
- **New foods** get theirs as the runner lists them; one that needs a look waits for `photos:redo … --type cut`.
- **Under $5** has the same 3 : 4 tile as every list, its ten pictures framed again.
- **Found on the way:** a shop's transparent photo went to Google and into emails on black (`app/media/jpeg`); it is on white now.
- **Cost:** about 75 KB of R2 a food (0.6 GB in all, about 1 cent a month) and two writes; 0.7 MB of database; no page-cache write, no script, no extra read.
