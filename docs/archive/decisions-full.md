# Decisions log

Append-only. Never edit the meaning of an entry: to change a decision, add a new entry that supersedes it
(`Supersedes D-xxx`) and mark the old one `SUPERSEDED by D-yyy`.

**By:** `founder` = decided by the founder, binding · `approved` = proposed by Claude, approved by the founder ·
`proposed` = Claude's recommendation awaiting founder review. It may change, so don't treat it as final.
Founder quotes are verbatim (typos kept) so later sessions don't reinterpret them.

---

**D-001 · 2026-09-27 · founder: Users, emotion, competition**
Users: Indians living in the US, plus some US citizens. The emotion we resolve is homesickness. We are cutting out
two competitors: slow couriers, and the feeling of owing a favour when asking a relative or friend travelling from India.
> "the target users are Indians residing in USA and some of the native citizens, the emotion we have to resolve is
> home-sickness … the competition that we are cutting by doing this is the couriers which take so long and the
> feeling of debt if someone asks their relative or friend who is coming from india."

**D-002 · 2026-09-27 · founder: Regions are the core concept, all 36 treated the same**
The site revolves around India's states. Selecting one shows that region's clothes and spices and the emotion.
All 28 states **and** 8 union territories are shown, with no distinction between them.
> "Once the user selects a state they will get to see that state's regional clothes and spices and the emotion that we are selling."
> "Show everything don't differentiate between states and ut's"

**D-003 · 2026-09-27 · founder: No operations info on the customer side**
The customer side never shows physical-operations information. IWC presents the inventory as its own. The site is US-based
and hosted in the US. Operations info is allowed only in the admin.
> "don't use any physical work information on the customer side because it is a US based site and I will host it from US,
> you are only allowed to use that kind of info on admin side." · "I will show it on website as mine"
*Interpretation (proposed, confirm at R1 review):* "operations info" = shops/vendors, shop location, sourcing, pickups,
payouts, cycles and export logistics, staff. Customers **may** see: the product's region, its craft/style name, "Made in
India / Imported" (D-004), and an estimated delivery window (D-008). The exact whitelist is in `storefront.md`.

**D-004 · 2026-09-27 · proposed: Honest origin labelling; the old "stealth origin" layer is removed forever**
Product pages show the region and "Made in India". Listings disclose "Imported". Why: it's the concept itself (D-002), and US
FTC textile rules require country-of-origin labels on garments and an "Imported" disclosure in online listings. The
pre-restructure code rewrote tracking and emails to hide India (see tag `pre-restructure`). That must never return.

**D-005 · 2026-09-27 · founder: Order-first supply in cycles**
Shops' pieces are listed as IWC inventory. When a customer in the US orders, the selected pieces are collected from the
shop in that region. Everything is shipped together and delivered. Shopkeepers are paid when their pieces are collected.
One export every 20–23 days.
> "I will be paying the shopkeepers once their selected pieces are taken from them. And they will be taken from them when
> someone ordered it in US. the flow is, I will take inventories from every shop, I will show it on website as mine, people
> place orders, the selected items from inventory will be taken from that state and everything will be shipped at once and delivered."
> "the goods will be exported every 20-23 days from India to US"

**D-006 · 2026-09-27 · founder: Hidden admin on web and app**
Web: the normal site is for everyone. The admin lives only at `/admin` behind credentials and is not loaded for customers. App: the same
app for everyone, and signing in with an admin account loads the admin app. Never shown or explained publicly. Access only for
admin emails.
> "one endpoint will be for the admin panel, if we can decrease the load by not loading admin side for each customer, it
> will only be loaded when the admin hits the /admin and then enter credentials, same for app … when certain email and
> password will be entered the admin app will be loaded. but dont show it publicly … just give that access to admin email."
> (founder brief) "So we need a very optimized admin side as well."
*Implementation (proposed):* the server enforces access (`profiles.role = 'admin'` **and** email in `ADMIN_EMAILS`) on every
admin page, API route and RLS policy. Hiding is only UX. Admin screens ship inside the mobile binary but aren't loaded until
the server confirms the role.

**D-007 · 2026-09-27 · founder: Two operators**
> "One founder operates on US side and one COO operates on Indian side."
*Proposed:* both have `role = 'admin'`. `profiles.desk` (`us` | `india`) picks the default dashboard. COO scope is open: Q-4.

**D-008 · 2026-09-27 · proposed: Delivery estimates come from cycle data and are honest**
Checkout shows an estimated delivery window computed from the open cycle's dates before payment, and it is stored on the order.
If a cycle slips past an order's window, the customer is notified and offered cancellation with a refund. Why: US FTC
Mail/Internet Order Rule (ship within the stated time, or within 30 days if no time is stated; delays need consent). Confirm with a lawyer.

**D-009 · 2026-09-27 · founder: Brand** "The Indian Wholesale Club", short "IWC".

**D-010 · 2026-09-27 · founder: The app shares the web's backend**
One Supabase backend for web + app (the existing setup). Realtime is part of the product ("realtime functional website").

**D-011 · 2026-09-27 · founder: Speed and real tests are top requirements**
> "the existing codebase is very very veryyy slow, loading takes a long time, endpoints take a long time, tests are trash,
> and even building takes a long time."
Performance budgets and the testing strategy are in `engineering.md`.

**D-012 · 2026-09-27 · founder: The docs must stop the model from inventing things**
> "Make the docs in such a way that the model does not hallucinate with its own answers, solutions and context."
Implemented as the rules in `CLAUDE.md`, decision IDs, `questions.md`, and evidence-only status.

**D-013 · 2026-09-27 · founder: Claude may reset the hosted Supabase dev DB** (test data only).
> "yes yes do whatever you feel like would be the best for IWC."

**D-014 · 2026-09-27 · founder: Git**
GitHub `yobslob/The-Indian_Wholesale-Club`, branch `main`. Baseline commit `d5342ae`, tag `pre-restructure` (pushed by founder).

**D-015 · 2026-09-27 · proposed: Keep the stack, rebuild how it's used**
Keep Turborepo + pnpm, Next.js (storefront + admin), Expo (app), Supabase (Postgres/Auth/Storage/Realtime), Stripe (USD),
Resend (email). Rebuild the domain, schema, data access, tests and docs. Why: the slowness comes from usage patterns (`engineering.md`
§Diagnosis), not from the frameworks.

**D-016 · 2026-09-27 · proposed: In code, a state or UT is a `region`**
`state` already means React state and the US address field. UI copy says "state" or "home".

**D-017 · 2026-09-27 · proposed: Customer reads only through `store_*` views/functions**
Base tables that hold vendor, cost or operations data are admin-only under RLS. Customer surfaces read whitelisted
columns through `store_*` views/functions. This makes D-003 structural and testable (INV-1 in `data-model.md`).

**D-018 · 2026-09-27 · proposed: Shops never get logins. · SUPERSEDED by D-102** Founder/COO enter all shop data.

**D-019 · 2026-09-27 · proposed: Claude-drafted content is marked `draft`**
Region greetings, stories and taglines written by Claude are seeded with `content_status = 'draft'`. They are visible in the admin,
and the storefront shows them only after the founder approves them.

**D-020 · 2026-09-27 · proposed: Squash the 13 old migrations into one new baseline** (allowed by D-013).

**D-021 · 2026-09-27 · proposed: Verification runs on the founder's machine**
Claude's sandboxes can't reach npm, so `scripts/check.mjs` is the single verification run. Its output (`.checks/latest.json`)
is the only accepted evidence for build, test and speed claims.

**D-022 · 2026-09-28 · founder: Couriers are also expensive**
Adds to D-001: international couriers are not only slow but also very expensive for Indians living abroad.
> "takes a long time and is very expensive for Indian locals who are abroad."
(founder review comment on `product.md`)

**D-023 · 2026-09-28 · founder: The docs and all `proposed` decisions are approved**
The founder reviewed the R1 docs and approved them. Every entry marked `proposed` above (D-003 interpretation, D-004,
D-006 implementation, D-007 proposal, D-008, D-015 – D-021) now counts as `approved`. Every "current assumption" in
`questions.md` was accepted as the answer (recorded as D-024 – D-036 below).
> "All answers in Questions.md are assumed correctly and yes I do have docker desktop and you have the access for it and yes
> the above markdown is approved you can start."

**D-024 · 2026-09-28 · founder (was Q-1): Order-first only**
Build only the order-first flow (D-005). Keep room for a future faster option through `orders.fulfilment_mode`. Nothing else is built for it.

**D-025 · 2026-09-28 · founder (was Q-2): Retail to consumers.** No B2B or bulk pricing, and no membership. "Wholesale Club" is only the brand name.

**D-026 · 2026-09-28 · founder (was Q-3, first half): No fixed lead times**
Admins enter each cycle's dates (cutoff, estimated export, estimated arrival). Nothing is hard-coded. The US carrier is still open (Q-3).

**D-027 · 2026-09-28 · founder (was Q-4): The COO is a full admin**, with the same access as the founder. `desk` only picks the default screen.
Supersedes the "COO scope is open" note in D-007.

**D-028 · 2026-09-28 · founder (was Q-5, first half): No returns/exchanges flow in the restructure.** SUPERSEDED by D-071. Policy text is still needed before launch (Q-5).

**D-029 · 2026-09-28 · founder (was Q-6): Payout records** hold the method, reference and an optional receipt photo.

**D-030 · 2026-09-28 · founder (was Q-7): Piece unavailable at pickup** → refund that item and notify the customer. No substitutes.

**D-031 · 2026-09-28 · founder (was Q-8): Local Supabase via Docker**
The founder has Docker Desktop. The new schema is developed and tested on local Supabase (`supabase start`) first. The hosted
dev DB is reset only when the app code matches the new schema (R5).

**D-032 · 2026-09-28 · founder (was Q-10, first half): Spice listings stay unpublished** until the FDA facility and labels
are settled (Q-10). Spices can still be drafted in the admin.

**D-033 · SUPERSEDED by D-073 · 2026-09-28 · founder (was Q-11): Sales tax is a flat 8% estimate for now.** Stripe Tax is a later option (F-2).

**D-034 · 2026-09-28 · founder (was Q-12): "Preparing your order"** is the customer-facing status while goods are in India or in transit.

**D-035 · 2026-09-28 · founder (was Q-13): The home page may show "Order by <date>"** for the next delivery window.

**D-036 · 2026-09-28 · founder (was Q-14): USD only, no compare-at prices.**

**D-037 · 2026-09-28 · approved: Keep `node:test` + `tsx` as the unit-test runner**
Supersedes the "Vitest replaces node:test" line of the R1 `engineering.md` (approved in D-023). Why: the baseline test step
took 1.8 s (`.checks/baseline.json`), and Vitest would add a dependency without solving a measured problem. What was wrong
with the old tests was their content, not the runner (they asserted on SQL text).
Status: offered to the founder as "reply only if you disagree"; no objection in the founder's next two messages (2026-09-28).


**D-038 · 2026-09-28 · approved: The order is created from the checkout the server stored, never from the browser**
`POST /api/checkout` prices the bag from the catalog (`checkout_context()`, one round trip), creates the Stripe
PaymentIntent for that exact total and stores the priced checkout in `pending_orders`. After payment the browser sends only
the PaymentIntent id (`POST /api/orders`); the Stripe webhook does the same if the browser never comes back. Whichever
arrives second finds the existing order (`payment_intent_id` is unique). If `create_order` refuses (sold out meanwhile, price
changed, no open cycle), the payment is refunded in full and the refusal is recorded in `failed_reconciliations` (flows.md §3.5).
Why: the old flow re-sent the cart from the browser and trusted it for the webhook fallback.

**D-039 · 2026-09-28 · approved: `/admin` is not named in robots.txt**
Listing it there would advertise it, which D-006 forbids. Admin pages send `noindex` instead (response header set by the
middleware + page metadata). Supersedes the "robots.txt disallows it" line of the R1 `admin.md`.

**D-040 · 2026-09-28 · approved: Shipping charge is a setting, empty until the founder decides (Q-16)**
`pricing_settings.shipping_flat_cents` + `free_shipping_min_cents` (migration 3). While the flat charge is empty, checkout
is closed ("not open right now") instead of guessing a fee (D-012). The dev demo seed sets it to 0 as a placeholder. The
old code's $5.99 / free over $75 / $12.99 express were generic-store numbers, not IWC decisions, and are gone.
The founder then set the values (D-041).

D-038 – D-040 were offered as "reply only if you disagree"; the founder replied "this all was good" (2026-09-28).

**D-041 · 2026-09-28 · founder (was Q-16): Standard shipping is free, express shipping is $8**
Founder, verbatim: "for fast express shipping we can show $8 and for normal we can show free. This is an abstract
information". So both are settings (admin → Settings), not code, and can change. Implemented in migration 4: the
customer picks Standard or Express at checkout; the order keeps the choice (`orders.shipping_method`).
*Interpretation (proposed, confirm with Q-18):* everything still ships together from India every cycle (D-005), so
express can only be faster **inside the US** after the export arrives. Its window = estimated arrival + express days.
Those days are not decided, so express is not offered until they are set (Q-18).

**D-042 · 2026-09-28 · founder (was Q-17): Refunds**
Founder, verbatim: "if the person deliberately cancels the product then dont add tax, we will take the tax money but if
the piece is not available and it's our fault then we do complete refund."
Implemented in migration 4 (the amounts live only in SQL: `item_refund_cents`, `cancel_refund_cents`):
- Piece unavailable at pickup (our fault, D-030): its price after its share of any discount + its share of the tax.
  When it is the last piece of the order, everything left is refunded (incl. shipping): a complete refund.
- The customer cancels (their choice): everything except the tax.
- We cancel (our fault): everything.
*Interpretation (proposed):* cancelling is possible only before the cycle's cutoff (after that, pieces are being
collected; late problems go through the unavailable-piece path). For now an admin cancels on the customer's request;
a self-service cancel button is a coding-phase item. **Compliance check before launch (Q-19):** in most US states,
sales tax collected on a sale that is cancelled has to go back to the customer or to the state; confirm with an
accountant that keeping it is allowed.

**D-043 · 2026-09-28 · Claude, proposed (R6): what the app does itself and what goes through the website's server**
The app talks to the database directly (the user's own session, under RLS) for everything the database can decide on
its own: catalog reads (`store_*`, D-017), the account's own rows, and admin mode (`@repo/db/admin`, refused by RLS for
non-admins, INV-7). Anything that needs a secret goes through the website's server, the same routes the website uses:
checkout and order confirmation (Stripe secret key, D-038) and guest order lookup (service role). A signed-in user's
access token only links the order to the account. So the app holds no secret, and refunds stay on the web panel. Cost:
app admin changes reach the website's cached pages within the 5-minute fallback (B-17).

**D-044 · 2026-09-29 · Claude, proposed (R7): deploys are manual, CI is the gate**
`.github/workflows/deploy.yml` runs only by hand (Actions → Deploy, typing "deploy"), never on a tag push, and builds
the apps on EAS without submitting them to the stores. Why: production does not exist yet (Q-9), the app's bundle ids
are placeholders, and since R7 `next build` no longer repeats lint and typecheck, so a deploy must follow a green CI
run (`ci.yml` runs `check.mjs` against a local Supabase in the runner). Revisit when production is set up.

**D-045 · 2026-09-29 · founder (was Q-20): Cycles close and open on their own; the admin mirrors what happened physically**
Founder, verbatim: "automatically closes and next cycle starts, but the admin should have power to operate online exactly
what he has done physically(such as in cycle 5, 6 items are packed, now cycle 5 is closed and cycle 6 is started, but if
the founder has squeezed 3 more items in cycle 5, we can actually show it as a fast shipping offer to the customer after
confirmation that the item is sent or not)"
*Interpretation (proposed, confirm when C4 starts):*
- At `cutoff_at` the open cycle closes to new orders by itself and the next cycle opens by itself, its dates carried
  forward from the last one (the export rhythm is 20–23 days, D-005); an admin can correct the dates (D-026).
- The admin can move ordered pieces between cycles to match reality: a piece packed into cycle 5 after its cutoff is moved
  from cycle 6 to cycle 5, and the order's delivery window moves earlier through the normal window change (INV-6, D-008).
- The customer is told of the earlier delivery as a "fast shipping" upgrade only after the admin confirms the piece was
  actually sent with that export. Whether that offer is free or paid is not decided.
Supersedes the "Today" gap B-19 once built (C4).

**D-046 · 2026-09-29 · founder (was Q-9, in part): Vercel until launch; domain and support email at the very end**
Founder, verbatim: "I will be running all of this on vercel till the point it goes live, at last when everything is ready
to go live I will buy domain and support mail. we can hold this till last."
So: the site runs on Vercel preview/production URLs until launch; customer emails are built and tested with Resend's
test sender (`ops.md`) and switch to the real domain at launch (C8). Q-9 stays open for the domain itself.

**D-047 · 2026-09-29 · founder (was Q-15): Estimates for the pricing settings until the founder's own research**
Founder, verbatim: "For now take an estimate because I will have to research on everything including the taxes so I will
be updating this before it goes live."
So Claude may fill the pricing settings (FX, freight per kg, duty %, margin %, US delivery days, stale-listing days) with
researched estimates, each **labelled as an estimate with its source and date**, in dev only. The founder replaces them
before launch; a launch check refuses to go live while any value is still marked as an estimate (C6, C8).

**D-048 · 2026-09-29 · founder (was Q-18): Express delivery takes 15–18 days**
Founder, verbatim: "15-18 days". *Open (Q-18, narrowed):* counted from the order date, or from the export's arrival in
the US (how express days work today)? Express stays off until confirmed.

**D-049 · 2026-09-29 · founder: Design direction for the storefront** · PARTLY SUPERSEDED by D-050 (layout below the hero, fonts, no dark mode)
The founder's four prompts, verbatim:
1. "Asymmetric editorial composition with large photographs placed at varying vertical positions. Generous whitespace
   with overlapping image edges and strong visual rhythm. Lenis smooth scrolling with subtle image parallax and slow
   scale transitions. Images gently shift and reveal as they enter the viewport. Minimal typography with a premium luxury
   magazine aesthetic."
2. "Experimental image layout with photographs breaking the traditional grid and extending between sections. Varied
   image widths, offsets, overlaps, and floating compositions. Lenis smooth scrolling with subtle horizontal and vertical
   movement tied to scroll velocity. Soft image scaling and opacity transitions as elements enter the viewport. Clean
   typography and a highly polished interactive feel."
3. "Oversized artwork photography arranged like a contemporary gallery wall. Uneven spacing, offset images, floating
   compositions, and intentional negative space. Lenis smooth scrolling with gentle vertical parallax and
   velocity-based movement. Images reveal through subtle clipping and scale transitions. Minimal typography with a
   sophisticated art-direction aesthetic."
4. "Reduce excessive whitespace and bring visual elements closer together. Increase image sizes and allow sections to
   occupy more of the viewport. Maintain clean alignment while creating a denser, more immersive composition. Keep
   consistent breathing room without large empty gaps. Preserve the premium editorial aesthetic."
Supersedes, for the storefront's scrolling only, the "no animation libraries" line of PR-5 and design.md: Lenis is allowed
because the founder named it. *Proposed guard rails (design.md §Direction):* Lenis and the scroll effects load as one small
client module after the page is interactive, are switched off entirely for `prefers-reduced-motion`, never block
keyboard or screen-reader scrolling, and the speed budgets still hold (`check.mjs http`, first-load JS ≤ 150 KB).

**D-050 · 2026-09-30 · founder: Direction A chosen, symmetric grid below the hero, fonts · fonts SUPERSEDED by D-079**
Founder, verbatim, reviewing the three C1 mockups: "Direction C is absolute trash, no dark mode, B is very mid, A is workable
upon keep the hero section format as is, make everything below it symmetrical (grid wise).  I have attached a photo for the
grid below it. I did not like the available now and pick your home, these are just too big, now I am not asking for very
small but I am saying I didnt even like the design, build it from scratch and think of something creative something that
would look creative, minimilistic, elegant, out of the AI slop box. Also very concerning thing is the very big whitespaces
left on either sides of the screen. Fonts currently very trash very very bad ai looking fonts, use poppins for paragraphs,
must use georgia family according to the placements,montserrat wherever necassery and Inter only for the footer"
The attached grid: four equal columns of rounded portrait photos, each with name, price and an "Add" button, a section
title on the left and a "Discover More" pill on the right. The founder also attached a political map of India's states
and union territories.
What it means for the build: Direction A (`design/mockups/a-gallery.html`); B and C are dropped. **No dark mode** on
customer pages (answers `design.md` §7). The hero keeps A's asymmetric format with Lenis/reveal/parallax (D-049);
**everything below it sits on a symmetric grid**, full width with small side gutters (no centred max-width column).
**Fonts:** Georgia for headings, Poppins for paragraphs, Montserrat for interface text, Inter for the footer only.
Supersedes D-049's asymmetric/overlapping layout rules below the hero; D-049's motion rules and guard rails stay.
*Interpretation (proposed, confirm when C1 step 2 starts):* "Georgia according to the placements" = headings, region
names, section titles, the product title and origin line; Montserrat "where necessary" = navigation, buttons, labels,
product names on cards; product photos 3 : 4 portrait as in the reference; the attached map = the look and the official
boundaries for Home's map, drawn from DataMeet's open data rather than traced from the (copyrighted) image (Q-21).

**D-051 · 2026-09-30 · founder: Mockup v3 - map hover delay, headline options, Helvetica Neue, region and product page sections · Helvetica Neue SUPERSEDED by D-079**
Founder, verbatim, reviewing mockup A v2: "Okay The map section is perfect, its just that when someone hovers over the
states names the map reacts by darkening the actual state in the map, I want this when the user holds the mouse over that
name for at least 700ms, and remove where's home instead send me 10 variations
Also use Helvetica Neue in hero section and the lower headings
When a region is opened I need New arrivals, Most wanted, then an album of photos automatically getting scrolled
horizontally and the user can't interact with this section, then curated for you(I need this in a card) and finally
leaving soon for almost out of stock items.
Then let's come to product description page, It lacks reviews, One full length Image not bigger than screen and then
three stacked images beside it. for save I want a heart button besides the name, and just add to cart button on bottom
where it is right now. Instead of dropdowns on details and size use the plus and minus button also name it size chart.
under the product show the same Similar items grid and curated for you. In the pdp the lower grids cards should be a
little smaller to be minimilistic"
What it means for the build (mockup `design/mockups/a-gallery.html` v3):
- Home: the "Pick your home" section is approved as built. A state name (or stamp) highlights its state on the map only
  after the pointer rests on it for **700 ms**; hovering the map itself stays immediate. "Where's home?" is replaced by
  one of 10 headline options (drafts, the founder picks one).
- **Helvetica Neue** for the hero (headline and hero text) and the section headings below it. Supersedes D-050's Georgia
  for those places; Georgia stays for the logo, the product title, the origin line and stamp captions.
- Region page, below the hero: **New arrivals → Most wanted → a photo album that scrolls sideways by itself and cannot be
  interacted with → Curated for you (in a card) → Leaving soon** (almost out of stock).
- Product page: **reviews**; one full-length photo no taller than the screen with **three stacked photos** beside it; a
  **heart** button beside the name to save; the Add to bag button stays where it is; Details and **Size chart** open and
  close with **+ / −** buttons; below the product, **Similar items** and **Curated for you**, with smaller cards (five
  columns).
- Reviews move from "later ideas" (F-6) into the product; how they work is Q-23.
*Interpretation (proposed, confirm when C1 step 2 starts):* "hero section" = all hero text (label, headline, intro,
delivery line); keyboard focus on a name highlights at once (no delay); the Clothing / Spices choice stays as filter
pills above the region sections; the region's tagline and story stay in the hero. The data behind Most wanted, Curated
for you and Leaving soon is Q-22; Helvetica Neue's web licence is Q-24; the album's accessibility is Q-25.

**D-052 · 2026-09-30 · founder (was Q-21, Q-24, Q-25; part of Q-23): Headline, photo hero, fonts fallback, album, reviews check · fonts fallback SUPERSEDED by D-079**
Founder, verbatim, reviewing mockup A v3: "headline: Miss local Market?
Start here.
Checked by an admin before they appear
use a free look alike of helvetica
no pause button and I want you to play with the grid of the album, be creative
Yes it is OK and whatever is the fallback do it.
Now I feel like the hero section feels very very dull and feels like a presentation. I want you to be very creative with
it and I have sent you a picture we can put this in the background, and put The Indian Wholesale Club vertically word by
word but right aligned in the white space. big text. when the user scrolls down I need an animation of the brand name text
disappearing fading out and at the same time the logo text appearing fading in. Don't delete the current hero section code
btw, save it into archive if nothing works then we will put the current hero section again."
The founder attached a black-and-white photo (a woman in a white embroidered suit and dupatta on a wooden bench, a white
wall to the right) for the hero background.
What it means for the build (mockup `design/mockups/a-gallery.html` v4):
- **Headline:** "Miss local Market? Start here." (shown as written). Replaces D-051's ten options.
- **Hero:** the founder's photo on the left, fading into its own white wall (measured #FBF7F4) that runs to the right edge;
  "The Indian Wholesale Club" stacked one word per line, big, right-aligned on that wall; headline, intro and delivery
  line below it. **Scrolling fades the brand words out while the header logo fades in** (the logo starts hidden). The v3
  hero is kept in `design/mockups/archive/a-gallery-v3.html`.
- **Fonts:** Helvetica Neue where installed, otherwise the free look-alike **TeX Gyre Heros** (GUST Font License) (was
  Q-24). Georgia where installed, otherwise **Gelasio** (open licence). Each fallback downloads only on devices that need it.
- **Album:** no pause control (was Q-25). This is the founder's accepted exception to WCAG 2.2.2 (`design.md`
  §Accessibility); it still stops for "reduce motion" and when off screen. The album becomes a mosaic of mixed photo shapes.
- **Map:** DataMeet India's state boundaries with the visible CC BY 4.0 credit are approved (was Q-21).
- **Reviews:** an admin checks each review before it appears (part of Q-23; the rest stays open).
*Interpretation (proposed, confirm when C1 step 2 starts):* "Yes it is OK" also confirms 3 : 4 product photos; the hero
photo is used only after its rights are cleared (Q-26); the words fade one after another (The → Indian → Wholesale →
Club) and drift up slightly, the drift off for "reduce motion"; on phones the brand name sits under the photo, over its
faded lower edge.

**D-053 · 2026-09-30 · founder: Hero photo as the full background, only the name and the heading · phone fade SUPERSEDED by D-079**
Founder, verbatim: "put the photo as background for the hero section instead of left side, also remove the
subdescription and delivery info just the name and the heading"
What it means for the build: the founder's photo fills the whole hero (cropped to the screen, the face kept in view); the
hero shows only "The Indian Wholesale Club" (stacked, right-aligned, on the white wall of the photo) and the heading
"Miss local Market? Start here." directly under it. No label, intro or delivery line in the hero. Supersedes those parts
of D-052; the scroll fade into the header logo stays.
*Interpretation (proposed):* the delivery window stays visible elsewhere on Home and on every product page (D-008); on
phones, where the photo leaves too little clear wall, a soft dark fade at the bottom carries light text. The photo needs a
high-resolution original for large screens (the file sent is 736 px wide), part of Q-26.

**D-054 · 2026-09-30 · founder: Wider hero photo, behind the nav bar too, no white space · nav on a dark fade SUPERSEDED by D-079**
Founder, verbatim: "that was too much zoomed in, here I generated a new image with bigger background now carefully crop it
such that the photo is the background of hero section and nav bar as well. I don't want any whitespaces."
The founder attached a wider version of the hero photo (1117 × 1409 px, the background extended by image generation).
What it means for the build: the hero fills the first screen edge to edge and the nav bar sits on the photo (no band
above it, no side margins). Crop: the photo covers the screen from about 21 % down, so the wall disc, her head and the
clean wall on the right are all in view; the brand name and heading stand on that wall. Supersedes D-053's layout under
a separate header band.
*Interpretation (proposed):* over the photo the nav bar is white on a soft dark fade at the top (readable over both the
door and the disc); it turns solid ivory with dark text once the photo has scrolled past. On phones the crop shifts right
to keep her and the disc in view. The extended image is derived from the original photo, so Q-26 (rights, and a
high-resolution original) still applies.

**D-055 · 2026-09-30 · founder (was Q-26): Hero crop and label; the hero image is AI-generated and IWC has the rights; C1 build starts · crop and label SUPERSEDED by D-079**
Founder, verbatim: "Instead of starting from 21%, start from a bit more lower so her hand is visible. remove the heading
from there Instead put "Clothing and spices from home" in the same font as it was before getting removed.
Rest is good you can now start the next phase. Also, this is an AI generated image and we do have the rights"
What it means for the build: the hero photo is cropped from 30 % down (her hands in view); the heading "Miss local Market?
Start here." is removed from the hero and the label "Clothing and spices from home" (Helvetica Neue, small caps style as
before) sits under the stacked brand name, which becomes the page's main heading. The hero image is AI-generated and IWC
holds the rights to use it (closes Q-26). The mockup (`design/mockups/a-gallery.html` v7) is approved: C1 step 2 (tokens,
fonts and the storefront built on it) starts.
*Note:* the image file is 1117 px wide; a larger export (about 2400 px) will look sharper on big screens.

**D-056 · 2026-09-30 · founder (part of Q-22, was Q-23): Curated for you, Leaving soon, reviews; region photos**
Founder, verbatim: "Your assumption for curated for you and leaving soon was correct, verified buyers can upload photos and
rest of them only text and ratings. I have addded images for kerala, punjab and rajasthan in design/mocukps/assets(I
didn't know where else to add them) Now start the next phase"
What it means for the build:
- **Curated for you** = pieces an admin picks per region (personalised from saves and views later). **Leaving soon** =
  live pieces with 1–2 left (the "2" is a setting). **Most wanted** stays open (Q-22, narrowed).
- **Reviews:** a rating and text for everyone who reviews; **photos only from verified buyers**; an admin checks each
  review before it appears (D-052).
- Region photos for Kerala, Punjab (two) and Rajasthan were supplied; they go in through the admin Regions page.
*Interpretation (proposed, confirm when reviews are built):* "everyone" = signed-in customers (a review needs an
account); a verified buyer has a delivered order containing that product; the first Punjab photo is its main image and
the second waits for the region album (C2).

**D-057 · 2026-09-30 · founder (was Q-27): Rights to the supplied photos; the kasavu product photos**
Founder, verbatim: "yes I have all the license and permissions, Also I put the kasavu main, full front, full back and
material closeup photos in the assets of design folder. Because I didn't know the process of logging into the admin I
will do it in next iteration, upload these four images in the kasavu product. then work on the next steps"
What it means for the build: IWC holds the licences for the region photos (closes Q-27) and for the four kasavu saree
photos (`design/mockups/assets/Kasavu_main.jpg`, `kasavu_front_full.png`, `kasavu_back_full.png`,
`kasavu_closeup.png`). They go on the (demo) kasavu saree through the admin product page, which gains photo upload now;
the founder signs in to the admin next time (`docs/ops.md` bootstrap).
*Interpretation (proposed):* the main photo is the product's main (cover) photo, in the order main, front, back, close-up.

**D-058 · 2026-09-30 · founder (was Q-22): Most wanted = most pieces ordered in the last 30 days**
Founder, verbatim: "Most wanted = your assumption was correct."
The assumption was the one proposed in Q-22: **most pieces ordered in the last 30 days**.
What it means for the build: the region page gets **Most wanted** between New arrivals and the album (D-051): that
region's live pieces ranked by how many pieces customers ordered in the last 30 days. It is computed from orders in the
database, never typed in or invented (D-012), and it is a count only: no numbers or sales figures are shown to customers.
*Interpretation (proposed, confirm when the section is reviewed):* only paid orders count, and cancelled or refunded
lines do not; a piece needs at least one order in the window to appear (no orders → the section is hidden); ties go to
the newer listing; at most 4 pieces, like New arrivals; sold-out pieces are left out (they cannot be bought).

**D-059 · 2026-10-01 · founder: The six launch regions, the voice for drafted copy, the catalogue**
Founder, verbatim: "1. Delhi, Punjab, Rajasthan, Assam, Maharashtra and Kerala
2. You should draft them but with these instructions strictly(Not a single word should give away the AI tone or AI slop, be human, be relateable, be creative, be out of the box, be frank, be natural)
3. Make a folder or tell me how do I upload for all this inventory and regions.

You will find the inventory to upload in docs/iwc-live-regions-catalogue.md, update all this data written in these specific states and have all the variations of each product, let the inventory fill, don't hold back. Have different colors in all the clothing. btw I ran git push, so now finally proceed to next steps."
What it means for the build:
- **Launch regions:** Delhi, Punjab, Rajasthan, Assam, Maharashtra, Kerala go live first (C2).
- **Drafted copy** (region taglines and stories, product lines) follows the founder's rule above, added to `design.md`
  §Voice. It stays `draft` until the founder approves it (D-019).
- **Catalogue:** every item in `docs/iwc-live-regions-catalogue.md` becomes a listing for its region, with its
  variations; clothing comes in several colours. Photos go in one folder per product (`catalogue/README.md`).
*Interpretation (proposed, confirm when the catalogue is reviewed):* the catalogue has no prices, pieces, sizes or
shops, so those are **dev placeholders** (`is_placeholder = true`, D-012) until real shops are signed up; pantry items
are drafts because spices cannot go live yet (D-032, a database rule); gold and silver jewellery is left out (the
catalogue's appendix makes it a separate founder decision); product names leave out shop and brand names (D-003);
entries that are markets or industries rather than products are left out and listed in `catalogue/README.md`.

**D-060 · 2026-10-01 · founder (was Q-28): Items loved in one state but made in another stay on that state's page**
Founder, verbatim: "Q28,29 are correctly assumed go with your assumed answer"
The assumption was: such items (Lucknowi chikan on Delhi's page; Ilkal, Narayanpet and khun sarees on Maharashtra's)
are listed under the state whose people miss them, and **their description names the real making place** ("Woven in
Karnataka, …"), so origin stays honest (D-004).

**D-061 · 2026-10-01 · founder (was Q-29): No brand names**
Founder, verbatim: (the same answer as D-060) "Q28,29 are correctly assumed go with your assumed answer"
The assumption was: products are listed under their own names (Puneri bakarwadi, Pune poha chivda), never with a
brand or maker's name (MDH, Chitale, Maganlal…), which the store treats like shop names (D-003).

**D-062 · 2026-10-01 · founder: Horizontal rows everywhere, "See all" opens the full list**
Founder, verbatim: "3. I want scrollable horizontal grids everywhere until the user deliberately clicks see all, then take him to the page where all the clothes cards are of that category."
What it means for the build: every product list on Home, the region page and the product page is a row that scrolls
sideways (web and app). A row with more behind it has **See all**, which opens the full list of that category:
`/clothing?state=<region>&category=<category>` on the web and the Browse screen in the app. Region pages show one row
per clothing category. The lists that rows show grow from 4 to up to 12 pieces (Just listed, Most wanted, Curated for
you, Leaving soon, Similar items); this replaces "at most four" in D-058's interpretation.
*Interpretation (proposed):* Most wanted, Curated for you and Leaving soon show their whole list in the row, so they
have no See all; See all pages show 24 cards at a time with "Show more".

**D-063 · 2026-10-03 · founder: The next cycle's dates come from a "days between cutoffs" setting**
Asked: "When a cycle closes by itself at its cutoff, how should the next cycle's dates be set?" Founder picked, verbatim:
"Days setting (Recommended)" (the option read: "A new setting, 'days between cutoffs' (you'd put 20–23, D-005). The next
cutoff, export and arrival all move forward by that many days. Until it's set, it copies the gap between the last two
cutoffs.")
What it means for the build: confirms D-045's interpretation. At `cutoff_at` the open cycle closes to new orders by
itself (pickups created, as an admin cutoff does) and the next cycle opens with the cutoff, estimated export and
estimated arrival moved forward by `pricing_settings.cycle_days`; while that is unset, by the gap between the last two
cutoffs. An admin can correct the new cycle's dates (D-026).
*Interpretation (proposed):* with neither a setting nor two earlier cycles, no cycle opens by itself and Today says so;
if the moved-forward cutoff is already in the past (nothing ran for weeks), it moves forward again until it is ahead.

**D-064 · 2026-10-03 · founder: A piece that leaves earlier is first offered as discounted faster delivery**
Asked: "A piece ordered in cycle 6 gets squeezed into cycle 5's export. After the admin confirms it shipped, what does
the customer get?" Founder, verbatim: "First we offer them a discounted paid faster shipping offer, If they accept then
best, If not we'll just notify them at the last moment that yay it arrived faster."
What it means for the build (refines D-045's "fast shipping offer"): when an admin moves an order into an earlier export
and confirms it went with it, the customer is offered faster delivery for a discounted price (the earlier window, shown
before they pay, D-008). If they pay, their delivery window moves to the earlier one. If they don't, the promised window
stays (INV-6) and, when the order reaches them early, they are told it came sooner.
*Interpretation (proposed):* the offer price is a setting the founder fills (`pricing_settings.fast_offer_cents`); while
it is unset no offer is made and only the "it came sooner" note is sent. The offer stays open until the order ships in
the US. The note never says why it is early (D-003).

**D-065 · 2026-10-03 · founder: A payment that lands seconds after the cutoff still joins that cycle**
Asked: "A customer sees a delivery window at checkout, but the cutoff passes in the seconds before their payment
completes. What should happen?" Founder picked, verbatim: "Let it into that cycle (Recommended)" (the option read: "If
they were priced before the cutoff, the order joins the cycle that just closed, and its pickup is added to the COO's
list. The window they saw stays true.")
*Interpretation (proposed):* only while that cycle is still collecting; once it is packed, the order is refused and
refunded in full like a sold-out item, because the window shown can no longer be kept (D-008).

**D-066 · 2026-10-03 · founder (narrows Q-3): Tracking links for USPS, UPS and FedEx while the carrier is undecided**
Asked: "Q-3: which carriers will ship US orders to customers?" Founder picked, verbatim: "Not decided yet" (the option
read: "Keep typing carrier + tracking number by hand; links for USPS, UPS and FedEx anyway").
What it means for the build: an admin picks USPS, UPS, FedEx or "Other" and types the tracking number; the customer gets
a tracking link for the three named carriers and the bare number for others. Q-3 stays open for label integration (F-1).

**D-067 · 2026-10-06 · founder: Long lists load a page at a time**
Founder, verbatim: "Pagination should be done(wherever needed) everywhere where there are a lot of tons of images which
slows the interface."
What it means for the build: no screen downloads or draws a long list of photos at once. Lists of products show 24 at a
time and load more on request or as you scroll: See all (website: "Show more"; app: the next 24 near the end), search
(website and app: "Show more"). Rows show at most 12 (D-062); the app's Explore reads only those 12 per category
(`store_type_rows`). Admin lists: the website's Catalog has pages of 50; the app's Listings shows 50 with "Show more".

**D-068 · 2026-10-06 · Claude, under D-011 (speed is a feature), proposed: speed and concurrency rules from the audit**
The founder asked for "a deep-dive audit and optimization pass … lightning-fast, highly scalable, and structurally
sound without degrading any image quality or user experience", "a strict cache invalidation strategy so that when an
item sells out, the cached product page updates immediately" with checkout and cart bypassing the cache, smooth app
lists, and app screens that request only the fields they need. What it means for the build (`engineering.md`
§Performance, §Caching, §App specifics; migration 23):
- **Checkout concurrency:** orders no longer wait for each other (`create_order` shares the open-cycle lock instead of
  taking it alone) and lock pieces in a fixed order (no deadlocks). Overselling stays impossible (INV-3).
- **Cache invalidation:** every cached store page carries its own tag. A sale refreshes the pages of what was sold (its
  product page, its region page, Home) on the next request; a cancel and the automatic cutoff refresh the whole store;
  admin changes already did. Checkout, cart, order and account reads are never cached (unchanged).
- **App photos** come resized by the website's own image resizer (the one the website uses, same quality), at the size
  they are drawn, with the original as the fallback. *Cost to know:* the host bills image resizing by the number of
  distinct source photos (Vercel's image optimization); the app asks for the same photos and mostly the same widths as
  the website, so the count barely grows. If you'd rather the app keep downloading originals, say so and it is one line
  (`apps/app/components/photo.tsx`).
- **Payload:** cards carry only what a card shows; the region page carries only the cards it draws; See all and the
  app's Browse read one page plus its counts in one round trip.

**D-069 · 2026-10-06 · founder: A pilot shipment first; Claude sets every number at the high end until the real costs are known**
Founder, verbatim: "We will be doing a pilot Shipping just to test the waters(how deep it is = referring to all the
numbers that we will update once we actually know how much it is costing in each step). Therefore, for now you have to
take charge for carefully putting in all the numbers. consider all possibilities. For starter, we will be working on
higher end on almost all variables" and "Just put every variable in a sorted markdown so I can sort everything out when
I have all the values till then take them by yourself as the higher end."
What it means for the build: every cost and setting gets a high-end placeholder with its basis, listed in one sorted
file (`docs/pilot-numbers.md`) that says where each is changed. Placeholders stay labelled until the founder replaces them
(D-047's labels; the launch check lists them).
*Interpretation (proposed):* "higher end" applies to costs (prices come out safe). It does not apply to sales tax, which
is the state's money, not a cost: tax is charged only where IWC is registered, at the real rate (D-073).

**D-070 · 2026-10-06 · founder (was Q-18, with D-048): Air only; standard goes through the US warehouse, express goes door to door**
Founder, verbatim: "Let's remove the ship scenerio for now, and we are taking by air as default. Normal shipping is
mumbai to us airport to warehouse and then to everyone, express is straight mumbai to us door to door." and "standard is
India to us warehouse to customer, express is india to cusstomer."
What it means for the build: standard = the cycle (D-005): pieces fly together from Mumbai, are received at the US
warehouse and shipped to each customer. Express = the order's pieces go by international courier from Mumbai straight to
the customer's door, outside the cycle, delivered 15 to 18 days from the order (D-048, counted from the order date).
Closes Q-18.

**D-071 · 2026-10-06 · founder (was Q-5): Returns: full refund for our mistakes, otherwise a deduction that grows with time**
Founder, verbatim: "For return see whatever seems applicable to you, as there are a lot of scenarios, if the product is
wrong or damaged(the carrier guy will take photos before handing over), then full return(if there are any mistakes from
our end), otherwise if they return it in a specific window then a specific % of amount will be deducted as fetching cost
and as the time increases the return amount will get shorter. Basically, you consider all possibilities yourself."
*Interpretation (proposed, the founder asked Claude to set it):* wrong or damaged (checked against the courier's handover
photos): everything back, shipping included, reported within 7 days of delivery. Otherwise, unworn and unaltered pieces:
returned within 7 days, 15% kept for fetching; within 14 days, 30%; within 30 days, 50%; after 30 days no returns.
Altered pieces and opened food are final sale. Returned pieces go to the US clearance sale (D-072). Every % and day is a
setting (D-069).

**D-072 · 2026-10-06 · founder (was Q-31): Cancel until the order leaves India; after that, customer care only, with a deduction, and the piece goes to a US clearance sale**
Founder, verbatim: "Show the cancel button until the order isn't left from India, But once it is left remove it and if
the customer calls and talks to the customer care, max solution they will get is refunded with some % deduction for
shipping and then that piece will go to clearance sale in US"
What it means for the build: the customer's own cancel stays on the order page until the order's export leaves India
(statuses confirmed, collecting, packed); collected pieces return to stock. After that only an admin cancels, refunding
the order minus a shipping deduction (a setting), and the order's pieces become US clearance stock, sold from the US
warehouse without waiting for a cycle. Closes Q-31.

**D-073 · 2026-10-06 · founder (was Q-19): Sales tax as the law sets it; the business is registered in New Jersey**
Founder, verbatim: "Again take the numbers by yourself, business is registered in new jersey, I will change the numbers
when I get them." (with D-069: "some tax can be considered as 2-8% legally, so we will charge it as 7% on our website")
What it means for the build: replaces D-033's flat 8%. Tax is charged per delivery state, only in states where IWC is
registered (New Jersey now, 6.625%), and only on taxable items: New Jersey exempts clothing, footwear and food (spices),
so most orders carry no tax. Other states once IWC passes their thresholds (often $100k or 200 orders a year) and
registers. Cancelled orders refund the tax. *Claude's note:* charging tax where IWC is not registered would mean
collecting money it cannot lawfully keep or remit, so the "higher end" goes into prices instead (D-069). Supersedes
D-033. Closes Q-19 (confirm with an accountant before scaling).

**D-074 · 2026-10-06 · founder (was Q-10, Q-30): Spices compliance and the invoice details are in hand; placeholders until after deploy**
Founder, verbatim: (Q-10) "Everything is taken, just as I said insert a placeholder value wherever needed we will sort it
out after uploading it to vercel" and (Q-30) "Yes I have all these numbers, Insert placeholder values for now"
What it means for the build: the FDA registration, US agent, importer and label details, and the exporter, importer,
IEC, GSTIN, EIN, HS codes and Incoterms are settings with placeholders, listed in `docs/pilot-numbers.md`. Spices can be
published once the founder switches "spices cleared" on in Settings (after entering the real numbers); the invoice shows
the entered details. Closes Q-10 and Q-30.

**D-075 · 2026-10-06 · founder: Prices in dollars follow from the rupee price automatically, with live rates**
Founder, verbatim: "Also I need a system which keeps fetching these numbers which change but are provided on the web
such as rates, freight etc. there should be like I insert the product from admin in Indian rupee and then your algorithm
does its thing and then directly shows the price in dollar in Customer's inventory including applying everything."
What it means for the build: an admin enters only the shop price in ₹ (and the weight); the customer price in $ is
computed from every cost setting and the margin, and recomputed when a setting or the exchange rate changes. The
exchange rate is fetched every day from a public source. Freight, duty and courier rates have no free public feed, so
they stay settings with a "last checked" date and a reminder when they are old.

**D-076 · 2026-10-06 · founder (was Q-33): A return is collected from the customer's door, the way it was delivered**
Founder, verbatim: "The company will send someone who will take it back just as he delivered it."
What it means for the build: the customer never ships a return themselves. Once they ask on the order page, IWC
arranges a courier pickup from the delivery address, and the courier takes handover photos as at delivery (D-071). The
piece goes to the US warehouse; it is received there, then refunded or rejected. The order page, the email and the
Shipping & returns page say "we'll collect it from your door"; the admin Returns page asks the admin to book it.
*Interpretation (proposed, confirm before launch):* the pickup costs the customer nothing beyond the share already kept
for a change of mind (D-071), and nothing for a damaged or wrong piece. Closes Q-33.

**D-077 · 2026-10-07 · founder: The logo text: the I of "Indian" inside an outline of India; "Indian Wholesale Club"**
Founder, verbatim: "Just a frontend change in hero section, Instead of plain text logo The Indian Wholesale club I want
as shown in picture, only the outline of india and the text(I of Indian) inside it nothing else. not exactly shown in
this but aligned as it is currently. I was thinking to keep the current text in the logo section as placed just draw an
outline around the I. (Not the whole India obviously we have to cut the right part of it as shown in the picture
reference also change "the indian wholesale club" with "Indian wholesale club")" (with a reference image: a gold
outline of India, "INDIAN WHOLESALE CLUB" over its east side). Then, on seeing the outline drawn in the hero heading:
"I didn't ask for the hero section heading keep it as was in the center without "the", I asked the outline for the
logo text."
What it means for the build: the website's logo text (the header) reads "Indian Wholesale Club", placed as before, and
its I stands inside a gold outline of India whose east is cut away between the I and the "n"
(`packages/shared/src/india-map/mark.ts`, `apps/web/features/shell/logo.tsx`). The Home hero heading stays as it was,
without "The": "Indian / Wholesale / Club". Nothing else from the reference (no rule, ornament or tagline).
*Interpretation (proposed, confirm on sight):* the outline is open on the I's east side, as in the reference: closing
it would run the line through "ndian". The rename covers the logo and the hero heading only; page titles, emails, the
footer and the app still say "The Indian Wholesale Club" (D-009) until the founder says the rename goes further.

**D-078 · 2026-10-07 · founder: The first cycle is a demo round on the placeholder catalogue, then cleared**
Founder, verbatim: "I want to do the first cycle as demo round so Filling the database and inventory photos is very
very hectic can we fetch a database regarding this and fill it? I will clear the data base once demo is completed, I
want to fill exisiting inventory with photos sizes colors reviews of only five states delhi, maharasthra, Kerala ,Assam
and Punjab"
And the founder's choices of 2026-10-07 (asked as options): "Stripe test mode", "Free-licence photos", "Labelled 'Demo
review'", "Everyone, with a demo banner".
What it means for the build: production may carry the placeholder catalogue (catalogue/data) of Delhi, Maharashtra,
Kerala, Assam and Punjab for the demo round, loaded by `pnpm demo:load` and removed by `pnpm demo:clear`; demo mode is
`dev_preview` on, and every store page (and the app's Home and checkout) shows the demo banner. Photos are public-domain
stand-ins from curated collections (museums, stock product photos), checked by eye; a photo that needs credit shows it.
Demo reviews come from demo reviewer accounts, show only in demo mode and are always labelled "Demo review" (the FTC
rule on fake reviews). Payments run in Stripe test mode for the whole round (Vercel and the app switch to test keys);
real money is never taken for a demo listing. Nothing of the demo round is kept after the clear.

**D-079 · 2026-10-08 · founder: The shell (header, banner, footer, app tab bar) and the Home hero, from the design pass; Cinzel and Karla · header colour, "no blur" and heading font amended by D-080**
Founder, verbatim, over four rounds of `design/pages/shell/mockup.html` (2026-10-07 – 10-08; every round's notes are
quoted in full in `design/pages/shell/brief.md` §Rounds):
Round 2: "Remove clothing and spices form header and footers, add about us, instead of account I need three icons
heart(whislisht/liked), bag(cart with the number),  profile(guest or signed in doesnt matter) these three icons should be
there. When search is clicked another page opens, instead as soon as search is hovered it transitions into the search
placeholder pill and when the mouse is taken off it transitions back into the text of search. The Indian Wholesale club
text should be more lower in the hero seciton, remove the clothing and spices from home and replace with(Miss local
market? Start here.) the fonts are very trash change them.
when the hamburger icon is clicked, the whole screen is taken by the sidepanel, instead it should be smoothly opened as a
sidepanel hovering over the homepage and close like it opened, also it shouldn't be mentioned menu and close, the icons
are enough, in webapp of phone, the footer should be very small and minimal,remove extra things"
Round 3: "All fonts are trash, the text is too much big and lower than before I need it in center with right aligned with
the screen and always on the whitish part of the wall whatever the size of the screen is(adjust the size of text
accordingly). the color should be #1D1A17(for hero headline and black for rest) don't add any blur anywhere"
Round 4: "I choose cinzel and karla, also why did you make the header bg solid make it on the photo and you also removed
the fade in algorithm of the logo text in the header, undo it. footer text is fine. let's finalize and go to next steps"
What it means for the build (approved mockup: `design/pages/shell/mockup.html`):
- **Fonts:** **Cinzel** for headlines (the hero name, page and section headings, product titles) and **Karla** for
  everything else (nav, buttons, labels, paragraphs, prices, footer). Two families instead of five. Supersedes the fonts
  of D-050, D-051 (Helvetica Neue) and D-052 (its fallbacks). The logo text keeps Georgia (D-077's India outline is
  fitted to Georgia's I).
- **Header (website):** States · Search · About us, then three icons: heart (saved), bag with its count, profile (the
  same for guests and signed-in customers). Clothing and Spices leave the header and the footer (their pages stay).
  The current section is underlined. **Search** is the word itself: on hover it slides into a search pill and back to
  the word when the pointer leaves, unless something was typed; Enter opens the results page. One row at every width.
- **Phones:** logo, heart, bag, profile and a menu icon; the menu is a side panel from the right over the page (search
  pill, States, About us, then Track an order, How it works, Shipping & returns, FAQ, Contact), opened and closed with
  the same motion, icons only (no "Menu" / "Close" words). The footer on phones is one small block of links (Track an
  order, Shipping & returns, FAQ, Contact, Privacy, Terms) and the credit line.
- **Footer (tablet and up):** Shop (States, Search) · Help · About (About us, Privacy, Terms); the name and line stay as
  they are ("footer text is fine"), so D-077's footer name "The Indian Wholesale Club" stays.
- **Demo banner (D-078):** above the header on every page, never under it; on narrow screens one short line with a
  "Test card" toggle.
- **Home hero:** the header sits on the photo (D-054) and **the scroll fade stays** (D-052): the words fade out one after
  another while the logo fades in, and the header turns cream once the photo has passed. "Indian / Wholesale / Club"
  (#1D1A17, Cinzel) with "Miss local market? Start here." under it (black, Karla) replaces D-055's label "Clothing and
  spices from home". The name stays **on the photo's white wall at every screen size**: right-aligned to the screen,
  centred on the wall, sized to fit it; the photo is cropped 85 % across and 20 % down so phones keep the wall. Nav and
  icons on the photo are black. **No blur anywhere:** no fades, text shadows or soft shadows. Supersedes D-054's white
  nav on a dark fade, D-055's crop and label, and D-053's phone fade.
- **App:** cream tab bar with labels in Karla, the active tab marked by a short brand-colour bar, the bag
  badge in the brand colour; tab roots get a large Cinzel title, pushed screens a back bar.
*Interpretation (proposed, confirm on sight when the shell is built):* "Start here." links to Pick your home on the same
page; the side panel also closes with Escape and a tap on the dimmed page (a flat dim, not a blur); the short banner line
("Demo store. Nothing here is for sale." + "Test card") is approved with the mockup. Known trade-off, raised in round 3 before the
founder chose the header on the photo: at the very top of Home the black nav crosses the dark wall disc on some widths and
reads poorly there.

**D-080 · 2026-10-08 · founder: Home below the hero, the header on the photo as before, Syne for headings, stamp pages**
Founder, verbatim, over three rounds of `design/pages/home/mockup.html` (every round is quoted in
`design/pages/home/brief.md` §Rounds):
Round 2: "Things we finalized are good such as cinzel and karla, placement of the hero heading etc etc rest should be
like it was before(such as before when the header moved down the hero image its bg became colored but smoothly fading in
now it harshly switches colors and also the haeding were in white)" and "let the date be as is". Asked which round-1
changes below the hero stay, the founder chose only "+ button on the photo".
Round 3: "I need pagination in the stamps when they are less than 6 so they look as they are now, but when they are
greater than 6 start pagination and provide two arrows on right and left, with a smooth scroll animation. rest is good
1. Alright for lower headings let's use syne.
2. Blur is fine I asked the no blur for harsh blurs.
now let's move to the next page"
What it means for the build (approved mockup: `design/pages/home/mockup.html`):
- **Header on the Home photo, as built today** (`apps/web/app/globals.css`): white links over the dark band at the top of
  the photo, the logo fading in with the scroll, and a 0.35 s cross-fade to cream once the photo has passed. Amends
  D-079's black nav and its "no blur" line: soft fades and shadows are fine, only harsh blur is out.
- **Headings below the hero in Syne** (section and page headings). Cinzel stays for the hero name, product titles and
  stamp names; Karla for everything else. Amends D-079's fonts.
- **Below the hero, as today** (row of cards with See all and arrows over the photos; Pick your home with the map, stamps
  and names, stacked below 1100 px) with one change: **the add button is a round + on the card's photo**, so the name
  keeps the card's full width; a piece with sizes opens its options.
- **Open now stamps:** up to 6 they sit as today; **from 7, pages of 6** (3 × 2) that slide with a smooth scroll, an
  arrow on each side (hidden at either end) and a page count under them.
- The hero photo keeps its date stamp. On phones the stamp names scale down to fit (Cinzel runs wider than Georgia).
*Interpretation (proposed, confirm on sight when Home is built):* "the haeding were in white" is the header's links (the
hero name stays #1D1A17 on the white wall, D-079); "lower headings" are the section and page headings below the hero; the
page count ("1 / 2") under the stamp pages is added so the arrows are not the only sign of more pages.

**D-081 · 2026-10-08 · founder: The region page, from the design pass**
Founder, verbatim: asked as options (`design/pages/region/brief.md`): state name font "Cinzel (Recommended)"; fixes
"Something else", "Arrows on the jump pills", "Picked for you as a row" (the "something else" was never specified). On
round 1 of `design/pages/region/mockup.html`: "approved, move to next".
What it means for the build: the region page keeps today's layout (D-051, D-062) in the D-079 / D-080 fonts, the state
name in **Cinzel**, section headings in Syne, the rest in Karla, and the + on every card (D-080). Two changes: the
**jump pills get the product rows' arrows** at either end (each hidden at its end; phones swipe), and **Picked for you
is a standard row** of full-size cards filling its box, with arrows when they overflow. Not chosen: the photo first on
phones, merging small categories.

**D-082 · 2026-10-08 · founder: The product page, from the design pass**
Founder, verbatim: asked as options (`design/pages/product/brief.md`): tablet fix "Photos left, info right
(Recommended)"; also "regardless of screen size clicking a photo opens a panel showing full size image providing both
swipe and arrow to move in these photos of the particular product.", "Add to bag stays in view", "Reviews as a row on
phones". On round 1 of `design/pages/product/mockup.html`: "approved, move to next".
What it means for the build: the product page keeps today's layout (D-051) in the D-079 / D-080 fonts (name and origin
line in Cinzel, section headings in Syne, the rest in Karla), with:
- **Tablets (768 – 1099 px):** two columns, the big photo with the three small ones in a row under it, the info box
  beside them. Fixes today's bug there (the info box squeezed to one word per line, the page scrolling sideways).
- **Photo viewer at every size:** any photo opens a full-screen panel over the page at that photo; swipe and arrows move
  through the product's photos, with a count, a close button, Escape and the arrow keys. The small photos open the
  viewer instead of swapping into the big spot.
- **Phones:** a buy bar (name, price and option, Add to bag) slides up while the page's own Add to bag is out of view;
  the review cards are a sideways row under the rating summary.
Not chosen: a swipeable gallery on phones (the big photo and three small ones stay).

**D-083 · 2026-10-08 · founder: The States page is Home's Pick your home; the app screens get their own pass after the website**
Founder, verbatim (asked as options): States page "Same as Home (Recommended)"; app mockups "After the website pages
(Recommended)".
What it means for the build: `/states` is the approved Pick your home block (D-080: map, stamps with pages from 7,
names, search) as its own page, its heading in Syne; nothing else changes there. In the design pass (`design/pages/`)
every website customer page is designed first; then one pass mocks the app's customer screens on the same decisions,
before the admin side.

**D-084 · 2026-10-08 · founder: Clothing and Spices (the See all page), from the design pass · pinned row's blur amended by D-098**
Founder, verbatim: asked as options (`design/pages/browse/brief.md`): "the things that run off edge, give them a very
very little soft blur, not too harsh", "Filters stay on screen", "One Filter button on phones". On round 1 of
`design/pages/browse/mockup.html`: "I don't want both the regions and categories to pin but just the region. In phone,
when the user scrolls down the filter panel changes to a circular button of the icon only. Rest approved, move onto
next".
What it means for the build: `/clothing` and `/spices` keep today's page (D-062, D-067, D-068) in the D-079 / D-080
fonts with the + on every card, and:
- **Soft edge:** where a pill row runs off the screen, its end fades into the page under a very light blur (about
  1.5 px), only on a side that has more.
- **Only the state row pins** under the header while the grid scrolls; the category row scrolls away with the page.
- **Phones:** one pinned Filter bar (button + what is chosen and the count) opens a side panel from the right with the
  menu's motion (D-079): State and Category as lists with counts, the current ones ticked, Clear; choosing a row applies
  it and closes the panel. Once the page is scrolled the bar shrinks to a round icon-only button in the same place.
The grid's columns stay as today (2 below 1280 px, 4 from 1280).

**D-085 · 2026-10-08 · founder: The search page, from the design pass**
Founder, verbatim: asked as options (`design/pages/search/brief.md`): "Count with the words", "No dead end on no
results", "Something to start with", "Icon button on phones". On round 1 of `design/pages/search/mockup.html`: "the
state cards in search page should have the stamp as they are looking very stale. rest approved move onto next".
What it means for the build: `/search` keeps today's page (D-067) in the D-079 / D-080 fonts with the + on every card,
and: a **count with the words** under the box ("24 pieces for “saree”", "1 state and 6 pieces for “kerala”"; draft
wording, approved with the mockup); matching **states shown as the D-080 stamps** (not plain cards); on **no results**,
today's message, then the open states as stamps and the Just listed row; on an **empty search**, the same two blocks;
on **phones**, a round search icon inside the right end of the box instead of the Search button.

**D-086 · 2026-10-08 · founder: The bag, from the design pass**
Founder, verbatim: asked as options (`design/pages/bag/brief.md`): "Photo on each line", "− 1 + instead of a dropdown",
"Bag slides in as a panel", "Empty bag isn't blank". On round 1 of `design/pages/bag/mockup.html`: "approved, move to
next".
What it means for the build: `/cart` keeps today's page in the D-079 / D-080 fonts, with a **small photo on each line**
(it and the name open the product), **quantity as − / number / +** within today's 1 – 10, and an **empty bag** that
shows the open states as stamps and the Just listed row under its sentence. **The header's bag icon opens the bag as a
side panel** from the right with the menu's motion: "Your bag (n)", the lines, Subtotal and the shipping line, Checkout
and "View bag" (`/cart`); an empty panel shows only the sentence and its link. Prices are still checked by the server at
checkout (D-038).

**D-087 · 2026-10-08 · founder: Checkout as phone → delivery → payment, and the thank-you page, from the design pass**
Founder, verbatim: "I don't want to shove the signin or any details from the customer anywhere on the website, I only
want it when the user deliberately goes to profile or if the user checks out, so we will show it like a part of the
process, first we will only ask for number putting the us +1 with flag by default, when number is done we will ask for
name pincode(fetch us city automatically by pincode) and address, when both are done then we will show payment
methods." Also chosen: "Bag beside the form", "Quiet header", "Fuller thank-you page"; email "Ask email in step 2
(Recommended)"; phone "No code, just the number (Recommended)". On round 1 of `design/pages/checkout/mockup.html`:
"Instead of underlined change, replace it with edit. rest is good, proceed onto the next".
What it means for the build (`/checkout`, `/checkout/success`; the order is still priced and created by the server,
D-038):
- **No sign-in or personal-detail prompts** anywhere on the website except Profile and checkout.
- **Three steps on one page**, each opening when the one before is done; a finished step folds to one line with an
  **Edit** button (not an underlined "Change"): 1. **Phone**, +1 with the US flag by default (required; delivery
  contact only, no code sent); 2. **Delivery**: full name, email (confirmations and guest tracking, as built), ZIP code
  with the city and state filled in from it (editable; an unknown ZIP asks for them), street, apartment (optional),
  promo code behind "Add a promo code"; "Continue to payment" prices the bag on the server; 3. **Payment**: Standard /
  Express with each window (D-041, D-070), Stripe's payment form, "Pay $…".
- **The bag beside the steps** from the start (photos, lines, subtotal; shipping, tax, total and the estimated delivery
  once priced); on phones a "Bag (n) · $…" bar at the top opens it.
- **Quiet header** on checkout: the logo and "Back to bag"; a one-line footer.
- **Thank-you page:** today's text, then the pieces with photos, the total and the estimated delivery window.
*Interpretation (proposed, confirm when built):* "pincode" is the US ZIP code; the ZIP → city lookup's source (a bundled
ZIP list or a lookup service) is chosen at build time.

**D-088 · 2026-10-08 · founder: Order tracking, from the design pass**
Founder, verbatim: asked as options (`design/pages/order/brief.md`): "A real timeline", "Status card on top", "Photo on
each item", "Lookup in a card". On round 1 of `design/pages/order/mockup.html`: "approved, move to next".
What it means for the build: `/orders/lookup` puts the order number, email and "Find my order" in a centred card with
"Both are in your order confirmation email." (draft wording, approved with the mockup). `/orders/[number]` opens with a
**status card** (order number, the customer status in the heading font, the estimated delivery window, and a "Track the
parcel" button with the carrier's link once shipped, D-066), a **timeline** Confirmed → Preparing your order → Shipped →
Delivered drawn as a line that fills to the current step with each reached step's date from the order's updates (none
for cancelled or refunded orders, as today), and **a photo on each item**. The faster-delivery offer, the cancel / keep
choices and returns stay as built (D-042, D-064, D-071, D-072).

**D-089 · 2026-10-08 · founder: The profile (account) page, from the design pass**
Founder, verbatim: asked as options (`design/pages/account/brief.md`): "One profile page, sections", "Orders as cards",
"Heart to unsave", "Sign in on the profile page". On round 1 of `design/pages/account/mockup.html`: "change the big
buttons of edit and remove with icons of pencil and minus in the corner of the card, rest is approved, move to next".
What it means for the build: what the profile icon opens is **one page with four sections**, Orders · Saved ·
Addresses · Your details (a list on the left on desktop, pill tabs on phones; each section keeps its own address), Sign
out at the foot. **Orders** are cards (the first piece's photo with "+n", number, placed date and delivery window, the
status as a label, the total; the card opens the order page, D-088). **Saved** uses the standard cards with a **filled
heart on the photo that removes** the piece. **Addresses** are cards with Default and "Make default", and **Edit and
Remove as a pencil and a minus icon in the card's corner**; "Add an address" opens today's form. **Your details**: the
email, full name, phone, Save. **Signed out**, the profile page itself shows a sign-in card (email, password; "New
here? Create an account" turns it into account creation with full name) instead of a jump to `/login` (D-087).
The two one-line leads on the sign-in card are draft wording, approved with the mockup.

**D-090 · 2026-10-08 · founder: Writing a review, from the design pass**
Founder, verbatim: asked as options (`design/pages/review/brief.md`): "Tap the stars", "The piece at the top", "Photo
tiles", "Opens as a panel". On round 1 of `design/pages/review/mockup.html`: "approved, move to next".
What it means for the build: "Write a review" on the product page **opens the form as a side panel** over the product
(the menu's motion; signed out, the sign-in card first, D-089); `/account/reviews/[productId]` keeps the same form for
links from outside. The form shows **the piece at the top** (photo, name, option · state), the rating as **one row of
five large stars** (tap or arrow keys, "n of 5" beside it), and for verified buyers **photo tiles** with previews, × to
remove and "+ Add photo" (hidden at the limit of 4). Fields, limits, texts and the thank-you / already-reviewed states
stay as built (D-051, D-052, D-056).

**D-091 · 2026-10-08 · founder: Signing in, from the design pass**
Founder, verbatim: asked as options (`design/pages/auth/brief.md`): "Forgot password", "Show password eye", "Email code
instead" (also "Nothing else" ticked; read as the three). On round 1 of `design/pages/auth/mockup.html`: "approved, move
to next".
What it means for the build: `/login` and `/signup` show the profile's sign-in card (D-089) centred, with an **eye** in
every password field to show / hide it, **"Forgot password?"** (email → "Send reset link" → "Check your email" → the
link opens "Set a new password", typed twice), and **"Email me a sign-in code"** as a second way in (email → a 6-digit
code in six boxes that a paste fills, "Resend code", "Use a password instead"). Creating an account stays as built
(full name, email, password; then "Check your inbox to confirm your email, then sign in."). Supabase Auth sends the
reset and code emails; their templates are written in the IWC voice before launch. New wording is draft, approved with
the mockup.

**D-092 · 2026-10-08 · founder: The info pages as a glass panel on the same page, from the design pass**
Founder, verbatim: "In the info pages I don't really need a whole new page to open, I just need a glass tab which opens
on the same page(whichever page it is clicked on) with a cross button". On round 1 of `design/pages/info/mockup.html`:
"need the cross to be smaller, rest approved move on".
What it means for the build: About us (header, side menu) and the footer's info links open a **frosted-glass panel over
the current page** (a soft blur of the page behind, D-080; the page dimmed a little) with **tabs** for About us · How it
works · FAQ · Shipping & returns · Contact · Privacy · Terms, FAQ answers that open with + / −, and a **small × (32 px,
with a 44 px tap area)**; Escape or a click outside also closes it, with the same short fade and lift both ways. On
phones it is a glass sheet rising from the bottom (about 90 % of the screen). The content stays as written (drafts until
approved, D-019; About and Contact still to be written).
*Interpretation (proposed, confirm when built):* each info page keeps its URL (emails, checkout notes, search engines and
legal links need them); opening a tab updates the URL and Back closes the panel; a direct visit opens Home with that
panel showing.

**D-093 · 2026-10-08 · founder: The not-found and error pages, from the design pass**
Founder, verbatim: asked as options (`design/pages/errors/brief.md`): "Header and footer on them", "Somewhere to go", "A
line in our voice", "Proper buttons". On round 1: "nah remove the stamps, search and just listed from there". On round
2 of `design/pages/errors/mockup.html`: "approved, move to next".
What it means for the build: the not-found page (`app/not-found.tsx`) and the error page (`app/(store)/error.tsx`) carry
**the normal header and footer**, a heading, **one line in the IWC voice** ("We looked everywhere, even under the bed.
This page isn't here." / "That's on us, not you. Try again, and if it keeps happening, give it a few minutes."; drafts
approved with the mockup) and **real buttons** ("Back to Home"; "Try again" and "Back to Home"). Nothing else under the
message.

**D-094 · 2026-10-08 · founder: The customer emails, from the design pass**
Founder, verbatim: asked as options (`design/pages/emails/brief.md`): "The IWC look", "Photos of the pieces", "A useful
footer". On round 1 of `design/pages/emails/mockup.html`: "We will give them a tracking link which will take them back
to website tracking page, rest is good".
What it means for the build (`apps/web/lib/email/`): every customer email keeps its wording (D-059 drafts) in a new
frame: the cream page, the logo with the gold India outline at the top (sent as an image), the message in a card with
a heading, Syne / Karla where the email app allows web fonts, the button in the brand colour; **small photos of the
pieces** in the order confirmation and the item-unavailable email; a **footer** with Track your order · Shipping &
returns · Contact, "You're getting this because you ordered from The Indian Wholesale Club. These emails are about your
order only." and the support email (Q-9). **The shipped email's tracking link opens our order page on the website**
(`/orders/[number]`, D-088, where "Track the parcel" goes on to the carrier), not the carrier's site. Nothing
operational appears (D-003).

**D-095 · 2026-10-08 · founder: The app's customer screens, from the design pass**
Founder, verbatim: "now the app screens can be done in one go, all the pages, i believe you". On round 1 of
`design/pages/app/mockup.html`: "approved".
What it means for the build (`apps/app/app/`): every customer screen follows the approved website decisions (D-079 –
D-094) in the app's own patterns: the cream tab bar (Home · Explore · Bag · Saved · Profile) with a brand bar over the
active tab and the bag count; large Syne titles on tab roots and back bars on pushed screens; Home's photo with the name
on the wall, then Just listed and Pick your home; Explore's States as stamps, Clothing and Spices as rows, search with the
count; Region, Product (viewer, buy bar, reviews row), Browse (round Filter button, filter panel); the Bag tab (photos,
− 1 +; the app has no bag panel, the bag is its tab); Checkout as phone → delivery → payment with Stripe's PaymentSheet;
the thank-you and order screens; Saved with hearts that remove; Profile signed in (Orders · Addresses · Your details,
Track an order, About us & help, Sign out) and signed out (the sign-in card with show password, forgot password and
the email code); About us & help as the glass sheet; the error state. **Write a review opens the D-090 form as a sheet
in the app** instead of sending the customer to the website.

**D-096 · 2026-10-08 · founder: The web admin, from the design pass**
Founder, verbatim: "now let's design the admin higly effieciently so keep your eyes out for everything considerable. The
admin panel should be lightweight yet highly designed productively." Chosen (all offered, `design/pages/admin/brief.md`):
"Grouped nav with counts", "Quick find (Ctrl+K)", "Your own time zone", "Plain status chips", "Today as a work queue",
"Orders: search + bulk", "Order page: actions that apply", "Confirm money actions", "Cycle progress bar", "Pickup
checklist by shop", "One-step new listing", "Shop price → live $ price", and "Also make the uploading easy, so that I can
upload multiple photos on gallery grids at once, also the products listings uploadings." On round 1 of
`design/pages/admin/mockup.html`: "approved and move on".
What it means for the build (`apps/web/app/admin/`, `apps/web/features/admin/`; still server-rendered and light, D-011;
never linked from the store, D-006):
- **Frame:** a sidebar grouped by job (Daily: Today, Orders, Cycle, Listings, Payouts · Catalog: Products, Regions,
  Reviews, Promotions · People: Customers, Vendors, Returns · Insights, Settings) with live counts of what waits; a top
  bar with **quick find** (Ctrl+K: orders by number / name / email, products, customers, vendors), the desk's clock in
  both zones and the live dot. Phones: a top bar with the menu, find and the title.
- **Times** in the admin's desk zone (US: New Jersey, India: India) with the other zone beside them, never UTC.
- **Status chips** in plain words and colours for orders, payments and pickups.
- **Today:** the open cycle's countdown to cutoff with its progress and totals; Needs attention; the admin's desk as a
  work queue (count, the job, one button to it), the other desk below; live orders.
- **Orders:** search, status chips with counts, ticked rows get a bulk bar (Mark shipped asks one tracking number per
  order; Mark delivered); pages of 50.
- **Order page:** the order on the left (pieces with photos and pickup state, customer with tap-to-call, the timeline in
  plain words with customer-visible lines marked); on the right only the actions possible now, the main one first, and
  the money; **every refund and cancel confirms** with the exact amount and the customer's email.
- **Cycle:** Open → Collecting → Packed → Exported → Arrived → Fulfilling → Closed as a bar with dates and the next step as
  the main button; pickups as one card per shop (Call, WhatsApp, Map, progress, big Picked / Unavailable).
- **New listing in one step:** a photo grid that takes many photos at once (drag to reorder, first is main, alt text
  under each, upload progress), the web address from the name, the type's fields, options with pieces and weight, the
  shop price ₹ with the dollar price shown live (D-075), Save draft / Publish; on a phone, the camera or many from the
  gallery. **Add many:** a batch of photos becomes drafts (drag to group), one row each for name, category, vendor,
  shop price (→ $), pieces; "Create n drafts".
- The other sections take the same frame, chips, tables and confirm boxes; codes in titles (orders, cycles) in Karla.

**D-097 · 2026-10-08 · founder: The app's admin mode, and building the whole design pass**
Founder, verbatim, on round 1 of `design/pages/appadmin/mockup.html`: "Let's build all this".
What it means: the app's admin mode is approved as drawn (five tabs Today · Orders · Cycle · Listings · More with counts;
quick find; the desk's clocks; plain chips; the order's main action at the bottom and the Pack & ship sheet; cycle
progress and pickups by shop; New listing with the camera or many from the gallery, Add many, drafts showing what each
needs; Payouts that confirm; Vendors with Add a vendor; refunds and the catalog-wide sections stay on the web panel).
And every approved design of the pass (D-079 – D-097) is now to be built, in the phases of `plan/coding-plan.md`
§Design pass build, each verified with `node scripts/check.mjs` before it is called done.

**D-098 · 2026-10-08 · founder: No blur on the pinned state row; the ZIP lookup from our own list**
Founder, verbatim (asked as options): "Soft fade, no blur (Recommended)"; "Our own list (Recommended)".
What it means for the build: on Clothing / Spices the **pinned state row** ends in a soft fade into the page **without
a blur** (blur on anything sticky re-blurs the page every scroll frame, `engineering.md` §Budgets); the category row,
which scrolls away, keeps D-084's very light blur. Amends D-084 for the pinned row only. Checkout's ZIP → city and state
(D-087) comes from **a US ZIP list kept on our server** (GeoNames' free postal-code data, CC BY 4.0, credited on the
privacy page): no outside service at checkout and no customer data sent anywhere.

**D-099 · 2026-10-09 · Claude, under D-011 (speed is a feature) and D-068, proposed: the second speed audit, after the design pass**
The founder asked for the audit again now that the frontend is built: "now that frontend is also setup, do this
again", "find and optimize everything which should be optimized". What it means for the build (`engineering.md`
PR-3, PR-5, PR-6, §App specifics; migration 31):
- **Admin counts are made in the database.** The Orders chips, Today's order counts, the shops to pay and the cycle
  card counted rows the API had sent, and the API sends at most 1,000: past 1,000 orders they would have shown too few,
  with no error. Now each is one count in SQL; indexes added for the admin's busiest filters.
- **Smaller pages, same look:** the India map on Home and States is written compactly (the very same points, about 40%
  less text); the product page's photo viewer, review form and sign-in card load when first opened instead of with
  the page.
- **Smaller app download:** the app carries only the one icon font it uses instead of all 19.
- **Saved pieces** show the newest saved first again (website and app); the order was lost between two reads.
Left as it is, on purpose: checkout's locking and overselling guard (D-068) re-checked and unchanged; the cache
refresh after a sale (D-068) unchanged. *Option for later, not built:* the app reads the catalogue straight from the
database on every screen, while the website shares one cached copy among all visitors; sending the app's catalogue
reads through the website's cache would take that load off the database at scale. It changes D-043's split (the app
calls the website only for what needs a secret), so it waits for the founder.

**D-100 · 2026-10-10 · founder: Product photos: the close-up is the real photo; the details say the model photo is AI-generated**
Founder, verbatim: "You are right the close up of material will be the original photo dropped by the retailer.
labelling will be done and added in the details section above the size chart which will contain how it should be
washed and the photo is ai generated, where the cloth is actually originated from etc etc"
Context: the product photo pipeline proposed by Claude (D-101): each clothing piece gets a three-view card, Front and
Back worn by an AI-generated model, and a Material close-up.
What it means for the build:
- **The Material close-up is always the original photo** of the piece. It is never generated, never upscaled (upscalers
  invent weave detail) and never edited beyond a crop and a white balance.
- **The product page's Details** (the section above the Size chart, `storefront.md` §The product page) carry the care
  (how to wash it), a line saying the model photos are AI-generated, and where the cloth comes from.
*Interpretation (proposed, confirm when the pipeline is built):* "where the cloth is actually originated from" is the
honest origin line that already exists ("Made in India · from <Region> · Imported", D-004), never the shop (D-003);
the AI line shows only on pieces that have an AI-generated photo, and the photos themselves carry no badge. Who takes
the photos ("dropped by the retailer") is Q-34.

**D-101 · 2026-10-10 · Claude, proposed: The product photo pipeline runs on the founder's GPU, free models only**
The founder asked for the best free / open-source way to turn raw shop photos into a three-view product card without
paid AI and without risk to the website or app, then: "Now try whatever you want to from my gpu". Proposed after a
spike on the founder's laptop (RTX 4060 8 GB, 16 GB RAM; numbers in `plan/current.md`, verification log 2026-10-10):
- **Where it runs:** a batch worker on the founder's machine, never on Vercel or in the app. Drafts wait in the admin;
  nothing goes live until a person picks and approves a photo. Customers only ever get the finished image files.
- **Capture (admin app):** three guided shots per piece (front, back, close-up) on a plain sheet with nothing touching
  the garment, each piece of a set shot on its own; the app checks size, brightness and blur after each shot.
- **Steps:** BiRefNet cutout (MIT) → FLUX.2 [klein] 4B (Apache 2.0) puts the garment on a fixed synthetic house model,
  front from the front photo and back from the back photo, 3 – 4 candidates → the garment's colour matched back to the
  real photo → Real-ESRGAN ×2 (BSD-3). FASHN VTON v1.5 was tried and set aside (lost tone-on-tone embroidery, sheer
  fabric and flares; its human parser is non-commercial).
- **Not used:** models whose licence forbids commercial use (IDM-VTON, CatVTON, OOTDiffusion, RMBG-2.0, FLUX.2 [klein]
  9B, 4x-UltraSharp), hosted free tiers that would send shop photos to a public service (D-003).
- **House models are synthetic**, never a real person's likeness without a signed release.
Not built yet. Open before it is: the house models' look, locking the model's face across photos, and a folded
(not draped) saree, which the spike did not test.

**D-102 · 2026-10-10 · founder (was Q-34): Vendors get their own sign-in; the photo pipeline is approved · Supersedes D-018**
Founder, verbatim: "Let's add another role in this website, now there will be customer, admin and retailer. I have
attached a reference pipeline, don't take it as the final word. This is just an example, make the final one according
to yourself. 1. The shop name is never going out to customers. 2. yes pipeline is good just make sure if we can still
somehow make it productive and efficient, also engaging for the retailer as most of them are not that sharp in
education and technology. 3. keep the admin uploading part as is(but there is no staff for that purpose) and the
retailer role will give access to uploadings. 4. we will keep 6-7 models in our assets 5. remove the extra data that we
downloaded in this process which we'll never need."
And the founder's choices of 2026-10-10 (asked as options): where vendors work "Both" (a phone web link and the app);
sign-in "qr/link is the main choice but also provide a very small option of join as a vendor? on main sign in page for
the us stores trying to partnership with iwc", then "Retailer sign-in page only (Recommended)" for that option and
"Both" for who may ask to join (shops in India now, US stores as a later decision, Q-35); what a vendor sees "Sold:
keep it ready", "Money owed / paid (₹)", "The AI model photos" (not the customer price); language "English + each
region's language". The attached reference (a FastAPI server, a task queue and storage on the laptop) is an example only.
What it means for the build (design in D-103):
- **Three roles:** customer, admin, vendor (the founder's "retailer"; glossary). A vendor's owner signs in and uploads
  their own pieces; the admin's listing flow stays as it is. D-018 is superseded.
- **The vendor's name never reaches customers** (D-003 unchanged): not in the store, its page source, emails or API
  replies.
- **A vendor sees** their own pieces and whether each waits, is live or needs a retake; pieces ordered and to keep
  ready for collection (the piece and count only, never who bought it); money owed and paid in ₹; the AI model photos of
  their pieces. Never customers, other vendors, the customer price or IWC's costs.
- **Where:** a hidden phone web page first, then a vendor mode in the app. **Sign-in:** a one-time QR code or link made
  by an admin. **"Join as a vendor?"** only on the vendor sign-in page, never on a customer surface.
- **Languages:** the vendor screens in English and the vendor's region's language.
- **Photos:** the D-101 pipeline is approved; 6 – 7 house models are kept in our assets.
*Interpretation (proposed, confirm when V1 starts):* every vendor upload stays a draft until an admin approves it,
picks the photo and sets the price; translations drafted by Claude are marked draft until someone fluent checks them
(as D-019); a join request is reviewed by an admin, and the COO meets the shop before it gets a QR code.

**D-103 · 2026-10-10 · Claude, proposed: How vendor accounts and the photo worker are built**
Under D-102, D-101, D-003, D-006 and D-011:
- **No server on the laptop.** Supabase stays the only backend: a vendor's phone uploads straight to private storage
  and saves a draft through database functions; a `photo_jobs` table is the queue. The GPU worker on the founder's
  laptop signs in as its own limited account, takes jobs when the laptop is on, uploads the candidate photos and marks
  the job done. Vendors can upload when the laptop is off; nothing on the internet depends on it.
- **Access is enforced in the database:** `is_vendor()` (role `vendor`, account active, linked to one vendor); every
  vendor read goes through `vendor_*` functions that filter by the caller's vendor and return whitelisted columns; base
  tables stay admin-only. SQL tests prove a vendor cannot read another vendor, a customer, an order's buyer, the
  customer price or costs (INV-10).
- **Hidden like the admin:** `/vendor` on the website (`noindex`, never linked from the store), its code loaded only
  there; vendor mode in the app only after the server confirms `is_vendor()`.
- **Made for shop owners:** one job per screen, big buttons, pictures before words; the three photos one at a time with
  an outline to follow and an instant "too dark" / "blurry" check; then category, fabric, sizes and pieces, and the shop
  price in ₹; statuses as pictures (waiting · being made · live · sold · keep ready); the AI photo shown when ready.
- **Storage kept small:** photos shrink on the phone before upload; candidates not picked are deleted once an admin
  picks one; the raw front and back are deleted after approval; the close-up is kept (it is published, D-100).
Phases V1 – V6 in `plan/coding-plan.md` §Vendor accounts.

**D-104 · 2026-10-10 · founder: The house models are the founder's own; two poses, two photos**
Founder, verbatim: "I do not want any of these models, I will be providing my own AI generated licensed models free to
use. I have provided one as w_1 as initial and w_1_green_kurti_set as the output. I want these two poses only as
different images. I have provided one example for you to see, I will be giving 6 female and 4 male models soon."
What it means for the build: the ten candidates Claude generated are dropped (and `make_house_models.py`); the house
models are the founder's images (`design/mockups/assets/w_1.jpg` is the first), each holding two poses side by side:
facing front, and from behind with the head turned. The worker splits each into its front and back pose
(`tools/photo-worker/prepare_house_model.py`) and every piece gets two separate photos, one per pose: the front photo
from the vendor's front photo, the back from the back. 6 women and 4 men (amends D-102's "6 – 7").
*Interpretation (proposed, confirm on the next results):* the look follows the example output
(`w_1_green_kurti_set.jpg`): a warm cream plaster wall, matching ethnic footwear, small earrings for women; no bindi or
other jewellery is added. The founder confirms the images are licensed for commercial use (the example carries an
image generator's corner mark, which our photos do not copy).

**D-105 · 2026-10-10 · founder + Claude, proposed: The vendor integration as built; women_black chosen**
Founder, verbatim: "I updated all the models I want. You will find them in mockups/assets/women_black. Now, You have
to try the kurti and saree set on each model so 24 photos(6 kurti front, 6 kurti back, 6 saree front and 6 saree back)
in total. Then we will compare them with the women_white the previous model photos we had, Women_black should work
better because it has more skin but let's see. After all this you should finish up this integration, code whatever is
left, and make sure in the last that everything is ergonomic, productive and efficient without loosing any quality or
experience."
What it means for the build (the founder's expectation held, `plan/current.md` log 2026-10-10):
- **House models: `women_black`** (6 women, separate front and back files). `women_white` let its white bodysuit into 4
  of 6 saree back views; `women_black` into none. The 4 men are still to come (D-104).
- **Built without a mockup round** at the founder's word ("code whatever is left"): the vendor web and app, the admin's
  Vendor pieces and House models, the product page's Details (`vendor.md`, `admin.md`, `storefront.md`).
*Claude's choices in it (proposed, the founder confirms or changes):*
- A kurti or top photographed alone is shown over plain matching trousers (it came out as a short dress).
- The colour fix also corrects dark garments and up to two colours of a piece (a saree and its blouse).
- The product page's words "Made in: India, from <Region>" and "The photos on a model are AI-generated from real photos
  of this piece; the close-up is a real photo." are drafts (D-012).
- The vendor screens' 11 Indian languages are Claude drafts until someone fluent checks each (D-102); the switch offers
  English, Hindi and the shop's region language, not all twelve.
- The app's vendor sign-in has no visible link anywhere a customer looks (D-003): it opens from IWC's app link
  (`iwc://vendor-login?code=…`) or the website's QR link works in the phone's browser.

**D-106 · 2026-10-11 · founder: A third product type, Home & gifts (amends D-002)**
Founder, verbatim: "Now clear the whole inventory from production website and introduce spice, and then insert this
inventory accordingly." (with the catalogue file `india_regional_products_master_with_photos.csv`), and the founder's
choice of 2026-10-11 when asked what to do with its Pooja, serveware and decor rows: "Add a 'Home & gifts' type".
What it means for the build: besides clothing and spices, each state sells **Home & gifts**: Pooja & spiritual items,
thaali & serveware, handicrafts & decor (product type `home`, three categories, tax class general). It gets its own
See all page and a place in the menus, the region page and search, like Spices. Everything else in D-002 stands.
*Claude's choices in it (proposed, the founder confirms or changes):* the route `/home-and-gifts` and the menu label
"Home & gifts"; Pooja items are described plainly, as objects, never as blessings or promises.

**D-107 · 2026-10-11 · founder: Spices are introduced on the store**
Founder, verbatim: "introduce spice" (in the message of D-106).
What it means for the build: "Spices are cleared" (`pricing_settings.spices_cleared`, D-074) is switched on, so pantry
listings can be live. D-074's FDA and label details stay placeholders in Settings until the founder enters them.

**D-108 · 2026-10-11 · founder: The production inventory is replaced by the master catalogue, as placeholders**
Founder, verbatim: as D-106, and the founder's choices of 2026-10-11: "No photos for now", "Placeholder rupee prices",
clear "Everything".
What it means for the build: everything listed on production goes (the demo catalogue with its photos, demo reviews and
demo orders, and the founder's own "Demo saree" draft); settings, states and cycles stay. The master catalogue (2,880
rows, 36 states, built by another AI tool) goes in as placeholder listings (`is_placeholder`, D-012), shown while demo
mode is on (D-078), cleared with `pnpm demo:clear`:
- names and one-line details from the file, as drafts; its "Ecommerce_Popularity_Trend" claims ("Amazon bestseller"…)
  are never shown, and its photos are not used (61 generic pictures reused across 2,880 items);
- the shop price in rupees is the low end of the file's range where it has one, a category band otherwise, and the
  dollar price follows from the pricing engine (D-075);
- sizes and colours are the catalogue's placeholder sets by category; stock and shops are placeholders;
- "Top 10 Most Ordered" is not a category: those rows mark each state's picks (the newest and Curated for you).

**D-109 · 2026-10-11 · founder: The pilot price follows the shop's own price (Amazon → door)** · formula SUPERSEDED by D-119
Recorded on 2026-10-12 from migration `supabase/migrations/20261011120000_pilot_pricing.sql`; the founder's words
were not filed when it was built, so the numbers below are the ones that migration saved as the founder's.
While the pilot runs, a piece is bought from an Indian online shop, repacked and sent to the customer by courier, so
its price is: India cost = shop price × (1 + India handling %); landed $ = India cost ÷ effective rate + packed kg ×
shipping allocation (₹/kg ÷ effective rate); price = (landed × (1 + margin %) + card fee per payment) ÷ (1 − card fee
%), rounded up to .29 / .49 / .79 / .99. The effective rate is the day's rate less the safety buffer (D-075).
Numbers: India handling 10%, shipping allocation ₹1,461/kg, margin 50%, buffer 4%, card fee 3.4% + $0.30;
shipping is free and the smallest order is $149.99. Replaces D-075's formula while the pilot runs; the retailer model (D-005) keeps
its settings.

**D-110 · 2026-10-12 · founder: Pilot listings come from Indian online shops; "spice" becomes "food"**
Founder, verbatim: "the final model of my website is retailer to customer(which you will find in the docs). Before
doing that I will be running some pilot shipments. Therefore, I will be putting such inventory on the website which
will be directly linked to products already on the web. For example a saree on myntra will be listed on my website
too so as soon as the us customer orders it, I will order it to my hub and as soon as it reaches my hub(1-10 days) I
will ship it to US by air(8-11 days), So now sort me some way in which I can put up all those products onto my
website(with their original photo, description and their current price on its website.)" · "Update spice with
food/edibles or whatever name because its not just spices its everything like mdh masale bhujiya and everything." ·
"clean the codebase in a formatted way and keep things how you want them to be."
What it means for the build:
- **Import from shops** (`/admin/import`, admin only): an "Add to IWC" bookmark reads a product page in the admin's
  own browser (Myntra, Amazon India, Flipkart, any shop with schema.org data); pasted links are read by the server
  where the shop allows it. The admin checks state, type, category, the details customers must see, photos and sizes,
  then saves. Photos are copied into our storage; the shop's price is the shop price (`shop_price_paise`) and the
  dollar price follows D-109. Importing the same page again updates that listing's price, sizes and check date.
- The source (`products.source_url`, `source_site`, `source_checked_at`, `source_in_stock`) and the online shop's
  vendor (`vendors.online_site`, one per shop and state) are admin-only (D-003). The cycle's pickup cards link to the
  page, so a sold piece is ordered there to the hub.
- The product type `spice` is renamed `food` (label "Food", page `/food`, `/spices` redirects); "Food is cleared"
  replaces "Spices are cleared" (D-074). Brand names on imported listings are kept as the shop shows them (this
  narrows D-061 to IWC's own listings).
- The codebase was cleaned for shorter sessions: history moved to `docs/archive/`, `docs/plan/current.md` is a short
  status, the failed 2,880-row master catalogue loader (D-108) is removed.
*Claude's choices in it (proposed, the founder confirms or changes):* the name "Food"; 5 pieces offered per size by
default (the shop's own stock is unknown, so this is only a cap until the next price check); the state is never
guessed silently (a pre-filled guess from well-known craft names, confirmed by the admin, D-004). The hub timings
(1–10 days to the hub, 8–11 days by air) are the founder's; customer delivery dates still come from cycle data (D-008).

**D-111 · 2026-10-12 · founder: Margins by product type; small orders pay their charges instead of a minimum; the free-delivery bar** · margins amended by D-119
Founder, verbatim: "we also figured out some amazon types numbers, which consists of 10% safety buffer on Indian side
then a dynamic(50% on clothing, 25% on edibles and 60% on home and decor) profit margin which basically includes all the
taxes and costs and yet saves us some profit. We have to handle and figure this out in a dynamical solution. The package
side is clear as it will be around 5kg or more because the minimum shipment we have set is 149.99$ so the user has to
select 3-4 items. And don't do the "you can't order below 149.99", instead add charges and show it like shipping charges
and retailer charges and they both will cover the cost if a single package has to be ordered from india to usa just keep
the profit margin on below 149 orders low so they don't overprice. and strikethrough the shipping charges and retailer
charges as soon as cart goes above 149 but silently we are adding all those costs in the item itself. So basically keep
it profit productive in each case without getting too overpricy. On a little note I have added how a little popup should
look like once the user has added one item. this popup will keep showing dynamically how much the user needs to add for
free shipping" (with a screenshot of a bar: "Add ₹72 more to unlock FREE DELIVERY", a progress line, "CART 1 ITEM", the
item's photo and an arrow).
What it means for the build (migration `supabase/migrations/20261012120000_pilot_charges.sql`):
- The pilot price (D-109) takes the product type's margin: clothing 50%, food 25%, home & gifts 60% (Settings, one
  field each; `margin_pct` is the fallback). India handling stays the 10% buffer. Every automatic price follows.
- D-109's smallest order goes. Below the free-shipping line ($149.99) the bag, checkout and the order show
  **Shipping** (one courier parcel of the bag's weight at the founder's quoted rates, ₹2,242 for the first kg and
  ₹678.50 for each further kg incl. GST, less the shipping already inside the item prices) and **Retailer charges**
  (the shop's delivery to the hub and the packing of one parcel), both with a low small-order margin and card fees.
  From the line up both show struck through and "Free": the item prices carry the costs. `store_bag_charges()` works
  them out where the weights are (INV-1); checkout charges them on the server.
- The **free-delivery bar**: once a piece is in the bag, a card at the bottom of every store page (web) and above the
  tabs (app) says how much more unlocks free delivery, with a progress line, the bag count and the newest photo; it
  opens the bag. In the brand colour, not the screenshot's blue.
*Claude's choices in it (proposed, the founder confirms or changes in Settings):* the small-order margin 10% and the
retailer charges ₹150 per parcel (labelled estimates); the shipping allocation inside prices stays ₹1,461/kg (the
2 kg slab, D-109) although the founder expects parcels around 5 kg, so heavier parcels earn a little more; a promo that
takes a bag under the line brings the charges back; express (D-070) has its own fee and no small-order charges.

**D-112 · 2026-10-12 · founder: Card fees are inside the margins; the small-order charges are fixed and show $0.00 when waived** · formula SUPERSEDED by D-119; charges amended by D-123
Founder, verbatim (asked why prices came out high): "The prices are a bit off, I don't know what factor is affecting
that but Clothing is always off by 2 or 3 dollar and food products are expensive by 60 or 70 cents. Change something
so this fixes." Claude found the card fee (3.4% + $0.30, charged on every piece) added on top of the type margin and
asked whether the margins already cover card fees: "1. yes."
On checkout: "We don't have to make the shipping and retailer charges variable, they basically do not change. As soon
as 149.99 hits they both get strike through and instead of free show 0.00." Asked for the two amounts (today's
charges for one piece): "2. yes 18.79 and 1.99 works".
What it means for the build (migration `supabase/migrations/20261012140000_fixed_small_order_charges.sql`):
- The pilot price is landed × (1 + the type's margin), up to .29 / .49 / .79 / .99: no card fee on top. Every automatic
  price follows (the kurta of D-109 goes from $39.29 to $37.49, the 250 g food pack at 25% from $9.29 to $8.79).
  `card_fee_pct` and `card_fee_fixed_cents` stay as columns for the retailer model (D-005) and leave the pilot's
  Settings.
- Below the free-shipping line ($149.99) any bag with a piece from India pays **Shipping $18.79** and **Retailer
  charges $1.99**, whatever its weight (Settings, `small_order_shipping_cents`, `small_order_retailer_cents`). From the
  line up both are struck through with **$0.00** beside them, never "Free". D-111's courier rates, parcel handling and
  small-order margin go. Checkout's summary shows both charges from the first step (tax after the address).
- "$0.00" replaces "Free" wherever a shipping amount is shown (bag, checkout, shipping choice, orders, the email).
Supersedes D-111 in part (the charge formula and "Free"; its type margins and free-delivery bar stay).

**D-113 · 2026-10-12 · founder: Home's moving album of all of India; the header's Search grows into a search bar**
Founder, verbatim: "On the home page, move just listed under the map section, in place of just listed will be replace
a moving global grid." Asked what the grid is: "by a moving global grid i mean the same as the individual states have
it." with this art direction: "Oversized artwork photography arranged like a contemporary gallery wall. Uneven spacing,
offset images, floating compositions, and intentional negative space. Lenis smooth scrolling with gentle vertical
parallax and velocity-based movement. Images reveal through subtle clipping and scale transitions. Minimal typography
with a sophisticated art-direction aesthetic."
And: "make the search button visible and bigger and minimalistic. (swap states and search button) as soon as the person
scrolls down the search button will animate into a long search bar."
What it means for the build (migration `supabase/migrations/20261012150000_home_album.sql`):
- Home (web): hero → the album → Pick your home → Just listed. The album is the region pages' drifting mosaic (D-051,
  D-052, `features/regions/region-album.tsx`) fed by `store_home().album`: the states' album photos first, one state
  at a time in turn, then the main photo of each state's newest pieces the same way, up to 30. It opens with the
  site's clip-and-scale reveal and floats with a gentle parallax (Lenis and both effects already ran site-wide, D-049).
- Header (web, tablet and desktop): Search · States · About us. Search is a 44 px pill with its icon and word; once the
  page is scrolled it grows into a long search bar (also on hover, focus and while typing); still on reduced motion.
*Claude's choices in it (proposed, the founder confirms or changes):* products fill the album while few state photos
exist (it stays not clickable, like the states' album); phones keep search in the menu; the app's Home keeps its order.

**D-114 · 2026-10-12 · founder: Checkout saves the address and offers the saved ones**
Founder, verbatim: "Also fix how once I Sign in and make one payment after going through those 3 steps it should be
saved as an address which can be used again and if there is already an address saved it can be used, look into this
part and how the functioning is broken."
What was there: checkout never read the saved addresses and never saved the one used; addresses lived only on Profile →
Addresses. Orders were linked to the account when signed in.
What it means for the build:
- Signed in, `/checkout` reads the customer's email and saved addresses on the server (`features/checkout/saved-details.ts`).
  The default (else the first) fills the delivery form and its phone fills step 1, so checkout opens at Delivery; the
  other saved addresses are radio cards above the form, and "A new address" empties it.
- A signed-in customer's paid order adds its address to their saved addresses unless the same street, unit and ZIP is
  there; the first one becomes the default (`rememberOrderAddress`, called once when the order is created; a failure
  is logged and never fails the order).
*Claude's choices in it (proposed):* the phone is saved with the address; the app's checkout is unchanged (its orders
save the address too, but it does not offer saved ones yet).

**D-115 · 2026-10-12 · founder: The pilot is made to order: no cycles, delivery 12 – 18 days from the order** · amends D-008
Founder, verbatim: "you have to know now there is no cutoff in pilot now because as soon as the user  orders I buy it
from the specific website and ship it to us so there is no cutoff or cycles, for now it should show delivery in 12-18
days. For now take all control over yourself dont ask me to do anything and fix checkout"
Why checkout stayed closed: it opens only with a delivery window, which came from an open cycle (D-008).
What it means for the build (migration `supabase/migrations/20261012160000_pilot_made_to_order.sql`):
- Settings → Standard delivery: "Pilot, made to order: delivery days from the order" 12 to 18 (`pilot_delivery_days_min`,
  `_max`). While both are set, every window the store shows (home stamps, product pages, checkout) is today + those
  days with no "order by", and a standard order needs no cycle: none on the order, its pieces on the pickup list at
  once (like express, D-070), to be ordered online (D-110). Emptying either day brings the cycle model back unchanged.
- Non-negotiable 4 now reads: delivery dates come from cycle data or, in the pilot, from its days in Settings; never
  hard-coded. Standard shipping is set to $0 where it was empty (D-041), which also kept checkout closed.
*Claude's choices in it (proposed):* the window counts calendar days from the order date; express keeps its own days.

**D-116 · 2026-10-12 · founder: A polish pass on every element before launch (website and app)**
Founder, verbatim: "Everything is live and working, now we have to design the exisiting frontend sleekly because we are
at the last step of going live now we have to design this website professionally and I am not talking about big
changes, I am talking about all the individual elements, their ergonomics, their usability and design, the minimilism,
their interactivity, for e.g. the free delivary bar card is too big, it should be like a pill and the filling bar
should be more creative like it should show a light glow filling up as soon as user adds something. This was just an
example, you have to find things yourself in website, webapp and phone app. also remember to keep these designs
flabbergasting and new such as we did in the grid(floating composition, lenis smooth scrolling with gentle vertical
parallax, velocity based movements, art direction aesthetic similarly find more of these and apply wherever applicable)
we don't necessarily have to make the website too much but we can find a lot of scope of designing in different parts
of the website."
What it means for the build: layouts stay as approved (D-079 – D-098); single elements get sharper, smaller and more
alive. Motion follows design.md's guard rails (CSS or the Web Animations API on the web, Reanimated in the app; nothing
for reduced motion; only transform and opacity in loops).
- **Free-delivery pill (web and app):** D-111's card becomes a 56 px pill: the newest photo in a circle with the count,
  one line of text, a chevron. The pill is the meter: a soft light fills it from the left with a glowing edge that
  breathes, flares each time the bag grows and gives way to one sheen at the line. The bag's summary shows the same
  meter as a slim line under "Add $x more for free delivery". Phones say "more for" instead of "more to unlock".
- **Adding to the bag:** the piece's photo flies in an arc to the header's bag, which bounces, and its count pops. The
  product page's Add to bag flips to "✓ Added" for a moment; its quantity dropdown becomes the bag's − / + stepper.
  The card's + turns a quarter on hover; once added it fills with the brand colour, the check draws itself and a ring
  ripples out.
- **Bag page:** the totals and Checkout sit together under the prices' column on wide screens (Checkout was at the far
  edge from the totals); primary buttons give under the finger.
- **Header:** the links' underline draws in from the left.
- **Velocity drift:** product grids' columns and the cards of sideways rows fall behind or run ahead by their own
  amount while the page scrolls fast (Lenis's velocity, at most 24 px, half on phones) and close again as it settles.
- **Section headings** of the rows rise out of a mask as they come into view; "See all" gets an arrow that nudges.
- **Region page:** the sticky section pills follow the reader: the section in the middle of the screen has its pill
  filled in ink, slid into view.
- **Product page:** Details and Size chart open smoothly and the + folds into a −; "In stock" has a slow breathing dot;
  the region · type · category line gets even spacing.
- **Region page greeting:** the greeting in the state's own script writes itself in, left to right, as the page opens.
- **Checkout:** a finished step's check draws itself and the next step's content rises in.
- **Panels and fields (web):** the menu's links and the bag panel's lines slide in one after another as the panel
  opens; a text field being typed in gets a soft brand halo.
- **App:** the same free-delivery pill above the tabs (Reanimated; the glow is drawn with layered halos so Android
  shows it too) and the same meter line in the Bag's summary, whose Subtotal now lines up with the rows under it. The
  tab bar's brand marker glides to the chosen tab, the current tab's icon is filled and springs, the bag count pops
  when it grows. The card's + squeezes under the finger and springs back filled with the brand colour. Explore's
  States · Clothing · Food · Home & gifts are sized by their words, so "Home & gifts" is no longer cut off.
*Claude's choices in it (proposed):* everything above; each is its own small change and can be undone alone.

**D-117 · 2026-10-12 · founder: The free-delivery bar fills sideways; phones get Search for Saved; layout fixes** · amends D-116, D-079
Founder, verbatim: "1. I want the same thing in the free delivery pill but currently it is a vertical line, I want a
horizontal bar which fills up. 2. The frame bleeds on the website, make it responsive properly(it might be due to the
grid or I dont know) 3. a subtle whitish cloudy blur can be seen on both ends of the grid on home as well as the state
page, remove that 4. On almost every page there is white empty space below the footer. 5. In phone view there is no
search icon replace the wishlist with search icon when clicked it takes over the navbar. 6. find more crashes"
What it means for the build:
- **Free-delivery pill (web and app):** D-116's light fill with a vertical glowing edge goes. Under the pill's line of
  text a slim bar fills from the left: a glowing head at its end that breathes and flares on each add, and a shimmer
  running through the filled part; full at the line, then one sheen across the pill. The bag's summary uses the same
  bar in brand on cream.
- **No sideways bleed:** photos below the fold wait for their reveal at 106 %, and Home's full-width album at 106 %
  pushed the page 43 px past the window (production, 1440 wide). The page now clips anything wider than the window
  sideways (`overflow-x: clip` on html and body; sticky still works).
- **No fade at the album's ends:** the album's mosaic (Home and state pages) no longer fades out to the page colour at
  its left and right ends.
- **The footer ends the page:** on a short page the main part grows so nothing shows under the dark footer, and the
  room kept for the free-delivery pill is the footer's own padding instead of the page's.
- **Phones (under 768 px):** the header's heart becomes a search icon; a tap grows a search bar over the whole header
  bar (circle reveal from the icon, field focused, × or Escape closes, Enter opens /search). Saved moves into the menu
  panel's big links. Wider screens keep the heart.
- **Found broken (item 6):** on production every info link (About us, How it works, FAQ, Shipping & returns, Contact,
  Privacy, Terms) fell back to a full page load instead of the glass panel (D-092): Vercel's 5-minute re-render of the
  cached intercepted route answered 404, and each page view also sent seven failing prefetches. The panel routes now
  render on request and links to info pages are not prefetched.

**D-118 · 2026-10-13 · founder: Auto-sourcing from targets, variants of every kind, a weekly price and stock check**
Founder, verbatim: "Alright all of your csv is approved, your rules are correct, drop the held items, and now although
we have to preserve the bookmark process for the admin, but we will have to smartly automate the inventory ingestion,
so make something which picks the category say himachali rajma then finds it on the web then only adds those pieces to
iwc which provide under 2-3 days delivery for e.g. zepto, blinkit, bigbasket, instamart, amazon, flipkart, myntra for
clothes, oyela, nishorama, offduty. Also one addition, generalise the category on items like, different colors for
clothes, different types for edibles like i found different types which i attached. make something for this and also a
weekly check strictly on prices and stock of everything, if it changes on indian website(linked to product in backend)
then it changes on iwc too. Be very smart, optimal and efficient about this process." (with a screenshot of Amazon's
"Flavour Name" picker: Assorted, Chocolate Malai, Crushed Peanut, Malai and Mawa Malai Chikki, each with its own price).
The approved list is the state bestseller list of 2026-10-12 (282 products after the 14 "can't ship yet" rows were
dropped: Indian rice, fresh mithai, mustard oil).
What it means for the build (migrations `supabase/migrations/20261013090000_auto_sourcing.sql`, `..._0100_variant_prices`,
`..._0200_sourcing_worker`; the runner `tools/sourcing-runner`; the rules in `packages/shared/src/sourcing/auto`):
- **Targets** (`/admin/import/auto`): a name, the words to search and to require, a state, a type and category,
  a tier. The list is added from a CSV (the bestseller list's columns).
- **The sourcing runner** runs on a PC in India whose browser has the hub's address set on each shop. Per target it
  searches every enabled shop of that type side by side; keeps results that are the target (the target's words, and
  no other form of it: rajma masala is not rajma), in stock and reaching the hub within **3 days**; puts the same
  product on several shops together (the others are backup sources); reads the best pages and adds up to 3 listings,
  different brands first, each with all its items as variants and its photos copied. A page that shows its own
  delivery date (Amazon, Flipkart, quick commerce) must show one within the limit; shops whose pages don't (Myntra
  without a pincode, Shopify shops) count as the founder's 2–3 days. The bookmark import stays as it was and now keeps
  the page's variants with their own prices too.
- **Variants of every kind**: a variant's options are colour, flavour, type (`style`), pack and size; the product page
  shows one row per option that differs. A variant can have its own shop price (`product_variants.shop_price_paise`)
  and is priced from it at its own weight; the product shows its lowest variant price.
- **The weekly check**: every sourced listing (found or imported by hand) is read again every 7 days, each page once.
  Prices follow the shop; a variant sold out on its shop stops selling (pieces already ordered stay reserved) and comes
  back when the shop has it again; the cheapest in-stock source within the delivery limit is the one the India desk
  orders from; a new flavour or pack on the page becomes a new variant; a page unreadable twice stops that source.
- None of it reaches customers (D-003): sources, shops, targets and runs are admin and worker only, and the listing's
  words are cleaned of every mention of the shop, delivery, returns and offers.
*Claude's choices in it (proposed, the founder confirms or changes in the admin):* 3 listings per target; a price that
rises more than 60% or falls more than 50% since the last check is held for an admin instead of followed (a wrong pack
or a page error, not a real price); 5 pieces on sale per variant while the shop has it (D-110's cap); 40 targets per
daily run; a target with nothing found is searched again after 30 days; new listings wait as drafts until an admin
publishes them ("go live by themselves" is a switch), and go live only with a photo and every detail customers must see.
Nishorama's shop address (`nishorama.com`) and its platform are assumed until the first run shows them.

**D-119 · 2026-10-14 · founder: The pilot price in two recipes, a profit guard, and a bulk saving that stops at a cap** · small food amended by D-120, D-122; restored by D-125
Founder, verbatim: "we are close enough to the pricing still we are running in loss as we have a risk of going
underpriced, we have to tune the pricing more. The flow of indian product price, then 10% indian safety buffer, then air
shipping and then 50% margin on overall is working but we still have to keep the price in mind. Figure something out
smartly that the price tunes in more." Asked how US duty is paid: "It should get paid in the 50% profit margin". After
the first tuner: "why are you stressing out on customer ordering just one snack of 90rs 100g when he definitely has to
pay 20$ shipping so why are you charging the 3.49$ to 4.49$ 2. then the mid range are good 3. then the heavy ones as more
and more and heavier total bag gets, you decrease the total cost, instead put a saturation point after which no matter
how much the customer is adding orginal price will be totaled(the customer will have a notion that the more they add the
more discount they will get.) rest is good, I feel like we wont be going in loss in any condition." The founder's own
formula: "Adjusted shop price = Shop price ÷ 0.90 Shipping cost = Weight in grams ÷ 100 × ₹146(constant shipping) Total
cost = Adjusted shop price + Shipping cost Selling price in INR = Total cost ÷ Category factor (food 0.75, clothing 0.50,
home decor 0.40 margins) Selling price in USD = Selling price in INR ÷ USD exchange rate". Then: "Okay give me the final
tuner which uses my formula but smartly on clothes and home decor and your very smart tuner on food." and "yes this
good now lay off a bit of cheaper foods and everything is good to go after making push the changes".
What it means for the build (migration `supabase/migrations/20261014090000_pilot_pricing_two_recipes.sql`):
- **Clothing and home & gifts** take the founder's formula: (shop ₹ ÷ 0.90 + g ÷ 100 × ₹146) ÷ rate, then ÷ (1 − margin):
  clothing 50%, home 60% of the price. A **taper** eases the margin on expensive pieces (clothing down to 38% from $20 to
  $150 of cost, home to 45% from $15 to $100), so a ₹12,000 lehenga is $296.49 instead of about $367.
- **Food** takes the cost-by-cost tuner: (shop ₹ + ₹15 fee) × 1.10 ÷ rate + billed kg (140% of the label) × the courier
  rate card (₹2,242 first kg, ₹678.50 each further kg, ₹1,050 per parcel) over a 5 kg parcel ÷ rate, × 1.25.
- **The profit guard** on every piece: duty is paid from the margin, as the founder said; a price is lifted only where
  the margin cannot pay US duty (clothing 22%, food 16%, home 13%, on what the customer pays) and the 2.9% card fee and
  still leave the minimum profit ($4 a piece for clothing and home, 8% of the price; food 4% and no dollar minimum, the
  "lay off a bit of cheaper foods").
- The exchange rate keeps its 4% safety buffer (D-075) and prices keep the .29 / .49 / .79 / .99 ending (D-109).
- **Bulk saving:** from the free-shipping line ($149.99) up, 10% of the amount over the line comes off the bag, up to
  $25; after that, pieces add at full price. The bag, checkout and the free-delivery bar (web and app) show it; checkout
  works it out on the server and the order keeps it inside its discount (`orders.bulk_saving_cents`, admin view).
- **Settings** lists every number in the groups above, with a profit check that reprices sample pieces and bags as they
  are typed. The small-order charges stay $18.79 + $1.99 (D-112).
*Claude's choices in it (proposed, the founder confirms or changes in Settings):* the duty rates (US MFN + India's 10%
Section 301 tariff; de minimis is suspended), the ₹1,050 per parcel (box + customs clearance), the food fee, parcel kg
and billed weight are estimates labelled in Settings until real bills replace them; duty is counted on what the customer
pays (a duty-paid parcel to a shopper is usually valued so), the safe side; the taper points, the minimum profits and
the bulk numbers come from the tuner the founder approved; customer order pages and emails show the bulk saving inside
"Discount" (the admin's order page shows it apart). Supersedes D-109's and D-112's formula; D-111's margins now mean a
margin of the price for clothing and home.

**D-120 · 2026-10-14 · founder: Small food on $1.99 – $3.99, and every draft published**
Founder, verbatim: "Alright Although I wanted to achieve total of 3000 items from all over india, but let's publish all
of these 307 drafts, also before this little update about this, some articles mostly like masala and very small priced
articles are shown 4.29, 7.29 which actually are of 1.99, 2.99,3.99 so limit them in this range, smartly"
What it means for the build (migrations `20261014120000_small_food_shelf.sql`, `20261014120100_publish_drafts.sql`):
- **The small-food shelf.** A food piece (each variant on its own) costing at most ₹200 at the shop and weighing at most
  250 g is priced on whole-dollar steps: **$1.99, $2.99, $3.99**. Its goods are priced as in D-119 (shop ₹ + fee, × 1.10,
  ÷ rate, × 1.25), plus only **half its shipping share** (a small bag pays its courier through the small-order charges,
  D-112), then up to the next step and at most $3.99; never below what its goods cost after duty and the card fee, and
  never dearer than its own D-119 price (raised to $1.99). At ₹96.30: ₹50 · 100 g $1.99, ₹90 · 100 g $2.99 (was $3.99),
  ₹100 · 100 g $2.99 (was $4.29), ₹100 · 200 g $3.99 (was $6.79), ₹150 · 250 g $3.99 (was $8.49). Heavier or dearer
  food, clothing and home keep D-119. All five numbers are in Settings (Small food shelf); an empty one turns it off.
- **What it costs (the profit check shows it):** a bag of only shelf packets past the free-shipping line loses (60
  packets of ₹90 · 100 g: −$14.85, the courier on 8.5 kg is not paid by $2.99 packets); the 20-piece pantry bag drops
  from +$22 to +$5; a bag of packets with clothing still makes money (12 packets + 2 kurtas: +$23.74).
- **Publish all drafts** (Products → Drafts): every draft with a photo, an active option and a piece to sell goes live
  at once, each on its own (food is refused only while not cleared, D-074); the rest stay drafts and are counted. Demo
  listings and US clearance pieces are not touched. Drafts go live even without every detail customers see (fibre and
  care, ingredients and allergens, material): the result counts them, to be finished on the product page.
*Claude's choices in it (proposed, the founder confirms or changes in Settings):* the ₹200 and 250 g limits, the 50%
shipping share, the steps a dollar apart (the founder named $1.99, $2.99, $3.99), skipping drafts with no photo, no
option or nothing to sell. The 3,000-listing goal is noted; the sourcing runner's targets and listings per target set
how fast it is reached (D-118).

**D-121 · 2026-10-14 · founder: Myntra ₹600 – ₹1,600 clothing for every state; the state tag optional; cheap home pieces priced right**
Founder, verbatim: "Alright now we have to target the 600-1600rs market (myntra clothing) and fill the inventory list,
keep the state tag optional on a product, if there is no tag, don't show it. And this  market should fill in all states
Also you have literally capped the home and decor items minimum at 60$ now disposables, toilet rolls, basket, 15-20$
things everything is listed around 60$ fix that."
What it means for the build (migration `20261014140000_all_india_and_bands.sql`):
- **The state is optional.** A listing may have no state (an *all-India listing*). The store never shows one for it:
  no state on its card, its page, the bag, orders or emails; the origin line reads "Made in India · Imported". It is
  never given an invented state (D-004).
- **All-India listings fill every state:** each state's page and See all show them after the state's own pieces (the
  counts include them); the page is `/states/india/<slug>`.
- **Targets with shops, a price band and a number of listings:** a target may be for all states, limited to some shops,
  kept to a shop price band (colours outside it are left out) and ask for its own number of listings. A page that names
  another country of origin is not listed. `tools/sourcing-runner/targets/myntra-600-1600.csv`: 79 Myntra targets,
  ₹600 – ₹1,600, all states (women's kurtas and sets, sarees, blouses, dupattas, lehengas, men's kurtas, sets, Nehru
  jackets, dhotis, footwear, kids), 10 – 25 listings each, about 1,170 listings with their colours and sizes.
- **Home & gifts without a weight** was priced at its category's typical weight (1.5 kg for decor, 2 kg for serveware),
  so a ₹200 basket came out at $62.29. Now it is priced at its shop price × 1.5 g per rupee, at least 200 g and at most
  the category's weight: ₹100 $10.99, ₹200 $17.99, ₹400 $35.79. A piece with its own weight is priced on it as before.
*Claude's choices in it (proposed, the founder confirms or changes):* all-India pieces after the state's own; the
address word `india`; the Myntra target list and its numbers; 1.5 g per rupee and 200 g (estimates in Settings);
nothing made outside India is listed. Myntra's listings reach the hub only if its delivery days (Auto-sourcing → Shops)
are within the limit (3 days).

**D-122 · 2026-10-14 · founder: Food priced in step with its weight, footwear like Amazon US, the pack on food cards, See all for every type, each state's own first row, food for every state**
Founder, verbatim: "slippers and jutis are all listed from 45-60$ while they are 30-40 on amazon us. also there is no
sense in picked numbers as 200gm bhujiya is 3$ but 400gm is 12$ and 1000gm is 29$ also add a tag of weight on the card
of food item so the person knows why one card is 2$ and another is 4. Also when see all is clicked only clothing is
opened, there is no way to go to food except manually type the address, so when see all is click there should be a
glass toggle button which can switch between clothing food and home decor. Next we are filling food items so I am
attaching a list which has to be filled. at least 5-8 products per object. [...] Also in Just listed, I should be
seeing that state's particular items, because in every state items are the same, so the first row should be different."
What it means for the build (migration `20261014160000_food_share_footwear_pack.sql`):
- **Food in step with its weight.** Every food piece carries the same share of its courier cost, 70%
  (`food_ship_share_pct`; the small-food shelf the same 70%), instead of 100% above the shelf and 50% on it. At ₹96.30:
  bhujia 200 g (₹55) $3.99, 400 g (₹100) $8.49 (was $11.29), 1 kg (₹230) $20.49 (was $27.49). The air courier costs
  about $20 for a 1 kg bag (1.4 kg billed), so 1 kg cannot go much lower without losing money.
- **Footwear** without its own weight is priced at 600 g (a pair with its box), not 1 kg: ₹600 $33.49, ₹800 $38.29,
  ₹1,000 $42.99. The Myntra list's footwear targets now take ₹400 – ₹900.
- **The pack size on food cards** ("200 g"), on the photo: the pack of the option whose price the card shows, else the
  weight in the name (the pack size is printed on the pack; not operations information).
- **See all for every type:** the See all pages have a frosted-glass switch, Clothing · Food · Home & gifts, keeping
  the chosen state; Similar items opens its own type. The "All states" count counts each piece once.
- **The first row is the state's own:** New arrivals on a state's page shows only that state's pieces (all-India
  pieces fill the rows below, D-121); "New pieces are on their way" until it has some.
- **Food for every state:** `tools/sourcing-runner/targets/food-by-state.csv`, 753 targets from the founder's list,
  6 listings each (about 4,500): a state's specialties tagged with its state (562), everyday foods sold everywhere
  (turmeric powder, mango pickle, roasted chana…) once for all states with no state (191), so no state shows another
  state's or a national brand's food as its own (D-004).
*Claude's choices in it (proposed):* 70% and 600 g (estimates in Settings / the category's weight); the toggle's look;
the list's rules: left out are perishables (fresh pitha, chhena sweets, siddu, holige, puran poli and other fresh breads
and frozen food: 45), fish and prawn pickles (US import rules: 8) and names too vague to search ("Namkeen", "Herb
seasoning": 30); an item in four or more states, or made only of everyday words, is for all states.

**D-123 · 2026-10-14 · founder: The bag's charges follow the bag; food carries its weight in Shipping, not in its price** · SUPERSEDED by D-125 (the food weight)
Founder, verbatim: "add new rule where the final shipping and retailer cost is not constant anymore, it changes with the
total amount in the bag, doesn't matter if its strikethrough or not it will follow a rule so that the food can be cheaper
because i feel like 8.49 and 20.49 is still very expensive for bhujia." Asked who pays for the food's flight, the founder
chose "Food weight in shipping": food prices carry 30% of their courier; the bag's Shipping carries the rest as the
food weight, 10% less for every $50 of goods, up to 40% less, paid even above the free-shipping line; the parcel's
$18.79 stays (struck through from $149.99); the retailer charges become 1.5% of the bag, at least $0.99.
What it means for the build (migration `20261014180000_food_weight_charge.sql`):
- **Food prices** carry 30% of their courier (`food_ship_share_pct`, the small-food shelf too): bhujia 200 g $2.79,
  400 g $4.79, 1 kg $10.99 (were $3.99 / $8.49 / $20.49); a 100 g masala $2.49.
- **Food weight** (a line under Shipping in the bag, the pill's bag and checkout, web and app): the food's courier its
  prices leave out, worked out in the database from the bag's food weights (INV-1: only cents leave it), $12.73 a kg at
  today's rate; 10% less for every $50 of goods, at most 40% less; paid at every bag size.
- **Shipping** ($18.79 for the parcel) is paid below $149.99 and struck through from it up, as D-112.
- **Retailer charges** are 1.5% of the goods, at least $0.99 (were a fixed $1.99), struck through from the line up
  showing what they would be. Below the line the bag says "Add $X more and Shipping comes off" when it has food.
- Every number is in Settings (Bag charges); the profit check uses the same rule.
What it does to bags (profit check at ₹96.30): one 400 g bhujia pays $29.66 (the parcel's $18.79 and $6.09 of food
weight; it loses $8.27, as small bags did before); 4 × 400 g + 2 masalas $66.84 (+$3.99); 12 × 1 kg bhujia $274.89
(+$61.71: the food weight over-recovers on big parcels, whose courier per kg is lower); mixed bags keep their profit.
*Claude's choices in it:* the food weight is worked out per kg of label weight with the same rate card and billed % as
the prices; the courier's rate card and the steps are settings. A lever if big food bags feel dear: 20% less per $50, up
to 60% less, brings 12 × 1 kg to $244.33 (+$32.65).

**D-124 · 2026-10-14 · founder: One Shipping number that grows with the bag, struck through and free from the line up** · SUPERSEDED by D-125 (one Shipping number stays)
Founder, verbatim: "this is good but you didn't have to show the cutomer a new cost to pay, you just had to add it in the
backend and in the frontend the shipping just increases. I asked the shipping for 18.79 on 0$ cart and then increase as
the bag fills up. let's say (just an example) if it is 90$ for 140$ bag then it will still increase even after 149 it's
just that we will strikethrough the shipping price and show it as free."
What it means for the build (no migration; `bagChargesAt()` in packages/shared, the bag and checkout, web and app):
- **No Food weight line.** Shipping is one number: $18.79 for the parcel plus the bag's food weight (D-123: 10% less
  per $50 of goods, up to 40% less), so it starts at $18.79 and grows as food goes in.
- **From $149.99 up** Shipping keeps following the bag but is struck through and free, like the retailer charges
  (1.5% of the goods, at least $0.99). Food prices stay as D-123 (bhujia $2.79 / $4.79 / $10.99).
- **What it costs (profit check, now with these two bags):** 12 × 1 kg bhujia ($131.88 of goods) pays $274.89 with
  Shipping $141.03 (+$61.71); 14 × 1 kg ($153.86) pays $153.47 with Shipping free and IWC loses $83.58, because past
  the line nothing pays the 70% of the food's flight its price leaves out. Mixed bags past the line keep their profit.
*Claude's choices in it:* the bag's hint is "Add $X more for free delivery" again. The loss on food-heavy bags past the
line is the founder's to decide (see the reply of 2026-10-14).

**D-125 · 2026-10-14 · founder: No bag ever loses: every cost in the price, heavy pieces on the founder's formula** · food's price amended by D-126 (the band; Shipping still keeps every bag whole)
Founder, verbatim: "Noooo we can't bear any loss, we have to add all the costs in margin including the weight cost, how
are we going in loss in 14 piece order that is absurd, think deeply out of this logic, like in this whole cost logic
where are we going wrong. we should be listing lighter orders and heavier orders should be following our initial
formula."
Where the logic went wrong (Claude's finding):
1. **The flight was taken out of the prices.** D-120 (the shelf at 50%), D-122 (70%) and D-123 (30%) let food carry only
   part of its courier, and Shipping was made free from $149.99 up (D-112, D-124). On a food-heavy bag past the line
   nobody paid the rest: 14 × 1 kg bhujia lost $83.58. Free shipping is only safe when every price already carries its
   flight; the founder's formula (D-119) did.
2. **A parcel has a minimum cost the $18.79 never paid.** The courier bills at least 1 kg (₹2,242) plus the box and
   customs clearance (₹1,050): about $34 for any parcel, even one 100 g masala whose price carries $1.82 of flight. So
   one-or-two-piece food bags lost $4 – $12 since D-112.
3. **Heavy, cheap food cannot fly cheaply.** 1 kg of bhujia costs ₹230 in India and about $17.50 to fly (1.4 kg billed
   at ₹1,201 a kg); its price must carry that, so it is about $27.
What it means for the build (migration `20261014200000_parcel_pays_its_way.sql`):
- **Prices:** every piece carries its whole cost again (the founder's formula: shop price, its weight on the courier,
  duty, card fee, margin, the guard). Food's share is back to all of its flight. Bhujia 200 g $5.99, 400 g $11.29, 1 kg
  $27.49; a ₹90 masala of 100 g $3.99, ₹50 $3.49, ₹20 · 20 g $1.99. The small-food shelf only rounds a light, cheap
  piece up to its step and never sells under cost (the ₹150 · 250 g masala goes back from $3.99 to $8.49).
- **Shipping (one number, D-124):** below $149.99 at least $18.79, more when the bag's pieces cannot pay for its parcel
  (one masala: $35.79; one 400 g bhujia: $29.79; one kurta stays $18.79); worked out per bag in the database from each
  piece's shop price, duty, card fee and returns against the parcel's real courier. From $149.99 up it is struck
  through and free; a bag that still could not pay its way past the line (none of the sample bags) pays the rest.
- **The profit check:** every sample bag and the one-piece bags now leave a profit (the least: $2.49, one 400 g bhujia).
- The food weight of D-123 is retired (its settings stay unused); the retailer charges stay 1.5%, at least $0.99.
*Claude's choices in it:* the parcel model is the profit check's (2% returns, the card's 30¢, a shop's ₹40 / ₹60 fee for
clothing / home); "lighter" is served by listing light pieces (they are cheap because they are light), heavy food stays
on the formula.

**D-126 · 2026-10-15 · founder: The courier at ₹2,000 a kg; food in a strict 17–20% band, packed tighter; prices end in .69 too** · paused by D-127 (beta pricing; archived)
Founder, verbatim: "I just got updated from the courier guy the shipping will be changed from 1460 to 2000, now think of
all situation and let me know if we decrease our margins or any other way can we still adjust 2k shipping in the same
prices?"; then "generate a new table in which we lower the food margins to sharp strict 17-20% because I want to compare
and still pack food tighter"; then "Alright now fix the prices on these, it's all good, also change the round off to 29,
49,69,79,99".
What it means for the build (migration `20261015090000_courier_2000_food_band.sql`; every number is a setting):
- **Courier:** ₹2,000 per kg, everything in (no first-kg premium, no per-parcel fee), billed by the half kg from 1 kg.
  Clothing and home & gifts carry ₹200 per 100 g (was ₹146). A 1 kg parcel now costs less than before (₹2,000, was
  ₹3,292 with the box and clearance); above about 2 kg more.
- **Clothing 42%** (lowest 35% on the dearest pieces), **home & gifts 50%** (lowest 40%): their prices stay about where
  they were (a ₹699 kurta $31.29, a ₹1,499 kurta set $63.69, a ₹350 brass diya $31.29).
- **Food packed tighter:** billed at 110% of its label (was 140%).
- **Food in a band, 17–20% on its cost** (`margin_food_pct` = the bottom, the new `food_margin_max_pct` = the top): the
  first price ending at or above +17%; past +20% (a cheap piece, where one ending is a big step) the ending nearer the
  band, a tie going up. Food skips the profit guard and the small-food shelf; an empty band top brings both back.
  Garam masala ₹90 · 100 g $4.29, bhujia 200 g $6.69, 400 g $12.79, 1 kg $31.29, tea ₹180 · 250 g $9.69.
- **Price endings** .29, .49, .69, .79, .99 for every price (was .29 / .49 / .79 / .99).
- **No bag loses still holds (D-125):** a food piece in the band leaves less than its duty and card fee (cents to $0.71
  on 1 kg of bhujia, as shown to the founder), and the bag's Shipping brings what its parcel still needs. One garam
  masala pays $26.07 (Shipping $20.99), one kurta $55.27. **The cost of it:** a food-heavy bag past $149.99 pays some
  Shipping instead of free: 14 × 1 kg bhujia $54.99, 20 pantry pieces $20.29, 60 masala packets $30.29. Mixed and
  clothing bags stay free. Every sample bag in the profit check leaves a profit (the least: one masala, $1.92).
*Claude's choices in it:* ₹2,000 read as all-in (to confirm with the courier: box, clearance, volumetric weight, a lower
rate for heavier parcels); the taper's lowest margins (35%, 40%) and the 110% packing are from the table the founder
approved; the band's tie rule.

**D-127 · 2026-10-15 · founder: Beta pricing, fixed in code; the full formula archived** · beta formula SUPERSEDED by D-128 (the archive and the switch stay)
Founder, verbatim: "1. Take all of this complete logic and put it in archive so we can use it later. 2. We are going to
hardcode this system for a beta testing to see prices, Strictly put shop price, strict, then india handling 10%, then
exchange rate, then flight 2000rs/kg strict, then margin strict 20% food, 40%clothing and 50% home n decor. 3. and then
send me the table with price margin."
What it means for the build (migration `20261015120000_beta_pricing.sql`):
- **Every automatic price:** cost = (shop ₹ × 1.10 + weight kg × ₹2,000) ÷ the day's ₹ per $ (no buffer); food × 1.20,
  clothing ÷ 0.60, home & gifts ÷ 0.50, **to the cent** (amended the same night, migration
  `20261015130000_beta_exact_cents.sql`: "don't round up the numbers, I need the original numbers, so i get to see
  margin as 20, 20, 20, 20, 40, 40, 40, 40 … like this"; the first cut went up to .29/.49/.69/.79/.99). The numbers
  are in code (`_auto_price_cents`, `BETA_PRICING` in `packages/shared`), not Settings; only the exchange rate moves
  prices. **Amended again** (migration `20261015140000_beta_rate_92.sql`): "take safety buffer as 4% as 92rs and convert
  at last": worked out in rupees and divided by a fixed ₹92 at the end; the day's rate no longer moves a beta price.
  At ₹92: ₹90 masala of 100 g $3.90, bhujia 1 kg $29.39, ₹699 kurta $30.23, ₹1,499 kurta set $62.48, ₹350 brass diya
  $31.20 (at the day's rate they were $3.73, $28.07, $28.88, $59.69, $29.80). The founder's example listed home & gifts at 60; the rule he set says 50%, which the build follows.
- **Archived, not deleted:** the full formula (D-119 – D-126) is written up in `docs/archive/pricing-full-formula.md`
  and stays in the code behind `pricing_settings.beta_pricing`; a migration setting it false brings it back with its
  settings as they were.
- **Unchanged:** the bag's charges (D-125): Shipping at least $18.79 and what a parcel still needs, free from $149.99
  unless the bag still needs it; retailer charges; the bulk saving.
*Claude's choices in it:* food's margin on its cost and clothing's and home's of the price, as the founder's tables have
read since D-119; flight on the label's weight; no shop divisor, fee, packing % or buffer ("strict"). Not in the beta
formula: US duty and the card fee. Shipping makes up for them per bag, so no sample bag loses (the least: one masala,
+$1.95; at ₹92 +$2.09), but food-heavy bags past $149.99 pay Shipping (at ₹92: 14 × 1 kg bhujia $77.29, 20 pantry
pieces $30.49, 60 masala packets $47.29). Asked again how the margin counts, the founder answered "calculate after adding
shipping": the margin is taken on the whole cost including the flight, as built.

**D-128 · 2026-10-15 · founder: The beta prices by the founder's exact rules; Products → Download Excel**
Founder, verbatim: "calculate the suggested selling price in US dollars using these exact rules: 1. Adjusted cost =
product cost in INR ÷ 0.90. 2. Shipping = ₹2,000 per kg = ₹2 per gram. Shipping cost = weight in grams × ₹2. 3. Subtotal
= adjusted cost + shipping cost. 4. Category divisor: Food & Beverages = 0.80; Clothing & Fashion = 0.60; Home Decor =
0.50. 5. Price after category divisor = subtotal ÷ category divisor. 6. Final selling price in USD = price after category
divisor ÷ 92 (fixed exchange rate ₹92 = US$1). … Example: cost ₹100, weight 100 g, Food & Beverages => adjusted cost
₹111.11 + shipping ₹200 = subtotal ₹311.11; ÷ 0.80 = ₹388.89; ÷ 92 = US$4.23. final columns should be name indian
price, category, weight, us price and then margin"; then "I want exactly by these numbers once done and then I want a
button in the products section which creates a excel sheets output of these 6 columns only."
What it means for the build:
- **Prices** (migration `20261015150000_beta_exact_rules.sql`, `BETA_PRICING` in `packages/shared`): every automatic
  price is (shop ₹ ÷ 0.90 + weight g × ₹2) ÷ 0.80 / 0.60 / 0.50 ÷ 92, to the cent. Supersedes D-127's × 1.10 and food
  × 1.20. ₹100 · 100 g food $4.23; ₹180 mango pickle of 500 g $16.30; ₹230 bhujia of 1 kg $30.65; ₹699 kurta of 450 g
  $30.37; ₹350 brass diya of 525 g $31.28. The full formula stays archived behind `beta_pricing` (D-127).
- **Products → Download Excel** (`/admin/catalog/export`, admins only; `admin_price_sheet()` in migration
  `20261015150100_price_sheet.sql`): an .xlsx of the page's view (its tab, the US clearance tab or a search), one row per
  product: Name, Indian price (₹), Category (Food & Beverages, Clothing & Fashion, Home Decor), Weight (g), US price ($),
  Margin. Indian price and weight are the ones that gave the product its price (its cheapest option with its own shop
  price, else its own); margin = 1 − subtotal ÷ (US price × 92): 20%, 40%, 50% for automatic prices (within a cent's
  rounding), a hand-set price shows its own. Built without a dependency (`apps/web/features/admin/xlsx.ts`).
- **Unchanged:** the bag's charges (D-125); Shipping still covers duty and the card fee per bag.
*Claude's choices in it:* one row per product (not per option); the margin as a share of the US price, as the founder's
divisors give it; the file is named `iwc-prices-<tab>-<date>.xlsx`.

**D-129 · 2026-10-15 · founder: Every price rests on a real weight, and every product shows its weight**
Founder, verbatim: "The main point of selling all of this is pricing. Now pricing algorithm is set, it is not changing.
Pricing heavily depends on weight. Now you have to make a system which makes sure that this product has/is showing
correct weight and each product is showing it's weight. It is your choice how to make it, it can be intelligent as well
which can search the item for it's price. wherever there is an assumption in price, the price will change and customer
will be lost. so fix this problem very very smartly without changing the price algorithm."
What it means for the build (migration `20261015160000_weights.sql`; the D-128 formula is untouched):
- **Every weight says where it came from:** `product_variants.weight_source` = weighed (on a scale), admin (typed),
  shop (the shop's own page: its packed weight, item weight, net quantity, pack or title) or similar (a matching item
  on other shops, or another size of the same piece), with `weight_note` (what the page said). Admin and runner only;
  customers never see a source (INV-1, D-003).
- **No listing goes live on a guessed weight:** the database refuses to publish a listing while an active option has
  no weight (before, such a price used the category's usual weight or the home estimate: a 1 kg bhujia priced as its
  200 g sibling, $8.91 instead of $30.65). A live option cannot lose its weight; a new item the weekly check finds on a
  live listing is held, not sold, until it has one. Publish all drafts counts them (`no_weight`). Demo rows and US
  clearance pieces (priced by hand, D-072) are not held.
- **Reading weights smartly** (`packages/shared/src/sourcing/weight.ts`): "1,000 g" (it read "2,500 g" as 500 g),
  "200 g (Pack of 2)" = 400 g (it read 200 g), lb, oz, ml and litres; Amazon's "Package Dimensions: …; 320 g"; the
  strongest statement wins (packed > item > net > pack > title) and a page that contradicts itself is flagged.
  Auto-sourced clothing now takes the weight its page states (before: never, so every Myntra or Amazon garment was
  priced on its category's weight); never from a garment's title.
- **Finding the rest:** `pnpm sourcing run` ends by reading the listing's own shop pages for weights it lacks, then the
  same item on Amazon and Flipkart, where at least two pages must agree within 30%; it never overwrites a weighed or
  typed weight, and a shop's own weight replaces a matching item's.
- **Every product shows its weight (admin):** Products has a Weight column (red: none; amber: to check), the tab
  **Weights to check** (no weight, a matching item's, recorded before sources were kept, or under a quarter or over
  four times its category's usual weight for clothing and home) with a weight form per option and one for all sizes
  of a piece; the product page shows each option's weight, source and note with the same forms ("weighed on a
  scale"). The importer says where its weight came from and what contradicts it.
*Claude's choices in it:* the packed (shipping) weight wins over the net weight when a page states both, because the
courier bills the packed piece (a 500 g pickle in a 780 g jar is priced on 780 g; D-127 had priced on the label);
the same weight for every size and colour of one piece (marked similar, never across packs); two agreeing pages
before a matching item's weight is used; customers are not shown weights (food already shows its pack, D-122):
whether the store should show a weight line is for the founder.

**D-130 · 2026-10-15 · founder: The India desk weighs each piece when it reaches the hub**
Founder, verbatim: "Do this task here: “Weigh pieces at the hub when they arrive”" (the follow-up D-129 proposed: the
scale's weight becomes the option's weight, so the first sale of a product fixes its weight).
What it means for the build (migration `20261015170000_weigh_at_hub.sql`):
- **Picked with a weight:** next to every Picked (the cycle's pickup cards and the order page, web and app) a weight
  box, grams of one piece packed, optional; "Weigh it" under a picked piece not yet weighed.
- **What weighing does:** `admin_weigh_pickup()` makes it the option's weight (`weighed`, which the runner never
  overwrites); other sizes and colours of the same piece that have no weight or only a matching item's take it too;
  the listing is repriced for the next customer (D-128; the order already paid is unchanged; a hand-set price stays).
- **What the desk sees:** the pickup keeps a note with the weight it replaced, the change in % and the price now and
  before ("Weighed 310 g (listed 450 g, -31%): price now $25.30, was $17.33").
- **Found on the way:** in the made-to-order pilot (D-115) a standard order's pieces have no cycle, so no cycle page
  listed them and the order page offered Picked only for express orders: the desk could not mark them picked. The order
  page (web and app) now offers Picked for every order without a cycle that is still in India.
*Claude's choices in it:* the weight is optional (a busy desk is never blocked); one piece is weighed, not the whole
quantity; the note is kept on the pickup instead of a pop-up, so the web, the app and later readers all see it.

**D-131 · 2026-10-15 · founder: A weight estimator on the laptop gives every listing a realistic weight, fast**
Founder, verbatim: "I need to build a very smart system on my laptop which goes through each product and assigns them
a very realistic weight. If we build this system on website it will become heavy, I can even run my gpu if needed, but
we have to build a very smart system when it runs it goes through each piece and gives it a very very realistic weight,
now strict condition is it should take little time per product or there is no gain in running it on my system because
there are thousands of product."
What it means for the build (migration `20261015180000_weight_estimates.sql`, `tools/weight-estimator`, `pnpm weights`):
- **On the laptop, not the website:** Ollama runs two local models on the GPU: one finds the items IWC already knows
  that are most like the listing (weighed at the hub first, then typed, then a shop's page), the other weighs one unit
  as shipped, part by part with its packing, with a 90% range. The code adds the parts. Three near-identical known
  items that agree give the weight without the model. Listings are asked four at a time (`IWC_WEIGHT_PARALLEL`).
- **Sure or not:** a weight is sure when its range is within ±25%, similar known items (if any) agree within 25%, it is
  not below a pack's stated net weight and not far from its category's usual weight. A sure weight becomes the option's
  weight, source **estimated**: the listing is priced on it and may go live. Any other weight is kept as a suggestion
  (`weight_estimate_g`), shown in Products → Weights to check and filled in the weight box.
- **What it never does:** change a weight a person weighed or typed, or a shop's page stated. A shop's page (the runner)
  and the hub's scale replace an estimate; `--audit` compares the shops' weights and Weights to check lists one the
  estimator puts more than a third away (a saffron box its page calls 1 g).
- **It learns from the scale:** every hub weighing (D-130) becomes a reference for the next estimates (`--redo`
  re-estimates), and the estimate made before a piece was weighed is kept, so `pnpm weights eval` reports how close it
  came.
- **Found on the way:** a weight rewritten with the same source turned into the changer's (a second weighing at the hub
  made the other sizes "admin"); a new note now keeps the source.
*Claude's choices in it:* `qwen2.5:7b` and `nomic-embed-text` (free, fit the RTX 4060's 8 GB together); the rules of
thumb in the model's question (fabric, containers, materials; `estimate/prompt.ts`) are Claude's, not measurements;
the ±25% and 25% thresholds and the 0.80 / 0.93 similarity lines are starting points for `eval` to tune; a sure estimate
counts as a weight for D-129's "no listing goes live on a guess" (the founder asked for weights to be assigned). Whether
it may price live listings without an admin's look is the founder's to confirm.

**D-132 · 2026-10-16 · founder: Clothing is weighed by class: light 350 g, medium 750 g, bottoms and footwear 800 g, heavy 1.5 kg**
Founder, verbatim: "This crashes very badly not technically but logically because almost everything on the database
does not have any correct weight. Literally every item came false weight on dry run. Therefore, in clothing let's do
this first: classify category light350g(headwears, jhumka, kurti, kurta, tops, salwar), medium750g(light sarees,
dupatta, potli pouch, kurta, dhoti, jackets, , coord and dresses) pants, jeans, footwear can be taken as 800gm and
heavy1.5kg(shawls, very heavy saree,lehnga, set of suit or kurta basically any set) let's globalize this for all
clothing and assign everything this weight accordingly but remember categorize them very very carefully and smartly."
What it means for the build (migration `20261016090000_clothing_classes.sql`, `packages/shared/src/sourcing/estimate/classes.ts`):
- **Every clothing option gets its class's weight**, source **class**: light 350 g, medium 750 g, bottoms and footwear
  800 g, heavy 1,500 g (a "Pack of 3" three times). The D-128 price follows. Not changed: a weight weighed at the hub
  or typed by an admin (they are the piece itself); the hub's scale later replaces a class weight (D-130). Shop pages
  and the estimator no longer change a clothing weight once it has its class.
- **Sorting:** rules on the listing's name first (sets before single pieces, so a kurta with pyjama is a set), then
  its category, then the local model (D-131) for a name no rule reads; `pnpm weights classes --dry` writes every
  listing's class and the reason to a CSV for the founder to look over before `pnpm weights classes` writes them. The
  sourcing runner sorts new clothing by the rules at the end of each run.
- **D-131's estimator now weighs food and home & gifts only.**
- **The founder's review of the classes (2026-10-16), verbatim:** "Gamosa, Kaftan, dress or skirt should be in 350g
  rest is good commit and push. the priority order should be Manually inserted at hub > updated from admin portal >
  our current categories(Update everything in the current database's clothing according to these categories also when
  I run the scraper which adds clothing products should put the products from now on into one of these categories
  smartly) We have categorized these weights for the pricing logic only, The customer should not be seeing the
  weights of clothing and home decore anywhere." So: gamosas, kaftans, dresses, gowns and skirts are light (350 g);
  a clothing weight is the hub's scale, else an admin's, else its class (as built: shop pages and estimates never
  replace a class); every clothing listing in the database takes its class at the first sourcing run after the
  deploy (the runner sorts all clothing not yet sorted, by name and category; `pnpm weights classes` on the laptop
  also sorts what neither reads), and each run sorts the clothing it adds. Weights stay for pricing only: no store
  page, app screen or `store_*` view or function sends a weight, its source or note (the SQL tests' forbidden keys
  now include all of them).
- **Kids' sets (2026-10-16), verbatim:** "Make kids' and baby sets medium (750 g) instead of heavy." A set, lehenga,
  sherwani or sharara is medium when it is for children: "boys", "girls", "kids", "baby" (and the like) in its name,
  the kids category, or sizes by age ("3-6M", "2-3Y"); a kids' shawl stays heavy. Applied on production the same day
  (35 listings, 646 options).
*Claude's choices in it:* a kurta is in both of the founder's lists: a plain or short kurta is light, a kurta in silk,
velvet, brocade, sequins or zari, or an Anarkali or long kurta, is medium; a kurti is always light. "Very heavy saree":
Banarasi, Kanjivaram, Paithani, Patola, Baluchari, pattu, bridal or wedding, brocade, velvet, tissue, pure silk or
"heavy" in the name; any other saree is medium. Sets: "set", "suit", "N-piece", kurta-pyjama and the like, or a garment
"with" a second garment (with pyjama, dupatta, jacket, sharara…; not with a blouse piece); a co-ord set stays medium as
the founder listed it. Shawls include pashmina, phiran and loi. Salwar, churidar, leggings and pyjama alone are light
like salwar; palazzos, trousers, dhoti pants and joggers are pants (800 g); gowns, jumpsuits, maxis and frocks are
dresses (light since the founder's review), a co-ord set stays medium; jewellery
(jhumkas, bangles, necklaces, kamarbandh, paranda) and headwear are light; mufflers, stoles and scarves are medium like
dupattas.

**D-133 · 2026-10-16 · founder: Food is priced on its packed weight: the label's net quantity plus its pack; the hub's scale, then an admin, then the system**
Founder, verbatim: "The main point of selling all of this is pricing. Now pricing algorithm is set, it is not changing.
Pricing heavily depends on weight. Now you have to make a system which makes sure that this product has/is showing
correct weight and each product is showing it's weight. It is your choice how to make it, it can be intelligent as well
which can search the item for it's price. Now wherever there is an assumption in price, the price will change and
customer will be lost. so fix this problem very very smartly without changing the price algorithm. the priority order
should be Manually inserted at hub > updated from admin portal > the system you are going to produce(Update everything
in the current database's food according to whatever system we make, also when I run the scraper which adds food
products update there also smartly"
What it means for the build (migration `20261016160000_food_weights.sql`, `packages/shared/src/sourcing/estimate/food.ts`
and `food-packs.ts`; the D-128 formula is untouched):
- **Every food option is priced on its packed weight**, source **packed**: the net quantity its label states (its
  options, its label, the shop page's net quantity or title, matching items that agree on it, its name, a "Net weight:"
  line), unit by unit ("200 g (Pack of 3)" is three packs; light units such as 16 g chikki bars share one), liquids
  by density (a litre of ghee 910 g), plus the weight of its pack. Before, food was priced on the label alone (a 500 g
  pickle in a glass jar ships at about 800 g) and many multi-packs on one unit ("100 g (Pack of 3)" priced as 100 g):
  the hub's scale would have moved those prices.
- **The pack:** the page's spec rows ("Package Information: Jar", "Material: Glass", read when the runner adds the
  listing), then its name and options, then its description (never a line about storing it), then what such food
  comes in, then its category's usual pack. A jar or bottle that names no material is plastic for dry food and between
  glass and plastic otherwise, marked "glass or plastic? weigh one at the hub".
- **It learns from the scale:** three or more food pieces of one pack weighed at the hub set that pack's factor (their
  middle ratio, kept within half to twice the table).
- **The order:** the hub's scale, then an admin's weight, then the system. The system never replaces a weighed or
  typed weight, and shop pages and the estimator never replace a packed one. New in the database: an admin's typed
  weight no longer replaces one weighed at the hub (the weight box offers "weighed again on a scale"); weighing a
  flavour at the hub also gives the other flavours of the same net quantity its weight.
- **Everything in the database, and every new listing:** each `pnpm sourcing run` (and `pnpm sourcing food`) works out
  every food listing not yet done (after the deploy: all of them); the runner prices a new food listing on its packed
  weight when it adds it; `pnpm weights food --dry` writes `food-weights.csv` for review. An option whose net quantity
  nothing states keeps what it has: the runner's page search (D-129) reads the shop's page for it, then the hub weighs.
- **Each product shows its weight:** customers see the net quantity (a "Net quantity" line in Details, web and app, and
  the card's pack size), which is printed on the pack (D-122); never the packed weight or its source (INV-1). Admins see
  the packed weight, its source "Net weight + its pack (D-133)" and the sum ("500 g net (its name) + glass jar,
  wrapped 295 g: …").
*Claude's choices in it:* the pack weights (`PACK_TARE`: pouch 6 g + 3%, box 15 g + 8%, sweet box 40 g + 12%, glass jar
120 g + 35% with its wrapping, plastic jar 15 g + 6%, tin 40 g + 10%, glass bottle 150 g + 40%, plastic bottle 15 g +
4%, bag 20 g + 1.5%; an unknown jar or bottle between glass and plastic) are typical Indian retail packs, not
measurements, until the hub's scale tunes them; a shop page's packed weight is used when it fits its net quantity
(at least the net plus a third of the usual pack, at most the net plus two and a half packs and 30 g); weights round
up to 5 g; units under 50 g share one pack; rules only, no model (D-132 found the model's guesses wrong); the admin
rule (typed cannot replace weighed) reads the founder's order literally. On production (2026-10-16, a dry run before
the deploy): 920 food listings, 1,635 options in 8 s; 1,059 get a packed weight, 576 state no net quantity anywhere
(mostly listings whose names were cleaned of it; the page search fills them), 178 are marked glass or plastic.

**D-134 · 2026-10-16 · founder: Home & gifts are priced on the weight their own page states, checked, never shown to customers**
Founder, verbatim: "Similarly design a very smart system for home decor items which has a very large amount of range,
although mostly is and will be from amazon and almost every item will definately have its weight listed in one of
those dropdown abouts. but this weight will not be shown in frontend"
What it means for the build (migration `20261016180000_home_weights.sql`, `packages/shared/src/sourcing/estimate/home.ts`,
`tools/sourcing-runner/src/home.ts`; the D-128 formula is untouched):
- **The dropdowns are read:** the capture (the "Add to IWC" button and the runner) now also reads Amazon's newer
  "Product details" dropdown tables ("Item details", "Measurements", every `prodDetTable`) and fact rows, once each.
- **Each option on its own page:** on Amazon every size and colour is its own item with its own weight; the runner
  reads each option's own page (the end of every `pnpm sourcing run`, or `pnpm sourcing home`, 40 listings a go). A
  new listing takes its page's weight for the page's own item; its other options read theirs at the end of the run.
- **Which weight:** the packed weight the page states (Item Package Weight, Package Dimensions "…; 640 g") as it is,
  source **shop**; else the piece's own weight (Item Weight, Product Dimensions "…; 450 g", or the option's size as
  the shop sells it) plus its packing by what it is made of, source **packed**; else another option's page (similar),
  else two matching items on Amazon and Flipkart that agree (similar).
- **Checked, not trusted blindly:** a package lighter than its piece, a weight impossible for its box (under
  0.01 g or over 4 g a cm³: a "30 g" piece in a 5-litre box), and an option holding more pieces that weighs no more
  than a smaller one ("Pack of 5" as heavy as "Pack of 1") are marked; an impossible weight is not priced. Fragile
  pieces are marked to weigh one packed at the hub.
- **The order (D-133):** the hub's scale, then an admin's weight, then this; the runner never replaces either.
- **Never shown to customers:** no store page, app screen or `store_*` view or function sends a home weight, its
  source, note or a net quantity (D-132; tested).
- **Bulky pieces:** the box's weight by size (litres ÷ 5) is kept in the note and in `home-weights.csv`; whether the
  courier bills by size is Q-36. Prices use the real packed weight until the founder answers.
*Claude's choices in it:* the packing weights (`HOME_PACKING`: fragile glass, ceramic, terracotta, marble or resin
120 g + 25%; flat art and frames 80 g + 15%; textiles 20 g + 5% in a poly bag; wood, metal and the rest 60 g + 12%,
also for textiles with wood or metal in them) are typical, not measurements, and the hub's scale replaces them piece
by piece; the density bounds; weights round up to 5 g; ÷ 5,000 for the size weight (the usual courier divisor, for
Q-36 only); a page's packed weight is used as stated when it holds the piece and fits its box; the `packed` source
label is now "Its weight + its packing (D-133, D-134)".

**D-135 · 2026-10-16 · founder: Food weighs its label's net weight, no packaging; liquids are not sent, shown as coming soon (supersedes D-133's packing)**
Founder, verbatim: "In food I randomly opened 5 products each one was shown 20g heavier, I assume that is because of
packaging. Don't consider packaging in food, show the real accurate weight. Also insert a check if the scraped item is
liquid put it in coming soon(which has a like button instead of add) on frontend(in archives in backend) because we are
not sending liquids but we are sending pickles. Also move every live liquid product to archives."
What it means for the build (migration `20261016200000_coming_soon.sql`, `packages/shared/src/sourcing/estimate/food.ts`,
`packages/shared/src/sourcing/liquid.ts`, `tools/sourcing-runner/src/liquids.ts`; the D-128 formula is untouched):
- **Food weighs its net quantity:** the label's net quantity, unit by unit ("200 g (Pack of 3)" is 600 g),
  millilitres by density, to the gram; D-133's pack table and its tuning by the hub are gone. The database value stays
  `packed` (so the deployed functions write it), shown to admins as "Net weight on its label (D-135)". Done on
  production the same day: `pnpm weights food --all` rewrote 1,146 options (D-133's weights are in
  `food-weights-before.jsonl`); a second pass found nothing left to change. The hub's scale, then an admin, still
  come first.
- **Liquids:** a food listing whose page says "Item Form: Liquid", whose name or options are in millilitres or litres,
  or that is a juice, sharbat, syrup, soda, oil, sauce or vinegar; a home listing that is an attar, perfume, rose
  water or a body or hair oil (never a vessel by its size). Never pickles (even in oil), pastes, powders, sweets or
  snacks, and "no palm oil", "oil free" or "in sunflower oil" say how it is made, not what it is.
- **Coming soon:** a liquid is archived (admins find it under Archived, "coming soon on the store") and still shown to
  customers: its card says "Coming soon" instead of a price, the web card has the heart instead of the +, the app card
  a "Coming soon" pill, and its page says "Coming soon. Save it with the heart to find it again." instead of Add to bag.
  It cannot be bought (no options in `store_variants`; `create_order` sells live listings only). An admin can hide it
  or show it again (the archived product's page), and putting it back on sale ends its coming soon; the check looks at
  each listing once, so it never undoes an admin.
- **When:** the runner checks each new listing as it adds it (with the page's "Item Form" row) and every listing not
  yet checked at the end of each run (after the deploy: all of them; alone: `pnpm sourcing liquids [--dry]`). On
  production (2026-10-16, a dry preview before the deploy): 1,072 food and home listings, 16 liquids (juices, sea
  buckthorn pulp, a soda, coconut and kernel oils, a sharbat, kokum agal, three attars, two ghees sold by the ml).
*Claude's choices in it:* ghee and honey count as liquids only when sold by volume (ml, L) or when the page says so;
no price is shown for a coming-soon piece; coming-soon pieces keep their place in the lists (by date); the copy
"Save it with the heart to find it again." is Claude's, for the founder to change.

**D-136 · 2026-10-16 · founder: Home's Just listed switches between the types; See all gets a proper filter panel; filters and Show more never reload the page; admin Products gets filters**
Founder, verbatim: "Under the just listed on home page, I want the same pill which chooses clothing, food and home
decor, which changes the grid and the see all should take them to the respective page. On the products page I want a
proper filter on the left panel, and when filters are selected I dont want the whole page to refresh just products
pane, similarly when someone goes down and clicks load more the whole page refreshes and the users gets scrolled up
again instead the next products should be just appended while maintaining everything like that only, there are no
proper filters in admin too." (with a screenshot of a big store's filter column: size boxes, a price slider with
ready-made ranges, deals.)
What it means for the build (migration `20261016210000_browse_filters.sql`):
- **Home:** Just listed has the See all pages' Clothing · Food · Home & gifts switch under its heading; it swaps the
  row in place (the twelve newest of each type, `store_home().just_listed_types`) and See all opens that type's page.
  A type with nothing on sale says its See all line ("Food is coming soon.").
- **See all (`/clothing`, `/food`, `/home-and-gifts`):** from 1024 px a filter panel on the left (it scrolls on its own
  and stays beside the cards): Category, State, Price (a two-handle slider and four ready-made ranges from the prices
  shown) and Size (Pack for food) as boxes that combine. Above the cards: the count, what is chosen as chips with ×
  and Clear all, and Sort by (Newest, Price: low to high, Price: high to low). Below 1024 px the same groups sit in
  the Filter bar's side panel (D-084), which stays open while choosing and closes with "Show n pieces". It replaces
  D-084's state and category pill rows on wide screens.
- **No page loads:** a filter fetches only the cards and counts (`GET /api/browse`, the same cached `store_browse()`
  read) and writes the filters into the address (Back steps through them; every choice is still a real link). Show
  more appends the next 24 where they are, the scroll untouched. Coming back from a product restores the cards and the
  scroll exactly (a snapshot per history entry in the tab's sessionStorage).
- **Admin Products:** filters for type, state (or All-India), category, shop, a US price range and a sort (recently
  updated, newest added, price both ways, name), within every tab; a select applies at once (no page load), and
  Download Excel exports the filtered view.
*Claude's choices in it:* the price ranges are the quartiles of the prices shown, rounded ($5 steps under $50, $10
under $200, else $25); the slider's scale is squared so cheap pieces get most of the track; a price filter leaves out
coming-soon pieces (no price shown) and a price sort puts them last; choosing a state drops the category (as before);
the state list shows 8 states and "Show all"; no "deals" filter (there are no discounts to filter by).

**D-137 · 2026-10-16 · founder: Source in bulk: food ₹1–300 without liquids or dairy, all of Amazon and Flipkart's home & gifts, thousands of listings in as few runs as possible**
Founder, verbatim: "In food, I want to run the sourcer to find all the items(snacks and literally everything except
liquids and dairy) in 1-300rs range. In clothing, I suppose I will have to give different online store's csv In home
and decore, literally scrape all of amazon and flipkart. I want everything scraped in minimum runs. I am talking about
products inventory counts in thousands" and "Yes: make Amazon and Flipkart search read several result pages with the
price band in the URL, and draft the food (1-300, no dairy) and home target CSVs for me to review."
What it means for the build:
- **Deeper searches:** Amazon and Flipkart searches use the shop's own price filter for a target's band (Amazon
  `rh=p_36:<min>-<max>` in paise, Flipkart `facets.price_range` in rupees) and read up to four result pages (one per
  10 listings the target wants, `searchPages`), each page its own turn on the shop's lane so the pause between pages
  holds; a page that brings nothing new ends the search. A results page is read whole (Amazon up to 60 rows, Flipkart
  48), no longer only its first 24.
- **A page that did not load is a failure, not "nothing found":** an Amazon or Flipkart first results page with no
  rows that does not say "no results" fails that shop's search; a target that made nothing while half its shops or
  more failed goes back to the queue (one flaky shop of food's six does not hold it). The run log names what a draft
  lacks ("details to finish: material", "photos").
- **Draft target lists** (in `tools/sourcing-runner/targets/`, to review before uploading): `food-under-300.csv`
  (172 searches, ₹1–300, every food category, all-India) and `home-amazon-flipkart.csv` (94 searches on Amazon and
  Flipkart, no price band, the three home categories). Liquids are left to D-135's check.
*Claude's choices in it:* "no dairy" is each food row's Must match: a title naming paneer, cheese, curd, dahi, yoghurt,
khoya, mawa, ghee, milk, whitener, cream, lassi, chhena, kalakand, rasgulla, rasmalai or butter (peanut butter
excepted) is left out, so ghee sweets and milk biscuits are left out too; dry fruits are filed under Snacks & Namkeen;
listings per search are 10–40 by how broad the search is; up to four result pages.

**D-138 · 2026-10-18 · founder: Home & gifts next: fill it with festival pieces (dandiya, Navratri, Dussehra, Diwali) and the whole range of home decor, ₹0–900, Amazon only**
Founder, verbatim: "Clothing and food sourcing are almost done, now let's start home decor and gifts sourcing, we want
to fill it fully with festival related stuff dandiya navratri dusherra and diwali are around the corner, then also I
want the whole range of home decor. The pricing I want is 0-900, make a very smart csv for amazon only"
What it means for the build:
- **A new target list,** `tools/sourcing-runner/targets/home-festive-amazon-900.csv`: 185 searches (up to 3,790
  listings), all on Amazon, ₹1–900 (the upload takes no ₹0; Amazon's own price filter then reads the band), all-India,
  the three home categories. Festivals first: Diwali, Dhanteras, Bhai Dooj and Chhath (48 rows: diyas of every kind,
  candles and holders, lanterns and kandils, torans, garlands, rangoli, Lakshmi Ganesh, pooja thalis, kalash, return
  gifts, shagun envelopes, dry fruit boxes), then Navratri, garba and dandiya, Durga Puja, Golu and Dussehra (17), then
  pooja all year, serveware, paintings and wall art, figures and pottery, natural fibre, textiles and gifts.
- It does not replace `home-amazon-flipkart.csv` (D-137); uploading both only overlaps on Amazon, and one Amazon item
  is never listed twice (each shop item belongs to one listing), so a second search of the same thing finds the next
  pieces.
*Interpretation (proposed, confirm before uploading):* tier 1 for Diwali and Navratri rows and the broadest everyday
searches, 2 for the rest, 3 for niche crafts (tier only orders a run; a run takes up to "targets per run" of them).
Every row's Must match leaves out lit and battery pieces (LED, electric, USB, solar, string lights: Indian plugs, and
batteries on the flight), cow dung (gobar) pieces, real peacock feathers, fireworks and camphor tablets (Q-37); gift
rows leave out food hampers (dry fruit, chocolate, sweets, namkeen); loose powders (rangoli colours, kumkum) are left
out by the matcher's form words. Kids' toys are not searched (US toy-safety rules). Dussehra is 2026-10-20 and
Diwali 2026-11-08: with delivery at today + 12–18 days, a Navratri or Dussehra piece ordered now
arrives after the festival, a Diwali piece ordered by about 2026-10-21 arrives before it.

**D-139 · 2026-10-18 · founder: Food: every branded snack, munchie, biscuit and everyday food people order again and again, ₹1–200**
Founder, verbatim: "In food, make the csv, I want all the branded snacks, munchies, buiscuits and food items in my
inventory which are repeatedly ordered, most usually seen. prices 1-200"
What it means for the build:
- **A new target list,** `tools/sourcing-runner/targets/food-branded-200.csv`: 119 searches by brand or product line
  (up to 1,410 listings, each with its packs as options), ₹1–200, every food shop (no Shops column: Blinkit, Zepto,
  Instamart, BigBasket, Amazon, Flipkart), all-India. Chips and munchies (Lay's, Kurkure, Bingo, Balaji…), namkeen
  brands (Haldiram's, Bikaji, Bikano, Prabhuji, Chheda's…), biscuits, rusk and cakes (Parle, Britannia, Sunfeast,
  Oreo, Unibic, Karachi Bakery…), chocolates and candies (Cadbury, Nestle, Pulse, Parle candies…), instant food
  (Maggi, Yippee, MTR, Gits…), masala brands (Everest, MDH, Catch…), branded pickles and papad, tea, coffee and drink
  powders. It adds to `food-under-300.csv` (D-137), which searches by dish; one shop item is never listed twice.
- A row's Product names the flavour words its titles carry ("masala", "cream", "chips"), because the matcher drops a
  title with such a word when the target does not name it.
Founder, verbatim, the same day: "Yes, keep milk biscuits, butter cookies, cream biscuits and milk chocolate in the
branded food list." So "dairy" (D-137) here means dairy products, not everything with milk in it: titles naming paneer, curd, dahi, khoya, mawa, ghee, lassi, chhena, rasgulla, rasmalai, gulab jamun,
whitener, milk powder, cheese slices or spreads, or ice cream are left out, while milk biscuits, butter cookies, cream
biscuits and milk chocolate are kept (Milk Bikis, Good Day, Bourbon, Dairy Milk are among the most ordered). Every row
also leaves out meat and fish (chicken noodles, prawn crackers), frozen food, bread, juice and anything sold by the
ml. Chocolates can soften in transit.
*Claude's choice in it (proposed):* tier 1 is the brands seen everywhere, 3 the regional ones.

**D-140 · 2026-10-18 · founder: Design & ergonomics plan v5: Home's three Just listed rows, Women · Men, order from the shop in one tap, three invoices, the struck Shipping figure, instant taps, + picks the size, − n + on cards, admin pagination**
The plan is `docs/archive/plan-design-v6.md` (v5, written by Claude from the code and the live site, with the founder's
answers of 05:31, 06:16 and 06:23 folded in). Founder, verbatim, the same day:
- Product types: three, clothing, food, home & gifts (D-106, D-110 unchanged).
- Invoice C: "shows only the ordered cart with delivery, all the costs are counted in margin"; "should be fillable like
  a form with uploadable and pastable photos". Invoice B is the Indian cost + handling + shipping with no margin.
- Like button: "the like button latency on the frontend should be very low of animation, let it take its time on the
  backend".
- Home's Just listed: three scrollable rows with their See all.
- "keep the you're saving x and no we do need to show big numbers as struck through and that is an order."
- "no kids at launch." · "the checkout steps are good."
- "When a state is opened its own pieces should be top of the horizontal rows."
- "If I added a piece in my bag and if I see it again somewhere while browsing I should see it as -1+ instead of add
  button. not necessarily 1 but however many I've added."
- "When + is clicked anywhere in clothing the sizes should pop up in a creative way in food the variants should [be]
  see[n], if its a single item with no choice then it should be just added instead of opening the product page (this
  should be opened whenever anything is clicked instead of + on the card)."
- "don't mess with any pricing, it is fixed the express remains how it is, don't overcomplicate things I will balance
  everything physically you put higher prices on shipping when its cut."
- "do pagination in admin products and Import from shops, that is so badly designed, 1000 items on one page loading?"
- To the whole plan: "These were all the problems that I could find, solve them mannerly and solve the additional
  problems you find on your way."
What it means for the build (each item's full change and its "done when" are in the plan):
- **Rule 0.1:** every tap that changes state answers in the same frame and syncs after, rolling back if the server
  refuses; never for money. **Rule 0.2:** no price, fee, margin or Express changes.
- **Home:** three Just listed rows (Clothing, Food, Home & gifts), each with See all; a row under 4 pieces is left
  out. Supersedes D-136's Home switch only (See all keeps its type switch).
- **Clothing:** `products.wears` (women, men, kids, unisex); See all → Clothing filters by For (Women · Men; unisex
  under both); no Kids tile, filter or menu entry at launch; sizes normalised and grouped.
- **Admin:** each sold piece is ordered from its variant's shop item in use (D-118) from the order page and a To order
  screen; three invoices (A the customer's, B our landed cost, C the shop bill as a form with photos); one pager for
  every admin list, no silent caps.
- **Cards:** + picks the size or variant on the card (one choice adds at once); a piece in the bag shows − n +; the
  heart fills at once and is on every card.
- **F5:** the struck Shipping figure at the free-delivery line is a display number: the bag's packed weight × a
  Settings value in $ per kg the founder sets (empty: today's $18.79); never charged, stored or sent to Stripe.
  Claude flagged that a struck figure never charged can read as a fictitious former price (FTC 16 CFR 233.1); the
  founder chose to show it.
Open: Q-38 (the live Kids listings), Q-39 (an interim size line). Supersedes D-136 in part (Home's switch).

**D-141 · 2026-10-20 · approved: photos live in Cloudflare R2 as two AVIF copies; Supabase's storage keeps none**
- The founder: "Also supabase is hitting the limits, let's research deeply through everything and solve this
  bottleneck productively and efficiently(without any money) We want the fastest and clearest images." Asked where
  the photos should live (R2, Backblaze B2 or Cloudinary), the founder chose "Cloudflare R2 (Recommended)".
- Why: production held 54,627 photos, 7.9 GB, in Supabase's storage (free plan: 1 GB; a project kept over quota can
  be restricted); even as AVIF they need about 4 GB. R2 holds 10 GB free and never charges for traffic (a card or
  PayPal on file switches it on; nothing is charged under 10 GB).
What it means for the build (engineering.md PR-6, ops.md §Photos):
- Every photo is stored as AVIF copies 640 and 1200 px wide (about 70 KB together; never upscaled), recorded with an
  `s/` path; the original is not kept. Pages draw them from `/media/s/…` on the site's own address, with a JPEG made
  on demand for email and browsers without AVIF. Nothing resizes per view.
- The website, the phone (through the website) and the sourcing runner write to R2; Supabase's storage only holds a
  photo for the minutes between an upload and its move. `pnpm photos:move` moves older photos, most needed first,
  within a Supabase egress budget per run.
Builds on D-140 (the photo fix). Supersedes the Supabase-stored WebP copies of 2026-10-19.

**D-142 · 2026-10-20 · approved: a listing keeps each picture once (the shop's preview copies are dropped)**
- The founder: "each product's each photo get's a duplicate in that gallery, so the photos were doubled … go through
  every best way we can remove exact duplicates from the database … and then find the best one".
- Why it happened: Amazon's page lists every photo full size (`hiRes`) and as a 500-pixel preview (`large`) under
  another file name; the capture (the Add to IWC bookmark and the sourcing runner) took both. A sample of 40 listings
  (268 photos) found 93 repeats, all Amazon (44% of its photos): about a third of production's 54,600 photos, but only
  about 8% of the bytes, since the previews are small. Storage filled because of the full-size originals (D-141).
- Ways weighed: a byte hash (Supabase's stored MD5) finds only byte-identical files, 329 in production; a perceptual
  hash (dHash 64-bit, as imagededup, Czkawka and dupeGuru use) mixed real pairs with different photos (a jar's front
  and back at distance 5, a real pair at 8); colour or gradient correlation of thumbnails took the same idols on
  another background, or the jar's two sides, for one picture. Chosen: the same shape (within 2%) and a PSNR of at
  least 27 dB between both photos at 256 × 256, softened (blur 1.5): on the sample every real pair scored 28.9 dB or
  more, every different photo 25.3 or less. Compared only within one listing and one variant, never across listings.
What it means for the build (packages/shared `same-picture.ts`, engineering.md PR-6, ops.md §Photos):
- The capture takes each Amazon photo once, full size when Amazon has one. Re-add the Add to IWC bookmark from the
  importer page after the deploy (the bookmark carries its own code).
- Importing (the bookmark, pasted links) and the runner download a listing's photos, keep each picture once (the most
  pixels, in its first place), then store them: a repeat never reaches the store, whatever the shop.
- `pnpm photos:move` drops each listing's repeats while moving it (it downloads every photo once anyway), keeping the
  full-size file in the first one's place (order, main photo, words); `--review=<n>` shows what it would drop.

**D-143 · 2026-10-21 · founder: a piece's name loses only the shop's or brand's name**
- The founder: "I feel like the tidying tool is not so accurate right now because we just wanted to remove the shop's
  name right? It is removing the important words like 3 in 1 Incense stick -> 1 Incense stick, 100% pure brass urli
  bowl etc etc and many many more".
- Why it happened: D-140's L1 rules also cut "search words" and kept about six words from the end, and the brand
  guess for old names grouped all of Amazon as one shop, so any start three names shared ("3 in", "100% Pure") was
  taken for a brand and cut.
What it means for the build (packages/shared `sourcing/title.ts`, apps/web `features/admin/names/proposals.ts`):
- `cleanTitle` removes the brand at the start, "by <brand>", a "| <brand>" or "- <shop>" tail and "Amazon Brand –";
  nothing else. Supersedes D-140's search-word, "with" and six-word rules.
- `guessBrands` never takes a word with a digit or sign, a count, material or product word, or words that also turn up
  inside other names of that shop.
- Names to tidy makes a name the first rules cut down again from its shop title (kept since D-140), so the lost words
  come back; the admin still ticks every rename. Supersedes the L1 line of D-140 in that respect.

**D-144 · 2026-10-21 · founder: See all opens low to high; Clothing's finishing touches in a jewellery drawer**
- Founder, verbatim: "I want the customer to see low to high prices by default but in clothing only accessories comes up
  first"; on Claude's proposal (design plan v6, F11): "I really like the jewellery drawer".
What it means for the build (migration `20261021090000_low_to_high`, apps/web `features/catalog/finishing-drawer.tsx`):
- See all (`/clothing`, `/food`, `/home-and-gifts`) opens low to high (`?sort=` absent; a state's own pieces still
  first, D-140 L2; coming-soon pieces last). Newest, Price: low to high and high to low stay in Sort by. Supersedes
  D-136's newest-first default.
- Clothing's default view (no category chosen) is "one of each, then step up": each category's cheapest, then each
  one's second cheapest; Price: low to high stays a strict list there.
- On that view Accessories and Turbans & Headwear leave the list and open as a drawer after the second row of every
  24 cards: a dark velvet band with a gold stitch, "Finishing touches · from $X", a sideways row of 12 smaller cards
  with + and − n +, See all → the accessories. Inside any category, or with another sort, there is no drawer. The count
  reads "252 pieces · 26 finishing touches".
- *Interpretation (proposed, confirm when convenient):* footwear stays in the clothing order, not the drawer (Q-40);
  the app's Browse stays newest first until it gets the drawer too.

**D-145 · 2026-10-21 · founder: stay on Vercel's free plan; fewer page-cache writes**
- Founder, verbatim: "We won't be buying vercel pro anytime soon." Then, on Claude's three proposals: "Yes: publishing
  refreshes only what changed, deploy once a day, and a card loads its choices on its +. Then I move Vercel."
- Why: Vercel's free plan allows 200,000 page-cache writes a month, counted in 8 KB units of each page rebuilt with
  new content; 208,000 were used by 2026-10-21. A state page was 2 MB (HTML plus the same data again), Home 0.9 MB, each
  of the 5,852 product pages 0.23 MB, and every admin edit and import refreshed all of them, as did each of about 70
  deploys.
What it means for the build:
- An admin change to listings refreshes only their own pages, their state page (every state page for an all-India
  piece), Home, See all and the sitemap (`features/admin/refresh-listings.ts`); an edit to a draft refreshes nothing;
  more than 100 listings at once, and changes to cycles, settings, states, refunds and reviews, still refresh the whole
  store. Similar items on other product pages catch up within the 5-minute fallback, as after a sale.
- The website deploys once a day at 09:00 UTC, when `main` changed and its CI run is green
  (`.github/workflows/daily-deploy.yml` calls the Vercel deploy hook; `apps/web/vercel.json` turns off Vercel's
  deploy on every push). "Run workflow" on it deploys at once. Migrations still go through the Deploy workflow.
- A card with several options no longer carries them in the page: the cache keeps their number and whether all are
  sold out (`features/catalog/slim-cards.ts`), and the + reads them when pressed from `GET /api/card-options` (the
  store's variants view, kept by Vercel's CDN a minute; the read starts as the finger goes down). A card with one
  option still adds at once.

**D-146 · 2026-10-22 · founder: every listing gets a weight, then everything is published; one press each for Weights to check, Drafts and Names to tidy**
- Founder, verbatim: "Then finally our admin panel comes which stucks at huge numbers(not talking about live). The
  listings are messed in between these migrations between platforms now its time to assign all the "check the
  weights" what weight they've been assigned and if some aren't assigned then make a better system which can assign
  them, I want everything assigned and then published, also add a button similar to publish all in "check weights" and
  "tidy names". Also we will have to handle all drafts so that we can start new batches."
- What was there (production copy of 2026-10-21): 2,180 drafts, 1,793 of them held only by an option without a weight
  (D-129), 80 without a photo; Weights to check 2,600 listings (1,883 with a missing weight, the rest a matching
  item's, an unrecorded or an unusual weight); Names to tidy 774 proposals. Publish all drafts did everything in one
  database call, about 3.5 s for 2,100 listings locally: near the hosted database's 8 s limit.
What it means for the build (migration `20261022090000_assign_weights`, apps/web `features/admin/actions/bulk.ts`):
- **Assign all and publish** (Weights to check): every option without a weight gets one: clothing by its class (D-132),
  food by the net quantity on its label (D-135), anything else the middle weight of the 7 most similar pieces of its
  category already weighed by a trusted source (the same words in the name, the closest shop price), else the
  category's usual weight; source "Estimated", with a note saying which. Measured on the production copy against
  known weights: home & gifts within 34 – 37% (median), against 266% for the category's usual weight. Then every weight
  the tab shows is accepted as it is (`weight_checked_at`; a new weight clears it), then every ready draft goes live.
  Weights weighed at the hub or typed by an admin are never changed; the runner's page reads (D-134) and the hub's
  scale (D-130) still replace an estimate. Supersedes D-129's "a listing cannot go live on a guessed weight" only in
  that an estimate now counts as a weight.
- **Publish all drafts** (Drafts) does the same without accepting, then publishes; **Archive the drafts that can't go
  live** archives those without a photo, an active option or a piece to sell (nothing is deleted), so Drafts holds
  only the next batch.
- **Rename all** (Names to tidy): every proposal on every page, as proposed (D-143's rules); old names stay as the shop
  title. A name that would be only a shop word ("ELVRIT Collections" → "Collections") is not proposed.
- Every bulk step runs in batches (40 listings, 2,000 options, 400 drafts, 250 names a call) the page repeats until
  nothing is left, then refreshes the store once (D-145).
*Interpretation (proposed, confirm when convenient):* "stucks at huge numbers" is read as these lists' counts staying
high and the one-call publish being too slow at that size; no admin page was found slow on the production copy
(Weights to check 45 ms, Products 50 rows in one request).

**D-147 · 2026-10-22 · founder: new Vercel and Supabase accounts, used within their free limits; a production metrics plan; one tidy set of docs**
- Founder, verbatim: "Update everywhere that we initially set up a vercel and supabase account, but then vercel's image
  optimization hit and supabase storage limit hit, we tried saving those by putting up our own Cloudflare R2 but
  finally we set up a new vercel and new supabase which are currently at base limits(mostly near 0) so this time we
  will be using them efficiently and productively. Then a fully production organized plan for checking our websites
  metrics that it is behaving efficiently and productively with a resilient architecture or not, as soon as a bug or
  weak behaviour is noticed, we fix that." And: "we need to clean-up the mess that different claude accounts and my
  work has left, so that we end up with a clean working repo as context for a new claude account. (without changing
  any working or operation) Clean the docs, remove the extra useless things, archive the archivable things, and then
  put up the rest of it in a more structured manner in less documents."
What it means for the build:
- The history (`ops.md` §Accounts and limits): the first Vercel and Supabase accounts (2026-10-06) hit Vercel's image
  optimisation limit (5,000 a month, 402 on 2026-10-18), then its page-cache writes (208K of 200K), and Supabase's 1 GB
  storage (7.9 GB of photos). Photos went to Cloudflare R2 (D-141, still where they live), page refreshes were narrowed
  (D-145), and on 2026-10-21/22 the site moved to a new Vercel account and a new Supabase project that start near
  zero. The old accounts are not used.
- Each limit has a monthly budget well under the free plan and a check (`docs/monitoring.md`): weekly the dashboards'
  numbers, daily the site's own health checks; a bug or a weak spot found becomes a fix the same week, recorded in
  `docs/status.md`.
- Docs: one status page (`docs/status.md`, replacing the old plan folder), product with its glossary, storefront with design,
  admin with vendors; the plans, roadmap and backlog of the build phases and D-109 – D-139's full text are archived.
  No code path or behaviour changes.

**D-148 · 2026-10-22 · founder: 7-day delivery: a page of the quick-delivery shops' pieces, Home's new line, and the first Blinkit batch** · its mixed-bag rule (one normal piece makes the whole bag normal) SUPERSEDED by D-154
- Founder, verbatim: "Our website is complete, now we will be introducing a new feature called 7-day delivery: It will
  be a new page with an aesthetic feel, It will have all the products from blinkit, bigbasket, zepto, instamart. Which I
  can order in 1 hour and directly ship to USA, The restrictions will be same as normal delivery regarding liquids,
  electronics, dairy etc etc. Instead of the subheading Miss local market on home page, write Want in 7 days? click
  here. Also now that website is complete It is time that we add products efficiently (remember all the limits as R2
  limit is 10 GB and vercel and supabase too) Firstly we have to copy the blinkit deliverables inventory into our 7 day
  delivery so make a csv for that."
- Asked how listings are marked: "Automatic (Recommended)". Asked the window: "Exactly 7 days". Asked about a mixed
  bag and its cost: "The checkout remains same, It's just that as soon as a normal product is added, the
  exclusivity(The product's card will have a tag) of the 7 day product is removed and it will also counted as normal
  product, because if someone ordered 3 chips and 2 sets of kurtas then we can't just ship 3 chips in 7 days. So, until
  the cart only has 7 day products show the exclusivity". Asked the first batch: "3000 but remember only the products
  that can be shipped".
What it means for the build (migration `20261022120000_seven_day_delivery`, apps/web `app/(store)/7-day-delivery`,
`features/seven-day/`, Settings → Standard delivery):
- **A 7-day piece** is worked out on every read: live, not already in the US, and every option on sale is bought from a
  shop marked `sourcing_shops.quick_delivery` (Blinkit, BigBasket, Zepto, Instamart), its source in use or else the shop
  it was imported from. A listing the weekly check moves to Amazon leaves the page by itself. Customers see only
  "In 7 days", never the shop (D-003).
- **The days** are Settings → `quick_delivery_days_min/_max` (7 and 7); empty = no tags, no page (404), and Home's old
  line (non-negotiable 4).
- **Cards** carry a brand-colour "In 7 days" tag (`quick_days`); the product page says the 7-day date "when your bag
  holds only 7-day pieces" and the normal window with others; the bag says "Every piece here comes in 7 days, so your
  bag does too." only while every piece is one (`store_quick_bag`, through `/api/bag-charges`).
- **Checkout** prices and charges are unchanged; a bag of only 7-day pieces gets the 7-day window in checkout and on its
  order (`create_order`, bought at once like the made-to-order pilot); one other piece makes it a normal order.
- **The page** `/7-day-delivery`: a header in the brand's type with the days, category pills with counts and the cards
  (one of each category, then step up, by price), Show more; cached with See all (`listingsTag`).
- **Home's line** reads "Want in 7 days? Click here." and opens the page while 7-day delivery is on.
- **The first Blinkit batch:** `tools/sourcing-runner/out/blinkit-7-day.csv` (gitignored), 113 auto-sourcing targets,
  Blinkit only, all states, up to 2,972 listings; each row's Must match leaves out dairy, meat, eggs, frozen food,
  liquids (and anything sold by the ml or litre), honey and oils (D-135), and in home & gifts electronics, lights,
  batteries, cow dung, feathers, fireworks, camphor, loose powders (D-138, Q-37), lighters and matches. The runner
  still archives any liquid it finds (D-135). Sized to the limits: about 1.8 GB of R2 (to about 6 – 7 GB of 10), about
  30 MB of database, and up to about 60,000 page-cache writes if every new page is visited once (`status.md`).
*Interpretation (proposed, confirm when convenient):* a bag of only 7-day pieces is not offered Express (15 – 18 days,
slower and dearer); "click here" is written "Click here." like "Start here."; the page's words and the card, bag and
product-page lines are Claude's draft (D-059) until approved; the CSV has no ₹ band and leaves out butter, lighters and
matches (Q-42).

**D-149 · 2026-10-23 · founder: the sourcing runner rests a shop that blocks it** · its rests SUPERSEDED by D-158 (knowing a robot check stays)
- Founder, verbatim (after every Blinkit search of the 7-day batch failed): "the env was the problem, i fixed it now I
  ran it so it showed run: 0 checks due, 76 targets, 6 shops then on every item blinkit showed robot checked and
  failed, then I stopped it, ran the setup again, signed in in every one and did address then ran again it now showed
  0 checks due, 11 targets, 6 shops and same robot check failure. Research and design something resilient and strong."
- What was found: Blinkit answers the runner with Cloudflare's block page (403, `cf-mitigated: challenge`, "access
  denied, sorry, you have been blocked … your recent actions … might have led to this", a "Verify you are human" box).
  A normal browser on the same connection still gets results, and the runner's own browser sometimes does: the block
  follows the automated browsing (likely the 400-listing check earlier that day). From 13 to 19 October a robot check
  came about once an hour and the next search passed; on 22 October every one failed. The runner then kept asking
  Blinkit every few seconds, once per target, which strengthens such a block.
What it means for the build (`tools/sourcing-runner/src/lanes.ts`, `rest.ts`, `packages/shared/src/sourcing/auto/shop-rest.ts`):
- **Cloudflare's own check gets 20 seconds** to clear by itself in the page, as in anyone's browser; still there, it is
  a robot check. The runner never clicks or solves one, and adds no disguise.
- **Two robot checks in a row rest the shop**: nothing more is asked of it for 2 hours, 6 if it blocks again within two
  days, then 24. The rest is kept on the PC (`tools/sourcing-runner/shop-rest.json`, not committed) so the next run
  and the other terminal's runner leave the shop alone too; the run's first line names resting shops. The first block
  of each run is saved as the shop showed it (`out/blocks/`).
- **A block changes nothing in the catalogue:** a target whose shops rest, or that lost its pages to robot checks,
  goes back to the queue (not "nothing fit"); a weekly check that met one writes nothing, so no source counts a failure
  (two take it out of use) and the listing stays due.
- **Ctrl+C puts the run's unsearched targets back in the queue** (before, they waited six hours as "being searched");
  so does a target whose search crashed.
- **`pnpm sourcing setup --type food`** opens that runner's own profile: a plain `setup` reaches only the main one,
  which `--type` runners copied once.
*Interpretation (proposed, confirm when convenient):* the numbers (two checks, 2 / 6 / 24 hours, 20 seconds) are
Claude's; the 7-day targets search BigBasket, Zepto and Instamart too (D-150).

**D-150 · 2026-10-23 · founder: the 7-day targets search all four quick shops (answers Q-43)**
- Founder, verbatim: "Q-43: yes, the 7-day targets may also search BigBasket, Zepto and Instamart. Update the targets'
  shops."
What it means for the build (`packages/db/src/admin/auto-sourcing.ts` `addTargets`, `widenedSites` in
`packages/shared/src/sourcing/auto/targets.ts`):
- **A target uploaded again takes the row's shops it lacked**, and keeps everything else; it never loses a shop (one on
  every shop stays so, a row without Shops changes nothing). The upload says "n of them now search more shops". Before,
  a target already there was skipped whole (D-118).
- **The CSV:** `tools/sourcing-runner/out/7-day-four-shops.csv` (gitignored) is the Blinkit batch's 113 targets with
  Shops "blinkit bigbasket zepto instamart"; uploading it widens the 102 Blinkit targets. All four are 7-day shops
  (D-148), so whichever shop a piece comes from, it stays a 7-day piece. A Blinkit rest (D-149) no longer stops the
  batch, and each shop is asked less.
- Each target still makes up to its Listings; the same product on two shops is one listing with the other as its backup.

**D-151 · 2026-10-23 · founder: the runner never browses headless (the cause of D-149's Blinkit block)**
- Founder, verbatim: "I deployed and uploaded on auto runner, still getting errors, Can you properly fix it? It was
  working well before all the vercel supabase cloudflare R2 changes, why is it failing now, properly deeply fix it"
- What was found: the runner's `.env` says `IWC_SOURCING_HEADLESS=1`. Blinkit's Cloudflare answers headless Chrome
  with its block page every time, while the same code, profile, PC and minute in a window read Blinkit at once (28
  results, product pages, listings ready; checked by switching only that setting). Blinkit last worked on 2026-10-19;
  the `.env` was rewritten on 2026-10-20 (the R2 photo store's keys, D-140) and again on 2026-10-23 (the new Supabase
  project), and no run went between 10-19 and the first failing one, which fits the founder's sense that it broke with
  the account changes (the file's earlier contents can't be seen, so not proven).
What it means for the build (`tools/sourcing-runner/src/browser.ts`):
- **Chrome always opens a real window, off-screen** as before; `IWC_SOURCING_HEADLESS=1` is ignored with a line in the
  log. The headless-only code that changed Chrome's user agent is gone.
- D-149's rests stay as the safety net when a shop does block.
- Seen on the way, not fixed here: Instamart's search has returned 0 results on every run since 2026-10-13 and Zepto's
  on about four in five, so the 7-day targets (D-150) find pieces on Blinkit and BigBasket only until those readers are
  fixed.

**D-152 · 2026-10-23 · proposed: Zepto and Instamart are read from their own search answer and item-page data**
- Asked for: the readers D-151 left to fix (Instamart 0 results on every run since 2026-10-13, Zepto 0 on about four
  runs in five), so the 7-day targets (D-150) fill from all four quick shops.
- What was found (dry runs in the runner's window, 2026-10-23): neither shop blocks the window; both show results and
  item pages as usual. The generic reader (D-118: any object with a name, a price and an id, the unit checked against
  "₹" prices on the page) could not see them: Zepto's search answer (`bff-gateway.zepto.com/user-search-service/api/v3/search`)
  keeps the name in `product`, the pack in `productVariant` and the price (paise) beside them; Instamart's
  (`/api/instamart/search/v2`) keeps each pack in `variations`, prices as `{ units, nanos }`, and its page prints prices
  without "₹". Zepto's few hits came from other answers its page loads. Instamart's 403s (2026-10-13 to 10-19) were
  headless Chrome (D-151); in a window its AWS check clears by itself.
What it means for the build (`packages/shared/src/sourcing/auto/readers/quick.ts`, `tools/sourcing-runner/src/shops.ts`):
- **Search:** the reader waits up to 30 s after the page opens for the shop's own search answer and reads every pack
  in it: price, MRP, stock (Zepto's available quantity or sold-out flag, Instamart's `inventory.inStock`), pack, rating,
  photo, sponsored, and its page (`zepto.com/pn/x/pvid/<pack id>`, `swiggy.com/instamart/item/<item id>`). No answer in
  time is a failed search, searched again (D-137); an answer with no products is nothing found. One page (30 – 60 packs).
- **Item pages:** Zepto's from the page's Next.js flight data (its `self.__next_f` scripts), Instamart's from its page
  state (`___INITIAL_STATE___.productV2`). A product's packs are one listing's variants (Instamart's "57 g x 2" beside
  "57 g"); Instamart's card pack keeps the item's id as its key (the id in its page address), its other packs their own.
- Unchanged: the pace, the window (D-151), the robot-check rests (D-149); no disguise. Drafts from both still need
  ingredients and allergens (the capture does not read them on these pages), as BigBasket's do.

**D-153 · 2026-10-23 · founder: the runner keeps each quick-commerce shop to the pace it took without trouble** · SUPERSEDED by D-158
- Founder, verbatim: "I did everything again this time it is working well, but the food run showed 0 checks due, 4
  targets, 6 shops and added only some of the items while the home is still running and it showed 0 checks due, 100
  targets, 6 shops, I also want all those food items too not just a little"
- What was found: the food run's 4 targets made 76 listings (Zepto, Instamart and BigBasket read; D-152). Only 4 were
  waiting because about 65 food targets were claimed by the run stopped at 20:37 UTC on 2026-10-22 (before Ctrl+C gave
  them back, D-149); the database takes them back six hours after the claim, at 02:37 UTC (08:07 in India). Then
  Blinkit answered **429 "too many requests" with Retry-After 73,954 s** (about 20½ hours) and BigBasket's Akamai
  "Access Denied" after the home run asked it about 100 pages in 20 minutes, with the food runner on the same shops at
  once. From 13 to 19 October these shops took up to 60 – 95 pages an hour with at most one robot check.
What it means for the build (`PAGES_PER_HOUR`, `paceWaitMs`, `retryAfterMs` in
`packages/shared/src/sourcing/auto/shop-rest.ts`; `tools/sourcing-runner/src/lanes.ts`, `rest.ts`, `robot.ts`):
- **An hourly page limit per shop, both runners together:** Blinkit, BigBasket and Instamart 60, Zepto 90; Amazon,
  Flipkart, Myntra and Shopify shops none (their own pace and 429s). A shop at its limit waits ("60 pages in the last
  hour; the next in 4 min"); the others go on. Each runner writes its own `out/pace/<process>.json`, both read all.
- **A shop's own Retry-After is believed:** a 429 rests the shop at once for as long as it asked (never past two days),
  instead of two hours.
- **A run stops starting targets after five hours** and gives the rest back, so a slow run never meets the six-hour
  take-back.
- At these limits a 7-day target (four searches and up to its Listings' page reads) takes about a quarter of an hour of
  one shop's hour: the batch fills over several daily runs, not one evening.
*Interpretation (proposed, confirm when convenient):* the limits are Claude's, from the log; they can be raised for a
shop that keeps answering.

**D-154 · 2026-10-23 · founder (was Q-41): 7-day delivery is its own store; one bag, two shipments from $49.99; Shipping at $18.62 a billed kg** · its store and its $49.99 line SUPERSEDED by D-187
Supersedes D-148's mixed-bag rule and the Shipping top-up of D-125 / D-126 (and D-140's display-only struck figure).
- Founder, verbatim (approving `7-day delivery study and build plan.md`, 23 Oct 2026, by @Jollwin): "Now read this
  design carefully and design this into our existing website without breaking any code."
- The plan's own words for the rules, in the order the site applies them: "**The 7-day store** has its own entrance (a
  sliding store switch), front page, categories and search, holding only 7-day pieces. One account and one bag serve
  both stores." · "**7-day pieces worth $49.99 or more** ship in 7 days as the first shipment. Everything else in the
  bag ships in 12 – 16 days as the second." · "**7-day pieces under $49.99** travel with the rest in 12 – 16 days, and
  the bag says how much more brings them in 7." · "**Shipping is free** for a bag of only 7-day pieces from $49.99 and
  for any bag from $99.99, shown struck through at its growing figure; otherwise it is charged at $18.62 a billed kg,
  and a split bag pays what one parcel would."
- Decided in the plan: "The $49.99 counts the 7-day pieces after any promo code, before Shipping and the bulk saving."
  · "The 7 days count from the order, any hour, any day: the courier collects door to door every day, 24 × 7, and
  delivers in 7 days (your answer of 23 Oct; this closes Q-41)." · "7 days for the 48 contiguous states and DC;
  elsewhere the 7-day pieces travel with the rest." · "Cancel: free until the hub buys the 7-day pieces; after that the
  7-day shipment cannot be cancelled (food cannot go back). The second shipment can be cancelled until it leaves India
  (D-072)." · "Late: the usual delay notice with the choice to cancel that shipment (D-008)." · "Food shipped with at
  least 3 months of shelf life." · "The normal window becomes 12 – 16 days (Settings → Standard delivery; it reads 12 –
  18 today)." · "The drafted words are approved (23 Oct)."
- Shipping: "**Shipping = $18.62 × the bag's billed kg**: its packed weight (food at 110% of its label, as today)
  rounded up to the half kg, at least 1 kg." · "**A split bag is priced as one parcel:** the whole bag's weight, not
  each shipment's. On the receipt, shipment 1 carries its own weight's share and shipment 2 the rest, so the two always
  add up to the one-parcel figure." · "**Settings:** "Shipping per kg" ($18.62), the free line ($99.99) and the 7-day
  free line ($49.99)." · "The pricing formula's margins carry US duty and the other costs, so Shipping only follows the
  weight" (the top-up of D-125 / D-126 is "Gone with this plan").
- The plan's 35 cases, the store switch's design, the bag's shipment groups and two meters, the admin's two shipments
  and the five-step build plan are in the plan itself; the build follows its order (1 database, 2 admin, 3 bag and
  checkout, 4 the store switch and front page, 5 Insights). Express stays off for the 7-day shipment and may apply to
  the second as today.
What it means for the build:
- **Settings** gain `quick_delivery_min_cents` (4999: the 7-day line and the 7-day free-Shipping line),
  `shipping_cents_per_kg` (1862) and a 7-day pause switch; the normal window is set to 12 – 16. The fixed small-order
  Shipping ($18.79), the shown-Shipping $ a kg (D-140) and the top-up stop deciding Shipping.
- **`order_shipments`:** an order has one or two shipments, each with its pieces, promised dates, tracking, status and
  delay notice; existing orders get one each (their tracking becomes shipment 1's).
- **The server decides** the shipments and Shipping in `store_quick_bag`, `store_bag_charges`, `checkout_context` and
  `create_order`; the browser only shows them (`/api/bag-charges`), so no page is rebuilt per visitor (D-145).
- **Price, retailer charges, bulk saving and Express** are not changed by this plan.
*Interpretation (proposed, confirm when convenient):*
- **One parcel, not per shipment.** The plan's rules, money section and worked tables price a split bag as one parcel
  ("7-day pieces ($55.71) + a kurta (two shipments) … $46.55 (as two parcels it would be $55.86)"), while its build
  plan says "Shipping becomes $18.62 a billed kg per shipment" and "Shipping as $18.62 a billed kg per shipment". Built
  as one parcel, split between the shipments by weight on the receipt.
- **Retailer charges** ($0.99 on production) are not named by the plan: an all-7-day bag from $49.99 gets free
  Shipping and still pays Retailer charges until $99.99, as today below the line.
- The docs still say the free line is $149.99 and Retailer charges $1.99 while production has $99.99 and $0.99 (the
  plan, from the production copy of 21 Oct): Settings values, read from Settings, nothing hard-coded.
- "48 contiguous states and DC" is the address's state code; a PO box or APO/FPO/DPO address line or a non-contiguous
  state (AK, HI, territories, AA/AE/AP) keeps the 7-day pieces with the rest.
- Step 2 (the admin, migration `20261024090000`): a shipment of an order without a cycle (the pilot) ships from the hub
  once its pieces are there, as the plan says the second shipment leaves "when its pieces have reached the hub";
  until now `ship_order` wanted an arrived cycle, so a pilot order could not be marked shipped at all. A cancelled
  shipment refunds its pieces, its Shipping share and their tax; a 7-day piece refunded as unavailable refunds its
  price and tax only (the item rule of D-042), its Shipping share stays. A cancelled shipment's pieces already at the
  hub become US clearance drafts, as a whole-order cancel's do today (D-072).
- Step 3 (the bag and checkout): words the plan does not give are Claude's draft (D-059): "Your 7-day pieces now travel
  with the rest: …" (falling under the line), the meter's "7-day delivery: $37.59 of $49.99", checkout's line for an
  address outside the 48 states and DC, and its line naming the promo code; the order page's "Keep it" / "Cancel
  shipment 2". A note with Undo stays six seconds instead of three, so the button can be reached.
- Step 4 (the 7-day store, migration `20261026090000`): the 7-day store is every page under `/7-day-delivery` (its
  front page and its search). The header's categories are the database's own 7-day categories, biggest first ("Snacks &
  Namkeen", "Rice, Flours & Staples"…), not the plan's short names (Snacks, Sweets, Masalas, Staples, Pickles, Tea,
  Pooja and home), which no category has; two fit beside the logo below 1280 px, four above. "From your state (when
  one is chosen)" is not built: the site keeps no chosen state. The switch shows only while the 7-day store has pieces
  (an empty store has no door). Most ordered this week counts units in paid orders of the last 7 days; Under $5 is
  under 500 cents. In the app, which has no shared header, the switch sits at the top of Home and of the 7-day screen.
  Words the plan does not give are Claude's draft (D-059): "Search the 7-day store", "Everything in the 7-day store",
  "Nothing in the 7-day store matches …" with "Search the whole IWC store", and See all's Delivery group ("Any" / "In
  7 days").
- Step 5 (Insights, migration `20261027090000`): "bags" are paid orders (a bag never checked out leaves no record);
  "stopping just past $49.99" is 7-day pieces after the promo within $5 of the line (then $5 – $15, more). "On time"
  is delivered (its delivered event, on the US Eastern calendar) by the date promised when the order was placed, kept
  in `promised_to`, since a delay moves the date the customer sees; a late shipment "had its notice first" when a
  delivery-window change for it was sent on or before that day. The split's extra courier cost is the two parcels'
  courier charge less one parcel of both (Settings' ₹ a kg, at least 1 kg then by the half kg, food at its billed %).
  The app has no Insights screen, so this is web only.
- Founder, 2026-10-24 (web): "I want the same aesthetics for 7-day store as the main one, when clicked on category it
  should open up, filters all over"; "Design aesthetically for smaller screen viewers lower the size cards for them";
  "The switch pill should be smaller, hovering over the page under the nav bar". Built as: the 7-day store's own See
  all pages (`/7-day-delivery/food`, `/7-day-delivery/home-and-gifts`, `?category=`), the IWC store's See all with only
  7-day pieces; tiles, the header's categories and the front page's new Food and Home & gifts rows open them (the front
  page's pills and full list are gone, as is `/api/seven-day`). On phones row cards are 148 px and food and home See
  all grids three to a row (clothing keeps two). The switch is a 272 × 38 px frosted pill under the header (224 × 36
  on phones). The app is unchanged.

**D-155 · 2026-10-24 · founder: a bottle's and a lunch box's real weights; heavy cookware priced on half its weight plus Heavy-item shipping**
- Founder, verbatim (on tiffins, lunch boxes and bottles at $48 – $74 and a cooker over $110): "Tiffins/lunch boxes and
  bottles are very very expensive for some reason as 73.55, 48.38,etc etc they should be $20-35 same goes for cooker it
  should be around 90-110"; then "the bottles are 450-550gms, the lunch boxes are 600-800gms and on the heavy cookware
  such as steel cooker show the price for half the weight considered and then add a new tag as heavy-item shipping
  which will be added to it at checkout, it won't affect the pricing rules, they remain the same just a new charge will
  be added as heavy-item shipping only when a heavy cookware which we can't really modify is added." Their answers the
  same day: the charge is "The other half"; from the free-shipping line it is "dropped by 20% only(shown as
  struck-through)"; heavy pieces are "Items like steel cooker".
- What was found: a quick shop's bottle or lunch box page states no weight in grams, so its capacity ("1 L", "1.2 L")
  was read as its weight (1 ml = 1 g) and its packing added: a 1 L bottle was priced on about 1.2 kg.
What it means for the build (D-128's rules unchanged):
- **Weights:** a bottle's or lunch box's ml and litres are never its weight (`vesselWeight`, `homeWeight`, `pieceWeight`
  in packages/shared); with no weight in grams it is priced on the middle of the founder's range, 500 g or 700 g, packing
  included. Migration `20261028090000_vessel_weights` corrects the listings already made: an option no person weighed
  or typed, above the range (550 g, 800 g), goes to 500 g or 700 g.
- **Heavy-item shipping** (migration `20261028100000_heavy_items`): `products.heavy_item`, set for a home piece named a
  cooker when it is listed, ticked or unticked on the product's admin page. Its options are priced on half their weight;
  the other half (the same rules on the whole weight, less the price) is `heavy_cents`, added in the bag and at checkout
  as "Heavy-item shipping" on standard and express alike, taxed like Shipping, kept in the order's shipping with its
  part beside it (`orders.heavy_shipping_cents`). From the free-shipping line or the 7-day line 20% comes off it
  (`pricing_settings.heavy_line_off_pct`, Settings), the whole struck through. The product page tags it: "Heavy-item
  shipping + $65.21, added at checkout". A heavy piece priced by hand has no charge.
*Interpretation (proposed, confirm when convenient):*
- "Items like steel cooker" is built as every home piece with "cooker" in its name, the admin ticking any other heavy
  cookware (a kadai, a large handi); nothing else is found automatically.
- A bottle's or lunch box's weight is the middle of the founder's range, whatever its size; a weight its page states in
  grams still wins.
- The cards (rows, See all) do not carry the tag; the product page, the bag and checkout do.
- A heavy piece refunded as unavailable refunds its price and tax (D-042's item rule); its Heavy-item shipping stays
  with the order's shipping, as Shipping does, unless the admin refunds it by hand (Q-44).

**D-156 · 2026-10-24 · founder: ergonomics: one free-delivery bar, instant categories, a state's types in a switch, the store tabs** · the state page's rows SUPERSEDED by D-157
Founder, verbatim: "The website currently has a lot of bad ergonomics choices made while designing such as: 1. two
bars while showing that the customer is approaching free delivery, They should only focus on one. When $50 delivery is
unlocked I am seeing add more for free delivery at bottom while at checkout it is already free. 2. In 7 day store when I
click on a category it waits for a long time before opening the category. 3. In states I want the same consistency in
design as normal pages while distributing clothing, food and home n gift in a toggle. 4. I still don't like the 7 day
toggle it looks so badly placed, do something creative with it. 5. Look all these issues from a user's perspective, use
psychology, designing and ergonomics. All these things show that test's haven't been done properly."
What was found: the pill and the bag counted "free" only from $99.99, so a bag of only 7-day pieces from $49.99 (free
Shipping at checkout, D-154) still read "Add $X more for FREE DELIVERY", under a second 7-day meter; every open page asked
`/api/bag-charges` four times for one bag; a 7-day category was built on its first click after each deploy (1.7 – 2.4 s
with nothing on screen, measured on the live site; 35 – 270 ms once built); the state page ran every type into one long
page under jump pills; the store switch floated over the page's content.
What it means for the build (prices, lines and charges unchanged):
- **One goal, one bar** (`packages/shared/src/domain/bag-goal.ts`, used by the pill, the bag's summary and the app): a bag
  of only 7-day pieces under $49.99 → "Add $12.40 more for FREE 7-DAY DELIVERY" (the bar on the 7-day line); from $49.99
  → "FREE 7-DAY DELIVERY · by Fri, Oct 30", the bar full; any other bag under $99.99 → "Add $X more for FREE DELIVERY";
  from $99.99 the bar refills with the bulk saving (D-119). The 7-day meter is gone; a mixed bag under the 7-day line
  keeps "Add $12.40 of 7-day pieces and they arrive by …" as words under its shipment. One `/api/bag-charges` request per
  bag, whichever components ask.
- **Instant categories:** every 7-day category's page is built with the deploy (about a dozen more page writes a day,
  well inside `monitoring.md` §1), and a See all page (both stores) shows its own shape and the running stitch the moment
  its link is tapped (`loading.tsx`, `browse-skeleton.tsx`).
- **A state's types in a switch:** under the hero and the album, the See all pages' frosted Clothing · Food · Home & gifts
  switch with each type's count, pinned under the header; each type's rows as Home and the 7-day store draw theirs (New
  arrivals, Most wanted, Picked for you, Leaving soon, then a row per category with "200 pieces" and See all), its
  categories as chips above them. All three are in the cached page; the switch only shows one (`#food` in the address).
- **The store tabs** (`store-switch.tsx`): the two stores as two tabs on a dark strip along the very top, like a
  browser's; the open tab is the header's own colour and runs into it (ivory in the IWC store, a warm brand tint in the
  7-day store), each says its promise ("All 36 states", "arrives by Fri, Oct 30"). The strip scrolls away with the page
  and the header stays; nothing floats over content.
*Interpretation (proposed, confirm when convenient):* the goal for a bag with both kinds is free delivery ($99.99), never
the 7-day line (one bar, and the bigger saving); the IWC tab's line "All 36 states"; the 7-day header tint (12% of the
brand colour on ivory); a state opens on Clothing, or the first type it has. The app's Bag and pill use the same goal; its
store switch is unchanged.

**D-157 · 2026-10-24 · founder: a state's inventory has See all's filters, not pills**
Founder, verbatim: "need filters instead of pills on a state's inventory."
What it means for the build:
- Under the hero, the album, Most wanted and Picked for you, the state's Clothing · Food · Home & gifts switch (D-156)
  opens each type as See all draws it (`browse-view.tsx`): the filter panel from 1024 px and the Filter bar below it
  (For, Category, Price, Size or Pack, and Delivery while there are 7-day pieces), the chips, Sort by, the grid and Show
  more. The state is the page's: no State filter or chip, Clear all keeps it, the heading is the type or category.
- The address stays the state's and carries the filters: `/states/punjab?type=food&category=sweets` (Clothing has no
  `type`); Back steps through them, a refresh or a shared link opens the same view (`BrowseQuery.inState`,
  `use-browse.ts`). The page stays one cached build: each type's first 24 cards and counts come from one cached
  `store_browse()` read per type, refreshed with the state (`browseStateCached`), so a sale shows "Sold out" on the
  state's page at once as before; the other filters are read in the browser from `/api/browse`.
- The category pills, New arrivals, Leaving soon and the rows per category are gone from the state page (See all's
  Newest sort and "In 7 days" cover them).
- The page reads only its head (`store_region_head()`, migration `20261029090000`) and its first type's first page; the
  other types are read when opened, from See all's cached `/api/browse` answer. The website build of 2026-10-24 ran
  past the database's 8 s statement limit ("canceling statement due to statement timeout") with every state page
  reading `store_region_page()`'s card lists (Punjab: about 380 KB, 3.6 s cold on a production copy) and three
  inventories; the head takes about 40 ms. The build prerenders one page at a time per worker.
*Interpretation (proposed, confirm when convenient):* Most wanted and Picked for you stay above the switch (the state's
own picks); Leaving soon is dropped.

**D-158 · 2026-10-24 · founder: the sourcing runner has no rests and no hourly limits; one run takes every target**
Founder, verbatim: "remove these limits that you've put on the sourcing runners, I will just add the csv and run it
one time, remove the resters for these bot checks". Supersedes D-153 and D-149's rests.
What it means for the build (`tools/sourcing-runner`):
- No shop rests after robot checks or a "too many requests" (`shop-rest.json` is gone) and no shop is paced (D-153's
  60 – 90 pages an hour, `out/pace/`, are gone); a refused page only fails and the run goes on. The robot check is still
  recognised, so a refusal never marks a target "nothing fit" or a listing out of stock: an empty target goes back to
  the queue, a refused listing keeps its price and stock. The pause between one shop's pages (2.5 s and a little) and
  the Shopify catalogue's short 429 waits stay: they are how a page loads, not a limit.
- One run takes every queued target: it claims Settings' Targets per run at a time and claims again until none is
  left; no five-hour stop. Targets handed back during the run wait until it ends, so the run never takes one twice.

**D-159 · 2026-10-24 · founder: every listing in its own category, never shown in another's**
Founder, verbatim: "make sure everything is in their category and not getting shown in someone else's".
Found on the live store (9,887 listings read 2026-10-24): the sourcing runner files a listing under its target's
category (`worker_sourcing_add`), so a search's stray results landed under it: chutneys and pickles under Masala
blends, kahwa under Masala blends, black cardamom under Papad & wadi, bhakarwadi under Papad & wadi, soan papdi under
Snacks; and some are not food or home at all: dog chews and dog food under Snacks and Staples, hair oil, rakhis under
Sweets, dhoop sticks under Whole spices, Mysore pak under Home & gifts. No listing's category was of another type.
What it means for the build:
- One set of rules reads a listing's own name (`packages/shared/src/sourcing/category-check.ts`): a category is
  proposed only when the name plainly says it and nothing else ("masala cashew" stays a snack, "laddu gopal" is
  Krishna, "jaggery balls" stay a sweet); names that fit their category, two or none are left alone. Clothing is not
  checked.
- Admin → Products → **Categories to check** (`/admin/catalog/categories`): each food and home listing whose name says
  another category, with that category picked and ticked (changeable); "Move the ticked" moves them. Below, the ones
  not their type at all, to archive or fix by hand. Nothing changes until an admin presses. A moved listing is repriced
  by the database, which only changes a price where an option has no weight yet.
- The sourcing runner skips a result whose name says another category of the target's type (it waits for that
  category's targets) or not the type at all, so new stray listings are not made.
*Interpretation (proposed, confirm when convenient):* rakhi gift packs with sweets count as gifts, not food; jaggery,
sattu and poha count as staples; chutney powders (podi) as chutneys; whole garam masala as whole spices.

**D-160 · 2026-10-26 · proposed: search reads words as customers write them, and costs nothing to run**
The request (the founder's session brief, as relayed): build the storefront's search "the way a properly built
production website does it: fast, smart, efficient, productive and semantic, but only where it costs nothing".
What it means for the build (Claude's design, awaiting the founder's look):
- **In the database only** (migration `20261030090000_search`): Postgres full-text search with English stems ("kurtis"
  finds "kurti"), a synonym list (spellings and Hindi/English names of one thing: sari = saree, haldi = turmeric,
  punjabi = Punjab; **Claude's draft**, `search_synonyms`), spelling fixes from the live listings' own words ("kurtha"
  → "kurta", said on the page) and, when no piece has every word, the pieces with some of them. A listing is found by
  its name, category, craft, state, summary and type; its description only as the last resort. No paid service, no
  model call per search, no embeddings (they would need a model to read every search).
- **Order:** what can be bought first (coming soon and sold out last), then how well it matches, then the newest.
- **Suggestions while typing** come from one small list (words, categories, states, popular searches) the CDN keeps for
  an hour: typing never reaches the database. Popular searches are suggested only when made of the listings' own words,
  so nobody's name or address typed into search is ever shown to another customer.
- **Search pages are not for search engines:** `noindex` and kept out of robots.txt's crawl, so bots do not run the
  database for random words.
- What is recorded stays as before (the words and the number found, no person); in addition the words a search was
  answered with after a fix, and whether only some words matched (counted with the searches that found nothing).

**D-161 · 2026-10-26 · founder: the homesick design: the wait becomes the proof; every promise rides on what the page already has** · Supersedes D-079's and D-148's Home line · its tab dates, festival line, India time, Where's home, postmarks, diary lines, away tab title and joke copy SUPERSEDED by D-166 · its 7-day parts SUPERSEDED by D-187
Founder, verbatim: "If we don't standout then why will people use our website, providers are already selling to people there in 1 hour delivery, 1 day delivery but we are selling in 7-day or 12-16 days. So we have to target the homesickness emotion, we have to show them the product is coming directly from indian shops directly to their door, so that they buy on monday and they will know it that it is coming on the weekend so that they won't have to go out. We don't have to overkill or fill the whole website or distract the user or make it a blogging page but We have to fill their subconscious with these thing like 7 days shipping from india directly to your door, no tariffs, no shipping over 49.99 in 7 day store, no shipping over 99.99 and door delivery. Introduce new ideas, be very creative about these things, we have to fight with these static website, think outside of the box, not just these points but generate your own new points and be very creative about them. I am giving you the whole plan for this whole design."
With it the founder handed over "IWC: the homesick design plan" (Oct 26, kept as `docs/archive/plan-homesick.md`): its
seven settled decisions (shops said in general, never named; the diary in plain steps; "Duties paid. Nothing to pay
at your door.", never "no tariffs"; the real weekday, no weekend promise; a state postcard in every parcel; the rupee
price on a pack never mentioned; no new emails) and its words, which stay **Claude's drafts** until the founder
approves them line by line (D-019, D-059).
What it means for the build (built 2026-10-26, website and app; not deployed):
- **Every date from Settings and today** (`packages/shared/src/domain/homesick.ts`, tested): the 7-day and the
  standard days reach every page through the cached store policy (migration `20261031090000_policy_days` adds the
  pilot's days to `store_policy()`; no new read), and the browser works the dates out, so a cached page never shows
  yesterday's (`features/shell/days.tsx`).
- **The promises ride on what exists** (no banner, pop-up or ticker): Home's heading "We go home so you don't have to."
  with "India's shelves, at your door." (the plan's pick 1; the 7-day line moved to the store tabs, which already link
  there); the store tabs "At your door by Nov 11" and "Saturday at your door"; 7-day cards "Sat at your door" (CSS,
  no script per card); the 7-day front page "Home is 7 days away. Order today, open it Sat, Oct 31." with "Free 7-day
  delivery from $49.99" and duties paid; Home's band adds the 7-day free line and duties paid; the product page "At
  your door … if you order today", "Duties paid. Nothing to pay at your door." and the India pack line for food; the
  pill "$12.40 more and the flight's on us", its bar a flight path from India to a house, "Coming home Sat, Oct 31"
  after each add; checkout "Where should we bring home?", "That's everything. Duties are paid…", "Packing your
  parcel…"; the thank-you page "It lands Sat, Oct 31. Clear a shelf." with Add to calendar (an .ics made in the
  browser); the order page's diary line per reached step; every customer email's subject and first line, and the
  sign-off "From our home to yours, the IWC team"; the small moments (404, error, search, sold out, filters, the
  empty bag); the footer "Bought in India. Duties paid. At your door."
- **The plan's ideas built:** 1 day names, 2 the diary's lines (on the existing timeline), 3 Where's home (the state
  opened most, from its second visit, greets the shopper on Home in its greeting; on the device only), 4 the
  flight-path bar, 5 India time (footer and phone menu), 6 the festival clock (Diwali only, the date the plan cites;
  a 7-day order must arrive the day **before** the festival, so the last day is Sat, Oct 31, one day earlier than the
  plan's Nov 1), 8 postmarks in the bag and checkout, 9 the kirana counter, 11 the India pack line, 12 the emails. Not
  built: 7 the postcard (printed in India), 10 recipe baskets (the founder picks them).
- **Claude's own ideas (proposed):** the week strip (today to the door as a row of days, the stitch drawn across, on a
  7-day product page and a one-day thank-you page); the duties-paid rubber stamp in the product page's delivery box;
  the tab that says "Your chai's going cold · your bag is waiting" while the shopper is away with pieces in the bag.
- One switch, `DUTIES_PAID` in `homesick.ts`, turns off every duties line if the courier ever charges at the door.
*Interpretation (proposed, confirm when convenient):* "Bought there, sent from there" became "Bought in India's own shops
and sent from India to your door" (a listing's state is where it was made, not always where it was bought, D-004);
"Made in India" stays on the footer only as "Bought in India" (some listings say Imported); the pill keeps "FREE
DELIVERY" once past the line so the word itself is never lost.

**D-162 · 2026-10-26 · proposed: the Diwali home & gifts list, and every listing that can be bought whole from the quick shops is bought there (its 7-day tag)**
- Asked for (the founder's request, relayed by the session that started this work): a targets CSV of everything
  shippable people buy for Diwali (diyas, kandils, torans, rangoli, lights, pooja thalis and items, idols, candles, gift
  boxes, brass and copper, wall hangings, cushion covers, urlis, incense), state crafts where a state is known for them,
  all-India otherwise, nothing that cannot fly; and "every product currently sourced from Zepto, Blinkit, BigBasket or
  Instamart carries the 7 days tag", for new and re-checked listings and those already in production.
- What was found: the 7-day tag is not stored. It is worked out on every read (`_quick_listings()`, D-148): a live
  listing whose every active option's source in use is on a quick-delivery shop. But `_sourcing_settle` chose each
  option's source by price alone, so a piece found on Blinkit with a cheaper Amazon or Flipkart backup was bought from
  the backup and had no tag, from the day it was added and at every weekly check.
What it means for the build (migration `20261101090000_quick_sources`, not deployed):
- **The source chosen:** when 7-day delivery has its days in Settings and every active option with a usable source has
  a usable quick-shop source (in stock, no price held, read without failing, inside the delivery limit), the quick
  shop's source comes first, even when a backup elsewhere is cheaper; otherwise the cheapest, as before. A listing with
  one option sold only elsewhere keeps the cheapest prices (it could not be a 7-day piece anyway). The pause (D-154)
  changes no source. A quick shop sold out or its price held: the backup takes over and the tag goes, so the promise
  stays true. The price follows the shop actually used (D-128's rules unchanged).
- **Already listed:** `pnpm quick:sources` (`scripts/quick-sources.mjs`, the service key; dry run first, then
  `--apply`) switches the listings settled before the migration, in batches, as the weekly check would; each listing
  keeps its check date. It also names sites that look like a quick shop but are not marked as one.
- **The list:** `tools/sourcing-runner/targets/diwali-home-gifts.csv`, 100 home targets (up to 1,515 listings), every
  name starting "Diwali:" so none is skipped as a target already there: 25 on the four quick shops (7-day pieces, no
  ₹ band, as the 7-day CSVs), 36 all-India on Amazon and Flipkart and 39 state crafts on Amazon and Flipkart (both
  ₹1 – ₹900, D-138's band). Tested in `packages/shared/tests/diwali-targets.test.ts`.
*Claude's choices in it (proposed, confirm before uploading, Q-47):* Must match leaves out lit and battery pieces (LED,
electric, USB, solar, string lights: Indian plugs and batteries on the flight, D-138 and Q-37), fireworks, camphor,
lighters and matches, cow dung, feathers, loose colours (kumkum, sindoor, gulal, rangoli colours; powders are the
matcher's form word), pooja samagri kits, hampers and food (dry fruit, sweets, chocolate; food filed under Home & gifts
is skipped by D-159's check), pure silver and gold coins (plated ones only), and liquids are left to D-135's check;
glass and ceramic stay (the hub packs them in a box with wrapping, D-134). Dry-fruit gift boxes are listed only empty
(a box with nuts is food, not home & gifts). A state is given only to a craft the shop's title names and that one
state makes (Moradabad brass, Khurja pottery, Saharanpur wood, chikankari and Banarasi cushion covers, Agra inlay,
Jaipur blue pottery, Pichwai, Jaipuri block print, Kutch torans, Ajrakh, Warli, Madhubani, Sikki, Pattachitra, Pipli,
Bankura horses, Bengal and Bastar dokra, Sohrai, Gond, Kalamkari, Cheriyal, Nirmal, Pembarthi, Bidri, Mysore inlay,
Tanjore paintings and dolls, nettipattam, Kathakali, Kashmiri papier mache and walnut wood, Kangra, Aipan, Phulkari,
Assamese xorai, Majuli masks, Longpi pottery); paintings must say handpainted or handmade and not print or "style".
Children's toys are not searched (D-138). Tiers: 1 the quick-shop rows (only a 7-day piece ordered by Sat, Oct 31
reaches a US door before Diwali on 8 Nov, D-161), 2 the broad Amazon and Flipkart rows, 3 the niche ones; one run takes
every target anyway (D-158). Size: about 10 KB a listing in the database (up to 15 MB) and 0.6 MB in R2 (up to 0.9 GB),
inside the budgets (`monitoring.md`); a bulk publish refreshes the store once.

**D-163 · 2026-10-27 · founder: every listing's photos made again on the founder's laptop GPU: clothing gets a house model's face and skin, food's main photo a tempting scene, home & gifts a room** · its skin recolouring, scenes by default and kids waiting SUPERSEDED by D-164
- Founder (2026-10-27): "We have to change every product's photo, even If a little even if We are making it just look
  enhanced. 1. Clothing: We can't use the current faces, but we made some models and open source AI on our GPU which
  we can replace them with but clothing piece quality should not change, the fabric and the lighting, just the model's
  face and skin(hands, etc.) rest remains the exact same. 2. food: just the front(main) photo, we can change it by
  making it look extra tempting or whatever. 3. home decor and gifts: we can make them put on a wall or something."
  "all our tiers are free(vercel, supabase and R2 cloudflare) so I want minimum usage of everything, cloudflare is
  already at 6.5GB usage with 13k inventory. We can delete or override or replace the current photos no issue in that,
  if it helps." "In all problems like these, try to remember we have a GPU and we have a local laptop which we can
  use." Then: "Just continue with the plan and start building".
What it means for the build (migration `20261102090000_photo_redo`, not deployed; `tools/photo-redo`,
`tools/photo-worker/redo.py`):
- **All on the laptop:** `pnpm photos:redo fetch` reads each photo's 1200 copy from R2 (the original is not kept,
  D-141); `redo.py` makes the new photo on the RTX 4060 offline; `pnpm photos:redo review` shows old and new side by
  side on a local page; `publish` writes the new photo's two AVIF copies to R2, points the listing at it and deletes the
  old copies 10 minutes later (store pages are cached for 5). Nothing runs on Vercel; Supabase sees one small row
  update per photo; R2 about two writes per photo and no net growth for a replaced one.
- **Clothing:** only the face is drawn again (FLUX.2 [klein] 4B on a close crop, the old face blurred away first, the
  house model's face as the reference); arms, legs, hands and neck only change colour towards the new face's skin.
  Every pixel the parser (SegFormer, ATR labels) calls clothing, and a 3-pixel band around it, is copied back from the
  original, so the garment, its fabric and the light cannot change (checked: 0 changed pixels). One house model per
  listing (who wears it, then the nearest skin tone), so a listing never shows two people.
- **Food:** the main photo only: the pack cut out (BiRefNet), a shop thumbnail upscaled ×2 first, set on a table
  scene that suits its category or name, the pack's own pixels pasted back.
- **Home & gifts:** a new main photo in a room (a wall or doorway for torans and wall pieces, a pooja shelf, a
  console, a dining table), the product's own pixels pasted back; the plain photo stays second.
- **R2's size:** new copies use more encoder effort (7 % smaller in a sample of 24 photos); `pnpm photos:redo audit`
  lists what fills the bucket and, with `--delete`, removes listing photo copies no listing shows (over a day old).
*Claude's choices in it (proposed, confirm when convenient):* the hair, earrings and jewellery stay (only the face is
drawn, so a hair accessory or an earring that is the product stays exact); kids' pieces wait (house models are
adults); a clothing listing goes live only when all its photos are approved or have no person in them; a photo the
checks pass can go live with `publish --auto`, but home photos should be looked at on the review page (a home scene can
hide a second, drawn copy of the piece behind it, which the check does not always catch); a photo changed by an admin
or the runner after it was fetched is left alone.


**D-164 · 2026-10-30 · founder: faces change without one photo looking wrong; every other photo only a small change of its own** · Changes D-163's clothing skin and food and home scenes · its faces (drawn, cut under the chin) SUPERSEDED by D-165
- Founder (2026-10-30, after fetching, making and reviewing the first redo): "I did fetch, make and review, when I
  inspected most photos are good but side poses are face-distorted and in some photos neck area skin color is
  distorted, I don't think by this way we can achieve 100% accuracy in clothing. In food, again most are correct but
  then again some arer just cut wrongly. So let's try a way in which we can guarantee 100% seamless change in faces
  that is all what matters, and in rest of the products give me a way which solves the problem of being flagged for
  directly copying the photos I mean we just have to change something a little."
What it means for the build (migration `20261103090000_photo_redo_modes`, not deployed; `tools/photo-worker`
`iwc_worker/redo_clothing.py` and `refresh.py`, `tools/photo-redo`):
- **Faces:** no drawing method can promise every face looks right (side poses are where they fail), so the guarantee
  comes from what is allowed out. A face is drawn again only when it is safe (large, turned to the camera, level, no
  sunglasses, one person) and every check afterwards passes (found once, in the same place, a different person, its
  colour matched to the skin around it, no seam, no pixel outside the face changed). Every other photo with a face is
  cut just under the chin and framed 3 : 4 around the person: nothing drawn, nothing that can look wrong. `--faces
  crop` cuts every face. Neck, arms and hands are never recoloured (the neck faults came from that). Kids' faces are
  always cut. A portrait whose face fills the photo cannot be cut: the founder removes it or keeps it on the review
  page.
- **Everything else (food and home & gifts, every photo; clothing without a face):** the light refresh, nothing cut out
  or drawn (the wrong cuts came from cutting). A white backdrop becomes the store's paper colour and the product is
  framed 3 : 4 with a soft shadow; any other food or home photo is shown whole on paper; both a gentle warm grade.
  Clothing without a face is reframed a little, its colours untouched. Scenes stay available with `--scene`.
- **"Flagged for copying":** measured on 164 live clothing photos, crops, frames and colour grades are what
  duplicate finders are built to see through (perceptual hashes: a 24 % zoom left a fifth of photos under 12 of 64
  bits; a mirror flip a seventh). The paper backdrop moves them reliably (every food and home packshot tested passed
  14 bits); the review page shows each photo's distance and "check it" when it stays close. A small change cannot
  promise a photo is not matched to the shop's by reverse image search.
*Claude's choices in it (proposed, confirm when convenient):* every food and home photo is refreshed, not only the
main one (each is a shop's photo); a shop's transparent backdrop is made white before anything else (it turned black,
the likely cause of some wrong cuts); the paper is the store's own `paper` token shading towards `surface`.

**D-165 · 2026-10-30 · founder: food and home's refresh is right for every product; clothing's faces are swapped, not drawn, and a cut keeps the neck** · Changes D-164's faces
- Founder (2026-10-30, after reviewing D-164): "You have done amazing work with the food and home section, I literally
  like every single photo that It has generated, we can run this for all the products, On the other hand the clothing
  is just trash although there are some very rare conversion which are literally perfect I even clicked on approve on
  those but almost all of them (cropped ones are cropped too much the neck area is so important in kurti if you want
  to crop then start from atleast the chin, on the rest which have face, I can literally see face squares just pasted
  on their original faces), somehow solve the clohting issue. First deeply analyze your option what choices you have
  and then efficiently solve it." Then, asked before downloading, "Yes, download all" (the face swap's models).
What it means for the build (`tools/photo-worker/iwc_worker/faceswap.py`, `redo_clothing.py`; no migration):
- **Why D-164 failed:** the parser's face label runs down the neck, so the cut went on until the collar; and the drawn
  face was limited to a rectangle while the face label ran past it, so its straight edges showed.
- **Faces:** a face swapper, not a drawing: the face is aligned from its five landmarks, HyperSwap (256 px) gives it
  the house model's identity with the photo's own pose, expression, light and skin tone, GFPGAN sharpens a large one,
  and it goes back through the inverse alignment with soft edges, so there is no edge and the neck matches. Kept only
  if every check passes (one face, in the same place, a different person, no seam, no garment pixel changed).
- **Cuts:** at the chin (the bottom of the face YuNet finds), the neck and neckline kept; only for a profile, two
  people or a failed check. A face is only what YuNet finds (the parser's label alone also marked shoulders and a
  cheek under an earring). A cut that would lose most of the photo (a portrait, a collage) is the founder's call.
- Measured on 164 live clothing photos: 74 swapped (all seamless by eye, side poses included), 8 cut at the chin, 82
  without a face; about half a second a photo.
*Claude's choices in it (proposed, confirm when convenient):* HyperSwap over inswapper (sharper; inswapper kept a bindi
more often and stays behind `--swapper inswapper`); `redo.py --again` keeps the photos the founder approved.

**D-166 · 2026-10-30 · founder: faster cards and endless scroll; the tabs say only "IWC" and "7-day store"; the homesick design told in pictures, not text** · Changes D-161, D-136's Show more, D-154's tabs · its 7-day parts SUPERSEDED by D-187
Founder, verbatim: "The design is better but a lot of code broke internally without showing any errors and passing all the tests, a lot of inconsistencies, a lot of AI slop got introduced our website looked 'made without AI' before. Also the functioning got worse, Now when I load and click + on any product it takes so long, when I click + for a multi varient product its weight shower takes so long, The load more issue again, it takes the user back to top and it takes so long to load more products, let's do this instead as soon as the user screen bottom reaches on row above the load more, it is already triggered, so the user gets an illusion of never ending scroll until the inventory runs out and if the user reaches ther first show a loading icon only, the stores name should be IWC and 7-day store only no subtext on the top tabs. The free delivery bar comes so late after adding a product. Now coming to design, When I said I want it to look like it is coming from India I didn't mean I want it to fill it with whole lots of texts and AI slop cues. I want it visually I want you to generate ideas of your own, ideas that are very very creative and out of the box, something like a plane flying from india to us carrying a banner of diwali or free delivery on 49.99 I want to make the website more visual rather than AI slop. You don't have to generate images just leave a placeholder there and I will fill. I want to modify and make the 7 day store as visually powerful as IWC look right now, 7 day store is just filled with text although the sections are perfectly named."
What it means for the build (2026-10-30, website; not deployed):
- **The +:** a several-option card's options are read while it comes near the screen, every card in that moment in one
  request (`GET /api/card-options?ids=`, up to 48, CDN-kept a minute), and the picker's code is loaded with them, so
  the + opens at once. Adding a piece no longer re-renders every card (`useShallow`). Card links no longer prefetch
  every product page in view; a product page is fetched when the pointer or a finger reaches its card.
- **The free-delivery bar:** shows with the first piece (its count), asks for the bag's charges at once instead of
  after a pause, and starts from the last answer kept for the tab.
- **Endless scroll on every See all page** (replaces "Show more"): the next 24 are asked for when the screen's bottom
  reaches the row above the last one, and the 24 after them are read ahead, so the cards keep coming until the
  pieces run out; the address never changes, so the page is never reloaded and the scroll stays put; reaching the end
  first shows only a loading circle (a "Try again" if a read fails). Pages past the first 480 pieces are read fresh,
  not kept in the data cache, so scrolling far never grows it.
- **Store tabs:** "IWC" and "7-day store", nothing under them.
- **Text taken out** (D-161's ideas that were words, not pictures): the tabs' dates, the festival line, India time,
  Where's home, the postmark line, the order page's diary lines, the away tab title, the footer promise line, the
  India-shops line on product pages, and the jokes in small places (sold out, no filter match, search placeholder,
  404, error, checkout's step and button). Kept, as the founder chose them: "the flight's on us", the empty bag
  ("Lighter than a tiffin. Let's fix that."), the thank-you heading ("It lands … Clear a shelf."), the emails, Home's
  heading, the kirana counter and the 7-day rows' names; the product page's duties stamp and week strip (pictures).
- **The flight** (`features/visuals/flight.tsx`): India's outline (`INDIA_OUTLINE`, the map's states traced as one,
  under 2 KB), a plane that sews the running stitch to a house once the band is in view, towing a maroon cloth: "Free
  delivery from $49.99" on the 7-day store, "Free delivery from $99.99" on Home, "For Diwali, order by Oct 31" while a
  festival can still be reached (on Home it then opens the 7-day store). Drawn in SVG, no image, parked with reduced
  motion.
- **The 7-day front page:** the paragraph became a parcel's address label (From India, To your door, "Order today, open
  it Sat, Oct 31.", duties ticked like a customs box, a rubber stamp with the weekday), the founder's photo beside it,
  the flight under it, the category tiles on a shop shelf, and a wide seasonal poster between the rows.
- **The founder's pictures** (`features/visuals/slots.ts`): `seven-day-hero` (1200 × 1500), `seven-day-poster` and
  `home-poster` (2400 × 800). Empty slots show a labelled frame on local and preview builds and nothing on the live
  site; to fill one, put the file in `apps/web/public/visuals/` and set its `src` and `alt`.
*Claude's choices in it (proposed, confirm when convenient):* the address label, the stamp, the shelf and the
three picture slots; the banner's words; the flight's place on Home (under the album, above Pick your home).

**D-167 · 2026-10-30 · proposed: the Diwali outfits list**
- Founder, verbatim (relayed by the session that started this work): "give me a csv to run for diwali outfits".
- What it means: `tools/sourcing-runner/targets/diwali-outfits.csv`, 63 clothing targets (up to 860 listings with
  their colours and sizes), every name "Diwali: …" so none is skipped as a target already there. Built as
  `myntra-600-1600.csv` is (D-121, D-122): Myntra only, ₹600 – ₹1,600, footwear ₹400 – ₹900, 10 – 25 listings a row.
  Women (23): festive, silk, embroidered and anarkali kurta sets, sharara sets, salwar suits, gowns, co-ords, festive
  kurtas, silk, sequinned, organza and ready-to-wear sarees, blouses, lehengas, dupattas, bandhani, jackets, potlis,
  jhumkas, juttis and mojaris, kolhapuris. Men (11): kurta pyjama sets, with Nehru jacket, silk kurtas, Nehru jackets and
  bandhgalas, sherwanis, indo-western, dhoti kurta, pathani, silk veshtis, mojaris, kolhapuris. Kids (7, category Kids).
  State weaves and crafts (22). Tested in `packages/shared/tests/diwali-outfits.test.ts`.
*Claude's choices in it (proposed, confirm before uploading, Q-48):* an adult row leaves out the other wearer and
children's titles, and a set row leaves out unstitched dress material; the store reads who a piece is for from its
name (D-140). A state goes only to a piece whose title names the weave or craft **and** says handloom (or hand
embroidered / handmade for chikankari, Phulkari, Kutch work and footwear), and never says style, inspired, art silk,
synthetic, polyester, print, digital, replica or look: a ₹1,000 "Banarasi" or "Kanjeevaram" is usually woven elsewhere,
which is why the Myntra list keeps those all-India ("Banarasi-style", D-121). Weaves made in more than one state
(bandhani, ajrakh, kolhapuri, kantha, kalamkari prints) stay all-India; Dhakai jamdani is left out (Bangladesh's).
The state rows: Banarasi sarees and dupattas, Lucknowi chikankari kurtas and sets (Uttar Pradesh), Kanjeevaram (Tamil
Nadu), Chanderi and Maheshwari (Madhya Pradesh), kasavu (Kerala), Pochampally, Narayanpet and Gadwal (Telangana),
Mangalagiri (Andhra Pradesh), Sambalpuri and Bomkai (Odisha), tant and jamdani (West Bengal), Paithani (Maharashtra),
Ilkal (Karnataka), mekhela chador (Assam), Kota doria, leheriya and mojaris (Rajasthan), Phulkari and juttis (Punjab),
Kutch work (Gujarat); inside ₹1,600 genuine handlooms are few, so these rows may find little. Timing: Myntra pieces
travel in the standard window (Settings: 12 – 16 days), so one ordered on 2026-10-31 arrives about 12 – 16 November,
after Diwali (8 November); none of this list can be a 7-day piece. Size: about 10 KB a listing in the database (up to
9 MB) and 0.6 MB in R2 (up to 0.5 GB), inside the budgets (`monitoring.md`); a bulk publish refreshes the store once.

**D-168 · 2026-10-30 · founder: one pipeline for new listings: scraped, photos made again, then uploaded** · Changes D-163's order for new listings
- Founder, verbatim: "Make a pipeline such that I don't have to run the redo pipeline for the new sourcing runs, Make
  one long pipeline which scrapes modifies then uploads. (Currently I have to first scrape then approve drafts, then
  fetch, then modify and then replace.) Make it productive"
What it means for the build (migration `20261103100000_sourcing_media_redo`, `tools/sourcing-runner/src/redo.ts`,
`tools/photo-worker/redo_serve.py`):
- **The runner makes a new listing's photos again before uploading them**, through the photo redo service on the same
  laptop (the GPU's work exactly as `redo.py` does it). `pnpm sourcing run` starts the service when it is not running;
  it lets the GPU go after 10 idle minutes and ends after 30. The photos go up once, already changed, with their mark
  (`face`, `fresh`) in `product_media.redo`, so `pnpm photos:redo` never takes them: no fetch, review or publish for
  new listings, and a listing never shows a shop's photo first.
- **Food and home:** every photo the refresh made goes up made again (the founder approved every refresh, D-165, and
  all 297 home photos at once). **Clothing** goes a whole listing at a time (D-164): faces swapped or cut at the chin,
  photos without a face reframed; if any photo is a portrait (the founder's call) or fails, every photo of the listing
  goes up as it is and waits for the review page as before. Kids' faces are only ever cut (D-102), read from the
  listing's `wears` (`worker_product_wears`).
- **Safe without it:** with no photo worker on the PC, `IWC_SOURCING_REDO=off`, a service that fails, or a database
  without the migration (asked once at the start of the run), photos go up as they are and the laptop's redo does them
  later. Drafts are unchanged: a listing missing details still waits for Publish all drafts (D-120, D-146).
- Measured on the laptop (RTX 4060): the first clothing listing 73 s (the models loading), then 4 – 9 s a listing; a
  food photo under a second.
*Claude's choices in it (proposed, confirm when convenient):* food and home go up made again whether or not the
refresh's distance check passed; the service on port 4318, started by the runner rather than as a separate step.

**D-169 · 2026-10-31 · founder: Home's mosaic shows only the founder's own photos, in the founder's order** · Changes D-113's album for Home
- Founder, verbatim: "Remove the existing working and states photos from home and just use the photos which I will
  upload and give me an option to move them in the grid."
What it means for the build (migration `20261104090000_home_photos`, admin **Home photos** `/admin/home-photos`):
- **Home's drifting mosaic shows only `home_photos`**, in their order (up to 60): no state album photo and no listing
  photo fills it any more. The states' albums stay on their own pages. Until there are three, Home has no mosaic.
- **The admin page:** choose many photos at once, each with its line (alt text, started from the file's name); they go
  up one by one (8 MB each, JPEG, PNG, WebP or AVIF) and Home is refreshed once per batch (only Home's cache entry).
  The grid is Home's own layout (`album-tiles.ts`): drag a photo onto another tile, or pick one and move it earlier,
  later, first or last, then Save order; a picked photo's line can be changed, or the photo removed (its files too).
*Claude's choices in it (proposed, confirm when convenient):* the 60-photo cap; the line started from the file's name.

**D-170 · 2026-10-31 · founder: Savana and NEWME as sourcing shops, 3,000+ listings** · Savana held by Q-49 (honest origin, D-004) · its Savana hold, NEWME's India-only and next-day rules and its targets SUPERSEDED by D-171
- Founder, verbatim (relayed by the session that started this work): "generate a savana scraper(https://www.savana.com/)
  we have to fill atleast 3k items from here" and "also include https://newme.asia/".
- **Savana is not added.** Each Savana product page states its origin ("More Information"); all 119 pieces read on
  2026-10-31, across all 14 of its departments (tops, dresses, bottoms, denim, co-ords, knitwear, lingerie, activewear,
  curve, accessories, jewellery, bags, beauty, fragrances), say "Country of Origin: PRC", imported into India. IWC
  says "Made in India" on every piece (D-004, non-negotiable 2), so none of them can be listed. Savana's site also
  calls itself "Fashion from London". Q-49 asks the founder.
- **NEWME is added** (migration `20261105090000_newme_shop`, reader `newme`, `readers/newme.ts`). Each NEWME piece
  states its own country of origin: "NM-IN-…" style codes say India (made for NEWME in Bangalore), "NM-PRC-…" say
  PRC (checked on 56 pieces: the code and the stated origin always agreed). The runner lists **only a piece whose page
  says India**; a "PRC" piece or one whose page says nothing is never listed, and PRC pieces are dropped from the
  search results before any page is read. Clothing only (NEWME sells women's western wear: dresses, tops, T-shirts,
  bottoms, co-ords, jumpsuits).
- **Delivery:** each size says whether it comes "by Tomorrow" to the shop's delivery pincode; other sizes take NEWME's
  usual 12 – 14 days, longer than the runner's 3-day limit, so they count as out of stock. `pnpm sourcing setup`
  opens NEWME so its pincode is set to the hub's; a piece with no fast size is skipped ("delivery takes 14 days").
- **Targets:** `tools/sourcing-runner/targets/newme.csv`, 99 rows, 40 listings each, no price band (none was given;
  the pricing rules are unchanged), each row a run of one collection's pages ("collection:dresses pages:1-2", 30
  pieces a page, NEWME's best sellers first) so every page is read once. A scan of every fifth page on 2026-10-31
  found about 3,200 India-made pieces with a size coming by tomorrow (dresses ~750, tops ~1,200, bottoms ~760,
  T-shirts ~450, co-ords ~160, jumpsuits and bodysuits ~70): 3,000 is close to NEWME's whole India-made catalogue,
  and pieces skipped on their page (sold out, unreadable) will leave it somewhat under.
- **Size (D-167's numbers):** about 10 KB a listing in the database and 0.6 MB of photos in R2: 3,000 listings ≈ 30 MB
  and ≈ 1.8 GB. The database stays far inside its 250 MB budget; **R2 does not**: about 4 GB was in use on 2026-10-19
  (more since the photo redo), so 1.8 GB more passes the 6 GB budget (`monitoring.md` §1) though not the 9 GB line.
  Run `pnpm photos:redo audit` before the run and watch R2 → Metrics during it.
*Claude's choices in it (proposed, confirm when convenient):* origin read from the page itself, never guessed from
the brand; the "NM-PRC" style code used only to skip pieces early; 2 – 10 pages a row so each row expects about 30 – 40
India-made pieces; tier 1 for the first 15 pages of each collection; jumpsuits (Co-ords & Dresses) and bodysuits
(Shirts, Tees & Tops) as two rows over the same 8 pages; NEWME's coupon prices ("Get it at ₹…") never used, only the
size's own price and MRP.

**D-171 · 2026-10-31 · founder: all of Savana and NEWME, made in China included; "Imported" instead of "Made in India" for them; NEWME and Savana in 10 days; R2's last 2 GB and the page cache kept in check** · Answers Q-49 · Changes D-004 for these two shops, D-170, D-068's 5-minute fallback · its Savana drafts waiting for care SUPERSEDED by D-172
- Founder, verbatim: "I want all of savana and newme, It doesn't matter if they are made in china on the products page
  we will remove the made in India besides Imported and In product details we will remove made in India only for
  savana products. and for newme orders, It works under 10 days delivery time. First I will run for savana then if
  space is left so newme. 7.3GB is filled in R2 se we got only 2GB left. In vercel the ISR writes are 153k/200k filled
  so control that."
What it means for the build (migration `20261105100000_imported_pieces`):
- **Origin per piece:** `products.made_in` holds the country the shop's page states ('India' for every listing before).
  On Savana and NEWME only, a piece whose page names another country is listed (the runner sets the country,
  `worker_set_origin`); every other shop still lists only what is made in India (D-004). A page that names no country
  is never listed. Customers see only `store_products.made_in_india`: such a piece's page says "Imported" (no "Made in
  India" line, no "Made in" row in Details), on the web, the app and the customer's invoice. The customs invoice states
  the real country ("China"); US customs needs it. The FAQ, Delivery and Terms pages no longer say every piece is made
  in India.
- **Delivery:** Savana and NEWME bring a piece to the hub in 10 days (their shop rows). A shop's own usual days are now
  its limit when longer than Settings' 3 days, so their sources are used; every other shop is unchanged. NEWME takes
  every size in stock (no "by tomorrow" rule).
- **Targets:** `savana.csv` (447 rows × 40: every clothing department, 3 pages of 20 a row; the first 300 best sellers
  of each clothing department tier 1, about 3,000 listings at most; the rest of clothing tier 2; jewellery, bags, hair
  accessories, sunglasses, hats, belts and bag charms tier 3, Accessories) and `newme.csv` (237 rows × 40, every page
  once, 2 pages of 30 a row, NEWME's made-in-China pieces included). No price band (none given).
- **R2:** `pnpm sourcing run --targets --photo-gb 1.8` stops starting new listings once that run has written 1.8 GB to
  the photo store (both copies of every photo counted, `out/photo-budget.json`); the targets not reached wait in the
  queue. At about 0.6 MB a listing (D-167) 1.8 GB is about 3,000 listings: Savana's tier 1 alone fills it.
- **Page cache (ISR):** the store's fallback refresh is an hour instead of 5 minutes (`STORE_REVALIDATE_SECONDS`): a
  page visited after its fallback is rebuilt and written again. Sales, cancels and admin changes still refresh their
  pages at once; prices after the daily exchange-rate update and the runner's weekly checks show within the hour
  (checkout always prices fresh). New listings arrive as drafts (Savana's always: below) and are published in batches
  of 100 or fewer (Products → Drafts), so each batch refreshes only its own pages (D-145).
- **Savana's pages state no wash care** and give a weave ("Twill Woven", "Flat Jersey") as their fabric: every Savana
  listing waits as a draft ("details to finish: care"), and a clothing piece cannot go live without care (D-140). Q-50.
*Claude's choices in it (proposed, confirm when convenient):* Savana's 10 days (the founder named NEWME's; 10 is the
pilot's upper bound for a piece to reach the hub); NEWME's made-in-China pieces taken too ("all of savana and newme")
and shown as "Imported" like Savana's, never as made in India; the customer's invoice and the info pages follow the
product page; both shops' names start "Women's …" when the shop's own name does not say who it is for (both sell
women's wear only; the store needs it to sell clothing, D-140); left out of `savana.csv`: beauty and fragrances
(liquids and sprays, D-135), bras and panties (no category), phone cases (not clothing); lounge sets under Co-ords &
Dresses; the hour's fallback.

**D-172 · 2026-10-31 · founder: Savana's care given from its fabric where certain, the rest left out; the founder's photos in the picture slots** · Answers Q-50 · Changes D-171's Savana drafts · its 7-day, Home and Sign in photos SUPERSEDED by D-173
- Founder, verbatim (answering Q-50, Savana's missing wash care): "YOu give it accordingly and ignore those who you're
  not sure of." And: "Also I updated the photos at C:\kod\root\apps\web\public\visuals with proper names".
What it means for the build:
- **Savana's care** (`savanaCare`, `readers/savana.ts`) from what its page says a piece is made of, only where that
  leaves no doubt: denim (machine wash cold, inside out), jersey and fleece (machine wash cold, gentle), sweater knits
  (hand wash cold, dry flat), light wovens, lace and mesh (hand wash cold), nylon leggings, fashion jewellery and bag
  charms (keep dry, wipe with a dry cloth), polyurethane bags and belts and plastic hair clips (wipe clean), sunglasses,
  woven caps (spot clean). **Left out**, not drafted ("not sure of its care"): blazers, coats and jackets, leather,
  suede, fur, velvet, tweed, wool, silk and satin, anything sequinned, beaded, with rhinestones or metallic trim (except
  jewellery), and any piece whose page names no fabric or material. Checked on Savana's live pages on 2026-10-31: tops
  9 of 10, dresses, bottoms, knitwear and jewellery 10 of 10, co-ords 9, lounge sets 7, bags 2, jackets 0.
  `savana.csv` drops its jackets, coats, blazers and sports jackets rows (418 rows; 60 tier 1). Savana's weave
  ("Twill Woven") stays as the Fabric line.
- **The founder's photos** (`apps/web/public/visuals/`, `features/visuals/slots.ts`): the 7-day hero and poster, Home's
  poster, Sign in, the empty bag and Page not found. The ones beside a page's column and the 7-day hero keep the
  photo's own shape (no crop); the two wide posters keep their 3:1 frame and show the middle of the photo. About us,
  How it works and Contact still wait for theirs.
*Claude's choices in it (proposed, confirm when convenient):* each care line's words; the alt texts; JPEG files used as
given (no conversion).

**D-173 · 2026-10-31 · founder: only Page not found and the empty bag keep the founder's photos** · Changes D-172's photos
- Founder, verbatim: "I want you to undo the photo changes that you've done in the whitespaces except for page not found
  and empty bag".
- What it means: `slots.ts`'s 7-day hero, 7-day poster, Home poster and Sign in are empty again (as before D-172: nothing
  on the live site, a labelled frame on local and preview builds). Page not found and the empty bag keep their photos.
  The four photo files stay in `apps/web/public/visuals/` (the founder's files), unused.

**D-174 · 2026-10-31 · founder: Home's flight becomes a row of Diwali windows, the plane flying inside one** · Changes D-161's "no banners" for Home's band
- Founder, verbatim: "My website currently has this section between the global horizontal home page grid and the map
  with states. I want to convert this into an ad/banner types component (where creative hooks like Host your Diwali
  under $99, Clothing starting from $19, snacks starting from $0.99, Get snacks from your neighbourhood, Sorry for being
  this good, Diwali decoration types arch windows for each category, basically banners) I want you to get very creative,
  think out of the box yet don't overcomplicate, we can show this airplane flying inside somewhere the card as currently
  it is taking the whole row."
- What it means: on Home, between the album and Pick your home, a toran over one row (`features/home/diwali-windows.tsx`):
  a wide Diwali night ("Host your Diwali under $99.", Diwali's date from `FESTIVALS`, Shop under $99 →
  /home-and-gifts?max=99, string lights, two fireworks and the flight in light colours, `Flight compact`), then three
  pointed arch windows, each with a line drawing and a diya on the sill: Clothing starting from $19 (/clothing),
  Snacks starting from $0.99 (/food?category=snacks-and-namkeen) with the chit "Sorry for being this good.", and "Get
  snacks from your neighbourhood" (→ Pick your home just below). Desktop one row, tablet the night over the arches,
  phones a row that swipes. The 7-day store keeps the full-width flight. The words and prices are the founder's
  (`diwali-hooks.ts`); each "from" opens a See all page that lists low to high (D-144).
- *Interpretation (proposed, confirm):* the arches' "from" prices are the founder's figures, not read from the
  catalogue; the founder keeps them true. The wide window is seasonal: its words change after Diwali (Nov 8).

**D-175 · 2026-10-31 · founder: a photo slot in each Diwali window; the arches' prices $11.45 and $0.39** · Changes D-174's prices
- Founder, verbatim: "Yes it is good design, Leave image placeholders in it where I can Insert my photos one photo per
  card, clothing starting from $11.45 and snacks starting from $0.39. start building".
- What it means: four new slots in `features/visuals/slots.ts` (`diwali-night` 1200 × 1000, `diwali-clothing`,
  `diwali-snacks`, `diwali-nearby` 1000 × 820), filled the usual way (file in `public/visuals/`, `src`, `alt`). In an
  arch the photo fills the top, cut to the window's shape and fading into its colour, and replaces the line drawing;
  on the night it fills the right side, fading into the wine on its left and bottom, under the lights, fireworks and
  flight. While a slot is empty: a small labelled frame on local and preview builds; on the live site the window
  shows its drawing as before. Clothing starting from $11.45, Snacks starting from $0.39 (`diwali-hooks.ts`).

**D-176 · 2026-10-31 · founder: the Diwali windows get the founder's photos and a quiet button each**
- Founder, verbatim: "I added the photos with the names set src with alt (also give cta in these banners, very
  aesthetic button minimilistics, which takes them to respective pages) then commit and push(all changes even from
  other sessions), then I will run a deploy".
- What it means: `slots.ts` points the four Diwali slots at the founder's files (`diwali-night.jpg`,
  `diwali-clothing.jpg`, `diwali-snacks.jpg`, `snacks-nearby.jpg`), each with its own size and a line of alt text.
  Each window gets a button: small spaced capitals and an arrow in a hairline ring that fills on hover (Shop under $99
  on the night, a real link; Shop clothing, Shop snacks and Find your state in the arches, drawn inside the arch's own
  link so the whole window stays the target).

**D-177 · 2026-11-02 · founder: the Diwali night across the top, the three arches under it, no sliding** · Changes D-174's layout
- Founder, verbatim: "Okay it is looking very very good but I want the host your diwali as it is and then the three
  windows below it. no sliding".
- What it means: at every width the night spans the row and the three arches sit side by side under it; the phones'
  sideways swipe is gone. From 640 px the night lays out sideways (words left, flight right). The arches' ratio
  changes with the width so the words, the button and the diya always fit (checked from 320 to 1920 px); on phones
  the arches are slim, the words smaller and each button just its arrow ring.

**D-178 · 2026-11-02 · founder: every listing's description written again on the laptop, fast and checked**
- Founder, verbatim: "Generate a very optimized, efficient, smart and productive description make which changes all
  the products descriptions by running on local machine(if cloud is costing limits.) We want to avoid any copyrights
  therefore we need to tweak every products description, some products literally have their original price in their
  description, some have emojis and mostly are not formatted."
- What it means (migration `20261107090000_description_redo`, not deployed; `tools/description-redo`, its README):
  - **All on the laptop, the photo redo's way (D-163):** `pnpm descriptions:redo fetch` (pages of 25 through the
    worker account), `make` (Ollama with `qwen2.5:7b`, the weight estimator's model, so nothing is downloaded; eight
    at once), `review` (http://127.0.0.1:4319: the shop's words and the new ones side by side; approve, reject, edit),
    `publish` (one small write per listing, only while its words are still the ones read); `run` fetches and writes
    page after page; `status`. Resumable at every step; the work folder keeps only the old words once a listing is live.
  - **Each listing gets** a new summary (one line) and description: a short paragraph in the store's voice, then up
    to seven `• Label: value` fact lines (the way the product page already shows bullets). Plain text, no markdown.
    Facts the page shows under the words (fabric, care, material, ingredients) are not repeated.
  - **Never on a customer surface (D-003):** prices, MRP, offers, the shop, sellers, brands (clothing and home, D-143;
    food keeps its brand, D-139), links, phone numbers, shipping, returns, India logistics, emojis. The shop's
    sentences about these are cut before the model reads anything; every new text is checked again, and the database
    function itself refuses a price or a link.
  - **No invented facts (D-012):** every number must be in the listing and every stated measure kept; no material,
    food, allergen, claim, occasion or place the listing does not state; every fact line's words from the listing (an
    ingredients line word for word); "India" only for a piece made in India (D-171). Health claims from shops
    (pain relief, immunity, antioxidants) are dropped. A text that fails is asked again with the reasons (three tries),
    then waits on the review page as flagged.
  - **New wording:** at most 20 % of the prose's four-word runs and 7 words in a row may match the shop's text.
  - **D-012's `content_status` does not apply:** `products` has none (only `regions` does, D-019). The founder's
    approval on the review page is the gate; `products.description_redo` records which listings carry the redo's words
    (`rewritten`) or the founder's (`edited`). `publish --auto` sends the ones that passed every check unreviewed: the
    checks cannot catch every soft invention in a paragraph (the trial had a jacket "light and breathable"), so the
    README asks for a look first.
  - **Trial (2026-11-02, 24 live listings read from the store's public view, nothing written):** 20 passed every
    check, 4 flagged (an invented care line, a fact left out twice, a fact line copying the shop's sentence); 25.6
    listings a minute, about 9 hours for 13,000 listings.
  - **Free plans:** Supabase reads about 2 KB a listing in pages of 25 and writes one row each; Vercel: no page-cache
    write asked for (store pages pick up the words within their cache fallback).

**D-179 · 2026-11-03 · founder (was Q-52 – Q-59): the launch QA questions answered**
- Founder, verbatim: "yes Q-53 is true, In Q-58 insert the banner windows between hero and the global grid and the
  host your party banner where it is right now., 54 is false, 55 is false, in 56 wherever anything is congested
  instead of removing the whole column just make the buttons or text small according to the card, keep both in 57, 52
  is false, 59 is true."
- What it means:
  - **Q-52 (checkout order): no change.** Phone first, then email and address.
  - **Q-53 ("Imported" on India-made pieces): yes.** The India line reads "Made in India · from Kerala" ("Made in
    India" for an all-India listing); a piece made elsewhere still reads "Imported" alone (D-171).
    *Interpretation (proposed, confirm when you next see a product page):* the question offered dropping "Imported" or
    saying "Shipped from India"; built as dropped, the smaller change. "Shipped from India" is a one-line swap.
  - **Q-54 (delivery line in the bag, free line on cards, retailer charges folded in): no change.**
  - **Q-55 (default sort "Most loved"): no change.** /food and /clothing open on Low to high.
  - **Q-56 (phone cards): three a row everywhere.** Below 420 px food and home & gifts keep three cards a row (the
    two-a-row of 2026-11-03 is undone); what is crowded is made smaller to fit the card: a 28 px heart and + each with
    a 44 px tap area reaching past its edge, tags on one line left of the heart, 12 px names, 11 px prices.
  - **Q-57 ("Duties paid" sentence and stamp): keep both.**
  - **Q-58 (Home's first screen): the three Diwali arches go between the hero and the album** (the "global grid", the
    drifting mosaic), under their toran; the night with the plane ("Host your Diwali under $99", the "host your party
    banner") stays where it was, after the album and before Pick your home. Changes D-174/D-177's single section into
    two (`DiwaliArches`, `DiwaliNight`).
  - **Q-59 (Lenis off on touch screens): yes, keep it so.**

**D-180 · 2026-11-03 · founder: Home's hero line points to the 7-day store; every live piece in stock at 10**
- Founder, verbatim: "Instead of "we go home so you don't have to and the link below it" Change these home sub-line to
  say Want it in 7 days? Get it here >> (with these two signs expanding and contracting making a smooth animation)
  also put all items in stock except for liquids, all items to 10"
- What it means:
  - **The hero:** "Want it in 7 days?" (the bold line) and "Get it here" with two arrows drifting a few pixels right and back (made minimal the same day: "make the >> animation minimilistic"), a link
    to `/7-day-delivery` (`home-hero.tsx`). The arrows stop with reduced motion. While 7-day delivery is off or paused
    the 7-day store 404s, so the hero keeps D-161's two lines then (a proposal, not the founder's words).
  - **Stock:** every active option of every live listing at 10 available (`qty_listed` = held by open orders + 10),
    logged as an adjustment. Liquids are not live (D-135 archives them as coming soon), so they are left out by the
    same rule. Claude does not write to the hosted database: the founder runs `scripts/stock-every-live-piece-to-10.sql`
    once in Supabase's SQL editor. The sourcing runner's next shop check sets stock from the shops again (D-118).

**D-181 · 2026-11-03 · founder: the 7-day store inside every state's Food and Home & gifts; a state's own pieces first** · its 7-day parts SUPERSEDED by D-187
- Founder, verbatim: "Now the priority is that 7 days store should be available everywhere on each state's food and home
  decor like a strip in between(like finishing touches on clothing)(but just enough to reach the 7 day page like a CTA or
  like a horizontal row with some products) second was goa was not showing food, neither are state's pages showing
  their own products first, so fix that now low to high comes secondary there first priority is their own products"
- What it means:
  - **The 7-day band:** on a state's page, its Food and Home & gifts lists carry one light band after their second row
    of cards, "Arrives in 7 days" with a sideways row of 12 pieces from the 7-day store's own Food or Home & gifts page
    (its first page, low to high) and "Shop the 7-day store →" ("7-day store" on phones) to that page
    (`features/seven-day/quick-band.tsx`). Only while 7-day delivery is open, not when the "In 7 days" filter is on, and
    left out when the 7-day store has none of that type. See all's own Food and Home pages do not have it (only the
    state pages were asked for).
  - **Own pieces first:** on a state's page (and See all with a state chosen) the state's own pieces come before the
    all-India ones under every sort; the sort orders each half. Before, only Newest and the default did (D-140 L2).
  - **Goa's Food:** not a Goa fault. The store reads the database as `anon`, which Supabase stops after 3 s; a Food list
    took 1.3 – 2 s alone, so a few opened at once failed and the tab said "These pieces did not load"
    (`20261108090500_browse_reads` makes the read about 2.4 × faster).

**D-182 · 2026-11-04 · founder: Home's hero is the Diwali poster and the two doors; the first-load JS budget is 160 KB**
- Founder, verbatim: "yes they failed, now raise everyone's budget to 160kb, and then solve this second problem: as
  everyone is using it on their phones, my customers complained about scrolling too much to get to the interactive part
  yet I want to keep it minimilistic and not to fill it with AI slop then it will look like a blogging page. the girl
  that this ain't vibe an ecommerce website but they liked the host your diwali part, so redesign my hero section
  accordingly such that it is properly defined what the 7 day store is how to get to it and what the iwc is and still
  keeping it designing and minimalistic. I had an inspo to use a colorful image instead, I added it to visuals for you
  to inspect, it's name is hero_updated."
- What it means:
  - **Budget:** every storefront page may load 160 KB of gzipped JS up front (`check.mjs`, was 150 KB, D-011's speed
    rule otherwise unchanged).
  - **The hero:** one screen at every size, so a phone can open the store without scrolling. The poster (a link to
    `/home-and-gifts?max=99`) over a dark panel, or beside it on landscape screens: Indian Wholesale Club with Clothing,
    Food, Home & gifts and States, then the 7-day store with "Get it here" and D-180's two arrows. Replaces the stacked
    brand name on the white wall (D-052 – D-055, D-079) and D-180's two lines; the header's logo now always shows.
    The Android and iPhone app's hero is unchanged.
  - *Interpretation (proposed, confirm on the live site):* the poster's small date and "SHOP UNDER $99" were painted out
    of `hero_updated.png` and redrawn as live text (about 7 px tall in the picture on a phone, and not a real link); the
    large headline stays in the picture, because the site has no serif with a true italic. The source PNG (3.1 MB) is
    not served: `public/images/home-hero-diwali.avif` (91 KB) and `.webp` (115 KB) are.
  - *Interpretation (Claude's draft, the founder to confirm the words):* "Clothing, food and gifts from all 36 states of
    India, at your door in 12–16 days." (the days from Settings). The 7-day line is the 7-day page's approved one, "Snacks,
    masalas and sweets from home, at your door in 7 days." (days from Settings).
  - After Diwali the poster's headline is out of date: Q-60. "Host your Diwali under $99" also still shows in the Diwali
    night further down the page (D-179), kept as it was.

**D-183 · 2026-11-04 · founder: Home's hero becomes the 7-day store's poster; no "$99" on the first screen; shorter windows on phones** · Supersedes D-182's poster offer, its 7-day row and its "about" line (D-182's one-screen rule and 160 KB budget stay) · its 7-day parts SUPERSEDED by D-187
- Founder, verbatim: "This is strictly regarding the frontend hero section. Mostly are on phone webapps, People are clicking off because it is too much text and high 99$ prices, So I am suggesting changes : we should remove the host your diwali banner because it is already under global grid, think of something creative something out of the box, use the power of vocabulary, some CTA for the 7-day store showing $49.99 we gotta change the "Host your Diwali under $99 SHOP UNDER $99" Also the window banners are looking too stretched in mobile view, we need to remove the 7 day store part from hero section bottom and show it on headline somehow, keep the Indian wholesale club part as it is but remove the subtext, these were just suggestions, you should be very creative about them and redesign our hero section."
- What it means:
  - **The poster is the 7-day store's front door.** "Host your Diwali under $99." and "Shop under $99" leave the hero
    (the Diwali night further down keeps them, D-179). The picture's own headline is painted out
    (`public/images/home-hero-7day.avif` 86 KB, `.webp` 109 KB, from `hero_updated.png`; the old
    `home-hero-diwali.*` are no longer read), and its words are live text on the picture's dark wall: a gold kicker with a
    small plane ("The 7-day store"), the headline, "From India to your door in <days> days." and a gold button "Bring it
    home"; the whole poster is one link to `/7-day-delivery`. The free 7-day line sits on the lehenga as a round seal
    ("FREE DELIVERY • 7-DAY STORE •" turning slowly around "from $49.99"). The days and the amount come from Settings
    (non-negotiable 4); while 7-day delivery is off the poster opens Food with the whole store's days and no seal.
  - **Under it (portrait) or beside it (landscape):** "Indian Wholesale Club" and its four doors only; the line under the
    name and the 7-day row are gone, so the poster gets the room.
  - **The Diwali windows on phones** (under 640 px) are about 1 : 1.56 instead of 1 : 2 (1 : 1.66 under 380 px, 1 : 1.76
    under 340 px): the photo takes 52 % of the window instead of 46 %, and the diya leaves the sill to make room; the
    arrow stays. Tablets and wide screens unchanged (D-177's one row stays).
  - **A fourth font, on Home only:** the gold italic is Lora Italic 500 (SIL OFL, Basic Latin, 17 KB WOFF), declared in
    `features/home/hero-font.ts` so no other page loads it. The other words use Cinzel and Karla as before. No new JS and no
    new read (the hero already had the policy).
  - *Interpretation (Claude's draft, the founder to confirm or change in `features/home/hero-words.ts`):* the headline
    "Mithai. Masala. *Memories.*" (what the 7-day store sells, and what it brings back), the button "Bring it home", the
    kicker "The 7-day store". No Diwali date on the poster: a 7-day order placed this week lands after Diwali, and a date
    beside "7 days" would read as a promise. Alternatives kept in that file.
  - Q-60 narrows: only the picture's Diwali look dates after Nov 8, not its words.

**D-184 · 2026-11-04 · founder: the hero keeps the poster's lettering and its Diwali date; no seal; the $49.99 under a smaller button** · Changes D-183's kicker, headline font, seal and button · its 7-day parts SUPERSEDED by D-187
- Founder, verbatim: "Perfect, it's just that the font before was the final one and instead of the 7 day store write diwali. Sun, nov 8 like it was before, the stamp disturbs whole miniimilism, rest it good just let's try to show the 49.99 in some other way, maybe the CTA button or something else? also make the cta pill smaller."
- What it means:
  - **The kicker is the Diwali date again,** "Diwali · Sun, Nov 8" with the hairline under it, from `diwali-hooks.ts` as in
    D-182 (Q-60 for after Nov 8). Screen readers still hear "The 7-day store." first, since the poster opens it.
  - **The headline in the poster's lettering:** mixed case in a book serif with the last word in gold italic, as "Host
    your *Diwali* under $99." was drawn. That lettering was part of the picture and its font is not known, so the nearest
    free one is used: Lora, roman 400 and italic 500 (`features/home/hero-font.ts`, Home only, 16 KB + 17 KB WOFF).
    Cinzel stays for "Indian Wholesale Club".
  - **No seal.** The free 7-day line is one quiet line under the button: "Free delivery from **$49.99**" (the amount from
    Settings, in gold); none while 7-day delivery is off.
  - **The button is smaller:** 32 – 42 px tall with the poster (was 44 px), no shadow; the whole poster stays the tap target.
  - *Interpretation (proposed, confirm on the live site):* with the date over "From India to your door in 7 days.", a
    shopper may read it as arriving by Diwali; an order placed from Nov 2 lands after Nov 8. The words do not promise it.

**D-185 · 2026-11-04 · founder: the hero in the poster's own fonts; the button is the free line** · Changes D-184's fonts and button · its 7-day parts SUPERSEDED by D-187
- Founder, verbatim: [an image: a table of the poster's fonts: "Host your" / "under $99": Cormorant Garamond · "Diwali" (italic): Cormorant Garamond Italic · "Indian Wholesale Club": Cormorant Garamond · Description text: Inter or Montserrat · "DIWALI · SUN, NOV 8": Montserrat Medium, letter-spaced · "SHOP UNDER $99": Montserrat SemiBold, letter-spaced] "put the fonts as stated(Although the references are old but the fonts stay the same), then this is just too much text so remove bring it home and put free delivery line into the CTA. And then give me a lot of ideas very very creative for the header line."
- What it means:
  - **Fonts, in the hero only:** Cormorant Garamond 500 for the headline and "Indian Wholesale Club" (was Lora and
    Cinzel), its italic for the gold word; Montserrat for the date (500, letter-spaced), the days line (400), the button
    (600) and the four doors (500; Montserrat chosen over Inter). Files: `app/fonts/cormorant-garamond-latin-variable.woff2`
    (38 KB), `cormorant-garamond-italic-latin-variable.woff2` (39 KB), `montserrat-latin-variable.woff2` (38 KB), the latin
    WOFF2 Google Fonts serves (variable 400 – 700), declared in `features/home/hero-font.ts` so only Home loads them. Cinzel,
    Syne and Karla stay everywhere else. D-184's Lora files are no longer read.
  - **"Bring it home" is gone; the button is the free line:** a small gold capsule, "FREE DELIVERY" small and spaced over
    "from $49.99", and the arrow (the amount from Settings). While 7-day delivery is off: "Shop the store" (D-183's Food
    fallback).
  - *Interpretation (proposed):* "Inter or Montserrat" for the description: Montserrat, so the hero has one sans.
  - The headline ideas asked for were answered in the conversation; the headline stays "Mithai. Masala. *Memories.*"
    until the founder picks another (`hero-words.ts`).

**D-186 · 2026-11-04 · founder: the hero says the 7 days and the $49.99 line are for food** · its 7-day parts SUPERSEDED by D-187
- Founder, verbatim: "Make a small change we have to show that we are only delivering food in 7 days and on food only 49.99, so add a small(on food) and rest is good push all the commits then I will run the deploy, also e2e failed"
- What it means: the days line reads "From India to your door in 7 days (on food).", "(on food)" small (`hero-words.ts`),
  only while the 7-day store is open. *Interpretation (proposed):* one "(on food)" right over the button covers both; the
  button keeps "Free delivery from $49.99", since adding it there too widened the button onto the woman's arm on a phone.
  The rules themselves (Settings, the bag) are unchanged.

**D-187 · 2026-11-04 · founder: Simple store: one store, food 7 and the rest 12 – 16 business days, free shipping from $49.99; no 7-day store, vendors, cycles, payouts or house-models table** · Supersedes D-005, D-008's cycle half, D-045, D-064, D-065, D-102 – D-104, D-148, D-154's store and line, and the 7-day parts of D-161, D-166, D-181, D-183 – D-186 · its §10 Y-10 SUPERSEDED by D-188
- Founder, verbatim: "I have been adding on and on as soon as I got ideas and building up this website, but I forgot the most important part clearing up that clutter and mess that I left behind. Therefore Make a very smart removal plan which My subagents will perform. The Honest truth about this website is that we buy from online webstores and resell it on our website providing faster shipping and very efficient interface. Now we will clear all the clutter and make a very simple interface. We will remove the 7-day store, We will remove the entire concept of shops and vendors and everything related to that, no cycles, no payouts, no house models. We will simply show that clothing takes 12-16 delivery days and food takes 7 delivery days to arrive. Then we will define the defination of delivery days in somewhere in faqs, delivery days is considered as the business working days except for the delays of flights. We will remove the concept of 99.99$, we will give free shipping over 49.99$ on everything. rest of it I want to keep the same, just remove the 7 day store page and put the categories exactly as they are under the global grid, then diwali banner then what everyone missed this week then the kirana counter then the just listed clothing then home decor. Just keep everything simple so we don't hit the limits anymore. keep everything light, so everything loads fast and efficiently while giving the customer a seamless experience"
- The same day, to Claude's questions: Home & gifts delivery: "12–16, like clothing". Faces on new clothing photos: "We still want new clothing to have a model to replace with", the models live as "Folders on the laptop only". Old tables: "Drop them in the same release". Home order: "Yes, keep map and band at end" ("global grid" = Home's drifting photo mosaic; Just listed Food goes because the two food rows cover it). Bulk saving and heavy-item 20% off: "Keep them at $99.99" (only shipping moves to $49.99).
- The founder's answers to the plan's §10, verbatim: "1. Remove express option. 2. yes 3. show it at checkout and also show which product is unavailable and give a remove option. 4. yes 5. Just use the term "delivery days" and quietly explain it in faqs, so you can easily promise using this term and it will still be valid, It basically defines that an order can be delayed due to flight delay. 6. yes. 7. no 8. yes 9. yes no need to load 10. remove it because the payment is already made 11. yes 12. no 13. yes 14. move to archive now but keep track of what was done before in short. 15. We'll see it after diwali leave as is."
- What it means: the contract is `docs/archive/simple-store-plan.md` §1, §2 (what stays) and §10. A delivery day is a working day, Monday to Friday, counted from the order day; flight delays are not part of the promise. Food 7 delivery days; clothing and home & gifts 12 – 16; a bag with both always ships in two shipments; free shipping from $49.99 on every bag; bulk saving and the heavy-item discount from a new setting at $99.99 (money unchanged); no Express; store pages say "delivery days" and no calendar date, checkout and the order page keep the order's estimated window; stock is checked at checkout instead of live on product pages. Existing orders keep their promised dates (INV-6).
- *Interpretation (the plan's §7 defaults, used because the founder gave no other answer; confirm before release):* the packing list and commercial invoice go with the Cycle pages (invoices A/B/C per order stay); every food listing promises 7 delivery days, including food bought from slower shops; US public holidays count as delivery days; food that cannot reach the hub fast enough stays live.
- Release, the founder (2026-11-04): the migrations waiting for the Deploy workflow ship in the same release as this one. The founder's runbook: `docs/release-simple-store.md`. Answers Q-35 and Q-45. What went: `docs/archive/retired-2026-11-simple-store.md`.

**D-188 · 2026-11-05 · founder: the hidden $1 payment page stays, to test Stripe after the simple store's release** · Supersedes D-187's §10 Y-10
- Founder, verbatim: "yes we can do the hidden $1 payment page again to test stripe. then create PR"
- What it means: `/admin/settings/payment-test`, its files and the webhook's skip for `metadata.kind = 'admin_test'` are back as they were on `main`, and the release runbook's step 15a runs it after the Deploy.
- *Interpretation (proposed):* this answers the verifier's question about a real payment after the Deploy with the $1 test, not with a real order. The $1 test proves the live keys, the store's card form and the site's security rules. It makes no order, so `create_order` on production is first used by a real customer's payment.

**D-189 · 2026-11-06 · founder: almost all of the website is static; fewer page-cache writes without changing what customers see** · Changes D-171's hour and D-145's refreshes
- Founder, verbatim: "Most things on our website won't change except for in stock values and dollar rate and might be something which I am missing out. So almost all website should be static and fast." and "Now make a new branch on which you will first make changes for the minimization of these rates, using everything efficiently and optimization without disturbing the user's experience. then I will buy the pro plan, And I will be continuing my more design work on this branch only, at the end I will merge it."
- Why: Vercel's Hobby limits passed in about three days on 2026-11-06: ISR writes 228K of 200K (three times the 76K ISR reads), Active CPU 4 h 23 m of 4 h, Fast Origin Transfer 9.46 of 10 GB.
- What it means: the store's fallback refresh is a day, not an hour. A sale, a cancel, a weighing, a confirmed quantity, a review and a source's price refresh only that listing's pages. The app's `POST /admin/revalidate` names what moved, and an empty body refreshes nothing. `robots.ts` keeps crawlers off filter addresses and shuts out AI training and SEO-tool crawlers. A finger or a mouse must rest 250 ms before a page is read ahead, so a scroll starting on a card reads nothing. The CDN keeps `/api/browse` an hour and `/api/card-options` 5 minutes.
- What customers can see: a price the sourcing runner moved shows on the store within a day (it was an hour); checkout always charges and checks the current price and stock. Home and See all show a weighed piece's new price within a day. `/clothing?state=kerala`-style addresses leave search results; the state and product pages stay.
- *Interpretation (proposed):* "dollar rate" is fixed in beta pricing (₹92) and has no timer since D-187 Y-2, so it never refreshes pages on its own; only Settings does.

**D-190 · 2026-11-06 · founder: mobile web first; Shop by category grows; Shipping follows every piece; a rail of groups; struck-through prices in wine on 55% of listings** · Changes D-154's billed kg, D-187's tiles, D-136's Category filter
- Founder, verbatim: "1. from now our focus will be on maxxing out designs and productivity and user experience on mobile web-app, website and app are complimentry. 2. In shop by category, add clothing(shirts(men), pants(both), tops(women), dresses, kurtis, sarees and home decor) and home decor and remove ground spices as there are already two categories available. 3. In the older version of IWC, the shipping charges increased with addition of products seeing which users added more products so it reached $49.99, now the shipping charges freezes at 18.62. I want it to increase with the amount of products even after free delivery under the strike through I want it to increase as the products increase. 4. I want a new vertical sub-category on the left side of the panel as small icons working similarly like filters but shown differently from them, In those sub category names of grouped items will be shown in the whole category 5. Finally the most important detail missing on our website, we need is cutting selling prices and showing discounted prices. Now we will have to show a bit higher price(If we add the amount it would've been on adding the margin cut to the current price(let's say buying price+10%+shipping is rs x and after adding margin it is shown as y rupees, then from now on it will be shown as y+(y-x) and we will strike through it and show the discounted price as y rupees.) we don't have to do it on every product but some of the random 55% of the products) 6. after all this make sure we are still optimal, efficient and on with our plan with efficient usage of vercel and supabase."
- To Claude's question on item 3, the founder chose "Both paid and struck". To Claude's objection on item 5, verbatim: "you do not have the whole context, todays prices are actually charged less because over margin therefore we are choosing to only increase 55% products to the real price, we have all the signed government papers, you have to make as I directed I will handle the rest."
- The founder's answers once it was built, verbatim: "1. The cut prices remain the same color and the new prices should be in wine color which attracts viewers eye. 2. One should be handicrafts and decor and one should be gifts, 3. no worries of three to two tiles 4. why do they pay less make them somehow the actual price they should be paying. 5. Close the legal risk as I have submitted those signed documents to the office. Do not stress about it. 6. no let it be the margin because we only have permission for that. 7. Once everything checks final then we commit then push to branch once CI shows green I will buy vercel then merge and deploy"
- **Shipping:** the heaviest piece is billed as the courier bills one (at least 1 kg, then by the half kg), every other piece adds its own weight, all at the $ a kg in Settings, food at its billed %. Paid below the free line, struck through from it up: one figure, the bag's real one. A one-piece bag pays what it paid. Most small bags pay more (5 × 100 g food at 110%: $26.81, was $18.62; 10: $37.05, was $27.93). Never under the whole bag by the half kg (D-154), so no bag pays less than it did: a 1 kg piece and a 100 g piece stay $27.93, and the figure moves again once the bag passes it. Orders already placed keep their amounts.
- **Shop by category:** Ground Spices out. In: Shirts (`shirts-and-tops`, men), Tops (the same, women), Pants (`jeans-and-trousers`), Dresses (`co-ords-and-dresses`), Kurtis (`kurtas`, women), Sarees (`sarees`), Gifts. A tile with a "for" counts and opens as that filter does, unisex pieces included. Still biggest first. Handicrafts & Decor keeps its tile and name. *Interpretation (proposed):* the catalogue has no gifts category, so Gifts opens and counts all of Home & gifts (`/home-and-gifts`).
- **The groups' rail** (`group-rail.tsx`, `public/icons/groups.svg`): every See all and state page with more than one group. Down the left, small round icons with their names, sticky while the cards scroll; a tap swaps the cards in place, a real link as every filter is. *Interpretation (proposed):* it replaces the Category group in the filter panel, so one list is not shown twice; on phones the food and home grids go from three cards a row to two beside it (the founder: "no worries"), and the round Filter button moves to the right when pinned. The app keeps its Category filter (mobile web first); its Shirts, Tops and Kurtis tiles open for men or women.
- **Struck-through prices:** on cards and the product page, website and app, the struck price muted and the price in wine (`brand`). Struck figure = y + (y − x) = price × (2 − the category's divisor): food 1.2, clothing 1.4, home & gifts 1.5 (`wasCents`). Which listings: picked from the id, `offer_pct` % of them (Settings → Prices, 55; 0 turns it off), only those priced by the rules; hand-priced listings have no cost to work from and US clearance has its own price. *Interpretation (proposed):* no "% off", "Sale" or "You save" wording, no change to the bag, checkout, orders, invoices, Stripe or the search engines' price data: what is charged stays y.
- **Claude's flag, closed by the founder (as with D-140's F5):** Claude flagged that the struck figure is one no customer has been charged (FTC 16 CFR 233.1, state rules such as California's Business & Professions Code §17501) and that struck − price equals the margin. The founder answered that the signed documents have been submitted and that the gap stays the margin, the words above; Claude has not seen the documents. Settings at 0 removes every struck price at once.
- **Cost (item 6):** no read from the browser; one small read per card drawn; a picked card adds about 13 bytes of data and 30 of HTML; Home's cached answer gains about 700 bytes; the rail uses the page's own read and one cached static file; no new index, table or scheduled page-cache write. The new tile addresses add at most six cached pages.

**D-191 · 2026-11-07 · founder: sub-categories with photos, coupons, coins, a weight on every food piece, retailer charges always paid, Popular by default** · Changes D-190's rail, D-144's sort, D-111's retailer charges and the free line's reading (D-187); D-129's weight on every product finally reaches every food card · its "About" estimates on cards SUPERSEDED by D-202 (only a weight someone read shows) · its coupons SUPERSEDED by D-208
Founder, verbatim: "1. Make all these new updates with keeping the minimization of the metric rates in mind, using everything efficiently and optimization without disturbing the user's experience, also updating you as I have bought the vercel pro plan but still we have to work like we're very limited except for when something enhances user's experience.
2. You didn't have to move the category from filters to sub-category, the category stays there in filters, by Sub category I meant to introduce sub categories: like in Snacks and Namkeen(Chips & Wafers, Bhujia & Mixtures, Namkeen snacks, Nachos, Healthy snacks, Popcorn, Papad & Fryums, Premium) in bakery and buiscuits (Cookies, Choco Fills, Cream Biscuits, Healthy & Digestive, Sweet & Salty, Glucose & Marie, Rusks & Wafers) and more like these in every category. each sub-category with a photo take one by default(first product as I will update later)
3. Remove the strikethrough from retailers charge from every possible case it is a must add price from now on.
4. On blinkit there is a weight for everything, Now I want the same for IWC(mainly 7 day stuff, most of them don't have proper weights)
5. then we have to introduce coupons(10% off on new customers upto 9$, $7 discount on hitting 99$ bag, and $12 discount on hitting $150 then $20 dollars off on hitting 199$ bag) and wallet(actual real discount but small amount of money, show it as coins here 1 coin is 1 cent) for everyone. Give everyone random amount of coins between 30-90 coins and when they successfully order refill their wallet with (the same amount of coins they had before checking out+a random number(from 1-8)) When someone checksout they get to see the conversion in the billing(on the left they see what amount of coins used and on the right they see amount of equivalent dollars that are getting cut.) always show the most effiecient coupon for the bag on the top of coupon placeholder with an apply button and a view all coupons button which pops up just a small tab showing coupons instead of a whole new page.
6. Instead of rice, flour and staple give a valid name for soup and noodles category, then replace the current category photos with the ones I updated in /visuals also merge gifts and pooja and name them pooja & essentials.
7. Then finally we are loosing a ton of retention bcs of price low to high by default we have thousands of product in a single category but a person only sees max 100 products so those rest just go in vain there are such valuable and sellable high value items sitting at the bottom of the catalogue bcs of low to high filter we are loosing a ton of retention bcs of price low to high by default we should try experimenting without this by popularity or by most selling products with still considering moderate prices."
Founder's answers to Claude's questions, verbatim: coins for guests: "Accounts only (Recommended)". A coupon, coins and the bulk saving on one bag: "show bulk savings when coupon isn't applied and remove bulk savings as soon as a coupon is applied". What the free line reads: "Bag before discounts (Recommended)". Reading the catalogue tables of the copy in C:\kod\move\new: "yes you can access data files keeping in mind to not burn all of your tokens on reading big files".
What it means for the build (migrations `20261111090000_coupons_coins.sql`, `20261111090100_subcategories_popular_packs.sql`):
- **Retailer charges:** paid on every bag from India at every size, never struck, never in "You're saving" (`bagChargesAt`, the bag, checkout, the app). What the setting says still holds: at least $0.99 or the retailer % of the goods.
- **The free line reads the bag before a coupon or coins**, so neither can bring Shipping back; the bulk saving's and the heavy discount's lines read it too.
- **Coupons:** four public promo codes (`promo_codes.is_public`, `new_customers_only`, `max_discount_cents`): WELCOME10 10% up to $9 for someone with no paid order on the account or email; SAVE7 $7 from $99; SAVE12 $12 from $150; SAVE20 $20 from $199, each measured on the bag's subtotal. A coupon replaces the bulk saving; one worth no more than it stays off, with a line saying so, and is not offered as the best. Checkout's coupon box: the best for the bag on top with Apply, "View all coupons" as a small tab with a field for any other code; Apply on a priced bag moves the same payment.
- **Coins:** `profiles.coins`, drawn 30 – 90 per account; 1 coin = 1 cent. Accounts only: a guest sees "Sign in to use your coins". All of them apply on every order, on top of a coupon, and come off before tax. A paid order sets the wallet to what it held plus 1 – 8 (trigger on `orders`, in `create_order`'s transaction; a refused order changes nothing). The bill: "85 coins used" on the left, "−$0.85" on the right; on a phone the bill also sits above Pay. `orders.coins_used` is the only record.
- **Sub-categories:** `subcategories` (word rules on the listing's name, first match wins, the last takes the rest), `product_place` (each listing's). The founder's own lists for Snacks & Namkeen and Bakery & Biscuits; `?sub=` on See all; the rail shows the category's sub-categories, or all of a type's when no category is chosen; each photo is its first piece's until `sub-photos.ts` names one. Category is back in Filters. Refreshed daily inside `iwc-tidy`, so a new listing joins its sub-category the next morning.
- **Popular** is the default on See all and state pages, website and app: pieces ordered in 90 days, weighted towards moderate prices for the category (0.7 – 2 × its middle price 3×, 0.4 – 4 × 2×, else 1×); ties by moderate first, then a weekly turn, so the long tail changes every week; with no category, one of each category then the next. Low to high, high to low and Newest stay choices; `?sort=low` lands on low to high. To go back, change one default (`browse-query.ts`).
- **Weights:** every food card and page shows one: the label's or the shop's, else the option's weight, as "About 200 g" when it is an estimate. Home & gifts only when the weight is known. On the 5 Nov copy: 8,538 food listings all show one, 3,887 of them "About". The billed weight stays hidden (D-003).
- **Tiles:** Rice, Flours & Staples is now **Noodles, Soups & Staples**; Pooja & Spiritual is **Pooja & Essentials**; the Gifts tile is gone. The founder's photos on every tile that has one, cut from 37 MB to 1.2 MB (640 px JPEGs); originals in `C:\kod\iwc-visuals-originals-2026-11-07`. Their addresses keep their slugs, so old links work.
- **Cost (item 1):** coupons, coins and the customer's standing come inside checkout's existing read (`checkout_context`), sign-in is now awaited before pricing rather than beside it. `store_browse`, one read as before: 425 ms against 377 ms for the old sort on 8,538 food listings on this machine, about 7 KB more JSON on a whole type's first page, nothing new in the page cache. Database: about 1 MB for `product_place`, and a refresh of about 2.4 s a day that writes only what changed. Home is 36 MB lighter if every tile loads.
*Interpretation (proposed, confirm when convenient):*
- **"a valid name for soup and noodles category":** the category holds 1,230 listings, of which noodles, soups and pasta are about 210; the rest are dal, rice, atta and the like. "Noodles & Soups" would be untrue of most of them, so it is Noodles, Soups & Staples, with those as its first sub-categories. Renaming it or splitting it is a small change.
- **"bakery and buiscuits":** no such category existed; **Bakery & Biscuits** is new, taking 496 biscuit and cookie listings out of Snacks & Namkeen on the migration and any new ones each morning, with a tile (its newest piece's photo).
- **"merge gifts and pooja":** the Gifts tile had no category of its own, so the merge is Pooja & Spiritual renamed and the Gifts tile removed; Home & gifts keeps its name.
- **"Premium"** holds nuts, dry fruit and names that say premium or gourmet; **"every category":** the eight categories under 50 pieces have none (Lehengas, Dupattas, Shawls, Dhotis, Jackets, Turbans, Accessories, Fabrics), and no rail shows there. The other sub-category names and rules are Claude's, drawn from the words in real listing names: 126 in all, in the migration.
- **Coupon codes** WELCOME10, SAVE7, SAVE12, SAVE20 are Claude's names. Production already had a WELCOME10 (10% from $200, 100 uses, until 2026-12-31): the migration replaces its terms with the founder's and removes the limit and the end date.
Claude's flags, not decided: production's retailer % was 1.5 on the 5 Nov copy, so the always-paid charge grows with the bag ($2.99 on a $199 bag, $4.50 on $300), not a flat $0.99; Settings → Bag charges, empty for the fixed amount. The new noodles tile photo shows a pack printed "₹15", a rupee price beside dollar prices. The app gets the bill, coins, Popular, sub-category chips and tiles but no coupon box: it keeps typing a code.

**D-192 · 2026-11-07 · founder: the coupons in the bag, one bill that adds up, a card for each shipment** · Changes D-191's coupon box and coins line · its coupons SUPERSEDED by D-208

Founder, verbatim: "Everything turned out good except for the coupons and totalling, It is very very trash, confusing and skeptical, in some places the retailer charge is cut-off then it is automatically added in last, the coupons are vvery very not ergonomic the design is very bad, the coupons that can't be used should be greyed out and which can be used should be in a coloured background, no need to tell 1 coin = 1 cent or sales tax will be at last, no need to tell these extra text. If there are two shipments show them in two cards like how they are shown today but in cards, so that they get seperated from background, apply button should be there on applyable coupons and then the coupon work should be done in the bag only. When showed add $x more for $7 off put a go back to shopping button besides it. Instead of 30 coins used write wallet(30 /coins-icon/)Why do I have to tell you all of this, you should be figuring out the best design by yourself. Make the best ergonomic and resilient payment design that you can."

What it means for the build:
- **The strikethrough the founder saw was real:** checkout's rows before pricing struck the Retailer charges above the free line, then pricing added them back. D-191's claim that they were never struck was wrong. Three pieces of code drew the bill; now one does (`BillCard`, `billOf`).
- **One sum:** the bag works its bill out with `quoteCheckout`, the server's own function, with the same charges and coupon. Shipping does not depend on the coupon or the address, so checkout adds only the state's sales tax. The rows run down to the total: subtotal, what comes off, what is paid, tax once known. The last line says **Bag total** until tax is known, then **Total**. No sentence explains this.
- **Coupons in the bag only** (page and panel): the best in colour with Apply, the next as "Add $x more for $7 off" beside **Back to shopping** (where the customer last shopped; in the panel it closes the panel). View all coupons rises as a sheet: usable in colour with Apply, the rest grey with the reason. Applying needs no request. A picked coupon the bag no longer reaches stays picked, greyed, and counts again when the bag grows. Typed codes are checked by the server in the sheet.
- **Checkout has no coupon box.** A coupon the server refuses once it knows the customer (WELCOME10 on an email with a paid order) comes off with one sentence and a link back to the bag.
- **Wallet:** "Wallet (30 [coin])" on the bill; a guest sees "Wallet [coin] Sign in". "1 coin = 1¢", "Tax and delivery dates are shown at checkout" and "after your details" are gone.
- **Shipments:** each in its own card, in the bag and at checkout.
- **Resilience:** the bill shows its shape rather than a figure that may move while the charges load, dims while a changed bag is re-read, and coupons that fail to load say so with Try again and never block Checkout. Details typed at checkout survive going back to change the bag (this tab only). The free-delivery pill no longer covers the panel's Checkout on a phone, an older fault.
- **Phone:** the total and Checkout stay under the thumb on the bag page; the shipments and bill sit above Pay.
- **Cost:** the bag now reads the coupons and coins: one `/api/checkout/stock` call (one database read, one function call) per tab in five minutes, and only when a bag page or panel is opened. No database growth, no page-cache write.
*Interpretation (proposed, confirm when convenient):*
- **"You're saving"** moved under the total, outside the sum, and now counts the coupon and coins too (D-140 had it above the total, counting struck Shipping and the bulk saving).
- **Free Shipping** reads "Free" beside the struck figure, in place of "$0.00".
- **The panel** counts as the bag, so it has the coupons too; otherwise the header's bag icon would skip them.
- **The app** keeps its own screens: only the wallet's words changed there, as text without the icon.

**D-193 · 2026-11-07 · founder: the 10% off on Home, on the Diwali night's words and under the navbar on every page; the album faster and never paused** · Changes D-161's "no banners, pop-ups or tickers" and D-052's album stopping off screen · its 10% off SUPERSEDED by D-208

Founder, verbatim: "1. We need to promote 10% off on your first order as a banner between the moving grid and shop by category on home page, On the host your diwali banner I need to see the text flipping back and front from "Host your diwali under $99" to "Get 10% off on your first order"
2. These above promotions are static and fixed at one place we don't know if the user will see them or not, so we need to attach one ad to the navbar but not over it, just attached to it so no matter on whatever page the user is they know that they are getting the 10% off while checking out. we need a very dynamic and creative ad to show, think out of the box avoid all the ai slop and be very creative, we need a lightweight ad, all I could think of was a monkey drops down from the navbar via his tail and in his one hand there is an ad of You'll be getting 10% on your first order. Now you think as much as you can, we'll decide what to insert.
3. Finally make sure as we decided how we are not going to disturb the current deployment metrics of vercel and supabase but not overloading anything, I don't think these minor design changes are going to disturb anything."
Then, on Claude's six drawn ideas and the first band: "1. I want all starting 4 except for the truck and mail, But I want them on different pages, It should come down on it's own after that particular page has been loaded for 3 seconds, if tapped it should go above and disappear, make the monkey a bit better and smaller, also make all of these a bit smaller and minimalistic and not too much.
2. On the bigger banner the colors picked are wrong, from outside first comes the greenish background till border then the yellowish border then white background and green text, also remove the subtext upto 9$.
3. Change the flip a bit faster.
4. make the moving grid's speed a bit faster and dont stop it when it goes out of view keep it moving."
Then, on the built ads and band: "These are disturbing the user's space as they are in the middle of the screen, on home page I need nimbu, now put them where there is whitespace or open screen nothing to disturb. and fix the bigger banner It is looking weird make it better or just revert to how it was before"
Then: "1. It comes after 3 seconds, that is good but it only comes when I go to the top of the page, but the user won't stay at the top for 3 seconds, right? so the 3 seconds should be global no matter where on the page the user is it should hang attached to the dashboard. Also, all ads hang in perfect position now except the nimbu one, make it on the rightmost as well with a little longer thread.
2. the banner is good now just missing decorations that's why it is not looking like a banner. lights and firecrackers like host your diwali banner
3. also the users might swipe the ads left right or up or down instead of tapping, so all of those actions on the ad only should make it go away upwards."
What it means for the build:
- **The band** (`features/home/first-order-band.tsx`, words in `first-order.ts`): after the album, before Shop by category. A voucher: green to a solid gold line, white (the `paper` token) inside, green words; a still shagun envelope with 10% on its coin; the Diwali night's string lights and fireworks in colours that show on white; a solid button, "Start your bag", that opens Food. Server-drawn.
- **The flip:** "Host your Diwali under $99." and "Get 10% off on your first order." turn over on the Diwali night, 8 s for the whole turn and back (first built at 11 s). Both are in the page for screen readers. Still on the first with reduced motion. The button stays "Shop under $99".
- **The ad under the navbar** (`features/shell/first-order-ad.tsx`, drawings in `first-order-art.tsx`): three seconds after a page opens, wherever it is scrolled to, it comes down from behind the header at the right edge and stays hanging from the navbar as the page scrolls. A tap, or a swipe in any direction that starts on the ad (8 px is enough), sends it up and away for that page, and that swipe does not scroll the page; a swipe anywhere else scrolls as usual. The next page's comes three seconds after that page opens. Only the monkey's blink keeps moving. It takes no space (`--top-h` does not change) and sits under the header, the menu and the bag panel.
- **Four ads:** nimbu-mirchi (Home), the kirana strip (Food), Rakh lo, beta (Clothing), the monkey (Home & gifts). Each 40 – 146 px wide and at most 136 px tall.
- **Album:** 75 s a pattern (was 110 s), on Home and state pages alike since they are one component, and it no longer pauses off screen. Still for reduced motion.
- **Cost (item 3):** no database read, no page-cache write, no new page, no function call, no image. The drawings are one static file of 3.2 KB compressed that loads when the first ad is due; first-load JS is unchanged (Home 133 KB). Each deploy empties the page cache as usual. An album moving off screen is work for the visitor's phone only.
*Interpretation (proposed, confirm when convenient):*
- **"all starting 4 except for the truck and mail":** the first four on the page; the kite and the truck are out.
- **"on different pages":** one per type's page and Home as above; every other page (a state, search) gets one of the four by its address. A phone under 360 px gets the narrowest, the strip, except on Home.
- **Where it does not show:** product pages (their photo is where it would hang), the bag, checkout, login and sign-up, account and order pages, and info pages. Also not once WELCOME10 is on the bag, or the bag's last read says the customer has a paid order (that read needs a bag or checkout to have been opened in this tab; a returning customer who has not opened one still sees it).
- **"Bohni · first sale, good price"** on the band is Claude's draft (D-019): the founder removed only the subtext and kept it.
Claude's flags, not decided: with the subtext gone, neither the band, the flip nor the ads say the coupon stops at $9, so "10% off" overstates it on a bag over $90 until the bag shows "10% off, up to $9". A tap only hides the ad (the founder's choice over Claude's idea of a tap putting the coupon on), so a customer still presses Apply in the bag. The words are in the code: WELCOME10 turned off in Admin → Promotions leaves them up until they are changed.

**D-194 · 2026-11-07 · founder: every colour, pack and style shows its own photos** · The plan is `docs/plan-look-photos.md`.

Founder, verbatim: "We have a greater problem to solve in many of the products: 1. In clothing most products have different colors, but on clicking it is showing the same photo on the card. 2. In food, many products have a single piece chocolate double piece chocolate or a family pack but on all clicks it only shows what was scraped. 3. In home n decor, almost all pieces are singular but there could be some which have variety but singular set of photos. […] this solution should not affect any part of the rest of the website in any way, the customer's experience should be seamless(I have hardly got my website on its feet again, don't shake it)". Then, 2026-11-07: "to solve that problem follow the plan in docs/plan-look-photos.md".

- **A look** is a variant's options without `size`; a photo belongs to a look through `product_media.variant_id`, an untagged photo is shared (`packages/shared` `looks.ts`).
- **The product page** swaps the gallery and viewer to the picked look; the bag line takes its photo. **The card's +** shows a colour's photo on the card until the ribbon closes, and its bag line takes that photo. `/api/card-options` adds `image_path`; cached cards stay as they are (D-145).
- **A look with no photo, or a listing with one look, shows exactly what it did.**
- *Interpretation (proposed, confirm when Phase 3 starts):* the plan's §8 defaults, because no other answer came: one photo per look; the card's photo changes too, back on close; 0.5 GB of R2, hard stop at 9.3 GB on the dashboard; the orphan report only reports; clothing → food → home & gifts; no colour in the URL.
- *Interpretation:* the plan says a page opens on the look of the variant `AddToCart` picks. When the main photo is untagged that would put a tagged photo ahead of it and change the first paint, against "don't shake it". So such a page opens with every photo in today's order, and the first swap comes with the first tap.
- **Founder 2026-11-09:** "the old csvs which I gave you as the supabase editor queries were ran on the old database and so was the command, that's why It was showing an error but now everything is updated the new values are in sourcing runner's env and the new database is https://ttobhpcidixxdteczccv.supabase.co". So the Phase 0 numbers (and the counts quoted at PR #6) are the old project's; the first dry run on the live project is in the plan.
- **Founder 2026-11-09, on R2:** "8.39GB R2 storage but I am willing to buy 500GB". R2 is billed by use past the free 10 GB, so nothing needs buying ahead; the plan's 0.5 GB cap and 9.3 GB stop give way to each run's `--photo-gb`. L1 – L4 run again on the live project came back the same in every cell, so the Phase 0 numbers stand.
- **Built, not run:** `pnpm sourcing looks` (the backfill), new Amazon listings' look photos, the admin's **For**. The founder runs every step on production. Amazon listings, most clothing colours and food packs, have no photo per look until then, so they look as before.
- *Interpretation:* the founder said "Keep working and keep going on" without choosing about the small photos under a picked colour, so they stay as built. Hiding them moves the page by 158 px on a phone.
- **Cost:** page cache: no new write; measured bytes in `status.md`. Database: one more small read per uncached `/api/card-options` answer (CDN 5 minutes); one migration with worker functions only, about 2 MB at 7,000 photos. R2: nothing until the backfill runs, at most 0.75 GB by the plan's sum. `NEXT_PUBLIC_LOOK_PHOTOS=off` and a redeploy turns it off.

**D-195 · 2026-11-08 · founder: Traditional wear, every state's clothing from one tile**

Founder, verbatim: "Add a new option of traditional wear in categories on which clicking it opens clothing but with the filter of clothes from all states only with a tag of the state below, once done then create the pr"

- **Home's Shop by category** starts with a **Traditional wear** tile ("From every state"), shown when there is clothing. It opens `/clothing?state=any-state`: Clothing with only the pieces from a state, none of the all-India ones. Each card names its state below the photo, as cards already do.
- The page's heading is "Traditional wear"; its chip "From every state" and Clear all go back to all of Clothing. Picking a state in the filter goes to that state, as before. Food and Home & gifts read the same address as their state-made pieces, with their usual heading.
- `store_browse` takes `p_region = 'any-state'` (migration 20261112090100); nothing else in it changes.
- *Interpretation (proposed):* "categories" is Home's Shop by category; the tile goes first, with `/visuals/diwali-clothing.jpg` until the founder sets one (`tile-photos.ts`).
- **Cost:** one more cached See all page per type opened this way, built on first visit; no new read, no database growth, no new JS.

**D-196 · 2026-11-10 · founder: Home's theme goes from Diwali to Homecoming, for Thanksgiving; the four ads stay** · Closes Y-15; narrows Q-60

Founder, verbatim: "I want to change my theme from diwali to homecoming except for the four ads(nimbu mirchi, aunty's hand, monkey and discount strip). work on the frontend and change the theme to thanksgiving."

- **The season** is one place now: `features/home/homecoming-hooks.ts` (`SEASON`: Thanksgiving, Thu, Nov 26, 2026). The hero's kicker and the wide card read it; the files `diwali-*.tsx` are `homecoming-*.tsx`, the CSS prefix `dw-` is `hc-`.
- **Hero:** "Thanksgiving · Thu, Nov 26", then "Pass the" and *achaar.* The delivery days and the free line still come from Settings.
- **The arches:** the same three windows, words and prices (D-174, D-175), under a garland of autumn leaves with cranberries where the toran was; pumpkin, olive and cream where saffron, peacock and cream were; a pumpkin on the sill where the diya was.
- **The wide card:** a dusk where the Diwali night was: a garland of leaves for the string lights, two drifting leaves for the fireworks, "Thanksgiving · Thu, Nov 26", "Host your Thanksgiving under $99." turning over with the first-order line; the flight, the button and `/home-and-gifts?max=99` as they were.
- **The first-order band** keeps the founder's colours and words (D-193); only its Diwali lights and fireworks became the garland and leaves.
- **Untouched:** the four ads under the navbar (`features/shell/first-order-art.tsx`), every price, the offer, the order of Home, the app (it had no Diwali theme).
- *Interpretation (proposed, confirm when convenient):* "homecoming" is the theme's name and "thanksgiving" its occasion, one theme. Thanksgiving is when America goes home for dinner; for those who cannot, home comes to the table.
- *Claude's drafts (D-019), in `hero-words.ts` and `homecoming-hooks.ts`:* "Pass the achaar." (it replaces "Mithai. Masala. Memories.") and "Host your Thanksgiving under $99." (the founder's hook with the festival's name swapped).
- **Pictures (Q-60):** the founder's Thanksgiving poster (below) replaces the Diwali one; the dinner-table photo suits the dusk; the Snacks arch still shows diyas. The arch photo files keep their `diwali-*` names; the slots are `homecoming-*`.
- **Founder, the same day, verbatim:** "Here is the thanksgiving poster but the text you chose is very bad find something better and aviod ai slop." So: the poster is `public/images/home-hero-thanksgiving.avif` (37 KB) and `.webp` (80 KB), cropped to 2 : 3 at its own 1000 × 1500, no upscaling. Its wall is light, so the hero's words are dark ink with the leaves' rust for the kicker, the hairline and the italic, and the free-line button is dark brown with a gold ring; they sit higher (from 11 % down, was 18.5 %), clear of the vase. The landscape seam fades over 14 % (was 6 %). "Home is coming to dinner." is gone; the drafted headline is "Pass the *achaar.*", the Thanksgiving table's "pass the gravy" asked for what that table never has. The header keeps its white words on the dark fade. The Diwali poster files stay in `public/images/` unused.
- **Cost:** no database read, no new request, no image, no new JS; one fewer animation (the diya's flame). Each deploy empties the page cache as usual.

**D-197 · 2026-11-10 · founder: Canada, Australia and New Zealand see prices in their own dollars; nothing else changes** · Answers part of Q-61; the rest of `plan-international.md` waits · what is converted AMENDED by D-198 (caps, coupons and savings stay in $; the struck price from the shown price) · three countries widened to every country by D-208

Founder, verbatim: "No about the rates they stay the same, it's just the exchange rate changes, all the extra charges are covered in margin, no worries about that. And for now just make it working because I will update you later on the restrictions you are telling, because I am not taking orders for now. Also courier rates and dates are also the same as today, just change the exchange rates accordingly and show the price with prefixes of that country except US is just $ and wwhatever you have listed in \"What changes besides the exchange rate\" ignore those"

What it means for the build:
- **Display only.** Every price is still worked out in US dollars by the founder's rules (non-negotiable 5). Visitors from Canada, Australia and New Zealand see it × the rate, to the cent, with CA$, A$ or NZ$ in front; the US sees "$" as before (`packages/shared` `markets.ts`, `formatMoney`).
- **Rates in Settings** (Admin → Settings → Prices abroad; `pricing_settings.fx_usd_cad / _aud / _nzd`, migration 20261114090000), seeded with the mid-market rates of 2026-11-06/07 (XE: 1.4130, 1.4570, 1.8060), read through `store_policy().fx`. Empty = that country sees US dollars. A change refreshes the store like any Settings save.
- **The country, with no permission:** an inline script in `<head>` (`MARKET_SCRIPT`) sets `<html data-market>` before the first paint from a `?market=` link (kept in the `iwc_market` cookie), then that cookie, then the device's time zone. The footer has a "Prices in" switch.
- **Cached pages stay one copy for everyone:** they carry US prices; `Money` (`features/shell/market.tsx`) redraws each in the visitor's dollars, and a non-US visitor's prices stay hidden until then (`.money`, globals.css), so a US price never shows to them. No new page, read or function call.
- **Converted:** cards (incl. "From" and the struck price), the product page and its phone buy bar, the option ribbon and sheet, the jewellery drawer, Home (the hero's free line, the arches' "starting from", the dusk's "under $99", its flight banner, the kirana counter, the delivery band), the bag page and panel (lines, coupons, goal line, bill, total) and the free-delivery pill.
- **Stays in US dollars:** checkout (its bill, the Pay amount; one line abroad says "Checkout is in US dollars ($)"), orders, emails, invoices, the account's orders, the admin, the info pages' policy numbers, product structured data, and the app. The address form still takes US addresses only, so no order comes from abroad yet.
- *Interpretation (proposed, confirm when convenient):* the founder's "rates stay the same" read as prices and charges unchanged, only shown at the exchange rate; the rate is a Settings number, not a live one, because store pages are cached (a daily rate would rebuild every page each day); See all's price filters still read in US dollars (their ranges are whole US dollars in the address); the time-zone guess is never stored, only a link or the switch.
- **Cost:** three numbers on one row; ~1 KB of script per page view (the inline script and the market module); no database read, page-cache write or function call added.

**D-198 · 2026-11-11 · founder: abroad, every price converts but the caps, coupons and savings; the struck price keeps its rule** · Amends D-197

Founder, verbatim: "typecheck and e2e failed, also except the caps like, free delivery over $50, host under $99 and the coupons and savings change every price, keep the strikethrough logic same and consistent over the same products. then update the plan for my agent"

What it means for the build:
- **Stay as written, "$", in every country (caps, coupons, savings):** the free-delivery line (the hero's button, the delivery band, the dusk's flight banner, the free-delivery pill, the bag's goal line), "Host your Thanksgiving under $99." and "Shop under $99", the kirana counter's "Under $5", the coupons card and sheet (every amount, minimum and cap), the bulk saving's lines, and the bill's "You're saving".
- **Convert (every price):** cards (with "From"), the product page and its buy bar, the option ribbon and sheet, the jewellery drawer's "from", the arches' "starting from", the heavy-item charge, the bag's lines, the bill's rows (subtotal, coupon, bulk saving, coins, shipping and its struck figure, retailer charges, heavy-item shipping, total) and the total under the thumb. Checkout and everything after it stay in US dollars (D-197).
- **The struck price (D-190):** the same products are struck in every country (the offer flag is the listing's), and the struck figure is worked out by the same rule from the price as shown: the shown price × the type's factor (`formatWas`, `Money wasOf`), so a card, its product page and its buy bar always strike the same figure; the US is unchanged.
- *Interpretation (proposed, confirm when convenient):* the bill's coupon and bulk-saving rows convert with the rest of the bill so the rows add up to the total; "the coupons and savings" read as the coupon card, the saving lines and "You're saving".
- **The two failures of 2026-11-11:** the typecheck (a test's store policy lacked the new `fx`) and food-bag's e2e (the demo saree sold out mid-run: global setup and restores left only 5; now `DEMO_STOCK` = 40 in `e2e/env.ts`). Neither came from the currency.

**D-199 · 2026-11-16 · founder: abroad, the visitor's flag shows which country's prices are on** · AMENDED by D-208 (the flag for every country, changed from Profile)

Founder, verbatim: "I want a country logo showing which country is currently on, but in mobile view we ain't got any space left, so suggest where should we put it." Then, on the suggestion (a small flag on the Profile icon and a line at the top of the menu): "yes do both".

- **The Profile icon** carries a 16 × 8 px flag at its lower right, ringed in paper so it reads on the Home photo; the header's width and the icons' places do not change. **The phone menu's first line** is the flag and the "Prices in" switch (the footer's, in the menu's colours).
- **Canada, Australia and New Zealand only.** A US visitor sees the header and menu exactly as before.
- **CSS from `<html data-market>`** (`.site-flag`, globals.css): store pages stay one cached copy for everyone and only the visitor's flag is fetched. The flags are small SVGs in `public/flags/` (emoji flags show as letters on Windows).
- **Cost:** no database read, page-cache write or function call; about 0.5 – 1.5 KB for the one flag a visitor abroad fetches (from the CDN), nothing in the US; a few bytes of HTML a page.

**D-200 · 2026-11-16 · founder: 4,000 – 6,000 more food listings from the four fast shops**

Founder, verbatim: "I want to add more food in the inventory so what csv should I add for the (blinkit, zepto, instamart, bigbasket)? and then what command should I run? also make sure when a product is added its image is modified as I did for others and also it's other variants images are also added if available, I want to add atleast 4-6k more products". Then: "yes do both".

- **The list:** `tools/sourcing-runner/targets/food-quick-shops.csv` (306 targets, up to 6,745 listings; Claude's draft, D-137 style: review before uploading). All states, Blinkit, BigBasket, Zepto and Instamart, ₹1 – ₹500, every name "Quick: …" so none is an earlier food target (D-150 would only add shops to it). Snacks, biscuits, rusks and cakes (filed under Snacks & Namkeen; the database moves biscuits to Bakery & Biscuits), sweets and mouth fresheners, 15 masala brands × 8 masalas, spices, staples and instant mixes, pickles, papad, tea and coffee. Must match leaves out dairy, liquids, frozen food, bread and meat (meat allowed only in a masala's name). Its test: `packages/shared/tests/food-quick-shops.test.ts`.
- **Photos as before, nothing new built:** a run that adds listings sends each one's photos through the photo redo service (D-168); each pack's own picture is stored and tagged to its pack (D-194, `listing.ts`), so picking a pack shows its photo.
- **Cost:** R2, roughly 0.1 MB per photo (the backfill's measure), so a few GB at 5,000 listings; `--photo-gb` caps a run. Database: a few tens of MB at 5,000 listings (search about 0.5 KB a listing). No page-cache write beyond the pages' own refresh.

**D-201 · 2026-11-17 · founder: 10,000 more food listings, the fast shops and Amazon and Flipkart**

Founder, verbatim: "done 2.4k listings added and cloudflare R2 reached 10.44GB, now let's add 10k more food products".

- **The list:** `tools/sourcing-runner/targets/food-more.csv` (862 targets, up to 24,055 listings; Claude's draft, D-137 style: review before uploading). All states, ₹1 – ₹600, every name "More: …". Mostly brand × line searches: 18 namkeen houses × 7 lines, 11 biscuit makers × 6, 8 sweet houses × 7, 18 masala brands × 10 masalas, 12 spice brands × 6 powders, 6 × 7 whole spices (never a powder), 9 staples brands × 6, 6 mix brands × 6 mixes, 12 pickle brands × 6, 6 papad brands × 5, 13 tea brands × 5, and about 80 single searches (chocolate, candy, coffee, noodles, regional snacks).
- *Interpretation:* D-200's round on the four fast shops added 2,400 of the 6,745 it asked for (about 36 %), and those shops' shelves are largely listed now, so this round adds **Amazon and Flipkart** to every row and asks for more than twice what is wanted. Both readers tag each pack's own picture (Amazon's picker image, D-194; Flipkart's option pages), and the photo redo runs on every new listing (D-168).
- **Must match** leaves out dairy (also peda, kalakand, milk cake), liquids, frozen food, bread, meat (allowed in a masala's name, and not checked on tea and coffee) and packs of 10 kg and more. Halwa mixes are left out: they read as Sweets. Its test: `packages/shared/tests/food-more.test.ts`.
- **Cost (estimates):** R2, a few GB more past the 10.44 GB in use (the founder pays past 10 GB, about $0.015 per GB a month; `--photo-gb` caps a run). Database: about 10 KB a listing with its options, sources, photos' rows and search (78 MB at 8,032 listings on 2026-10-21), so about 100 MB at 10,000: past the 250 MB budget is possible, so read Reports → Database before and during the run. The free database's memory is already over (`monitoring.md`): run at a quiet US hour.

**D-202 · 2026-11-20 · founder: food weights from where they are written; a corrected weight reprices at once; customers see only a weight someone read** · Changes D-191's food weights ("About …" estimates) and D-131's "matching items never over an estimate" for food

Founder (2026-11-19), showing Deepak Jau Sattu priced on "About 140 g" while its own back-panel photo reads "NET WEIGHT : 500 g", verbatim: "Do a very deep and educated research on this problem properly, how to solve it productively. In food category, some percentage of food products don't have their weight listed properly. think in every possible situation and solution available. we have a local 4060 gpu as well if needed."
Claude's research (the chat, 2026-11-19): on the 5 Nov copy 3,887 of 8,538 food listings showed an "About" weight (D-191); the 16 Oct food sheet had 611 of 1,757 options with no net quantity, the sattu among them, estimated at 140 g from Masala Blends neighbours. Causes: the label in the photos is never read; the runner's page re-read takes the same 40 oldest listings every run (`worker_weight_plan` had no "tried" mark), so the backlog never moves; similarity estimates suit food badly (one product comes in 50 g to 5 kg). The sattu is priced $5.12 on 140 g against $14.90 on 500 g by the beta rules (D-128).
Claude's three questions, and the founder's answers, verbatim (2026-11-20): (1) corrected weights reprice right away, or moves over a third reviewed first? "Let it be corrected." (2) unconfirmed weights hidden from customers, or shown? "unconfirmed be hidden" (3) build it (queue fix and price check first, the label reader measured on 200 listings before it writes, then the page parser): "yes".

What it means for the build (migration `20261120090000_weights_found`, `packages/shared/src/sourcing/net.ts`, `estimate/label.ts`, `estimate/price-check.ts`, `tools/weight-estimator/src/labels.ts` and `prices.ts`, `tools/sourcing-runner/src/weights.ts`):
- **Prices:** no rule changes (D-128 stands); a corrected weight reprices through the existing triggers, no review step.
- **Customers see only a weight someone read:** the label (packed), the shop's page (shop), the hub's scale or an admin. An estimate shows no weight at all (`_pack_by_weight`); the pack's words, the net quantity and the name are still read first. Supersedes D-191's "About 200 g" line.
- **A. The re-read queue:** `products.weight_tried_at`; the runner's plan (`worker_weight_plan(limit, types)`) takes never-tried listings first, then the longest ago, and marks each one it tries, found or not, so every run reads new ones. Matching items on other shops that agree on a food's net quantity replace an estimate (D-131 had them fill only empty weights); clothing keeps its class.
- **B. Shop pages:** a food page's net quantity comes before its item or package weight: its "Net Quantity" row, else a "Net Wt." in its bullets or description, English or Hindi (शुद्ध भार, नेट वजन, कुल मात्रा; Devanagari digits), never a serving size or "per 100 g"; "1 count" is no weight.
- **C. The price check** (`pnpm weights prices`, no GPU): an estimate whose shop price makes a kilo cost over twice or under half what at least three similar labelled items cost (same words in the name, its category first) becomes the shop's price ÷ their price a gram, rounded to a pack size (a common one within a fifth: 470 g is 500 g). Stays an estimate, so customers do not see it. Run after the label reader.
- **D. The label reader** (`pnpm weights labels`, the laptop's RTX 4060, Ollama `qwen3-vl:8b-instruct` by default): each photo of a food listing whose weight nobody read goes to the vision model; where it sees a net quantity, every word on the photo is written out and read by the same rule as B. A weight is written only when both agree (within 2%), as the label's (source packed, shown, priced), and the price check does not doubt it (four times off similar items). Several sizes sharing photos are left alone unless a photo is tagged with its option; an option "Pack of 3" counts the label three times. First `--eval` on 200 listings whose weight their own words state, then `--dry`, then the run.
- **E and G next:** barcodes (Open Food Facts) and the label reader inside the new-listing pipeline (D-168) wait for the eval's result.
*Interpretation (proposed, confirm when convenient):* "corrected" covers the price check's corrections too, which are estimates from similar items' prices (not shown to customers, but they move prices); the eval decides whether the label reader writes unattended.

**D-203 · 2026-11-23 · founder: Cook at home, recipes with a one-tap kit in Home's middle window** · Changes D-196's windows (Get snacks from your neighbourhood leaves them once a recipe is live). The plan is `docs/plan-recipes.md`. · its window, photo rule and publish rule SUPERSEDED by D-204

Founder, verbatim: "The idea is that most people find indian dishes and snacks expensive in cafes and restaurants so they decide to make it themselves, now they find different things in different stores and then the recipe on the web, instead Our IWC will show an option of a tasty looking snack or dish or some prospect fitting this description, then when they click on it they get the recipe and which will give option of adding the items in a bundle. I want to add it in the windows section, so clothing window on the left, snacks window on the right instead of middle, and whatever you design of this will be in the middle."
The founder's answers to the plan's questions R-1 – R-7, verbatim (the same day): "1. three is good, middle one is the main one. 2. yeah 3. find the most loved, most search and most famous 100 dishes/snacks/items fitting this description all over india, and put them. 4. I will add them acc to their names once you add their names, no ai label. 5. we have to do the thing that we were doing with the strike through products, we have to apply that to every single bundle/kit. 6. nothing start unticked, we will add products that we dont have from the reciepe but blinkit does. 7. yes"

What it means for the build (`docs/plan-recipes.md` §2 holds every rule):
- **Windows:** Clothing · Cook at home (the main one: wider, taller, a filled button) · Snacks. Until a recipe is live Home keeps today's three windows (ship dark).
- **A kit is a shortcut, not a product:** its price is the sum of its ticked pieces' store prices; the pieces go in the bag as ordinary lines. No kit SKU, no change to Shipping, coupons or checkout (D-140 rule 0.2, D-038).
- **Every kit struck through** (answer 5): beside every kit price, `wasCents(kit, 'food')` through `Money` (D-190, D-198). Display only.
- **IWC lines and local lines:** dry pantry pieces IWC sells, all ticked (answer 6); fresh, dairy, oil, meat and liquids listed under "From your local store" with no price (D-135). A pantry item IWC doesn't list goes on a Blinkit sourcing list (`tools/sourcing-runner/targets/recipe-pantry.csv`).
- **The 100 dishes** (answer 3): `catalogue/recipes-100.csv`. Every recipe's words are Claude's draft (`content_status = 'draft'`) until approved in Admin → Recipes; a recipe can't go live without approved words and a photo. **Photos are the founder's**, matched to recipes by the slug as file name, with no AI label (answer 4).
- **The window's words** are approved as drafted (answer 7): "Cook at home", "<dish> kit", "Get the recipe", "Recipe's on us."
- **Cost:** two small tables (a few hundred KB at 100 recipes); one page per recipe and `/recipes` in the page cache, refreshed only when a recipe or a piece in its kit changes (D-145).
*Interpretation (proposed, confirm when convenient):* "nothing start unticked" also means a customer can still untick a piece they already have (the kit card says "Untick what's already in your kitchen."); open points are Q-63 and Q-64.

**D-204 · 2026-11-23 · founder: Home's windows give way to a recipe row; every recipe published, the cheapest listing by default; 100 more; dry swaps for fresh herbs and spices** · Changes D-203 (its middle window, "no photo, no publish" and "every kit line needs a listing") and D-196's arch windows (the season's dusk stays)

Founder, verbatim: "let's remove the windows and put something else, just for recipes on home page. Publish all 99 recipes, I will put the photos until then put placeholders, in listings pick the cheapest one on our website by default and publish, I will change later if required, add 100 more recipes. Instead of fresh coriander we can suggest coriander powder and some for rest spices."

What it means for the build (migration `20261125090000_recipes_publish_all`):
- **Home:** the three arch windows under the hero leave; **Cook at home** takes their place: a row of up to 12 recipe cards (the recipe marked On Home first, then the shelf's order), each with its kit price struck as D-203 answer 5 has it, and "All recipes". Hidden while no recipe is live.
- **Publish all** (Admin → Recipes): every draft recipe, in batches (D-146): each IWC line without an in-stock listing takes the **cheapest live, in-stock option on the store whose name holds every match word**, the words are approved (the founder's word here is the approval, D-012) and the recipe goes live. The founder changes any pick later in the recipe's editor.
- **The publish rule is now:** approved words and at least one main piece with a live listing. **No photo needed:** the kadai drawing stands in until the founder's photo comes (Add photos by name). A line nothing matches stays in the recipe and reads on the page as one to buy locally; a sold-out piece still shows as not available.
- **100 more recipes:** `catalogue/recipes-drafts-6..10.json`, listed in `catalogue/recipes-101-200.csv` (the slugs are the photo names). Claude's picks: states and dishes the first hundred left out. Re-uploading a file replaces a recipe that is still a draft with draft words; a live or approved one is left as it is.
- **Dry swaps:** a fresh herb or spice left to the local store (coriander, mint, ginger, garlic, ginger-garlic paste, green chillies, curry leaves, lemon, fresh coconut, pomegranate, greens) carries an IWC swap (coriander powder, dried mint leaves, dry ginger powder, garlic powder, red chilli powder, dried curry leaves, amchur, desiccated coconut, anardana powder, kasuri methi). In the kit it shows under "No fresh ones at hand?", **unticked**, outside the kit's price; it never blocks a publish and shows only when it can be bought.
- **Cost:** one column, two functions; Home's cache key moves to `store-home-v4` (one rebuild); about 200 recipe pages in the page cache as they are visited.
*Interpretation (proposed, confirm when convenient):* "99 recipes" read as every recipe in Admin → Recipes that is still a draft (the drafts file holds 100); a swap starts unticked because D-203 answer 6 ticks what the recipe needs, and a swap is for someone without the fresh one; the season's dusk window with the flight stays, as only "the windows" (the arches) were named.

**D-205 · 2026-11-24 · founder: Send home, a small gift to someone in India with every order** · its fixed rate, $100 cap and three-stop track AMENDED by D-206 · The plan is `docs/archive/plan-send-home.md` (§2 holds every rule). The number before it is taken by the open recipes branch (PR #19). · its customer-paid gift SUPERSEDED by D-208

Founder, verbatim (2026-11-24): "The idea is that more than 90% of indians in us have their parents, siblings or loved ones living in India. Now whenever someone places an order, let's say $84 so we can make that order of $89, then we show that send $4 to your loved ones(to someone doing it for the first time, to [name] for someone who's done it before), now $4 is nothing to them but Rs 368 are a lot to someone in India, It should be shown and designed in a sleek way of advertisement. Now design it and make a plan. don't stress to much on the legal side as it is handled by the iwc lawyer, just design creatively."
His changes to the first mockups, verbatim (the same day): "the card is just too big everything else is perfect just make the texts in the card smaller and by default keep the send button on home total should be 89, but give a proper button for the user to remove this. rest is good. also we shouldn't be using wine color it is showing danger. make designs like how they're done on the home page's get 10% off bohni style"
Then, verbatim (the same day; where it differs from the message above, this one holds): "green looks trash, keep the old designs, instead of just round up to $89, write 4$ and in designed subtext write,"round up to $89" so it keeps consistency and doesn't confuse anyone. In the space of "who's it for and remove button", write Maa, Papa, Didi, Someone Else (all four work like what "who's it for" was doing and then put a little cross on the upper corner of the card to remove it.) and make design better no need to make the first bag one this big, rest all sizes , texts and designs are good."
And last, verbatim (the same day; where it differs from both messages above, this one holds): "the bag card is just too big everything else is perfect just make the texts in the card smaller and by default keep the send button on home total should be 89, but give a proper button for the user to remove this. rest is good. also we shouldn't be using wine color in the bag, it is showing danger, so let's only put the border in wine in bag only. instead of just round up to $89, write 4$ and in designed subtext write,"round up to $89" so it keeps consistency and doesn't confuse anyone. In the space of "who's it for and remove button", write Maa, Papa, Didi, Someone Else (all four work like what "who's it for" was doing and then put a little cross on the upper corner of the card to remove it.) remove 4$ from who's it for card, only show in rupees there. also remove the line "added to this payment, not part of the delivery.""

What it means for the build (`docs/archive/plan-send-home.md` §2, §4, §5):
- **Words:** a **loved one** (`loved_ones`) is a person in India the customer sends to; a **home gift** (`home_gifts`) is one order's gift to one loved one. Customer copy says "Send home"; never tip, donation, remittance or transfer.
- **Beside the goods, never inside them** (non-negotiable 5, D-140 rule 0.2): its own bill line after Sales tax, part of the one Stripe payment, never counted toward the free line, the bulk saving, a coupon's minimum, coins or tax; `quoteCheckout` adds it last. Invoice A shows it as "Sent home (not a purchase)"; invoices B and C, revenue and the price sheet leave it out.
- **On by default in the bag, a × to remove it:** the bag opens with the round-up gift added (the next whole dollar ending in 9, at least $3), so the bag total already includes it; × removes it for the rest of this bag; checkout's bill line has Remove. The amount chips are $<round-up> (with "round up to $89" written under it), $9, $19, Other. Maa, Papa, Didi and Someone else sit where "Who's it for?" was and open the sheet; the sheet shows rupees only. The bag card is light with only a wine border (wine is never a fill or text colour in the bag).
- **The rupees are promised at payment:** ₹ = $ × `send_home_inr_per_usd`, stored on the gift with the rate. **Empty rate = the feature is off everywhere** (D-047), so it ships dark. US market only (D-197); never on the $1 payment page (D-188).
- **Paid out by hand from a phone first** (D-007): `/admin/send-home` with Pay in my UPI app (a `upi://pay` link), Mark sent with the UPI reference, Couldn't send (refunds the gift alone). A first paid order's gift waits `send_home_hold_hours`; an open dispute holds every gift of that customer. An order cancelled before its gift is sent cancels and refunds the gift; a sent gift stays sent.
- **Cost:** two small tables and one small read when a bag with the feature on is looked at; no page-cache writes (the bag, checkout and account are dynamic).
*Interpretation (proposed, confirm with Q-65):* "$84 → $89" is a gift of $5, and the founder's "$4 → ₹368" is ₹92 a dollar (the beta pricing rate, D-128), so the default is the round-up: $85.00 → $4, $84.00 → $5. The other chips ($9, $19), the caps ($100 a gift, no monthly cap) and every line of copy are Claude's drafts (`content_status` thinking, D-012) in one words file (apps/web/features/send-home/words.ts) until approved. Open: Q-65 (amounts, rate, caps), Q-66 (promises, refunds, the hold), Q-67 (who pays it out).

**D-206 · 2026-11-24 · founder (was Q-65, part of Q-66): Send home follows the day's exchange rate, is never more than the order, IWC keeps 3%; a bar instead of a promise; a UPI checker** · Changes D-205 (its fixed rate, the $100 cap, the three-stop track) · its customer-paid gift and 3% SUPERSEDED by D-208

Founder, verbatim: "Q-65. Implement something which checks exchange rate daily. the sender can't send a gift of more value than the order value. IWC will keep 3% of every gift for the efforts of sending to their loved ones, write that it in terms of service and not anywhere on frontend.
Q-66. just show a bar which is filled when approved from admin side, also put a upi id checker if it is even valid or not. for now the admin manually pays by looking at the upi id."

What it means for the build:
- **The rate is checked every day** (pg_cron `iwc-send-home-rate`, 03:15 UTC, through `/api/internal/send-home-rate`): the day's US dollar to Indian rupee rate is written to `pricing_settings.send_home_inr_per_usd` with the time (`send_home_rate_at`). Admin → Send home shows it and can check it now. A gift keeps the rate of the moment it was paid.
- **IWC keeps 3%** (`send_home_keep_pct`, 3): the rupees a gift promises are its dollars × the day's rate × 0.97, to the rupee, and that is the figure customers see and the desk pays. The 3% is written in the Terms only, never on the card, the sheet, checkout, the order page or an email.
- **Never more than the order:** a gift is at most the order's own total before the gift (the bag's total in the bag, checkout's total with tax at checkout); chips above it are not offered, Other stops at it, and checkout and `create_order` refuse more. The $100 cap goes; a monthly cap stays possible in Settings (empty = none).
- **On and off:** Settings → Send home open (1 = on, empty or 0 = off), so the daily rate never turns it on by itself. It is also off while the rate is older than three days.
- **The customer sees a bar**, filled when the desk marks the gift sent; no time is promised anywhere.
- **A UPI checker:** as the UPI ID is typed, the sheet says whether it is a UPI ID or UPI number at all and whether its handle (`@okhdfcbank`, `@ybl`, `@paytm`…) is one UPI apps use; the desk sees the same check. The desk pays by hand from the UPI ID shown.
*Interpretation (proposed, confirm when convenient):* the rate source is the European Central Bank's daily reference rate through Frankfurter (`api.frankfurter.app`, free, no key), the mid-market rate; "order value" is the order's total before the gift; the UPI checker can tell a well-formed ID with a known handle, not whether the account exists (that needs a payouts provider, Q-67).

**D-207 · 2026-11-24 · founder: food comes in 7 – 12 delivery days, not 7** · Changes D-187's food days (7 – 7).

Founder, verbatim: "remove 7 days from everywhere on website and replace it with 7-12 days."

What it means for the build:
- Every page, the bag, the panel, checkout, the hero and the app say the days from Settings (non-negotiable 4), so the change is Settings' food days: 7 – 12 business days (migration `20261127090000_food_7_to_12_days`, only when they are still 7 – 7). New orders' food dates follow it; orders already placed keep theirs.
- Written as the store writes a window: "7 – 12 delivery days".
- The founder can still change the days in Admin → Settings → Delivery at any time; the docs that stated "7 delivery days" now say 7 – 12.

**D-208 · 2026-11-24 · founder: no money sent for customers; 5% of every bag saved, sent home by IWC or kept as Coins; coupons go; the flag always on Profile; IWC open in every country with ShipGlobal freight by country** · Supersedes D-205's and D-206's customer-paid gift (the desk, the sheet, the UPI checker and the daily rate stay), D-191's and D-192's coupons, D-193's 10% off; changes D-199 (the flag for every country) and D-197/D-198 (every country, not three); answers Q-61's courier and countries. The plan is `docs/archive/plan-world.md` (§2 holds every rule). · confirmed by D-210 (no % taken off the gift) · its card words and Keep-by-default changed by D-211

Founder, verbatim: "The functioning changed:

1. We don't want to become a money transferring company, so what we will do is remove the coupons and we will show at checkout you are saving $x on this bag, then he will have two options either send that money to his loved ones or save it for himself(goes in wallet) it will be 5% of the order value. This is very confusing for me to explain, so I don't know how you're going to present but you have to present in a very simple straight manner, all the existing designs stay like how they are.
2. I need the country icon visible at all times on profile and the user should be able to change it by going to profile.
3. we are using shipglobal for logistics, so we are turning on iwc for all countries, and all the costs will be constant except for shipping, change it according to the country, round off the shipping charge to the nearest next 500. so scrape all the per kg charges from all countries from shipglobal."

His answers the same day, each picked from Claude's choices: the rates read from his own ShipGlobal account; "Only the price's freight" (the ₹2 a gram inside every price follows the country, the bag's Shipping stays $18.62 a billed kg); "IWC pays it by UPI"; "Turned into Coins"; "Keep US at ₹2,000"; "Cheapest" (ShipGlobal service per country); 5% of "The goods"; neither picked "Goes to Coins".

What it means for the build:
- **Save 5%:** every bag earns 5% of its goods (after the bulk saving, before shipping, charges, Coins and tax; Settings `save_pct`), paid by IWC: the customer pays exactly what they would without it. One outcome per order: IWC sends it in rupees at the day's rate (no 3% kept) to a loved one's UPI through the Send home desk, or it goes into Coins (1 coin = 1 cent). Keep is the default; a returning sender starts on their last loved one. Cancelled before delivery = taken back.
- **The customer never pays for a gift:** the amount chips, ×, Remove and the bill's Sent home line go. The bag's Send home card keeps its look and says "You're saving $4.25 on this bag." with Maa · Papa · Didi · Someone else · Keep it (words: plan §2 rule 6).
- **Coupons go** from the bag, checkout, the admin and the first-order 10% (the tables stay for past orders); struck prices, the bulk saving and Coins stay.
- **The flag on the Profile icon for every visitor, the US included**, and a Country row on Profile to change it.
- **Every country ShipGlobal serves is open**, minus uninhabited places and sanctioned countries (D-209). Only the freight in the price changes: the country's cheapest ShipGlobal 1 kg quote rounded up to the next ₹500 replaces ₹2,000 a kg in D-128's formula; the US stays at ₹2,000. The bag's Shipping, the free and bulk lines, retailer charges, Coins and the 5% are the same everywhere. Prices abroad are worked out from the stored US price and the listing's priced weight, never stored per country. Delivery days per country in Settings (Q-70). Customers never see ShipGlobal or the rate.
*Interpretation (proposed, confirm when Phase 1 starts):* "order value" read as the goods (his answer); "per kg charge" read as the cheapest service's 1 kg quote with its fixed fee; "the nearest next 500" as rupees a kg, rounded up; heavy-item shipping follows the country rate (it is freight); countries other than Canada, Australia and New Zealand see US dollars written US$; Home's bohni band keeps its design with the 5% words (Q-68).

**D-209 · 2026-11-24 · founder (was Q-68, Q-69, Q-70, Q-72): the coupon ads become a Maa–Behen ad; the closed countries as proposed; the US's delivery days in every country; duties paid everywhere** · Answers D-208's questions; changes D-208's per-country days and its duties line · its band and dusk words changed by D-212 (the navbar's ads keep them) · the navbar's ads' words changed by D-217

Founder, verbatim: "1. change the coupon advertisement to maa bhen advertisement,
2. yes what u assumed
3. put 7-12 days globally
4. no duties"

Then, on Claude's two follow-up choices: "Same as US everywhere" (days) and ""Duties paid" everywhere" (duties).

What it means for the build:
- **The coupon ads (Q-68):** Home's bohni band and the first-order ads under the navbar (D-193) keep their designs and become an ad for the 5%: send it to Maa or Behen. Words are Claude's drafts in `first-order.ts` and `first-order-art.tsx` (D-012), for example kicker "Your 5%", headline "Every bag saves 5%. Send it to Maa or Behen.", button "Start your bag".
- **Closed countries (Q-69), as proposed:** Cuba, Iran, North Korea, Syria, Russia and Belarus, the uninhabited places in plan-world §2 rule 11, and Pakistan (no ShipGlobal service). Food is open wherever ShipGlobal takes it.
- **Delivery days (Q-70):** every country shows the US's days from Settings: food 7 – 12, clothing and home & gifts 12 – 16 business days (D-187, D-207, non-negotiable 4). No days per country.
- **Duties (Q-72):** "Duties paid. Nothing to pay at your door." (D-161) shows in every country. IWC pays any duty or import tax the courier bills; the customer never pays one at the door.
*Interpretation (proposed, confirm when Phase 4 starts):* "maa bhen" read as Maa and Behen (sister) in the ad's words, while the bag's chips stay Maa · Papa · Didi · Someone else · Keep it; duties abroad are paid from IWC's ShipGlobal wallet when ShipGlobal bills them (its cheapest services mostly say "Duties may apply", so this is a cost the prices do not include, worth watching in Insights).

**D-210 · 2026-11-24 · founder: no % is taken off the gift; the gift replaces the discount and comes out of what IWC makes on the order** · Confirms D-208's "IWC pays it" (nothing kept, D-206's 3% gone everywhere)

Founder, verbatim: "also we are not taking any % off the gift, you got confused, The gift is basically the replacement of discount, the gift is some cut from what we are making off of the customer"

What it means for the build:
- The 5% saving is IWC's own cut from its margin on the order, in place of the coupons' discount: the customer pays the same, and whatever goes home goes in full (rupees = dollars × the day's rate, to the rupee).
- No 3% anywhere: the Terms' Send home paragraph (D-206) is rewritten for the saving, Settings no longer shows "IWC keeps", and Admin → Send home's rate line no longer says what IWC keeps (`send_home_keep_pct` stays 0, D-208's migration).

**D-211 · 2026-11-25 · founder: the 5% card asks one question with two answers; it starts on Send it home; Keep it hides the names** · Changes D-208's card words and its "Keep is the default" (plan-world §2 rules 2 and 6, §4)

Founder, verbatim, on the live card ("YOUR 5% · You're saving $1.10 on this bag." with Maa · Papa · Didi · Someone else · Keep it): "This is not very good design, this is not ergonomic user friendly easy to understand. this is confusing. Please make it ergonomic, design it again properly."

Then, on Claude's two redesigned screens (the design canvas, screens 8 and 9): "I very much like the 9th slide, do one thing remove the 8th slide and by default keep the 9th slide, when the user clicks on keep it, hide the maa papa didi buttons." And: "you do it yourself and then open a PR"

What it means for the build (`apps/web/features/send-home/bag-card.tsx`, `bill-line.tsx`, `words.ts`):
- **What it is, said first:** a "5%" badge, **"You get $1.10 back"** and "5% of your items, paid by IWC. Your total stays the same." The live headline "You're saving $1.10 on this bag." read as a discount the bill never showed, beside the bill's own "You're saving" box.
- **One question, two answers:** "Where should it go?" with two radio rows, each with its amount: **Keep it** ("110 Coins, off your next order", $1.10) and **Send it home** ("IWC sends it to family in India, by UPI", ₹102). Picking a person makes the row **"Send it to Maa"** ("IWC sends it to Maa's UPI after you pay", or "To her UPI after you pay · last time ₹460, Nov 2").
- **Starts on Send it home** (screen 9 by default): a returning sender on their last loved one; a first-timer with nobody picked yet. Supersedes D-208's "Keep is the default".
- **The names show only while Send it home is picked:** Maa · Papa · Didi · Someone else (or the saved loved ones) under "To", inside the Send row; **Keep it hides them**, Send it home brings them back.
- **The bill repeats the choice** under the total, outside the sum: "After you pay, your 5% back · $1.10 to your Coins" / "₹102 to Maa" / "pick who gets ₹102". Still nothing joins the sum (D-208).
*Interpretation (proposed, confirm when convenient):* a first-timer on Send it home with nobody picked who taps Checkout gets the "Who's it for?" sheet first (its last line "Keep it instead"), so no one pays believing the 5% goes home when it would go to Coins; reaching checkout another way (the bag panel) keeps it as Coins, which checkout's line says. The app's card follows in its own change.

**D-212 · 2026-11-26 · founder: Home's band says "Aapka Order, Gharwalo ka profit", no number or %; no product rows under it** · Changes D-209's words on Home's band and the season's dusk flip, and D-187's Home order (its four rows go)

Founder, verbatim: "1. remove all the horizontal rows selling under the ad(I suppose they are kirana counter, just listed and home decor). 2. In the ad it should be "Aapka Order, Gharwalo ka profit" instead of every bag saves you 5%. I don't need any number or % on it. also suggest me lines in the chat."

What it means for the build:
- **Home loses its product rows:** What everyone missed this week, The kirana counter, Just listed Clothing and Just listed Home & gifts (`app/(store)/page.tsx`). "All the horizontal rows" read as all four, What everyone missed this week included. `store_home()` still returns them: the app's Home and the empty bag's and search's Just listed read them.
- **The band (`features/home/first-order.ts`):** "Aapka Order, Gharwalo ka profit" as the headline; the kicker "Send it home" in place of "Your 5%"; the envelope's coin shows ₹ in place of 5%. The season's dusk turns over to "Aapka Order, Gharwalo ka profit." in place of "Every bag saves 5% for Maa or Behen."
*Interpretation (proposed, confirm when convenient):* the kicker and the ₹ coin are Claude's draft (D-012). The ads under the navbar (D-193's drawings, "SAVE 5% for Maa, Behen") are left as they are until the founder says they are "the ad" too.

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
