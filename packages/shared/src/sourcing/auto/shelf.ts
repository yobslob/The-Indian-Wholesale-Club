import { notOfType, checkCategory } from '../category-check';
import { liquidReason } from '../liquid';

import { parseCsv } from './targets';

import type { ProductType } from '../../domain/product-types';

/**
 * D-240: a city's shelf sorted for a state (the founder's marks). `own`: the state's own food, listed with its state;
 * `everyday`: the rest that can be sent, listed with no state, so nothing claims an origin it lacks (D-004), on that state's
 * page only; `everywhere`: the same, in the whole store (D-241: "some of them", so only the founder gives this mark); `skip`: what
 * cannot be sent or is not IWC's to sell. Every mark says why, and the founder's own column wins over it. Pure, no I/O.
 */

export const SHELF_MARKS = ['own', 'everyday', 'everywhere', 'skip'] as const;
export type ShelfMark = (typeof SHELF_MARKS)[number];

export interface ShelfItem {
  name: string;
  brand: string | null;
  pack: string | null;
  grams: number | null;
  liquid: boolean;
  aisle: string;
  shelf: string;
}

export interface ShelfSort {
  mark: ShelfMark;
  why: string;
  type: ProductType | null;
  category: string | null;
}

/** Foods that are a state's own by their name. Another state: its own line here, checked by the founder. */
const STATE_FOODS: Record<string, RegExp> = {
  gujarat:
    /\b(khakh?ras?|theplas?|fafda|dhoklas?|khaman|khandvi|handvo|g(?:ath|anth)iyas?|chevdo|mohanthal|sukhdi|adadiya|chikkis?|dabeli|undhiyu|muthiyas?|ghughras?|kathiyawadi|kathiawadi|bhavnagari|surti(?! (?:\w+ )?kolam)|kutchi)\b/i,
};
export const statesWithFoods = Object.keys(STATE_FOODS);

/** An aisle or shelf's words → what it can be here. The first that fits; none: not IWC's to sell. */
const SHELF_CATEGORY: readonly (readonly [RegExp, ProductType, string])[] = [
  [/papad|fryum/i, 'food', 'papad-and-wadi'],
  [/chutney|pickle/i, 'food', 'pickles-and-chutneys'],
  [/whole spice/i, 'food', 'whole-spices'],
  [/gravy mix|non veg spices|herbs|cooking sauces/i, 'food', 'masala-blends'],
  [/powdered spice|^salt|salt, sugar/i, 'food', 'ground-spices'],
  [/indian sweets|chocolate|candies|energy bars/i, 'food', 'sweets'],
  [/^tea$|green tea|coffee|bags & premixes|herbal infusion|hot chocolate|milk drinks/i, 'food', 'tea-and-drinks'],
  [/cookies|biscuit|digestive|sweet & salty|glucose|rusk|cakes & rolls|bakery/i, 'food', 'bakery-and-biscuits'],
  [/chips|namkeen|bhujia|nachos|healthy snacks|popcorn|dry fruits snacks|mouth freshener/i, 'food', 'snacks-and-namkeen'],
  [
    /atta|rice|\bdal\b|besan|rajma|millet|poha|daliya|vermicelli|oats|muesli|corn flakes|dry fruit|dates|seeds|noodles|pasta|soup|ready to eat|dessert & cake mixes|baking ingredients|peanut butter|organic/i,
    'food',
    'rice-flours-and-staples',
  ],
  [/pooja/i, 'home', 'pooja-and-spiritual'],
  [/home decor|party & festive|rakhi/i, 'home', 'handicrafts-and-decor'],
  [/dining & serveware|cookware/i, 'home', 'thaali-and-serveware'],
];

/** The aisles whose shelves can hold something to sell; the rest are read only when asked (`--all-aisles`). */
const SELLING_AISLE =
  /atta|masala|bakery|dry fruit|kitchenware|chips|sweets|tea|instant food|sauces|paan|home & lifestyle|stores/i;
export const isSellingAisle = (aisle: string): boolean => SELLING_AISLE.test(aisle);

/** Fresh, chilled or frozen: 7 – 12 delivery days would not leave it food. */
const PERISHES =
  /\b(frozen|batter|fresh|vegetables|(?<!dry )fruits|dairy|milk(?! drinks)|curd|yogurt|paneer|tofu|eggs?|bread|pav|(?<!peanut )butter|cream(?! biscuits)|ice creams?|gourmet bakery|tubs|cones|sticks|cassata|flowers|plants?|bouquets|gardening)\b/i;
