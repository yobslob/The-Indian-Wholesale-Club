/**
 * What a shopper chooses on a recipe's page (D-254): any number of products for an ingredient, none, and how many of each.
 * One rule holds it together: **a product in the bag is as many as the bag holds; any other is as many as are chosen here.**
 * So the page and the bag never disagree, and Add only ever brings what is not there yet. Pure; quantities by variant id, so a
 * product that stands under two ingredients is one choice, counted once.
 */

export type Picks = Readonly<Record<string, number>>;

export interface PickGroup {
  /** Its products, IWC's pick first. */
  options: readonly { variant_id: string }[];
  /** Tools and stand-ins for fresh things start with nothing chosen. */
  suggest: boolean;
}

/** What is chosen when the page opens: the pick of each ingredient, except where the bag already has something for it. */
export function startPicks(groups: readonly PickGroup[], bag: Picks): Record<string, number> {
  const out: Record<string, number> = {};
  for (const g of groups) {
    const first = g.options[0]?.variant_id;
    if (g.suggest && first && !g.options.some((o) => (bag[o.variant_id] ?? 0) > 0)) out[first] = 1;
  }
  return out;
}

export const chosenOf = (id: string, picks: Picks, bag: Picks): number => bag[id] || picks[id] || 0;

export interface PicksTotal {
  /** Products chosen, those in the bag too. */
  products: number;
  /** Their prices, each times its quantity. */
  cents: number;
  /** Of those products, how many are in the bag already. */
  inBag: number;
  /** What Add brings: chosen, not in the bag. */
  toAdd: { id: string; quantity: number }[];
}

/** The page's total: every product on it once, at `priceOf` (null: no price yet, left out). */
export function picksTotal(ids: Iterable<string>, picks: Picks, bag: Picks, priceOf: (id: string) => number | null): PicksTotal {
  const total: PicksTotal = { products: 0, cents: 0, inBag: 0, toAdd: [] };
  for (const id of new Set(ids)) {
    const quantity = chosenOf(id, picks, bag);
    if (quantity <= 0) continue;
    total.products += 1;
    total.cents += (priceOf(id) ?? 0) * quantity;
    if (bag[id]) total.inBag += 1;
    else total.toAdd.push({ id, quantity });
  }
  return total;
}

const SIZE = /\s*\b\d+(\.\d+)?\s?(g|gm|gms|grams?|kg|ml|l)\b\.?/gi;
/** Words that name no maker: "Whole", "Organic" alone say less than the whole name. */
const PLAIN = new Set(['a', 'an', 'the', 'of', 'dry', 'dried', 'whole', 'organic', 'pure', 'raw', 'red', 'green', 'black', 'white', 'natural', 'premium', 'fresh', 'super', 'special', 'yellow', 'hot', 'large', 'small']);
const bare = (w: string): string => w.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/(.{3})(?:es|s)$/, '$1');

/**
 * A listing's name under its ingredient's heading: whose it is and what sets it apart, without the ingredient said again.
 * "Daawat Biryani Pure Basmati Rice (Extra Long Grain)" under Basmati rice is "Daawat Biryani Pure". A name with nothing
 * before the ingredient keeps its first part.
 */
export function shortName(name: string, heading = ''): string {
  const first = name.replace(/[™®©]/g, '').split(/\s*[(\[|,/]|\s[-–—]\s/)[0]!.replace(SIZE, '').replace(/\s+/g, ' ').trim();
  const whole = first.length > 2 ? first : name;
  const said = new Set(heading.split(/[\s-]+/).map(bare).filter(Boolean));
  const words = whole.split(/\s+/);
  const at = words.findIndex((w) => w.split('-').some((x) => said.has(bare(x))));
  const before = words.slice(0, Math.max(at, 0));
  return before.some((w) => bare(w).length > 1 && !PLAIN.has(w.toLowerCase())) ? before.join(' ') : whole;
}
