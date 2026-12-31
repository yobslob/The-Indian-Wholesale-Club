import { randomUUID } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { listingSlug, PRODUCT_TYPES, type ProductType } from '@repo/shared/domain';
import { buildListing, parseCsv, readPacksCell, SHELF_MARKS, type Offer, type ShelfMark, type ShelfPack, type SourcingTarget } from '@repo/shared/sourcing/auto';

import { shopOf, type RunContext } from './context';
import { ROOT } from './env';
import { readPage } from './find';
import { errorText, log } from './log';
import { PhotoStore } from './photo-store';
import { copyPhotos, putTile } from './photos';
import { SHELF_COLUMNS } from './shelf';

/**
 * `pnpm sourcing shelf-import --city ahmedabad --file out/shelf-….csv --reviewed` (D-240): the rows the founder went through
 * become drafts that ship from the state's own store. Each piece's own page is read again (its photos, details and price as
 * they are now), then it goes through the same builder and database door as every sourced listing: names cleaned, the weight
 * its page shows, nothing listed twice, a draft until it is published past the quality gate (D-233).
 */

export interface ShelfRow {
  mark: Exclude<ShelfMark, 'skip'>;
  type: ProductType;
  category: string;
  name: string;
  productId: string;
  url: string;
  packs: ShelfPack[];
}

/** The file's rows to import: the founder's word where there is one, else the sorter's. */
export function readShelfCsv(text: string): { rows: ShelfRow[]; skipped: number; errors: string[] } {
  const [head = [], ...lines] = parseCsv(text.replace(/^\uFEFF/, ''));
  const at = (c: (typeof SHELF_COLUMNS)[number]): number => head.findIndex((h) => h.trim().toLowerCase() === c);
  const missing = (['mark', 'founder', 'type', 'category', 'name', 'product_id', 'url'] as const).filter((c) => at(c) < 0);
  if (missing.length) throw new Error(`the file has no column ${missing.join(', ')}: is it a shelf CSV?`);
  const rows: ShelfRow[] = [];
  const errors: string[] = [];
  let skipped = 0;
  lines.forEach((r, i) => {
    const get = (c: (typeof SHELF_COLUMNS)[number]): string => r[at(c)]?.trim() ?? '';
    if (!get('name')) return;
    const said = get('founder').toLowerCase();
    const mark = (said || get('mark').toLowerCase()) as ShelfMark;
    const line = `line ${i + 2} (${get('name').slice(0, 50)})`;
    if (!SHELF_MARKS.includes(mark)) errors.push(`${line}: "${mark}" is not own, everyday, everywhere or skip`);
    else if (mark === 'skip') skipped += 1;
    else {
      const type = PRODUCT_TYPES.find((t) => t === get('type'));
      const id = get('product_id');
      if (!type || !get('category')) errors.push(`${line}: moved out of skip, so it needs a type and a category`);
      else if (!/^\d+$/.test(id) || get('url') !== `https://blinkit.com/prn/x/prid/${id}`) errors.push(`${line}: its product id or address was changed`);
      else rows.push({ mark, type, category: get('category'), name: get('name'), productId: id, url: get('url'), packs: readPacksCell(get('other_packs')) });
    }
  });
  return { rows, skipped, errors };
}

const targetOf = (row: ShelfRow, region: string | null): SourcingTarget => ({
  id: randomUUID(), name: row.name, query: row.name, must_match: null, product_type: row.type, category: row.category,
  region, tier: null, sites: null, min_price_paise: null, max_price_paise: null, listings: 1,
});

const offerOf = (p: ShelfPack, name: string, url: string): Offer => ({
  site: 'blinkit.com', url, key: p.productId, title: name, brand: null, pricePaise: p.pricePaise, mrpPaise: null, inStock: p.inStock,
  deliveryText: null, pack: p.pack, rating: null, ratingCount: null, sponsored: false, image: null, group: null, siblings: [],
});

