# Decisions

Every rule in the docs cites one of these IDs. **This file is the index**; the full text of D-001 – D-207 (the
founder's verbatim words and what each means for the build) is in `docs/archive/decisions-full.md`: open it only for
the entry you need (search for its ID). New entries go at the end of this file in full, with the founder's words
verbatim (typos kept). When Recent holds more than about ten entries, the oldest move to the archive in full and
leave a one-line index entry here (done for D-109 – D-139 on 2026-10-22, D-140 – D-143 on 2026-10-23, D-144 – D-145 on 2026-10-24, D-146 – D-150 on 2026-10-26, D-151 – D-176 on 2026-11-05, D-177 – D-179 on 2026-11-06, D-180 – D-181 on 2026-11-07, D-183 – D-207 on 2026-12-02, D-211 on 2026-12-12, D-212 on 2026-12-13).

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
- **D-077** 2026-10-07 · founder: The logo text: the I of "Indian" inside an outline of India; "Indian Wholesale Club"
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
- **D-198** 2026-11-11 · founder: abroad, every price converts but the caps, coupons and savings; the struck price keeps its rule · Amends D-197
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

## Recent (full text)

**D-213 · 2026-11-27 · founder: what each listing's own shop page shows decides its stock, its pack's weight and its name** · Changes D-180's "every live piece in stock at 10" (stock follows the shops again) and D-143's name rule for food titles cut at "|"

Founder (COO, India side), verbatim, on the 14,113 "correct weights" of 2026-11-23: "as soon as I started reading the first product, it was an oats listed as 27g, but in reality it was 900g but maybe the runner took it's weight from its title which has 27g protein in it"; "many products are named with no sense(such as a bikaneri sev named just as Samrat)"; "every product literally has its weight listed, if we can scrape exact name, price variants, descriptions. then why not weight?"; "The biggest problem is unavailability of items. a whole lot of products are not available which will result into a massive amounts of refunds. IN order to avoid it, make a runner which simply opens that product, checks if it is available anywhere and if not then change the add button to out of stock."
What Claude found (code and `tools/sourcing-runner/sourcing.log`):
- **The 27 g:** a quick-shop page of one pack lost the shop's own pack field (`groceryRead` kept packs only for two or more; Blinkit's item page none), so the listing took the first weight in the title, "27g" of protein. The sheet counted a weight from the name as read.
- **"Samrat":** `listingName` cut every title at its first " | ", and "Samrat | Bikaneri Sev | 400g" kept only the brand. `worker_sourcing_add` never stored the shop's title, so nothing could make the name again.
- **Stock:** every food run since 2026-10-24 used `--targets`, which plans no checks ("0 checks due" on every run), so D-180's 10 in stock was never replaced by the shops' stock.
- **Descriptions:** the description redo (D-178) only rewrites summary and description; it never touches names or weights. Weights never needed the old words: the shop's pack field and net quantity row are read again from the page.
What it means for the build (branch `fix/food-truth`):
- The import keeps a page's own pack field (`SourcedProduct.pack`); a title's grams of protein or fibre (and up to 10 g of sugar, fat or carbs) are never a pack (`withoutNutrients` in `weight.ts`); a name keeps the next part of the title when what stands before its first "|" is only the brand (`beforeTheBar`).
- `pnpm sourcing verify` (README §Verify, migration `20261130090000_verify_sources`): stock and price through the weekly check's rules (sold out where no source has it); with `--fix-weights` the pack's weight from the page; the shop's title kept; with `--fix-names` a cut food name made again. Every option in a CSV.
*Interpretation (proposed, confirm when convenient):* stock and titles are written by default, weights and names only with their flags, so the first pass can be read before it changes prices. A weight read only from the title is reported (`check`), never written.

**D-214 · 2026-11-27 · founder: Publish all takes the cheapest listing or moves the line to the local shop; recipe categories on Home; 500 more snack recipes; a photo runner; the kit fixed** · Changes D-204's Publish all (a line with no listing no longer just waits) and Home's Cook at home (D-204) · its cheapest pick changed by D-216 (the cheapest of the relevant pieces)

