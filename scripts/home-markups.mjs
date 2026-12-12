#!/usr/bin/env node
/**
 * scripts/home-markups.mjs (D-220): the founder's home decor sheet (`home_decor_v1.xlsx`, saved as CSV) onto the store.
 * Each row's markup goes on the listing it came from (only `products.markup_pct`: no name, photo or word changes); the
 * database re-prices each listing at once, as the sheet prices it. The sheet's "Unclear" rows are archived. Matching is
 * by name, then shop ₹, then weight (the sheet has no id): scripts/lib/home-markups-match.mjs.
 * Read-only unless --apply; it always writes a report CSV first (every row: what it matched and the price it gets).
 *
 *   pnpm home:markups -- --env=<file> [--sheet=<csv>] [--allow-remote]           the report only (nothing written)
 *   pnpm home:markups -- --env=<file> --apply [--allow-remote]                    set the markups, archive the unclear
 *
 * --env: a file with NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (default apps/web/.env.local, usually the
 * local database). --sheet: default _local/claude-outputs/home-decor-v1.csv. Reads 250 listings a page and writes
 * --batch listings a call (default 100, D-146); a call the database answers with a timeout is tried again after 10, 30
 * and 90 s (a busy free project, 2026-12-10).
 * The hosted database needs migration 20261210090000 first (the Deploy workflow). At the end the store's pages are
 * refreshed once (each written again on its next visit, as a settings save does).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import { createClient } from '@supabase/supabase-js';

import { matchRows, parseCsv, plan, previewCents, sheetRows } from './lib/home-markups-match.mjs';

const args = process.argv.slice(2);
const flag = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const envFile = flag('env') ?? 'apps/web/.env.local';
const sheetFile = flag('sheet') ?? '_local/claude-outputs/home-decor-v1.csv';
const apply = args.includes('--apply');
const BATCH = Math.min(Math.max(Number(flag('batch') ?? 100) || 100, 10), 500);
const PAGE = 250;
if (!existsSync(envFile)) throw new Error(`No ${envFile}`);
if (!existsSync(sheetFile)) throw new Error(`No ${sheetFile}`);
process.loadEnvFile(envFile);

const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/+$/, '');
const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
const host = URL.canParse(url) ? new URL(url).hostname : '';
const local = ['127.0.0.1', 'localhost'].includes(host);
if (!host || !key) throw new Error(`${envFile}: set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY`);
console.log(`Database: ${host} (${local ? 'local' : 'HOSTED'})${apply ? '' : ' — report only, nothing is written'}`);
if (!local && !args.includes('--allow-remote')) {
  console.error('A hosted database: add --allow-remote to go ahead.');
  process.exit(2);
}
const db = createClient(url, key, { auth: { persistSession: false } });
const must = ({ data, error }) => {
  if (error) throw new Error(error.message);
  return data;
};
/** A call tried again after a timeout, a gateway error or no answer; any other error stops at once. */
async function retry(what, call) {
  for (const wait of [10, 30, 90, null]) {
    try {
      return must(await call());
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (wait === null || !/timeout|timed out|50[234]|fetch failed|ECONNRESET/i.test(message)) throw error;
      console.log(`${what}: ${message}; trying again in ${wait} s`);
      await new Promise((resolve) => setTimeout(resolve, wait * 1000));
    }
  }
}

// the home listings not archived, a page at a time, with each active option's shop ₹ and weight
const listings = [];
for (let from = 0; ; from += PAGE) {
  const page = await retry(`listings from ${from}`, () =>
    db
      .from('products')
      .select('id, name, status, price_auto, markup_pct, heavy_item, shop_price_paise, price_cents, product_variants!product_variants_product_id_fkey(shop_price_paise, weight_g, is_active)')
      .eq('product_type', 'home')
      .neq('status', 'archived')
      .order('id')
      .range(from, from + PAGE - 1),
  );
  for (const p of page) listings.push({ ...p, options: p.product_variants.filter((o) => o.is_active) });
  if (page.length < PAGE) break;
}
const rate = (await retry('price rate', () => db.from('pricing_settings').select('price_inr_per_usd').eq('id', 1).single()))
  .price_inr_per_usd;

const rows = sheetRows(parseCsv(readFileSync(sheetFile, 'utf8')));
const { lines, setMarkups, archive } = plan(matchRows(rows, listings));

const count = (v) => lines.filter((x) => x.verdict === v).length;
console.log(`Sheet: ${rows.length} rows · listings: ${listings.length} home, not archived · price rate ₹${rate}`);
for (const v of ['match', 'match, shop ₹ moved', 'archive', 'priced by hand', 'ambiguous', 'not found'])
  console.log(`  ${v.padEnd(20)} ${count(v)}`);
console.log(`To write: ${setMarkups.length} markups, ${archive.length} listings to archive.`);

const cell = (v) => (v == null ? '' : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
const usd = (c) => (c == null ? '' : (c / 100).toFixed(2));
const report = [
  'sheet_row,name,verdict,listing_ids,status,sheet_shop_inr,listing_shop_inr,markup_pct,price_now,price_new,sheet_final',
  ...lines.map(({ row, listings: l, verdict }) => {
    const first = l[0];
    const shop = first?.shop_price_paise ?? null;
    // as _product_auto_price: each active option at its own shop ₹ and weight (else the listing's heaviest), the lowest
    const heaviest = first ? Math.max(0, ...first.options.map((o) => o.weight_g ?? 0)) || null : null;
    const prices = (first?.options ?? [])
      .filter((o) => o.shop_price_paise != null)
      .map((o) => previewCents(o.shop_price_paise, o.weight_g ?? heaviest, first.heavy_item, row.markup, rate))
      .filter((c) => c != null);
    const next = first && verdict.startsWith('match') && prices.length ? Math.min(...prices) : null;
    return [row.row, row.name, verdict, l.map((x) => x.id).join(' '), first?.status, row.shopPaise / 100,
      shop == null ? '' : shop / 100, row.markup ?? (row.unclear ? '' : 100), usd(first?.price_cents), usd(next),
      usd(row.finalCents)].map(cell).join(',');
  }),
].join('\n');
const out = flag('out') ?? `_local/claude-outputs/home-markups-${new Date().toISOString().replace(/[:.]/g, '-')}.csv`;
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, report + '\n', 'utf8');
console.log(`Report: ${out}`);

if (!apply) {
  console.log('\nNothing written. Look at the report, then run again with --apply.');
  process.exit(0);
}
let changed = 0;
for (let i = 0; i < setMarkups.length; i += BATCH) {
  changed += await retry('markups', () => db.rpc('ops_set_markups', { p_items: setMarkups.slice(i, i + BATCH) }));
  console.log(`Markups: ${Math.min(i + BATCH, setMarkups.length)} of ${setMarkups.length} sent, ${changed} changed and re-priced.`);
}
if (archive.length) {
  await retry('archive', () => db.from('products').update({ status: 'archived' }).in('id', archive).neq('status', 'archived'));
  console.log(`Archived ${archive.length} listings (the sheet's unclear rows).`);
}
if (changed || archive.length) {
  await retry('refresh', () => db.rpc('ops_prices_changed'));
  console.log("Asked the website to refresh the store's pages once.");
}
console.log('Done.');
