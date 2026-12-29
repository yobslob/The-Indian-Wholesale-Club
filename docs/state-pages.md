# A state's page

`/states/<slug>` is the same page for all 36 (D-253), in Home's order and with Home's parts. It answers one question, *what is there from here?*, and
then gets out of the way.

| Part | What it is | Left out when |
|---|---|---|
| **The band** | The name (and in the state's own script once checked), one line, one picture at the right, on the state's ground | |
| **The kinds** | Home's category tiles, with the state's own photos; a press opens the shelf below at that kind | fewer than 8 pieces of its own, or fewer than 3 kinds |
| **One row** | Up to ten pieces to start with | fewer than 8 pieces of its own |
| **Everything** | The See all list with the state fixed: Clothing, Food, Home & gifts, the filters, the tiles; then "From across India" | |

A state still to open has its band ("Coming soon", or its hour and the sign-up, D-240), the three ways to shop all of India, the open states and New arrivals.

## What makes one state its own
- **Its ground.** Five pale tints as on a school atlas's political map: no two neighbours alike (`state-tints.ts`, held by a test). It means "another state" and nothing more.
- **Its picture.** In this order: the story file's, the photo an admin gave the state, else up to three of its own pieces: one to wear, one for the home, one to eat (one on a phone).
- **Its line and its row.** Made by a person in a story file, or made from the shelf: one of each kind before a second of any. An admin's *Picked for you* pieces and
  what was ordered in the last 30 days come before that.

Nothing else. No greeting, no history, no album, no section about a craft: a shopper from there knows, and anyone else is here to buy.

## The story file (all of it optional)
`apps/web/features/regions/stories/<slug>.ts`, listed in `index.ts` there.

| Part | What it does |
|---|---|
| `line` | What is here, by the names people from there use: "Avakaya, putharekulu, Araku coffee and Venkatagiri cotton." Only what is on the shelf |
| `opening` | `as: 'object'`: one thing we sell from there, cut out, standing on the ground (`of` names the piece, so the picture opens it). `as: 'photo'`: a photograph that fills its side |
| `first` | What the shelf opens on. Without it: what the state has most of |
| `kinds` | The kinds to lead with; the rest follow, biggest first |
| `start` | The row: a `title` and up to ten `picks` by the last part of their address. One that sold out or left is skipped |

- **The picture:** prefer a cut-out of our own piece, seen from the front, on a clear ground, about 850 px, `.avif` and `.webp` in `public/images/states`, under 60 KB each. Anything openly licensed
  carries its credit in the file; the page prints it at its end. No generated food, packs or places.
- **The words:** name things. Not "a taste of home", not a landmark. They are drafts until the founder reads them (D-019).
- A piece listed under the wrong state is a mistake in the listing, not something to write around: `catalogue/state-doubts.csv`.