Founder, verbatim (with a screenshot of the kit after Add: an upright + 1 − per piece, "0 pieces $0.00", View bag over two lines): "1. On admin's recipe, publish all is not working, a recipe is not taking the cheapest listing by default. If no listing is found move it to local shop. 2. Find 500 more most loved snacks recipe. 3. on the home page make the categories for recipe. 4. make one more runner, it will open Pinterest and pick a good photo by the query "[recipe name] product advertisement." and push all the photos when the run ends if this is the efficient way(which I assumed.) 5. Also, after adding the recipe/kit, now the ui of the recipe doesn't work well, I've added the image for it. arrange these in a way they are supposed to be solved and then solve very smartly."

What it means for the build:
- **The kit (5):** a piece in the bag shows a tick and a − n + under its price; names wrap to two lines; with nothing left to add the foot counts what is in the bag; View bag on one line (`features/recipes/kit-card.tsx`).
- **Publish all (1):** one lookup a batch instead of one per line (a batch of 15 recipes scanned every food listing about 90 times, past the 8 s limit, D-146, so batches failed whole). Every line without an in-stock listing takes the cheapest live, in-stock food listing whose name has each match word at the start of a word; then a main line with none becomes a local line (its words kept). A swap with none stays hidden. An import fills its drafts' lines the same way at once, moving nothing (migration `20261201090000_recipes_cheapest_or_local`). A recipe whose every main line went local still has nothing to sell and stays a draft (D-203's rule).
- **Snacks (2):** first 194 drafts (ranks 501 – 694), every well-known snack the first 500 left out. Founder, verbatim, on the rest: "yes fill the 306 more with popular variants". 231 more (ranks 695 – 925): variants that menus sell under their own names. 425 in all, `catalogue/recipes-drafts-26.json` … `-47.json`; 75 short of 500 because past these, variants are invented combinations.
- **Photos (4), founder 2026-11-27, verbatim:** "Instead of pinterest which has permission issues, scrape from magnific.com because I have permission from their website it is in my office documents." Built on Magnific's own Stock API (formerly Freepik's; `api.magnific.com`, the founder's key), not by reading its pages: `tools/recipe-photos` picks one photo per recipe (photos only, no people, the title holding the dish's words), saves `out/<slug>.jpg` with a credits file of licences, and the founder pushes the folder with Add photos by name. The runner writes nothing to the store or the database.
- **After the release, founder 2026-11-27, verbatim:** "TimeoutError: Database request timed out after 8000 ms … also api is on paid plan, find a bypass we have all the permissions". Publish all's lookup made faster (migration `20261202090000_recipes_fill_faster`). The runner gains Pexels' free API as its default source; downloading Magnific's stock through its website instead of the paid API is not built (it goes round what Magnific charges for). Founder, same day: "Pexels has currently paused issuing new API keys, find a way." Pixabay's free API becomes the default (its key is issued on sign-up; its Content License allows commercial use without credit); its rules are kept in the runner: a day's cache, one search a second, only the picked photo downloaded and stored on R2.
- **Founder, 2026-11-27, verbatim:** "most of them gave http 429 … butter garlic naan and dal makhani photo is wrong", then "can you find some open source scraper which I can just run on my gpu i don't want to create image i want to scrape high quality tasty looking images..", and on Openverse with a credit line, "Yes, with credits". A scraper of Google, Bing or Pinterest results is not built: those photos belong to others, and a store selling the ingredients would use them commercially without leave. Instead the runner's default source is **Openverse** (open source, no key, 1,000 searches a day), asking only for CC0, the Public Domain Mark, CC BY and CC BY-SA (never NC or ND); the laptop's vision model (`qwen3-vl:8b-instruct`, the label reader's) looks at each dish's best four results and keeps the best-looking photo that is the dish as the main subject, with no people, text or clutter (`judge.mjs`, a floor of 18 points; about 50 s a recipe). Each photo's credit (title, author, page, licence) travels in `credits.csv` to Admin's Add photos by name and shows under the photo on the recipe page (migration `20261203090000_recipe_photo_credit`).
*Interpretation (proposed, confirm when convenient):* the credit shows on the recipe page only, where the photo is seen whole; the recipe cards on the shelf and Home show the same photo small without it, linking to that page. "cropped" is said because the page fills its frame with the photo.
- **Categories on Home (3):** Cook at home gets a row of links, one per kind (Snacks, Breakfast, Dinner, Sweets, Chai & drinks), each opening the shelf on that kind.
*Interpretation (proposed, confirm when convenient):* "categories" read as the shelf's five kinds as links, today's layout kept (no new kinds, no photos for them).


**D-215 · 2026-12-02 · founder (was Q-9): the accounts' story told right; today's stack is Vercel Pro, Cloudflare R2 (paid) and the domain on Cloudflare, Resend with Google Workspace, Supabase free; the new accounts are used efficiently** · Answers Q-9 (domain and support email, D-046: done) · Confirms D-147's budgets, re-based in `docs/monitoring.md`

The same words the founder sent for D-147 (2026-10-22), sent again on 2026-12-02 with the stack as it is now. Founder, verbatim: "Update everywhere that we initially set up a vercel and supabase account, but then vercel's image optimization hit and supabase storage limit hit, we tried saving those by putting up our own Cloudflare R2 but finally we set up a new vercel and new supabase which are currently at base limits(mostly near 0) so this time we will be using them efficiently and productively." and "we currently have vercel and r2 pro with a domain on cloudflare and resend mails with google workspace. we currently don't have supabase pro."

What it means for the build:
- **The story, everywhere it is told:** (1) the first Vercel account and Supabase project (2026-10-06) ran out of free limits within two weeks: Vercel's image optimisation (photos answered 402 on 2026-10-18), then its page-cache writes, and Supabase's storage (7.9 GB of photos against 1 GB); (2) the photos moved to Cloudflare R2 (D-140 – D-142) to save them; (3) finally the site moved to a new Vercel account and a new Supabase project (2026-10-21/22), both starting near zero. The first accounts are retired. `docs/ops.md` §Accounts holds the one full telling; other docs point there.
- **Today's stack:** Vercel **Pro** (new account; founder 2026-11-07, D-191), Cloudflare **R2 on the paid tier** (past the free 10 GB) and the domain `indianwholesaleclub.com` on Cloudflare, **Resend** sending the store's emails from the domain with mailboxes on **Google Workspace**, Supabase **free** (new project). The tightest limits are Supabase free's: 500 MB database, 5 GB egress, 1 GB storage, shared CPU with 500 MB of memory, no backups, a pause after a week without requests.
- **Efficiently and productively:** a paid plan is no licence to waste (D-145, D-147 stay): Vercel and R2 have a monthly spend budget (the base price, no on-demand charges unless the founder says so), Supabase keeps a budget at about half of each free limit, and the weekly check is `docs/monitoring.md`.
*Interpretation (proposed, confirm when convenient):* "r2 pro" read as R2 billed past its free tier (R2 has no plan called Pro; storage over 10 GB is about $0.015 per GB a month), not a Cloudflare Pro plan for the domain.

**D-216 · 2026-12-02 · founder: a search on the recipes shelf and recipes in the store's search; the cheapest of the relevant pieces, not the cheapest match; a minimal See all** · Changes D-204's and D-214's cheapest pick

Founder, verbatim: "we need to put a search bar in reciepes, and we need to show reciepes when someone searches an item related to it. Also in recepies remove the cheapest listing logic as many reciepes have wrong items such as garlic naan has chocos because it's name says "no-maida" and they listing might probably be looking for maida. Let's find items according to relevence and then select the cheapest one in it. put a better minimilistic see all button on reciepes"

What it means for the build:
- **The pick** (`supabase/migrations/20261204090000_recipes_relevance.sql`, `_recipe_ranked`): a listing is a candidate when its name has every match word at the start of a word (as before) and does not say it is without it ("no maida", "non", "zero", "without", "maida free", "sugarless"; for a one-word line also "for maida", "with maida"). Of the candidates, the line's shelf is the category holding most of them, an ingredient's categories (spices, blends, staples, pickles, tea) counting three times; on that shelf the relevant ones are the names the words are at least a third as much of as in the best-fitting name (numbers, sizes and pack words not counted). The cheapest of those is the pick. Import, Publish all and the editor's Match list use it.
- **Pick again** (Admin → Recipes): runs every recipe that is not archived through the pick, a batch at a time (D-146). A piece already among the relevant ones stays (a hand-picked one is kept); one that is not is replaced; a main line with nothing relevant moves to the local shop, a swap with none hides. Only the live recipes whose kits changed are refreshed (D-145).
- **The shelf's search** (`/recipes`, `features/recipes/shelf-filter.tsx`): a box above the kinds' chips, filtering the cards in the browser by name, state, kind and ingredients ("paneer", "kasuri methi"), best first; kept in `?q=`. The ingredients' words come from `/api/search/recipes` (the CDN's, read when the box is first used), so the 1.9 MB page carries none of them.
- **The store's search** (`/search`): a Recipes row (six of the shelf's cards) above the products when the words find any, with All n → `/recipes?q=…`. From the shelf's cached read, no database round trip.
- **See all** on Home's Cook at home row and the search's Recipes row (`features/recipes/see-all-link.tsx`) in place of the underlined "All recipes". Founder, verbatim, after the first draft (a round arrow): "make the see all button like how it was in the horizontal rows on home page before they were removed. under cook at home only write the recipe's on us." So it is the pill Home's rows had before D-212 (`seeAllPill`), and the line under "Cook at home" (and under the search's Recipes) is "The recipe's on us." alone.
*Interpretation (proposed, confirm when convenient):* "relevance" read as the rules above (Claude's design); the search's line "Cook it at home: the masalas come in one tap." and the box's "Search a dish or an ingredient" are Claude's draft (D-012).

**D-217 · 2026-12-02 · founder: the navbar's ads get a line of their own each in place of Maa, Behen** · Changes D-209's ad words · SUPERSEDED by D-222 (D-193's 10% words again)

Founder, verbatim: "remove the wordings maa behen and replace it with better sounding ones." Then, on the first draft ("SAVE 5% for family", FOR HOME): "you can come up with better lines than save 5% for family/home."

What it means for the build: each of the four ads under the navbar (D-193's drawings, `features/shell/first-order-art.tsx`) says the 5% (D-208) in its own joke: the nimbu-mirchi's tag "SAVE 5% / send it home"; the kirana strip's packets 5% · GOES · HOME; the monkey's stolen bill "5% BACK / on every bag"; the aunty's envelope "5% / SHAGUN" beside her "Rakh lo, beta!". Their spoken name is "Every bag saves 5%, to send home or keep." No line says "off": the 5% is sent home or kept as Coins, not taken off the price. Send home's relation chips (Maa, Papa, Didi …, D-205) are a different thing and stay.
*Interpretation (proposed, confirm when convenient):* the words are Claude's draft (D-012), each short enough for the ads' small paper tags.

**D-218 · 2026-12-02 · founder: two new sections of Home & gifts, Cookware & Kitchen and Spiritual (a box for each faith)**

Founder, verbatim: "we are announcing two new categories of cookware(containing all the kitchen related) and spiritual(this will contain same category like boxes as there are on home suggesting hindu, muslim, sikh, jain, buddhist etc.)". Asked whether they are sections inside Home & gifts or new top-level types, the founder chose "Sections in Home & gifts"; asked which faiths, "Add all the major ones that I didn't name".

What it means for the build (`supabase/migrations/20261204090100_cookware_spiritual.sql`):
- **Cookware & Kitchen** is Thaali & Serveware renamed (slug `thaali-and-serveware` kept, so the importer, sourcing targets, links and prices are untouched); its sub-categories start with Pots, Pans & Cookers and a new Kitchen Tools (masala dabba, belan and chakla, graters, strainers …), then the serveware as before; More Serveware is More for the Kitchen. The importer's category check knows more kitchen words.
- **Spiritual** is Pooja & Essentials renamed (slug `pooja-and-spiritual` kept); its sub-categories are the faiths, read from each listing's name: Hindu, Muslim, Sikh, Christian, Buddhist, Jain, Parsi, Jewish (a piece naming no other faith is Hindu). Its See all page opens on a box per faith with pieces (photo, name, count; `features/catalog/faith-tiles.tsx`) in place of the rail; a tap filters in place. The category check knows other faiths' pieces (rosary, prayer mat, tasbih, menorah, kirpan …).
- **The announcement:** `/home-and-gifts` opens on two large tiles, Cookware and Spiritual, drawn like /clothing's Women · Men (`features/catalog/section-tiles.tsx`, each with its count; a tap filters in place, a second shows everything). Home's Shop by category keeps its order with no tag. `/cookware` and `/spiritual` are short addresses (temporary redirects) to the two pages. Founder, verbatim, on the first draft (both tiles first on Home with a "New" tag): "as you have listed men and women in clothing I want cookware and spiritual like that instead of putting them in the categories." "The faiths aren't meant to be put anywhere, put them like categories like how they are right now but they don't load when user clicks on spiritual, they load after user has scrolled down." "I don't want the new tag on categories." So the faiths show only as Spiritual's boxes (never in Everything's rail), and the boxes show as soon as Spiritual opens (the store's cache key, `SHAPE` in `features/catalog/data.ts`, had not been bumped, so the live site drew Spiritual from a read cached before the migration until the endless scroll fetched a fresh one).
*Interpretation (proposed, confirm when convenient):* the names "Cookware & Kitchen" and "Spiritual", the faiths' word lists and their order are Claude's draft (D-012); kitchen pieces still filed under Handicrafts & Decor stay there until the category check moves them.

**D-219 · 2026-12-02 · founder (was Q-60): Home and the store dressed for Christmas; a new hero line; Diwali's lights back** · Changes D-196's dress (the season stays Homecoming; its files keep their names) and closes Q-60 (the hero's line is the founder's pick; the arches it asked about left Home with D-204)

Founder, verbatim: "We are pretty functional and stable on the backend now. Now we are going fully live and we have to fix the User's experience by enhancing the frontend. Let's make the frontend Christmas oriented. I have added two hero pngs at root\apps\web\public\images. Add dynamic decorations in the whole websites without disrupting anything and without too much load on any part, we want to keep it simple. Our strict rule is to avoid ai slop and ai tone. wherever you see scope add christmas elements, static or dynamic your choice. I really liked how we added lights and fireworks while diwali. change the hero line with something else."

Of three drafted lines (A "Couldn't fly home? Home flies to you.", B, C "Ghar nahi ja paaye? Ghar aa raha hai."), the founder picked **B: "Dear Santa, skip the socks. Send namkeen."**

What it means for the build:
- **Hero:** the founder's two posters, encoded to AVIF and WebP (the PNGs never shipped; each device downloads one file). Wide landscape screens (3:2 and wider, 900 px up) show the 16:9 poster as the whole hero with the words, Indian Wholesale Club and the doors on its empty left wall; narrow landscape keeps the panel beside the 4:5 poster; phones keep the stack. Kicker "Christmas · Fri, Dec 25" from SEASON. The wreath's bulbs twinkle and the candles flicker (opacity and scale only). Colours sampled from the photo: bow red, pine, candle gold.
- **Every store page:** Diwali's string lights back under the navbar, and a pine garland along the footer. **Home:** the first-order band's garland turns pine with two baubles; the season's dusk is a Christmas night with string lights and snow, hook "Host your Christmas under $99." (the founder's D-174 hook with the festival swapped). Holly beside the empty bag's and the 404's heading.
- **Where people pay, nothing:** sign-in, the account, orders, product pages, the bag with something in it, the thank-you page, checkout and the admin stay plain. Cards, tiles, filters and search stay bare.
- **Light:** no new client JS, no request but the hero picture, only transform and opacity animate, loops pause off screen and stop with reduced motion. No Christmas delivery promise anywhere (non-negotiable 4, Q-74).
- **New Year:** the branch `season/new-year` turns on Diwali's fireworks (SEASON.fireworks) and says New Year; it merges on Dec 30. When the dress comes off is Q-73.
*Interpretation (proposed, confirm when convenient):* the season files keep their Homecoming names (D-196's umbrella); "dynamic decorations in the whole websites" read as browsing pages only, never where money or an account is entered; the hero line, the dusk hook and the drawings are Claude's drafts (D-019, D-012).

**D-220 · 2026-12-10 · founder: prices follow the rupee each time it reaches a new whole number; home & gifts priced by the sheet's markups; the sheet's 33 unclear pieces archived** · Changes D-128's fixed ₹92 (the rate) and its home divisor for the listings the sheet prices; keeps D-190's struck-through 1.5×

Founder, verbatim (answering the home decor price report, sheet `home_decor_v1.xlsx`): "1. We'll have to setup something such that It updates the pricing everytime the ruppee hits a whole number. Steps are check the rate everyday, If the current number(whole) differs from the existing number(whole), then only update pricing. Also keep the safety barrier." · "3. Yes use markup but the prices should be done how they are done in the sheet. struck through keep the 1.5x thing. markups fixed when shop price moves." · "4. yes archive them"

What it means for the build:
- **The price rate (`pricing_settings.price_inr_per_usd`, whole rupees, ₹92 until it moves):** every automatic price divides by it instead of a fixed ₹92 (D-128's formula otherwise unchanged; abroad freight, D-208, too). Send home's daily check (D-206: 03:15 UTC, the ECB rate through Frankfurter) also offers the day's rate to the prices; when its whole number differs from the price rate, the price rate takes it and every listing priced by the rules is re-priced, a batch of listings a minute in the database (D-146), then the store's pages are refreshed once. The same whole number changes nothing.
- **The safety barrier:** a day's rate outside ₹40 – ₹250 or more than 10% from the last week's is refused (D-206's check, unchanged); a whole number more than 10% from the price rate is held, not used: Admin → Send home shows it with Use it. Orders keep the rate and prices they were placed at.
- **Markups (`products.markup_pct`, % on cost):** a listing with one is priced as the sheet prices it: (shop ₹ ÷ 0.90 + priced weight × ₹2) × (1 + markup) ÷ the price rate, to the cent; heavy items on half their weight as before (D-155). The markup stays when the shop price moves (the weekly check re-prices from the new shop price). A listing without one keeps its category's divisor. The sheet's markups reach production through `scripts/home-markups.mjs`, which the founder runs (a dry run first); a row the sheet prices at 100% (the divisor's own result) gets no markup.
- **Struck-through prices (D-190):** unchanged, the price × 1.5 for home & gifts.
- **The sheet's 33 "Unclear" rows** (no category, no price) are archived by the same script: hidden from the store and loaded by no store read, nothing deleted.

*Interpretation (proposed, confirm when the first whole-number change comes):* "whole number" is the rate with its fraction dropped (₹92.50 → 92, ₹93.01 → 93); the rate moves every automatic price, food and clothing too, not only home & gifts; the 10% hold on the price rate is Claude's addition to D-206's barrier, for a price rate left unchanged longer than its week; Frankfurter read ₹92.50 on 2026-12-09, so the first check changes nothing.

**D-221 · 2026-12-12 · founder: food goes on the website only with a weight its page shows; the food sheet's weights and unclear pieces applied** · Builds on D-129 (every option has a weight) and D-202 (customers see only a weight someone read)

Founder, verbatim (with the food sheet `FOOD - Food.csv`): "1. remove every food product without weight, also the unclear ones. 2. then update the weights of the products which are changed in csv, update what is in this csv." Then: "yes apply and make sure anything without weight does not go on website". Then (its two links left out): "Aashirvaad Himalayan Pink Salt /Sendha Namak, Organic Tattva Organic Maida, Lemon, Ginger & Lipton honey lemon green tea (tea bags), Haldiram's Punjabi Tadka Namkeen Snacks, Hide & Seek Choco Chip Cookies products like these are still on the website without weights shown". Then "Yes, archive them" and "Yes, add the rule".

What it means for the build:
- **Applied on production on 2026-12-12 (data, no code):** 417 food listings archived (244 drafts without a weight, 173 listings from the sheet's 308 "Unclear" rows); 15 option weights set from the sheet as typed by an admin (`weight_source = 'admin'`, so the runner and `--fix-weights` keep them); then 2,105 live food listings archived whose page showed no weight (their only weight an estimate, hidden since D-202). Lists in `_local/claude-outputs/` (`food-plan-2026-12-12.csv`, `food-no-weight-shown-2026-12-12.csv`). Colman's Mustard Powder 113 g was held: the sheet says 1 g.
- **The rule (migration `20261212090000_food_live_weight_shown`):** `products_weight_before_live` also refuses (`weight_missing`) a food listing going live when its page would show no weight: no pack words, no net quantity, no weight in its name, and the option the page picks has only an estimated, matching-item or unsourced weight (`_food_weight_shown`, as `_store_pack`). Every publish path already takes a refusal one listing at a time, so such a draft stays a draft and says why (the admin's Publish, the importer, Publish all drafts, the runner). A listing inserted live (seed, tests) has no options yet and is judged when it is next published.

- **2026-12-13, the founder again (its links left out):** "items like Organic Tattva Organic Maida, Sumadhura Foods Red Chilli Pickle, Oleev Kitchen Fusilli Durum Wheat Pasta, Shrego Khari Sing Traditionally Roasted Salted Jumbo Peanuts with... etc etc are still showing without any weight." Those four were already archived (their pages answer 404); a cached page had kept them. The gap found: a listing with several options showed its weight on the product page only with one option, so 469 flavour or "Pack of 2" listings showed none there. Now the page shows the picked option's weight (`store_variants.pack`), and `_food_weight_shown` asks every option of such a listing for one its page shows, unless the listing's name has one.

*Interpretation (proposed, confirm when convenient):* "without weight" means without a weight shown to customers, as the founder's examples were (each had an estimate). An archived listing comes back once a weight is read for it (the label reader, the shop page through `pnpm sourcing verify`, or an admin typing it) and it is published again.

**D-222 · 2026-12-13 · founder: Send home's 5% comes off the store; the coupons and the 10% off a first order come back as they were** · Supersedes D-208's 5% saving and its "coupons go", D-209's and D-217's ad words, D-212's band and dusk words; brings back D-191's and D-192's coupons and D-193's 10% off; Send home (D-205, D-206, D-211) off, its code and data kept

Founder, verbatim: "archive the current family maa bhen money sending thing and replace it with coupons and 10% discount on first order which was earlier put in archive."

The founder's answers the same day, each picked from Claude's choices: which coupons, "All four (Recommended)"; the 10%'s terms, "As before (Recommended)"; customers who already earned a 5%, "Keep Coins, cancel gifts"; the band, the flip and the navbar's ads, "Back to 10% off (Recommended)".

What it means for the build (migration `20261213090000_coupons_back.sql`):
- **No order saves 5% any more:** Settings' "Every order saves" is empty (`save_pct`, its own "empty = none"). With it empty the bag's card, its bill line, checkout's line, the app's card and Account → Your people at home are gone (the page is a 404), and the server prices no saving. Every table, function, the desk and the daily rate check stay (the rate check also feeds the prices, D-220), so filling the setting in brings it back.
- **What customers earned:** Coins already kept stay theirs and come off their next order. A saving IWC promised to send home and had not sent becomes the customer's Coins on the migration, as the desk's "couldn't send" does, with an email saying Send home stopped (not that the UPI refused it). A past order's page still says where its saving went.
- **The coupons, D-191's terms:** WELCOME10 10% of the bag's subtotal, food included, up to $9, for someone with no paid order on the account or email; SAVE7 $7 from $99; SAVE12 $12 from $150; SAVE20 $20 from $199. A coupon replaces the bulk saving and one worth no more stays off (D-191); the free line reads the bag before it. In the bag only (D-192): the best in colour with Apply, the next with Back to shopping, View all coupons as a sheet; checkout says why the server took one off, with the way back to the bag. Admin → Promotions is back. The app types a code behind "Add a promo code" again. Abroad the coupons stay in US dollars (D-198).
- **The ads:** Home's band says "Get 10% off on your first order" with 10% on the envelope's coin (D-193); the season's dusk flips to "Get 10% off on your first order."; the four ads under the navbar say "10% OFF / first order" again and hide once WELCOME10 is on the bag or the customer has a paid order. Home's product rows stay gone (D-212).
*Interpretation (proposed, confirm when convenient):* "archive" read as off and kept, not deleted; the band's kicker "Bohni · first sale, good price" and the converted gifts' email are Claude's drafts (D-012); a gift a customer paid for before D-208 is left to the desk (none should still be open).
