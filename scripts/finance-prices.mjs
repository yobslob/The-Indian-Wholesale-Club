#!/usr/bin/env node
/**
 * scripts/finance-prices.mjs (D-220, D-237): finance's prices for home & gifts, clothing and food onto the store. Each row's
 * markup (food: its margin, D-238) goes on the listing it came from (no name, photo or word changes); the database
 * re-prices each listing at once, as the sheet prices it, and keeps doing so when the shop's price or the rupee moves.
 * Matching is by name, then shop ₹, then weight (a sheet has no id): scripts/lib/finance-prices-match.mjs.
 * Read-only unless --apply; it always writes a report CSV first (every row: what it matched, the price now and the new one).
 *
 *   pnpm finance:prices --env=<file> --allow-remote            the report only (nothing written)
 *   pnpm finance:prices --env=<file> --allow-remote --apply    set the prices
 *
 * --env: a file with NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (default apps/web/.env.local, usually the
 * local database). Sheets: _local/claude-outputs/finance-home.csv, -clothing.csv and -food.csv (never in the repository: they
 * hold shop prices and margins, D-003); --type=home|clothing|food for one. Reads 250 listings a page and writes --batch
 * listings a call (default 100, D-146); a call the database answers with a timeout is tried again after 10, 30 and 90 s.
 * Running it again writes nothing new. At the end the store's pages are refreshed once (each written again on its next
 * visit, as a settings save does).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import { createClient } from '@supabase/supabase-js';

import { FIELD, matchRows, parseCsv, plan, previewCents, sheetRows } from './lib/finance-prices-match.mjs';

const args = process.argv.slice(2);
const flag = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const envFile = flag('env') ?? 'apps/web/.env.local';
const types = flag('type') ? [flag('type')] : ['home', 'clothing', 'food'];
if (!types.every((t) => t in FIELD)) throw new Error('--type is home, clothing or food');
const sheetFile = (type) => `_local/claude-outputs/finance-${type}.csv`;
const apply = args.includes('--apply');
const BATCH = Math.min(Math.max(Number(flag('batch') ?? 100) || 100, 10), 500);
const PAGE = 250;
if (!existsSync(envFile)) throw new Error(`No ${envFile}`);
for (const t of types) if (!existsSync(sheetFile(t))) throw new Error(`No ${sheetFile(t)}`);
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

// the listings of these types not archived, a page at a time, with each active option's shop ₹ and weight
const listings = [];
for (let from = 0; ; from += PAGE) {
  const page = await retry(`listings from ${from}`, () =>
    db
      .from('products')
      .select('id, name, product_type, status, price_auto, markup_pct, price_margin_pct, heavy_item, shop_price_paise, price_cents, product_variants!product_variants_product_id_fkey(shop_price_paise, weight_g, is_active)')
      .in('product_type', types)
      .neq('status', 'archived')
      .order('id')
      .range(from, from + PAGE - 1),
  );
  for (const p of page) listings.push({ ...p, options: p.product_variants.filter((o) => o.is_active) });
  if (page.length < PAGE) break;
}
const rate = (await retry('price rate', () => db.from('pricing_settings').select('price_inr_per_usd').eq('id', 1).single()))
  .price_inr_per_usd;

const matches = types.flatMap((t) =>
  matchRows(sheetRows(parseCsv(readFileSync(sheetFile(t), 'utf8')), t), listings.filter((l) => l.product_type === t)),
);
const { lines, setMarkups, setAuto } = plan(matches);

const VERDICTS = ['match', 'match, shop ₹ moved', 'match, was set by hand', 'no final price', 'ambiguous', 'not found'];
console.log(`Sheets: ${lines.length} rows · listings: ${listings.length} not archived · price rate ₹${rate}`);
for (const t of types)
  console.log(`  ${t}: ${VERDICTS.map((v) => `${v} ${lines.filter((x) => x.row.type === t && x.verdict === v).length}`).join(' · ')}`);
const onSheet = new Set(lines.flatMap((x) => x.listings.map((l) => l.id)));
console.log(`  live listings on no sheet: ${listings.filter((l) => l.status === 'live' && !onSheet.has(l.id)).length}`);
console.log(`To write: ${setMarkups.length} listings (${setAuto.length} of the prices were set by hand).`);

const cell = (v) => (v == null ? '' : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
const usd = (c) => (c == null ? '' : (c / 100).toFixed(2));
const report = [
  'type,sheet_row,name,verdict,listing_ids,status,sheet_shop_inr,listing_shop_inr,pct,price_now,price_new,sheet_final',
  ...lines.map(({ row, listings: l, verdict }) => {
    const first = l[0];
    const shop = first?.shop_price_paise ?? null;
    // as _product_auto_price: each active option at its own shop ₹ and weight (else the listing's heaviest), the lowest
    const heaviest = first ? Math.max(0, ...first.options.map((o) => o.weight_g ?? 0)) || null : null;
    const prices = (first?.options ?? [])
      .filter((o) => o.shop_price_paise != null)
      .map((o) => previewCents(o.shop_price_paise, o.weight_g ?? heaviest, first.heavy_item, row.markup, rate, row.type))
      .filter((c) => c != null);
    const next = first && verdict.startsWith('match') && prices.length ? Math.min(...prices) : null;
    return [row.type, row.row, row.name, verdict, l.map((x) => x.id).join(' '), first?.status, row.shopPaise / 100,
      shop == null ? '' : shop / 100, row.none ? '' : (row.markup ?? 'as it is'), usd(first?.price_cents), usd(next),
      usd(row.finalCents)].map(cell).join(',');
  }),
].join('\n');
const out = flag('out') ?? `_local/claude-outputs/finance-prices-${new Date().toISOString().replace(/[:.]/g, '-')}.csv`;
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, report + '\n', 'utf8');
console.log(`Report: ${out}`);

if (!apply) {
  console.log('\nNothing written. Look at the report, then run again with --apply.');
  process.exit(0);
}
// finance's price replaces one set by hand: first back to automatic, then its markup prices it with its options
for (let i = 0; i < setAuto.length; i += BATCH)
  await retry('automatic', () => db.from('products').update({ price_auto: true }).in('id', setAuto.slice(i, i + BATCH)));
let changed = 0;
for (let i = 0; i < setMarkups.length; i += BATCH) {
  changed += await retry('markups', () => db.rpc('ops_set_markups', { p_items: setMarkups.slice(i, i + BATCH) }));
  console.log(`Markups: ${Math.min(i + BATCH, setMarkups.length)} of ${setMarkups.length} sent, ${changed} changed and re-priced.`);
}
if (changed || setAuto.length) {
  await retry('refresh', () => db.rpc('ops_prices_changed'));
  console.log("Asked the website to refresh the store's pages once.");
}
console.log('Done.');
