import { blinkitProductOf, type BlinkitProduct } from './blinkit-recipes';
import { isObj, str } from './util';

/**
 * Blinkit's whole shelf in a city (D-240, `pnpm sourcing shelf`): its page of categories (blinkit.com/categories: an aisle's
 * heading, then a link per shelf with its collection), and one shelf's products (`POST /v1/layout/listing_widgets`, 10 – 15
 * a call, each answer naming the next). Read for the admin only: none of it is a customer surface (D-003). Untrusted: what is
 * missing is null, never a guess.
 */

export interface BlinkitShelf {
  /** "Chips & Namkeen" */
  aisle: string;
  /** "Bhujia & Mixtures" */
  shelf: string;
  collection: string;
  group: string;
}

/** The categories page's headings and links, in the page's order: `['h2', text]` or `['a', text, href]`. */
export function readBlinkitShelves(marks: readonly (readonly string[])[]): BlinkitShelf[] {
  const shelves: BlinkitShelf[] = [];
  let aisle = '';
  for (const [tag, words = '', href = ''] of marks) {
    if (tag === 'h2') {
      aisle = words.trim();
      continue;
    }
    const at = href.indexOf('?');
    if (!href.startsWith('/dc/') || at < 0) continue;
    const q = new URLSearchParams(href.slice(at + 1));
    const collection = q.get('collection_uuid') ?? '';
    const group = q.get('collection_group_id') ?? '';
    if (!aisle || !words.trim() || !collection || !/^\d+$/.test(group)) continue;
    if (shelves.some((s) => s.collection === collection && s.group === group)) continue;
    shelves.push({ aisle, shelf: words.trim(), collection, group });
  }
  return shelves;
}

export interface BlinkitShelfProduct extends BlinkitProduct {
  /** Blinkit's own kind of product: "Potato Chips". */
  kind: string | null;
}

export interface BlinkitShelfPage {
  products: BlinkitShelfProduct[];
  /** The next call's path, only ever this same API's; null at the end. */
  next: string | null;
}

/** Past 200 products Blinkit answers "yes" with no list at all (2026-12-28): the shelf's end, once some of it was read. */
export const isBlinkitShelfEnd = (json: unknown): boolean =>
  isObj(json) && json.is_success === true && isObj(json.response) && json.response.snippets === null;

/** One answer of a shelf; null when it is not one (a refusal dressed as an answer). */
export function readBlinkitShelfPage(json: unknown): BlinkitShelfPage | null {
  const response = isObj(json) && isObj(json.response) ? json.response : null;
  if (!response || !Array.isArray(response.snippets)) return null;
  const seen = new Set<string>();
  const products = response.snippets.filter(isObj).flatMap((s) => {
    if (!str(s.widget_type).startsWith('product_card')) return [];
    const p = blinkitProductOf(s);
    if (!p || seen.has(p.productId)) return [];
    seen.add(p.productId);
    const common = isObj(s.tracking) && isObj(s.tracking.common_attributes) ? s.tracking.common_attributes : {};
    return [{ ...p, kind: str(common.ptype).trim() || null }];
  });
  const next = isObj(response.pagination) ? str(response.pagination.next_url) : '';
  return { products, next: next.startsWith('/v1/layout/listing_widgets?') && response.snippets.length > 0 ? next : null };
}
