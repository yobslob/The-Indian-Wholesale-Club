import { parseComboParts, parseWeight } from '../../weight';

import { collect, httpsImage, isObj, num, rupees, str, type Obj } from './util';

/**
 * Blinkit's recipes (D-229, `tools/blinkit-recipes`): its list (`POST /v1/usecases`, kind dish) and one recipe's page
 * (`POST /v1/layout/usecase/<id>`, a list of snippets). A recipe's page names each ingredient with its amount ("200 g of
 * Poha") and, under it, every product Blinkit offers for it, each with its pack ("500 g") and its other packs. The
 * readers walk untrusted JSON: anything missing is null, never a guess. Read for the admin only: none of it is a
 * customer surface (D-003).
 */

export interface BlinkitRecipeCard {
  id: number;
  name: string;
  photoUrl: string | null;
  /** The photo's file name on Blinkit's CDN: "chowmein_01.png". */
  photoFile: string | null;
  prepMinutes: number | null;
  /** cuisine, diet_type, meal_time, menu_category → their names. */
  tags: Record<string, string[]>;
}

export interface BlinkitPack {
  productId: string;
  url: string;
  name: string;
  brand: string | null;
  /** Blinkit's own words for the pack: "500 g", "2 x 200 g", "1 pack". */
  pack: string | null;
  /** The pack in grams (ml counted 1:1, `liquid`), null when the words give no weight ("1 pack"). */
  grams: number | null;
  liquid: boolean;
  pricePaise: number | null;
  mrpPaise: number | null;
  inStock: boolean | null;
  image: string | null;
  group: string | null;
}

export interface BlinkitProduct extends BlinkitPack {
  /** The same product's other packs, as Blinkit's pack picker lists them (this one left out). */
  otherPacks: BlinkitPack[];
}

export interface BlinkitRecipeLine {
  /** Blinkit's heading, as shown: "200 g of Poha", "Salt to taste", "Coriander". */
  heading: string;
  /** "200 g", "½ tsp", "to taste", "10"; null when the heading names only the item. */
  amount: string | null;
  item: string;
  products: BlinkitProduct[];
  /** Set when the first store had none and another city's did (the fill pass): that city. */
  place?: string;
}

export interface BlinkitRecipe {
  id: number;
  url: string;
  name: string;
  about: string | null;
  /** The ingredients the recipe's words list ("Ingredients: Poha, Red chilli powder, …"). */
  ingredientNames: string[];
  bannerUrl: string | null;
  bannerFile: string | null;
  cookMinutes: number | null;
  servings: number | null;
  steps: string[];
  nutrition: { kcal: number | null; proteinG: number | null; fatG: number | null; carbsG: number | null };
  lines: BlinkitRecipeLine[];
  /** "All the tools you would need": cookware. */
  tools: BlinkitProduct[];
}

export const blinkitRecipeUrl = (id: number) => `https://blinkit.com/recipe/${id}`;
const productUrl = (id: string) => `https://blinkit.com/prn/x/prid/${id}`;

/** The last part of a photo's address: "https://…/usecase/banner/poha_01.png" → "poha_01.png". */
export function photoFileName(url: string | null): string | null {
  if (!url) return null;
  try {
    return decodeURIComponent(new URL(url).pathname.split('/').pop() ?? '') || null;
  } catch {
    return null;
  }
}

const text = (v: unknown): string => (isObj(v) ? str(v.text) : '').trim();

/** "25min", "1 hr 30 mins", "45 minutes" → minutes. */
export function minutesOf(words: string): number | null {
  const h = words.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/i);
  const m = words.match(/(\d+)\s*(?:m|min|mins|minute|minutes)\b/i);
  if (!h && !m) return null;
  return Math.round(Number(h?.[1] ?? 0) * 60 + Number(m?.[1] ?? 0));
}

const AMOUNT_START =
  /^((?:\d+(?:[./]\d+)?|[½¼¾⅓⅔⅛])(?:\s*(?:-|to)\s*(?:\d+(?:[./]\d+)?|[½¼¾⅓⅔⅛]))?(?:\s*[½¼¾⅓⅔⅛])?(?:\s*(?:g|gm|gms|grams?|kg|ml|l|litres?|liters?|tsp|tbsp|teaspoons?|tablespoons?|cups?|pinch(?:es)?|cloves?|pieces?|pcs|nos?|inch(?:es)?|sprigs?|slices?|leaves|bunch(?:es)?|stalks?|sticks?|cans?|packets?|drops?|handful)\b)?)\s+(.+)$/i;