const NAME_PERISHES = /\b(frozen|fresh paneer|ice cream|kulfi|eggs?|batter|bread|bun|pav(?! bhaji)|milk(?! (?:cake|powder|masala|barfi|peda|biscuits?|rusk|chocolate|choco|badam))|curd|dahi(?! (?:vada|bhalla) ))\b/i;
/** The masala, not the meat (D-201); meat itself is held by the store's own gate too (D-233). */
const MEAT = /\b(chicken|mutton|fish|prawns?|shrimps?|lamb|beef|pork|bacon|ham|salami|sausages?|keema|crab|squid|egg)\b/i;
const MEAT_IN_NAME_ONLY = /\b(masala|spice|mix|flavou?r(ed)?|noodles?|soup|chips|seasoning|for)\b/i;
const NOT_FOOD =
  /\b(cigarettes?|tobacco|lighters?|cigars?|hookah|rolling|paan masala|gutkha|zarda|supari|baby food|infant|cereal for bab|dog|cat|pets?|detergent|cleaner|repellent|soap|shampoo|e-?gift|gift card|condoms?|medicines?|tablets? for|capsules?)\b/i;

export function sortShelfItem(item: ShelfItem, state: { slug: string; brands: readonly string[] }): ShelfSort {
  const { name } = item;
  const skip = (why: string): ShelfSort => ({ mark: 'skip', why, type: null, category: null });
  if (NOT_FOOD.test(`${name} ${item.shelf}`)) return skip('not something IWC sells');
  if (PERISHES.test(item.shelf) || NAME_PERISHES.test(name)) return skip('fresh, chilled or frozen: it would not last the trip');
  if (/chicken, meat|baby|pet care/i.test(item.aisle)) return skip('meat, baby or pet');
  if (MEAT.test(name) && !MEAT_IN_NAME_ONLY.test(name)) return skip('meat, fish or egg');
  const place = SHELF_CATEGORY.find(([is]) => is.test(item.shelf)) ?? SHELF_CATEGORY.find(([is]) => is.test(item.aisle));
  if (!place) return skip('not something IWC sells');
  const [, type, shelfCategory] = place;
  const wrong = notOfType(name, type);
  if (wrong) return skip(wrong);
  if (item.liquid || liquidReason({ type, name, labels: item.pack ? [item.pack] : [] })) return skip('a liquid: not sent (D-135)');
  if (type === 'food' && !item.grams) return skip('its pack says no weight');
  const fit = checkCategory(name, type, shelfCategory);
  const category = fit.kind === 'move' ? fit.to : shelfCategory;

  const brand = item.brand?.trim().toLowerCase() ?? '';
  const of = brand ? state.brands.find((b) => b.trim().toLowerCase() === brand) : undefined;
  if (type === 'food' && of) return { mark: 'own', why: `${of}: a brand approved as the state's`, type, category };
  const word = type === 'food' ? STATE_FOODS[state.slug]?.exec(name)?.[0] : undefined;
  if (word) return { mark: 'own', why: `its name says "${word}"`, type, category };
  return { mark: 'everyday', why: "nothing says it is the state's own", type, category };
}

/** `targets/<state>-brands.csv`: brand, approved, note. Only a brand the founder marked yes counts (D-012). */
export function approvedBrands(csv: string): { brands: string[]; waiting: number } {
  const [head = [], ...rows] = parseCsv(csv);
  const at = (name: string): number => head.findIndex((h) => h.trim().toLowerCase() === name);
  const brand = at('brand');
  const approved = at('approved');
  if (brand < 0 || approved < 0) throw new Error('the brand list needs the columns brand and approved');
  const named = rows.filter((r) => r[brand]?.trim());
  const yes = named.filter((r) => /^(y|yes|x|1|true)$/i.test(r[approved]?.trim() ?? ''));
  return { brands: yes.map((r) => r[brand]!.trim()), waiting: named.length - yes.length };
}

/** The same product's other packs in one cell: "10 kg #527632 ₹850 | 2 kg #5 ₹170 sold out". */
export interface ShelfPack {
  pack: string;
  productId: string;
  pricePaise: number;
  inStock: boolean;
}
export const packsCell = (packs: readonly { pack: string | null; productId: string; pricePaise: number | null; inStock: boolean | null }[]): string =>
  packs
    .filter((p) => p.pack && p.pricePaise)
    .map((p) => `${p.pack!.replace(/[|#]/g, ' ')} #${p.productId} ₹${p.pricePaise! / 100}${p.inStock === false ? ' sold out' : ''}`)
    .join(' | ');
export function readPacksCell(text: string): ShelfPack[] {
  return text.split(' | ').flatMap((part) => {
    const m = /^(.+) #(\d+) ₹(\d+(?:\.\d{1,2})?)( sold out)?$/.exec(part.trim());
    return m ? [{ pack: m[1]!, productId: m[2]!, pricePaise: Math.round(Number(m[3]) * 100), inStock: !m[4] }] : [];
  });
}
