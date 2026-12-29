import { RECIPE_TOOLS, shortName, toolListings, toolsFor } from '@repo/shared/domain';

import type { PickOption, Shelf } from './use-picks';
import type { RecipeChoice, RecipeIwcLine, RecipeLine, RecipePage, RecipeTool } from '@repo/db/store';

/** A line's listings: its own piece (IWC's pick) when in stock, then the others that suit it. */
const listings = (l: RecipeIwcLine): RecipeChoice[] => [
  ...(l.available && l.variant_id && l.product_id && l.product_name && l.product_slug && l.price_cents !== null
    ? [{ ...l, variant_id: l.variant_id, product_id: l.product_id, product_name: l.product_name, product_slug: l.product_slug, price_cents: l.price_cents }]
    : []),
  ...l.choices,
];
/** Only what a tile and the bag's line need, so the page carries no line twice. */
const option = (c: RecipeChoice, is: string, short: string): PickOption => ({
  variant_id: c.variant_id,
  product_id: c.product_id,
  product_name: c.product_name,
  product_slug: c.product_slug,
  region_slug: c.region_slug,
  region_name: c.region_name,
  variant_label: c.variant_label,
  net_qty: c.net_qty,
  price_cents: c.price_cents,
  image_path: c.image_path,
  product_type: c.product_type,
  is,
  short,
});
/** A tool by its plain name; the listing's own stands under it. */
const TOOL: Record<(typeof RECIPE_TOOLS)[number], string> = {
  pot: 'Cooking pot',
  'pressure-cooker': 'Pressure cooker',
  kadai: 'Kadai',
  tawa: 'Tawa',
  'frying-pan': 'Frying pan',
  'rolling-pin': 'Rolling pin',
  'mixing-bowl': 'Mixing bowl',
  ladle: 'Wooden spoon',
  board: 'Chopping board',
};
const isIwc = (l: RecipeLine): l is RecipeIwcLine => l.source === 'iwc';

/**
 * A shelf for each ingredient the store sells, and one for the dried things that can stand in for its fresh ones (D-204): two of
 * each, named by what they are, nothing chosen.
 */
export function ingredientShelves(lines: readonly RecipeLine[]): Shelf[] {
  const own = lines.filter(isIwc);
  const main = own
    .filter((l) => !l.instead_of)
    .map((l, i): Shelf => ({ key: `i${i}`, title: l.label, amount: l.amount || undefined, suggest: true, options: listings(l).map((c) => option(c, l.label, shortName(c.product_name, l.label))) }))
    .filter((s) => s.options.length > 0);
  const dried = own.filter((l) => l.instead_of).flatMap((l) => listings(l).slice(0, 2).map((c) => option(c, l.label, shortName(c.product_name, l.label))));
  return dried.length > 0 ? [...main, { key: 'dried', title: 'If you can’t get it fresh', suggest: false, named: true, options: dried }] : main;
}

/** The tools this recipe's steps ask for, that the store has. */
export function toolShelf(recipe: RecipePage, tools: readonly RecipeTool[]): Shelf | null {
  const options = toolListings(toolsFor(recipe.name, recipe.steps), tools).map((t) => option(t, TOOL[t.tool as keyof typeof TOOL], shortName(t.product_name)));
  return options.length > 0 ? { key: 'tools', title: 'Tools', suggest: false, named: true, options } : null;
}

/** What is left to the shop near you, as a sentence's list: the local lines, and any the store is out of. */
export function freshThings(lines: readonly RecipeLine[]): string {
  const names = lines.filter((l) => l.source === 'local' || (!l.instead_of && listings(l).length === 0)).map((l) => l.label.toLowerCase());
  return new Intl.ListFormat('en-US', { type: 'conjunction' }).format([...new Set(names)]);
}
