import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  approvedBrands,
  isBlinkitShelfEnd,
  isSellingAisle,
  packsCell,
  readBlinkitShelfPage,
  readBlinkitShelves,
  sortShelfItem,
  statesWithFoods,
  type BlinkitShelf,
  type BlinkitShelfProduct,
} from '@repo/shared/sourcing/auto';

import { call, NO_ANSWER, openBlinkit, reload, type Where } from '../../blinkit-recipes/src/blinkit';

import { ROOT } from './env';
import { log } from './log';

import type { Page } from 'playwright';

/**
 * `pnpm sourcing shelf --shop blinkit --city ahmedabad` (D-240): everything Blinkit sells at a state store's own spot, sorted
 * for its state, into one CSV for the founder to go through. Read-only: nothing goes to the store, the database or R2.
 *
 * As the recipes tool (D-229): one page in a real Chrome window, off-screen, then Blinkit's own JSON from inside it, one call
 * every 1.5 – 2.25 s, longer waits when it refuses, stopping after six. Each shelf read whole is kept in a .jsonl, so the same
 * command goes on after a stop; `--again` starts over.
 */

const OUT = join(ROOT, 'out');
const TARGETS = join(ROOT, 'targets');
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
/** More answers than any shelf has: only a stop for a list that never ends. */
const MOST_PAGES = 150;

export const SHELF_COLUMNS = [
  'mark', 'founder', 'why', 'type', 'category', 'name', 'brand', 'pack', 'grams', 'price_inr', 'mrp_inr', 'in_stock',
  'aisle', 'shelf', 'kind', 'other_packs', 'product_id', 'url', 'photo',
] as const;

const cell = (v: unknown): string => {
  const s = v === null || v === undefined ? '' : String(v);
  // a cell a spreadsheet would run as a formula is text
  const safe = /^[=+@-]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export interface ShelfOptions {
  city: string;
  state: string;
  where: Where;
  allAisles: boolean;
  again: boolean;
  /** Only this many shelves (a first try). */
  limit: number;
  pace: number;
}

interface Kept {
  shelf: BlinkitShelf;
  products: BlinkitShelfProduct[];
}

function kept(file: string): Map<string, Kept> {
  const map = new Map<string, Kept>();
  if (!existsSync(file)) return map;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try {
      const k = JSON.parse(line) as Kept;
      map.set(keyOf(k.shelf), k);
    } catch {
      log('shelf: a half-written line is skipped; its shelf is read again');
    }
  }
  return map;
}
const keyOf = (s: BlinkitShelf): string => `${s.collection}/${s.group}`;

/** Refusals wait longer each time (30 s, 60, 120 … 10 min), six in a row end the run; no internet is tried for two hours. */
function patience(page: Page): { ok(): void; failed(status: number): Promise<boolean> } {
  let fails = 0;
  let silentSince = 0;
  return {
    ok() {
      fails = 0;
      silentSince = 0;
    },
    async failed(status) {
      if (status === NO_ANSWER) {
        silentSince ||= Date.now();
        if (Date.now() - silentSince > 2 * 3600_000) return false;
        log('shelf: no answer (the internet is down?): trying again in 30 s');
        await sleep(30_000);
        await reload(page).catch(() => undefined);
        return true;
      }
      fails += 1;
      if (fails > 6) return false;
      const wait = Math.min(600, 30 * 2 ** (fails - 1));
      log(`shelf: Blinkit answered ${status}: waiting ${wait} s (try ${fails} of 6)`);
      await sleep(wait * 1000);
      if (fails >= 2) await reload(page).catch(() => undefined);
      return true;
    },
  };
}

/** The headings and shelf links of blinkit.com/categories, as it draws them. */
async function shelvesOf(page: Page): Promise<BlinkitShelf[]> {
  await page.goto('https://blinkit.com/categories', { waitUntil: 'domcontentloaded', timeout: 60_000 });
  // the page draws its links bit by bit: read once their number has stood still for two seconds
  let count = 0;
  for (let still = 0, tries = 0; still < 2 && tries < 60; tries++) {
    await sleep(1000);
    const now = await page.$$eval('a[href^="/dc/"]', (els) => els.length);
    still = now > 0 && now === count ? still + 1 : 0;
    count = now;
  }
  const marks = await page.$$eval('h2, a[href^="/dc/"]', (els) =>
    els.map((el) => [el.tagName.toLowerCase(), el.textContent ?? '', el.getAttribute('href') ?? '']),
  );
  return readBlinkitShelves(marks);
}