/** "200 g of Poha" → 200 g + Poha; "Salt to taste" → to taste + Salt; "10 Curry Leaves"; "Coriander" alone. */
export function splitHeading(heading: string): { amount: string | null; item: string } {
  const h = heading.replace(/\s+/g, ' ').trim();
  const of = h.match(/^(.+?)\s+of\s+(.+)$/i);
  if (of && /^[\d½¼¾⅓⅔⅛]|^(a|an|few|some|handful|pinch)\b/i.test(of[1]!))
    return { amount: of[1]!, item: of[2]! };
  const taste = h.match(/^(.+?)\s+(to taste|as (?:needed|required)|for (?:garnish|frying))$/i);
  if (taste) return { amount: taste[2]!.toLowerCase(), item: taste[1]! };
  const lead = h.match(AMOUNT_START);
  if (lead) return { amount: lead[1]!, item: lead[2]! };
  return { amount: null, item: h };
}

/** A pack's words in grams: "500 g", "2 x 200 g", "75 g + 50 g" (125), saffron's "0.25 g"; null for "6 pcs". */
export function packWeight(pack: string | null): { grams: number; liquid: boolean } | null {
  if (!pack) return null;
  const whole = parseWeight(pack);
  if (whole) return { grams: whole.grams, liquid: whole.liquid };
  const parts = parseComboParts(pack);
  if (parts) return { grams: parts.reduce((n, p) => n + p.unitGrams, 0), liquid: parts.every((p) => p.liquid) };
  // the shared reader keeps 1 g and up
  const tiny = pack.match(/^(0?\.\d+)\s*(g|ml)$/i);
  return tiny ? { grams: Number(tiny[1]), liquid: /ml/i.test(tiny[2]!) } : null;
}

/** A card's cart item: where Add puts it (`atc_action.add_to_cart.cart_item`), else the first one inside it. */
function cartItem(item: Obj): Obj | undefined {
  const atc = isObj(item.atc_action) && isObj(item.atc_action.add_to_cart) ? item.atc_action.add_to_cart : null;
  if (atc && isObj(atc.cart_item)) return atc.cart_item;
  const own = { ...item, variant_list: undefined };
  return collect(own, (o) => 'product_id' in o && 'product_name' in o && 'unit' in o, 1)[0];
}

function packOf(item: Obj): BlinkitPack | null {
  const card = cartItem(item);
  if (!card) return null;
  const productId = str(card.product_id);
  const name = str(card.product_name).trim();
  if (!/^\d+$/.test(productId) || !name) return null;
  const pack = str(card.unit).trim() || null;
  const weight = packWeight(pack);
  const inventory = num(card.inventory);
  const soldOut = isObj(item) && item.is_sold_out === true;
  return {
    productId,
    url: productUrl(productId),
    name,
    brand: str(card.brand).trim() || null,
    pack,
    grams: weight?.grams ?? null,
    liquid: weight?.liquid ?? false,
    pricePaise: rupees(card.price),
    mrpPaise: rupees(card.mrp),
    inStock: soldOut ? false : inventory === null ? null : inventory > 0,
    image: httpsImage(card.image_url),
    group: str(card.group_id) || null,
  };
}

/** One product card with its other packs: a recipe's (`product_card_type_unbounded`) or a shelf's (blinkit-shelf.ts). */
export function blinkitProductOf(card: Obj): BlinkitProduct | null {
  const data = isObj(card.data) ? card.data : null;
  const main = data && packOf(data);
  if (!data || !main) return null;
  const others = Array.isArray(data.variant_list) ? data.variant_list : [];
  const otherPacks = others
    .map((v) => (isObj(v) && isObj(v.data) ? packOf(v.data) : null))
    .filter((p): p is BlinkitPack => !!p && p.productId !== main.productId);
  return { ...main, otherPacks };
}

const productsIn = (list: unknown[]): BlinkitProduct[] => {
  const seen = new Set<string>();
  return list
    .map((c) => (isObj(c) && c.widget_type === 'product_card_type_unbounded' ? blinkitProductOf(c) : null))
    .filter((p): p is BlinkitProduct => !!p && !seen.has(p.productId) && !!seen.add(p.productId));
};

const firstNumber = (s: string): number | null => num(s.match(/\d+(?:\.\d+)?/)?.[0] ?? '');

