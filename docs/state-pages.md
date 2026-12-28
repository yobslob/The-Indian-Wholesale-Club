# Writing a state's page

`/states/<slug>` draws the same page for every state. What makes one its own is a file in `apps/web/features/regions/stories/`, named after the
state and listed in `index.ts` there. No file: the state still has a complete page, made of its name and what it sells.

## Before writing
1. Look at what the state really has: its own shelf, not the pieces from all of India. Write from that.
2. Pick **one** thing a person from there would know without being told: how a plate looks halfway through lunch, the back of a phulkari.
   Not a landmark, not a map, not "a taste of home".
3. Find the photograph. Ours, licensed, or openly licensed for shops and for changes (CC BY, CC BY-SA, CC0). Its credit goes in the file and shows
   on the page. No generated food, packs or places.

## The file
| Part | What it does | Leave it out when |
|---|---|---|
| `line` | One line under the name | nothing true and short comes to mind |
| `opening` | The photograph. `wide` and `tall` are two compositions, not one squeezed. `as: 'plate'` for a cut-out standing on the page, `'photo'` for a whole picture | there is no photograph: the state's own letters take its place |
| `first` | What the shelf opens on: food, clothing or home | Clothing is right |
| `kinds` | The state's own kinds, in the order to lead with | the biggest first is right |
| `sections` | `compare` two versions of one thing · `detail` the one closer look · `row` up to four pieces | the state is small: fewer sections is a better page |

- **Order them for this state.** Andhra Pradesh is a lunch, then the front room, then a saree. Another state is something else.
- Use `detail` once on a page.
- Name products by the last part of their address. One that has sold out or left is skipped; a comparison missing a side, or a row with fewer than two, goes
  with it. So look at the page again when the shelf changes.
- A piece listed under the wrong state is a mistake in the listing, not something to write around: `catalogue/state-doubts.csv`.
- Say what a product is. Say a method or an origin only when the listing or a source shows it.

## Pictures
`public/images/states/<name>.avif` and `.webp`: `wide` about 1,700 px, `tall` about 1,000 px, together under 200 KB. Keep the subject clear of the left
40 % on a wide screen, where the name stands.

## Still to open
A state that is coming has its opening, "Coming soon." or its hour, the sign-up when Admin has closed it (D-240), three ways on and the states open now. Put no
products in its file until they are on the shelf.

## Shot list, Andhra Pradesh
The opening is an openly licensed photo of mango pickle and rice on a steel plate, not of our own jars. To replace it: the same steel plate, window light
from the left, seen from above; rice half mixed by hand, one piece of avakaya from a jar we sell, a smear of oil; no cutlery, no cloth, no
flowers. One frame with the whole left rim and 40 % of floor beside it, one near square for phones. Second: the doll and her neighbours on a real showcase
shelf, behind glass. Third: the border of a Venkatagiri saree, close enough to count threads.
