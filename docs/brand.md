# Brand and component guide: the house look

The website's look since the design revision of 27 December 2026 (branch `feat/approved-design`, not live; D-248, refined by D-247). It is IWC's own
first look, edited: the warm paper, the trolley, the picture rail and the large photographs stay; the unrelated fonts, the season's
dress, the repeated pills and the struck prices went. It replaces `storefront.md` §Design system for the website; the app still
ships `packages/tokens`. Words marked *draft* wait for the founder (D-019).

## The idea
A store someone has put together with care. **The photograph is the largest thing, the controls are quiet around it, and the paper
between things is left empty.** Cover the logo: a shelf of ordinary goods should still look like this shop.

Before adding anything, ask whether the original page had it and whether a shopper's task needs it. If neither, leave the space.

## §Colour
Roles in `apps/web/theme.ts`; `tests/theme.test.ts` holds every text pair to WCAG AA and field outlines to 3 : 1.

| Role | Value | Use |
|---|---|---|
| `canvas` | #F4EFE6 | The page, the header |
| `surface` | #EBE4D8 | A quiet panel: the buying panel, a state that is coming |
| `paper` | #FBF8F3 | Controls, fields, the bag's cards |
| `ink` | #1E1B16 | Text; the one chosen thing in a row of choices |
| `ink-muted` | #645C51 | Second-rank text |
| `line`, `edge` | #D9D0C1, #8B8172 | A divider; the outline of something one presses or types in |
| `brand` | #7A2E23 | Wine, in four places only: the main button, a link that leads on, where you are in the rail, what is in the bag |
| `brand-deep` | #57141B | The logo; a state's opening |
| `positive`, `caution`, `danger` | green, brown, red | Saved money, low stock, errors; always with words |
| `positive-soft` | #D5EFD8 | Behind a saving or a coupon that counts, nothing else |

## §Type
Two voices, plus the logo's own Georgia.

| Voice | Where |
|---|---|
| **Cormorant Garamond** 500 | A page's name, a Home section, a state's name, the two doors over a list, Home's line. Never under 23 px, never for a price, a product or a button. Drawn 12 % larger (`app/fonts.ts`) because its small letters are low |
| **Karla** 400 – 700 | Everything one reads to shop or presses |

**One exception:** the States directory, on `/states` and on Home, keeps its first faces, Cinzel on the stamps and Syne over them (D-247).
No slanted letters and no spaced capitals on Home (D-251). Names in Indian scripts are Anek 500
(`features/regions/script-fonts.ts`), one small file per script.

## §Logo
The trolley (D-226) in deep wine and the name beside it on one light line; cream on the footer. Never boxed. On phones the name
stands alone in the middle of the bar (D-250). Icon files: `app/icon.svg`, `apple-icon.png`, `favicon.ico`.

## §The tile
`features/catalog/product-card.tsx`. Read in this order: photo, name, price.