/** One recipe's page (the layout API's JSON); null when it is not a recipe page. */
export function readBlinkitRecipe(id: number, json: unknown): BlinkitRecipe | null {
  const response = isObj(json) && isObj(json.response) ? json.response : null;
  const snippets = response && Array.isArray(response.snippets) ? response.snippets.filter(isObj) : [];
  const recipe: BlinkitRecipe = {
    id,
    url: blinkitRecipeUrl(id),
    name: '',
    about: null,
    ingredientNames: [],
    bannerUrl: null,
    bannerFile: null,
    cookMinutes: null,
    servings: null,
    steps: [],
    nutrition: { kcal: null, proteinG: null, fatG: null, carbsG: null },
    lines: [],
    tools: [],
  };
  let heading: { title: string; tools: boolean } | null = null;
  for (const s of snippets) {
    const type = str(s.widget_type);
    const data = isObj(s.data) ? s.data : {};
    if (type === 'image_text_vr_type_13' && !recipe.bannerUrl && isObj(data.image)) {
      recipe.bannerUrl = httpsImage(data.image.url);
      recipe.bannerFile = photoFileName(recipe.bannerUrl);
    } else if (type === 'v2_image_text_snippet_type_10' && !recipe.name) {
      recipe.name = text(data.title);
      const [about, names] = text(data.subtitle1).split(/\n+\s*Ingredients:\s*/i);
      recipe.about = about?.trim() || null;
      recipe.ingredientNames = (names ?? '').split(',').map((n) => n.trim()).filter(Boolean);
    } else if (type === 'grid_container_vr' && Array.isArray(data.items)) {
      for (const item of data.items.filter(isObj)) {
        const d = isObj(item.data) ? item.data : {};
        const label = text(d.subtitle).toLowerCase();
        if (label.startsWith('cook')) recipe.cookMinutes = minutesOf(text(d.title));
        if (label.startsWith('serving')) recipe.servings = firstNumber(text(d.title));
      }
    } else if (type === 'image_text_vr_type_header') {
      heading = { title: text(data.title), tools: 'right_button' in data };
    } else if (type === 'ordered_list_snippet' && Array.isArray(data.ordered_list_items)) {
      recipe.steps = data.ordered_list_items.map(text).filter(Boolean);
    } else if (type === 'horizontal_list' && Array.isArray(data.horizontal_item_list) && heading) {
      const list = data.horizontal_item_list;
      if (/^nutrition$/i.test(heading.title)) {
        for (const pill of list.filter(isObj)) {
          const d = isObj(pill.data) ? pill.data : {};
          const label = text(d.subtitle).toLowerCase();
          const value = firstNumber(text(d.title));
          if (/kcal|calor/.test(label)) recipe.nutrition.kcal = value;
          else if (label.startsWith('protein')) recipe.nutrition.proteinG = value;
          else if (label.startsWith('fat')) recipe.nutrition.fatG = value;
          else if (label.startsWith('carb')) recipe.nutrition.carbsG = value;
        }
      } else if (heading.tools || /tools you would need/i.test(heading.title)) {
        recipe.tools.push(...productsIn(list));
      } else if (heading.title) {
        recipe.lines.push({ heading: heading.title, ...splitHeading(heading.title), products: productsIn(list) });
      }
      heading = null;
    }
  }
  return recipe.name ? recipe : null;
}

/** Chilli and Chillies, Potato and Potatoes, Berry and Berries read alike. */
const plain = (s: string): string =>
  s.toLowerCase().replace(/[^a-z ]/g, ' ').replace(/(ies|y)\b/g, 'i').replace(/oes\b/g, 'o').replace(/s\b/g, '').replace(/\s+/g, ' ').trim();

/**
 * The ingredients a recipe names that no line offers products for. Blinkit leaves an ingredient out when the nearest
 * store has none of it (khoya in Gurugram, not in Mumbai), so a reading from another city can fill these.
 */
export function ingredientsWithoutProducts(r: Pick<BlinkitRecipe, 'ingredientNames' | 'lines'>): string[] {
  const items = r.lines.filter((l) => l.products.length).map((l) => plain(l.item));
  return r.ingredientNames.filter((n) => {
    const name = plain(n);
    return !items.some((i) => i.includes(name) || name.includes(i));
  });
}

/** The first reading with the lines only another city's had, each in that reading's order and marked with the city. */
export function fillBlinkitRecipe(first: BlinkitRecipe, other: BlinkitRecipe, place: string): BlinkitRecipe {
  const lines = [...first.lines];
  const at = (item: string): number => lines.findIndex((l) => plain(l.item) === plain(item));
  let after = -1;
  for (const l of other.lines) {
    const here = at(l.item);
    if (here >= 0) after = here;
    else if (l.products.length) lines.splice(++after, 0, { ...l, place });
  }
  return { ...first, lines };
}

/** One page of the list; `next` is the page token for the next call (null at the end). */
export function readBlinkitRecipeList(json: unknown): { cards: BlinkitRecipeCard[]; next: string | null } {
  const body = isObj(json) ? json : {};
  const list = Array.isArray(body.usecases) ? body.usecases.filter(isObj) : [];
  const cards = list.flatMap((u): BlinkitRecipeCard[] => {
    const id = num(u.id);
    const name = str(u.name).trim();
    if (!id || !Number.isInteger(id) || !name) return [];
    const data = isObj(u.data) ? u.data : {};
    const photoUrl = isObj(data.image) ? httpsImage(data.image.url) : null;
    const tags: Record<string, string[]> = {};
    for (const t of Array.isArray(u.tags) ? u.tags.filter(isObj) : []) {
      const type = str(t.type);
      if (type && str(t.name)) (tags[type] ??= []).push(str(t.name));
    }
    return [{ id, name, photoUrl, photoFile: photoFileName(photoUrl), prepMinutes: num(data.preparation_time_minutes), tags }];
  });
  return { cards, next: str(body.next_page_token) || null };
}