export async function readShelves(profile: string, o: ShelfOptions): Promise<string> {
  mkdirSync(OUT, { recursive: true });
  const keep = join(OUT, `shelf-blinkit-${o.city}.jsonl`);
  if (o.again) writeFileSync(keep, '');
  const done = kept(keep);
  log(`shelf: ${o.city} (${o.where.lat}, ${o.where.lon})${done.size ? `, ${done.size} shelves already read (--again starts over)` : ''}`);
  const { context, page } = await openBlinkit(profile, o.where);
  let stopping = false;
  process.once('SIGINT', () => {
    stopping = true;
    log('shelf: stopping after this shelf (Ctrl+C again stops at once); the same command goes on from here');
    process.once('SIGINT', () => process.exit(130));
  });
  let refused = false;
  try {
    const all = await shelvesOf(page);
    // 307 on 2026-12-24: a handful means the page did not come up whole, and a short list must not pass for the city's
    if (all.length < 100) throw new Error(`Blinkit's categories page listed only ${all.length} shelves: try again, or it has changed`);
    const wanted = all.filter((s) => o.allAisles || isSellingAisle(s.aisle));
    const todo = wanted.filter((s) => !done.has(keyOf(s))).slice(0, o.limit);
    log(`shelf: ${all.length} shelves on Blinkit, ${wanted.length} in the aisles IWC can sell from${o.allAisles ? ' (all of them, as asked)' : ''}, ${todo.length} to read`);
    const wait = patience(page);
    for (const [i, shelf] of todo.entries()) {
      if (stopping || refused) break;
      const found = new Map<string, BlinkitShelfProduct>();
      let path: string | null =
        `/v1/layout/listing_widgets?collection_uuid=${encodeURIComponent(shelf.collection)}&collection_group_id=${shelf.group}`;
      let whole = false;
      for (let n = 0; n < MOST_PAGES && path; n++) {
        const a = await call(page, o.where, path, {});
        if (found.size && a.status === 200 && isBlinkitShelfEnd(a.json)) {
          wait.ok();
          whole = true;
          break;
        }
        const read = a.status === 200 ? readBlinkitShelfPage(a.json) : null;
        if (!read) {
          if (await wait.failed(a.status === 200 ? 598 : a.status)) {
            n -= 1;
            continue;
          }
          refused = true;
          break;
        }
        wait.ok();
        const before = found.size;
        for (const p of read.products) if (!found.has(p.productId)) found.set(p.productId, p);
        // the same products again: the list has gone round
        path = found.size === before ? null : read.next;
        whole = path === null;
        await sleep(o.pace + Math.random() * o.pace * 0.5);
      }
      if (refused) break;
      if (!whole) log(`shelf: ${shelf.shelf} has more than ${MOST_PAGES} answers: what was read is kept`);
      const row: Kept = { shelf, products: [...found.values()] };
      appendFileSync(keep, `${JSON.stringify(row)}\n`);
      done.set(keyOf(shelf), row);
      log(`[${i + 1}/${todo.length}] ${shelf.aisle} · ${shelf.shelf}: ${found.size} products`);
    }
    if (refused) log('shelf: Blinkit keeps refusing: stopped. Run it again later, it goes on from here.');
  } finally {
    await context.close().catch(() => undefined);
  }
  return writeShelfCsv(o.city, o.state, [...done.values()]);
}

/** The sorted CSV, a product once: under the first shelf it was found on; the state's own first, then the rest by aisle. */
export function writeShelfCsv(city: string, state: string, shelves: Kept[]): string {
  const list = join(TARGETS, `${state}-brands.csv`);
  const { brands, waiting } = existsSync(list) ? approvedBrands(readFileSync(list, 'utf8')) : { brands: [], waiting: 0 };
  if (waiting) log(`shelf: ${waiting} brands in targets/${state}-brands.csv wait for the founder's yes and are not used`);
  if (!statesWithFoods.includes(state)) log(`shelf: no food words for ${state} yet (packages/shared/src/sourcing/auto/shelf.ts): only its brands mark its own`);
  const seen = new Set<string>();
  const rows = shelves.flatMap(({ shelf, products }) =>
    products.flatMap((p) => {
      if (seen.has(p.productId)) return [];
      for (const x of [p, ...p.otherPacks]) seen.add(x.productId);
      const s = sortShelfItem({ ...p, aisle: shelf.aisle, shelf: shelf.shelf }, { slug: state, brands });
      return [{ p, shelf, s }];
    }),
  );
  const rank = { own: 0, everyday: 1, everywhere: 1, skip: 2 } as const;
  rows.sort((a, b) => rank[a.s.mark] - rank[b.s.mark] || a.shelf.aisle.localeCompare(b.shelf.aisle) || a.p.name.localeCompare(b.p.name));
  const rupees = (paise: number | null): number | string => (paise === null ? '' : paise / 100);
  const lines = rows.map(({ p, shelf, s }) =>
    [
      s.mark, '', s.why, s.type, s.category, p.name, p.brand, p.pack, p.grams, rupees(p.pricePaise), rupees(p.mrpPaise),
      p.inStock === null ? '' : p.inStock ? 'yes' : 'no', shelf.aisle, shelf.shelf, p.kind,
      packsCell(p.otherPacks), p.productId, p.url, p.image,
    ].map(cell).join(','),
  );
  // the time too: a second run the same day must not write over the file the founder is going through
  const file = join(OUT, `shelf-blinkit-${city}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.csv`);
  writeFileSync(file, `\uFEFF${SHELF_COLUMNS.join(',')}\n${lines.join('\n')}\n`);
  const n = (m: string): number => rows.filter((r) => r.s.mark === m).length;
  if (!rows.length) log('shelf: nothing was read');
  log(`shelf: ${rows.length} products: ${n('own')} the state's own, ${n('everyday')} everyday, ${n('skip')} skipped → ${file}`);
  log('shelf: go through it: in the "founder" column type everywhere beside an everyday piece for the whole store (everyday alone: only on the state\'s page), or own, everyday or skip where the mark is wrong; then shelf-import it.');
  return file;
}