| Part | Rule |
|---|---|
| Photo | 3 : 4, corners 20 px (16 on phones). Clothing and home fill the frame |
| Food | Cut out on one colour (`--tile`, #F6E5D6, a pale edge), in the same area of every tile: 9% of the width free left, right and under it, 18% above. The margins and the shadow are in the picture (`tools/photo-worker/iwc_worker/cutout.py`), never in CSS. Tiles only: the product's page shows its photos (D-259) |
| Heart | Top right |
| Pack | Lower left, one spelling per size (`pack.ts`); left out when the name states another amount |
| Plus | Lower right |
| Name | Under the photo, no box; two lines, three on a phone, so size and flavour stay readable |
| Price | 18 px bold ink, at the foot of the words: a row's prices stand on one line |
| Per 100 g | Food only, and only when the pack states its amount plainly and the name agrees. US prices only. On a phone it has its own line |

Delivery days are said once over a list. **An old price** stands beside a price only when this very option was really sold at it: smaller,
muted, one thin line, read out as "Was" (`sale-price.tsx`, `previous-price.ts`). None is on record today, so none shows. A coupon belongs to the
bill and never changes a tile or a line.

## §The plus
`features/catalog/quick-add.tsx`; `e2e/house-look.spec.ts` holds it.
- **One thing to buy:** a round +, 44 px to press, drawn lighter inside. One press adds one. It opens in place into the first
  store's beige − n +; the plus stays under the finger. On a narrow tile the same control is narrower; the pack size steps up out of its way.
- **A choice to make:** the same round +, named "Choose size for …" to a screen reader. Nothing is chosen for the shopper. A ribbon on the photo asks, or a
  sheet when the tile is narrow or the options are many.
- **Several options, some in the bag:** the corner names them ("M × 1", "3 in bag"); a press opens the sheet, where every option has its
  own − n +.
- **Never** a wide Add bar under a tile. A full button belongs to a product's own page.
- The keyboard keeps its place: + moves to the new +, the last − moves back to +, Escape returns to the button that opened a choice.

## §Lists
`features/catalog/browse-view.tsx`.
- **Wide:** the picture rail (92 px), the filters (216 px), three large tiles, four from 1536 px. The days and the sort stand over the tiles.
- **Phone:** the rail (74 px) beside two tiles. One row holds Filter (with how many are on) and the sort, and stays while the
  list scrolls. Everything else is in the drawer.
- **Very narrow, or large text (under 22 em):** the rail folds into a chooser labelled Kind.
- Packs are folded behind "Pack size"; open while one is chosen.
- Women and Men, Cookware and Spiritual are two low doors over their lists. Spiritual's rail is its traditions.
- **How many pieces there are is shown nowhere.** What the shopper has chosen, a pack's contents and the bag's quantities are.
- On a phone 18 px under the switch, 14 to the controls, 18 to the tiles.
- **Finishing touches** is a dark velvet band across the list, a stitch along its top: the one dark thing on a page of clothes.
- **A category's guide** stands after the first 24 tiles and never moves; the link beside the name opens it (`docs/category-guides.md`).

## §The bag
Once something is in it, a slim black pill (56 px, D-251) floats over the page's foot: the newest photo, the count, what is left to free delivery and the
flight path from India to a little house. One straight line fills towards the house; the dot at its edge swells once as the bag grows. Nothing in it loops. The bag's
own page has the lines on paper cards by shipment, then the goal, the coupons and the whole bill. **Green is a saving:** once the server says yes to a coupon its check
draws, its line comes in and the green settles, half a second, once, never on a refresh (`coupon-fresh.ts`). Remove offers Undo.

## §Search
The field, what was found, one row of the store's parts, Filter and Sort folded behind their buttons, then four large tiles across.

## §Home
`app/(store)/page.tsx`: the founder's drawing of 2026-12-29 (D-250, `home-hero.tsx`): the header on one picture (D-252), a house and
the shopper's country, one question, one button and, under a hairline, where delivery turns free (D-251), four ways in with their names on the photographs, Under $5 three across a phone, each pack cut out on a pale card. Its
wine (#600c16) and warm ground (#f3dcc6) are Home's only (`globals.css`, `[data-home]`; `--u` is one pixel of the drawing). Then the store by category (the founder's photos cut from their grey, standing on
`surface`: sixteen at most on a wide screen); Cook at home; Traditional Wear, the first store's photo
mosaic standing still; New arrivals; Pick your home; then the footer's sign-off (D-251). Under $5's figures are lining. Small circles under Shop by category follow its row where it slides. A season may
change the photo and the question. It never hangs lights or tags on the page.

## §States
**The directory** (`/states`, and Pick your home on Home) is the first store's, exactly: map, stamps, names. Do not restyle it.

**A state's own page** (`features/regions/state-page.tsx`, D-253) is a small Home: its name and one picture on its own pale ground, its kinds as tiles, one row to start with, then
everything. Personality is the ground, the picture, one line and what the row holds, nothing more: `docs/state-pages.md`. National pieces stand under "From across India", never among the state's own. **The names in local scripts are unchecked drafts:** they
show on local and preview builds only until `NAMES_CHECKED` in `state-card.tsx` is true.

## §Shape and icons
**The quiet button** (`.soft-button`, D-251) opens more: See all, Show more, the footer's Change. 34 px, a 10 % tint of its own colour, no underline, no arrow. An
underline is for a link inside a sentence.

**The page's end** (`site-footer.tsx`, D-251, D-258): the sign-off in cream across the page with the logo on its far edge (two lines on a phone); a hairline; the name, what the store sells and
the four profiles on the left; Shop, Help and About on the right, on a phone below in two columns. The profiles' marks are one colour, 22 px, in `public/images/social.svg`, with their names from 768 px.

**Kinds of recipe** (`.recipe-kinds`, D-252) are tabs: words on a hairline, the one shown in wine with the line drawn thicker under it. The same on Home and over the
recipe shelf. They slide sideways only.

**A shelf to choose from** (`features/recipes/pick-shelf.tsx`, D-254): square photographs, close together, each ingredient's name over its own. A press takes or leaves a product: a wine line
round it, a tick, and − n + on it. It is not the round +, because nothing goes in the bag until Add. Space parts the shelves; no boxes, no rules.

**A recipe** (D-254): the photograph and the name open it as a state's page is opened; times stand in wine in the margin of the steps; Cook mode sets a step at 27 – 40 px.

**The phone menu** (D-252): Profile on wine; the country and its money in one row that opens the list in place; the four ways to shop, large; a line; the
quiet links. No search in it: the header has one. The bag's pill steps away while it is open.

Round for what one presses, 14 – 20 px corners for photographs and panels. One soft shadow, for what floats (a menu, the bag's pill). Line
icons, 1.5 px, round ends.

## Voice
A person from home who knows the thing. Short, exact, sometimes funny. Name buttons by what they do. No promise Settings does not hold.

## Motion
Only to show what changed, under 0.3 s where possible; nothing moves by itself. Off with reduced motion.

## New pictures
Products: 3 : 4, the whole pack or garment inside the frame, a little ground on every side. Home's room: a wall with 40 % of the
width free on the left, one person or a table of goods on the right, warm daylight, nothing seasonal; a second crop near square for phones.
