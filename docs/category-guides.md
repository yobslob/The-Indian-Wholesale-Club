# Writing a Food category's guide

A guide is a few hundred words on one Food category or sub-category, standing after the first 24 products. The link beside the page's name ("About
mango pickles") opens it. Two exist: Pickles & Chutneys and Mango Pickles. A category without one shows nothing.

## Add one
1. Copy `apps/web/features/catalog/guides/mango-pickles.ts` and name it after the category's slug (`?category=` or `?sub=` in its address).
2. Fill it in. `about` is the link, `title` the heading, `intro` two or three sentences that are always in view, `blocks` the rest, `related` a few links.
3. Add its line to `guides/index.ts`.
4. Open the page on a phone, press the link, read it through.

| To write | Use |
|---|---|
| a heading | `h('How it is cut')` |
| a paragraph | `p('Text ', { strong: 'bold' }, ' and ', to('a link', '/food?category=sweets'), '.')` |
| a list | `ul(b('Avakaya', 'what it is'), ['a plain line'])` |
| questions that open | `qa(['Question?', 'Answer.'], ['Another?', 'Answer.'])` |

There is no HTML to write, so nothing pasted in can break or harm the page.

## What belongs in it
- What helps someone choose, use or keep the thing. If a sentence would fit any category, take it out.
- True and checkable. For allergies, always send the reader to the pack.
- Never a price, a day, a fee, a shop or a brand. Never "we stock it".
- A sub-category says something its category's guide does not. If there is nothing to say, leave it without one.

## How it behaves (and what must stay so)
It is in the page from the server, folded, and reads without JavaScript. Products that load later go under it: it never moves, closes or takes the
focus (`e2e/storefront-refinements.spec.ts`). A sub-category with a guide is its own page to a search engine; one without points to its category.
