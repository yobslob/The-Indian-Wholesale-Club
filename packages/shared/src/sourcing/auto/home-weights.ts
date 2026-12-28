import { homeWeight } from '../estimate/home';

import { itemKeyOf } from './listing';
import { wantsWeight, type WeightPlanListing } from './weights';

import type { SourcedProduct } from '../capture';
import type { ListingVariantPayload } from './types';
import type { VerifyListing } from './verify';

/**
 * D-134: a new home listing's weight is the one its page states for the item the page is about (Amazon's own ASIN),
 * checked and with its packing (`homeWeight`). Its other sizes and colours are separate items with their own pages
 * and weights: they start without one (the database lends them the page item's, marked similar) and the end of the
 * run reads each one's own page (`weighHome` in the runner).
 */
export function homeVariants(
  variants: ListingVariantPayload[],
  product: Pick<SourcedProduct, 'url' | 'title' | 'specs'>,
): ListingVariantPayload[] {
  const own = itemKeyOf(product.url);
  const pageItem = variants.length === 1 ? variants[0] : variants.find((v) => v.item_key === own);
  const w = homeWeight(product);
  return variants.map((v) => {
    const { weight_source: _s, weight_note: _n, ...rest } = v;
    if (v === pageItem && w.grams && w.source)
      return { ...rest, weight_g: w.grams, weight_source: w.source, weight_note: w.note };
    return { ...rest, weight_g: null };
  });
}

/**
 * One state's home listings that still want a page's weight (D-245), from what `worker_verify_plan` says of them:
 * those with an option of no weight at all first, then those with only a borrowed one. The database's own list
 * (`worker_home_plan`) goes through the whole store, oldest first, and a new state's pieces are its last.
 */
export function homeWanting(listings: VerifyListing[]): WeightPlanListing[] {
  const none = (l: VerifyListing): boolean =>
    l.variants.some((v) => v.is_active && v.weight_g === null);
  return listings
    .filter(
      (l) =>
        l.product_type === 'home' &&
        l.status !== 'archived' &&
        l.variants.some((v) => v.is_active && wantsWeight({ ...v, options: {} })),
    )
    .sort((a, b) => Number(none(b)) - Number(none(a)))
    .map((l) => ({
      product_id: l.product_id,
      name: l.name,
      product_type: 'home' as const,
      category_weight_g: null,
      page_url: l.sources[0]?.page_url ?? null,
      site: l.sources[0]?.site ?? null,
      variants: l.variants
        .filter((v) => v.is_active)
        .map((v) => ({
          id: v.id,
          label: v.label,
          options: Object.fromEntries(
            Object.entries(l.sources.find((s) => s.variant_id === v.id)?.options ?? {}).filter(
              (e): e is [string, string] => typeof e[1] === 'string',
            ),
          ),
          weight_g: v.weight_g,
          weight_source: v.weight_source,
        })),
      sources: l.sources.map(({ variant_id, site, page_url, item_url, item_key }) => ({
        variant_id,
        site,
        page_url,
        item_url,
        item_key,
      })),
    }));
}