async function importRow(ctx: RunContext, row: ShelfRow, place: { slug: string; state: string }): Promise<string> {
  const shop = shopOf(ctx, 'blinkit.com')!;
  const read = await readPage(ctx, shop.site, row.url);
  if (!read?.product) return 'its page could not be read';
  // its other packs from the file, beside the pack its page shows now: one listing with a choice of packs
  const own = read.product.pack && read.product.pricePaise
    ? [offerOf({ pack: read.product.pack, productId: row.productId, pricePaise: read.product.pricePaise, inStock: read.product.inStock !== false }, row.name, row.url)]
    : [];
  const family = own.length && row.packs.length ? [...own, ...row.packs.map((p) => offerOf(p, row.name, `https://blinkit.com/prn/x/prid/${p.productId}`))] : [];
  const draft = buildListing({
    product: read.product, target: targetOf(row, row.mark === 'own' ? place.state : null), shop, pageDays: read.pageDays,
    family, others: [], shops: ctx.plan.shops, maxDays: ctx.plan.settings.max_delivery_days, now: ctx.now,
  });
  if ('skip' in draft) return draft.skip;
  if (draft.liquid) return `a liquid: ${draft.liquid}`;
  const listing = { ...draft.listing, slug: listingSlug(draft.listing.name, randomUUID().slice(0, 4)) };
  if (!ctx.db) return `would add "${listing.name}" (${listing.variants.map((v) => `${v.label} ₹${v.price_paise / 100}`).join(', ')})`;
  const added = await ctx.db.shelfAdd(place.slug, row.mark === 'everyday' ? 'state_page' : row.mark, row.type, row.category, listing);
  if (!added.created) return 'already listed';
  if (draft.madeIn !== 'India') await ctx.db.setOrigin(added.product_id, draft.madeIn);
  const before = PhotoStore.written;
  const { media, tile } = await copyPhotos(ctx, added.product_id, row.type, draft.photos, listing.page_url);
  if (media.length)
    await ctx.db.media(added.product_id, media, false).catch(async (error: unknown) => {
      await ctx.db!.discard(media.map((m) => m.path)).catch((e: unknown) => log(`  photos not deleted: ${errorText(e)}`));
      throw error;
    });
  if (media.length) await putTile(ctx, tile);
  ctx.budget?.add(PhotoStore.written - before);
  return `added${media.length ? '' : ' without a photo'}${draft.complete ? '' : `, details to finish: ${draft.missing.join(', ')}`}`;
}

export async function importShelf(ctx: RunContext, file: string, place: { slug: string; state: string }, limit: number): Promise<number> {
  const { rows, skipped, errors } = readShelfCsv(readFileSync(file, 'utf8'));
  if (errors.length) throw new Error(`the file has ${errors.length} rows to put right:\n${errors.slice(0, 20).join('\n')}`);
  // the ones this PC already dealt with: their pages are not read again (the database refuses a second listing either way)
  const seenFile = join(ROOT, 'out', `shelf-import-${place.slug}.txt`);
  const seen = new Set(existsSync(seenFile) ? readFileSync(seenFile, 'utf8').split('\n') : []);
  const todo = rows.filter((r) => !seen.has(r.productId)).slice(0, limit);
  log(`shelf-import: ${rows.length} rows to bring in, ${skipped} skipped, ${rows.length - todo.length} done before or past --limit`);
  let added = 0;
  let failed = 0;
  let stopping = false;
  process.once('SIGINT', () => {
    stopping = true;
    log('shelf-import: stopping after this piece; the same command goes on (nothing is listed twice)');
    process.once('SIGINT', () => process.exit(130));
  });
  for (const [i, row] of todo.entries()) {
    if (stopping || ctx.budget?.spent) break;
    try {
      const said = await importRow(ctx, row, place);
      if (/^(added|would add)/.test(said)) added += 1;
      if (ctx.db && /^(added|already listed)/.test(said)) appendFileSync(seenFile, `${row.productId}\n`);
      log(`[${i + 1}/${todo.length}] ${row.name}: ${said}`);
    } catch (error) {
      failed += 1;
      log(`[${i + 1}/${todo.length}] ${row.name}: ${errorText(error)}`);
    }
  }
  if (ctx.budget?.spent) log(`shelf-import: photo budget spent (${ctx.budget.text()}): run it again with more --photo-gb`);
  log(`shelf-import: ${added} ${ctx.db ? 'drafts made' : 'would be made'}, ${failed} failed. Next: Admin → Products → Check before live, then Publish all; they wait for the state to open.`);
  return failed ? 1 : 0;
}
