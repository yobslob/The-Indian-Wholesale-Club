import { z } from 'zod';

import { displayTitle, hasCopies, photoJpegUrl, photoOfTile, priceRange, PRODUCT_TYPE_LABEL, PRODUCT_TYPES, productPath } from '@repo/shared/domain';

import { mediaUrl } from '@/lib/site';

import type { IwcClient } from '@repo/db';

/**
 * The Merchant Center file's rows (D-223), from the store's own views only (D-017): what the product page shows and
 * nothing of where a piece is bought (D-003). The price is the page's: the lowest in stock when the options differ.
 * Left out: a piece without a photo or an option, and a heavy piece, whose second charge (D-155) a single price would hide.
 * `brand` and barcodes are not filled: the store names no brands (D-061), and claiming a piece has none would be untrue.
 */
const ROWS_PER_READ = 500;

const row = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  summary: z.string().nullable(),
  product_type: z.enum(PRODUCT_TYPES),
  region_slug: z.string().nullable(),
  region_name: z.string().nullable(),
  category_name: z.string(),
  made_in_india: z.boolean().nullable(),
  primary_image_path: z.string().nullable(),
  store_variants: z.array(
    z.object({ price_cents: z.number().int().nullable(), available: z.number().int().nullable(), heavy_cents: z.number().int().nullable() }),
  ),
});
export type FeedProduct = z.infer<typeof row>;

const COLUMNS = [
  'id',
  'title',
  'description',
  'link',
  'image_link',
  'availability',
  'price',
  'condition',
  'product_type',
  'shipping_label',
] as const;
export const HEADER = COLUMNS.join('\t');

/** One cell: no tab or line break, at most `most` characters (Google's limits: title 150, description 5,000). */
const cell = (text: string, most: number): string => text.replace(/\s+/g, ' ').trim().slice(0, most);

export function feedRow(p: FeedProduct, base: string): string | null {
  const options = p.store_variants.flatMap((v) =>
    v.price_cents === null ? [] : [{ price_cents: v.price_cents, available: v.available ?? 0 }],
  );
  const price = priceRange(options);
  if (!price || price.fromCents <= 0 || !p.primary_image_path) return null;
  if (p.store_variants.some((v) => (v.heavy_cents ?? 0) > 0)) return null;
  const photo = mediaUrl(photoOfTile(p.primary_image_path)); // not its tile's cut-out (D-259)
  const title = displayTitle(p.name);
  const origin = p.made_in_india === false ? '' : ` Made in India${p.region_name ? `, from ${p.region_name}` : ''}.`;
  const cells: Record<(typeof COLUMNS)[number], string> = {
    id: p.id,
    title: cell(title, 150),
    description: cell(p.summary ?? `${title}. ${p.category_name}.${origin}`, 5000),
    link: `${base}${productPath(p.region_slug, p.slug)}?utm_source=google&utm_medium=organic&utm_campaign=free_shopping`,
    // Google's shopping pages read no AVIF; the same JPEG the product page's own data names, so it is made once
    image_link: `${base}${hasCopies(photo) ? photoJpegUrl(photo, 1200) : photo}`,
    availability: options.some((o) => o.available > 0) ? 'in_stock' : 'out_of_stock',
    price: `${Math.floor(price.fromCents / 100)}.${String(price.fromCents % 100).padStart(2, '0')} USD`,
    condition: 'new',
    product_type: cell(`${PRODUCT_TYPE_LABEL[p.product_type]} > ${p.category_name}`, 750),
    // two delivery services in Merchant Center: food's days and the rest's (Settings → Delivery)
    shipping_label: p.product_type === 'food' ? 'food' : 'standard',
  };
  return COLUMNS.map((c) => cells[c]).join('\t');
}

/** Every listing the store shows, 500 at a time after the last id read: one short read after another, never many at once. */
export async function readFeedProducts(client: IwcClient): Promise<FeedProduct[]> {
  const all: FeedProduct[] = [];
  for (;;) {
    let read = client
      .from('store_products')
      .select(
        'id, slug, name, summary, product_type, region_slug, region_name, category_name, made_in_india, primary_image_path, store_variants(price_cents, available, heavy_cents)',
      )
      .order('id')
      .limit(ROWS_PER_READ);
    const last = all.at(-1)?.id;
    if (last) read = read.gt('id', last);
    const { data, error } = await read;
    if (error) throw new Error(error.message);
    const rows = z.array(row).parse(data ?? []);
    all.push(...rows);
    if (rows.length < ROWS_PER_READ) return all;
  }
}
