/**
 * Blinkit's recipes, whole (D-221): every recipe on blinkit.com/recipes with its photo's file name, words, times,
 * servings, steps and nutrition, and under each ingredient every product Blinkit offers for it with its pack weight,
 * price and other packs. Local files only (`out/`): nothing goes to the store, the database or R2.
 *
 * Usage (from C:\kod\root):  pnpm recipes:blinkit [--limit 50] [--only 53949,52063] [--again] [--pace 1500]
 *                            [--lat 28.4131564 --lon 77.0726806 --locality 1849] [--fill mumbai,bengaluru] [--export]
 * --fill: the recipes that name an ingredient the first store had none of, read again from those cities; only the
 * missing ingredients are added, marked with the city.
 * A run carries on where the last stopped (recipes.jsonl); --again reads the named or all recipes once more.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  fillBlinkitRecipe,
  ingredientsWithoutProducts,
  packWeight,
  readBlinkitRecipe,
  readBlinkitRecipeList,
  type BlinkitRecipe,
  type BlinkitRecipeCard,
} from '@repo/shared/sourcing/auto';

import { call, NO_ANSWER, openBlinkit, reload, type Where } from './blinkit';
import { writeTables, type Row } from './export';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = process.env.IWC_BLINKIT_RECIPES_OUT ?? join(HERE, '..', 'out');
const PROFILE = process.env.IWC_BLINKIT_PROFILE ?? join(HERE, '..', '.profile');
const LIST = join(OUT, 'list.json');
const JSONL = join(OUT, 'recipes.jsonl');

const args = process.argv.slice(2);
const opt = (name: string): string | null => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? (args[i + 1] ?? null) : null;
};
const limit = Number(opt('limit') ?? Infinity);
const only = opt('only')?.split(',').map((s) => Number(s.trim())).filter(Number.isInteger) ?? null;
const again = args.includes('--again');
const pace = Math.max(800, Number(opt('pace') ?? 1500));
// Gurugram by default; pass the hub's spot to see what its dark store offers
const here: Where = {
  lat: opt('lat') ?? '28.4131564',
  lon: opt('lon') ?? '77.0726806',
  locality: opt('locality') ?? (opt('lat') ? null : '1849'),
};

/** Blinkit's bigger cities, for --fill. */
const CITIES: Record<string, Where> = {
  mumbai: { lat: '19.1136', lon: '72.8697', locality: null },
  bengaluru: { lat: '12.9352', lon: '77.6245', locality: null },
  delhi: { lat: '28.5677', lon: '77.2433', locality: null },
};

/** `tried`: the cities the fill pass already asked for this recipe. */
type Saved = (BlinkitRecipe & { tried?: string[] }) | { id: number; missing: true; at: string };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const now = () => new Date().toISOString().slice(11, 19);
const log = (s: string) => console.log(`${now()} ${s}`);

function saved(): Map<number, Saved> {
  const map = new Map<number, Saved>();
  if (!existsSync(JSONL)) return map;
  for (const line of readFileSync(JSONL, 'utf8').split('\n'))
    if (line.trim())
      try {
        const r = JSON.parse(line) as Saved;
        map.set(r.id, r); // a later line (--again) wins
      } catch {
        log('a half-written line in recipes.jsonl is skipped; its recipe is read again');
      }
  return map;
}

function exportAll(): void {
  const cards = existsSync(LIST) ? (JSON.parse(readFileSync(LIST, 'utf8')) as BlinkitRecipeCard[]) : [];
  const byId = new Map(cards.map((c) => [c.id, c]));
  const rows: Row[] = [...saved().values()]
    .filter((r): r is BlinkitRecipe => !('missing' in r))
    .map((r) => ({ ...r, card: byId.get(r.id) ?? null }))
    .map((r) => {
      // weights worked out again from the pack's words, so a better reader needs no new run
      for (const p of [...r.lines.flatMap((l) => l.products), ...r.tools].flatMap((p) => [p, ...p.otherPacks]))
        Object.assign(p, packWeight(p.pack) ?? { grams: null, liquid: false });
      return r;
    })
    .sort((a, b) => (cards.indexOf(a.card!) + 1 || 1e9) - (cards.indexOf(b.card!) + 1 || 1e9));
  const n = writeTables(OUT, rows);
  log(`tables written to ${OUT}: ${n.recipes} recipes, ${n.lines} ingredient-product rows, ${n.products} products`);
}

/**
 * Blinkit refused or broke: wait longer each time, reopen the page from the second, give up after the sixth. No answer
 * at all is the internet, not a refusal: try every 30 s or so for two hours, reopening the page each time.
 */
class Patience {
  private fails = 0;
  private silentSince = 0;
  ok(): void {
    if (this.silentSince) log('back online');
    this.fails = 0;
    this.silentSince = 0;
  }
  async failed(status: number, reopen: () => Promise<void>): Promise<boolean> {
    if (status === NO_ANSWER) {
      if (!this.silentSince) {
        this.silentSince = Date.now();
        log('no answer (the internet is down?): trying every 30 s for up to two hours');
      }
      if (Date.now() - this.silentSince > 2 * 3600_000) return false;
      await sleep(30_000);
      await reopen().catch(() => undefined);
      return true;
    }
    this.fails += 1;
    if (this.fails > 6) return false;
    const wait = Math.min(600, 30 * 2 ** (this.fails - 1));
    log(`Blinkit answered ${status}: waiting ${wait} s (try ${this.fails} of 6)`);
    await sleep(wait * 1000);
    if (this.fails >= 2) await reopen().catch((e: Error) => log(`reopening failed: ${e.message}`));
    return true;
  }
}

/** The recipes with gaps, read from another city; its lines for the missing ingredients join the saved recipe. */
async function fill(city: string): Promise<void> {
  const where = CITIES[city];
  if (!where) throw new Error(`--fill knows ${Object.keys(CITIES).join(', ')}, not "${city}"`);
  const todo = [...saved().values()]
    .filter((r): r is BlinkitRecipe & { tried?: string[] } => !('missing' in r))
    .filter((r) => (only ? only.includes(r.id) : true))
    .filter((r) => !r.tried?.includes(city) && ingredientsWithoutProducts(r).length > 0)
    .slice(0, limit);
  log(`${city}: ${todo.length} recipes name an ingredient without products`);
  if (todo.length === 0) return;
  const { context, page } = await openBlinkit(PROFILE, where);
  const patience = new Patience();
  let added = 0;
  try {
    for (let i = 0; i < todo.length; i++) {
      const r = todo[i]!;
      const a = await call(page, where, `/v1/layout/usecase/${r.id}`);
      if (a.status !== 200 && a.status !== 404) {
        if (await patience.failed(a.status, () => reload(page))) { i--; continue; }
        log('Blinkit keeps refusing: stopped. Run again later, it carries on from here.');
        break;
      }
      patience.ok();
      const other = a.status === 200 ? readBlinkitRecipe(r.id, a.json) : null;
      const next = other ? fillBlinkitRecipe(r, other, city) : r;
      const n = next.lines.length - r.lines.length;
      added += n;
      appendFileSync(JSONL, JSON.stringify({ ...next, tried: [...(r.tried ?? []), city] } satisfies Saved) + '\n');
      log(`[${i + 1}/${todo.length}] ${r.name}: ${n ? `+ ${next.lines.filter((l) => !r.lines.includes(l)).map((l) => l.item).join(', ')}` : 'nothing new'}`);
      await sleep(pace + Math.random() * pace * 0.5);
    }
  } finally {
    await context.close().catch(() => undefined);
    log(`${city}: ${added} ingredients added`);
  }
}

async function main(): Promise<void> {
  mkdirSync(OUT, { recursive: true });
  if (args.includes('--export')) return exportAll();
  if (args.includes('--fill')) {
    try {
      for (const city of (opt('fill') ?? 'mumbai,bengaluru').split(',')) await fill(city.trim().toLowerCase());
    } finally {
      exportAll();
    }
    return;
  }
  const where = here;

  log(`opening Blinkit (location ${where.lat}, ${where.lon})`);
  const { context, page } = await openBlinkit(PROFILE, where);
  const patience = new Patience();
  const reopen = () => reload(page);
  let stopped = false;
  process.on('SIGINT', () => {
    stopped = true;
    log('stopping after this recipe (Ctrl+C again to quit at once)');
    process.once('SIGINT', () => process.exit(130));
  });

  try {
    // the list: 200 a page, a few calls
    const cards: BlinkitRecipeCard[] = [];
    let token: string | null = null;
    for (;;) {
      const body = { type: 'web_seo', kind: 'dish', page_size: 200, ...(token ? { page_token: token } : {}) };
      const a = await call(page, where, '/v1/usecases', body);
      if (a.status !== 200) {
        if (await patience.failed(a.status, reopen)) continue; // the same page again
        throw new Error(`the recipe list stopped at ${cards.length}: Blinkit keeps answering ${a.status}`);
      }
      patience.ok();
      const pageOf = readBlinkitRecipeList(a.json);
      cards.push(...pageOf.cards);
      token = pageOf.cards.length ? pageOf.next : null;
      await sleep(pace);
      if (!token) break;
    }
    const unique = [...new Map(cards.map((c) => [c.id, c])).values()];
    writeFileSync(LIST, JSON.stringify(unique, null, 1));
    log(`${unique.length} recipes on Blinkit's list`);

    const done = saved();
    const todo = unique
      .filter((c) => (only ? only.includes(c.id) : true))
      .filter((c) => again || !done.has(c.id))
      .slice(0, limit);
    log(`${todo.length} to read (${done.size} already in recipes.jsonl), one every ~${(pace / 1000).toFixed(1)} s`);

    let read = 0;
    let emptyInARow = 0;
    for (let i = 0; i < todo.length && !stopped; i++) {
      const card = todo[i]!;
      const a = await call(page, where, `/v1/layout/usecase/${card.id}`);
      if (a.status !== 200 && a.status !== 404) {
        if (await patience.failed(a.status, reopen)) { i--; continue; }
        log('Blinkit keeps refusing: stopped. Run again later, it carries on from here.');
        break;
      }
      patience.ok();
      const recipe = a.status === 200 ? readBlinkitRecipe(card.id, a.json) : null;
      const row: Saved = recipe ?? { id: card.id, missing: true, at: new Date().toISOString() };
      appendFileSync(JSONL, JSON.stringify(row) + '\n');
      read += 1;
      if (!recipe) log(`[${i + 1}/${todo.length}] ${card.name} (${card.id}): no recipe on its page, noted`);
      else {
        const products = recipe.lines.reduce((n, l) => n + l.products.length, 0);
        log(`[${i + 1}/${todo.length}] ${recipe.name}: ${recipe.lines.length} ingredients, ${products} products, ${recipe.steps.length} steps`);
        emptyInARow = recipe.lines.length && !products ? emptyInARow + 1 : 0;
        if (emptyInARow === 3) {
          log('three recipes in a row with no products: Blinkit may not deliver to this location (--lat/--lon). Stopped.');
          break;
        }
      }
      await sleep(pace + Math.random() * pace * 0.5);
    }
    log(`read ${read} recipe pages this run`);
  } finally {
    await context.close().catch(() => undefined);
    exportAll(); // what was read becomes tables however the run ended
  }
}

main().catch((e: Error) => {
  console.error(e.message);
  process.exit(1);
});
