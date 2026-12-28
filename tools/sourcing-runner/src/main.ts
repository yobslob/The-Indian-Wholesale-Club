import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PRODUCT_TYPES } from '@repo/shared/domain';

import { openBrowser, profileFor } from './browser';
import { PhotoBudget, startBudget } from './budget';
import { ITEM_PAGES_PER_LISTING, runLooks, undoLooks } from './looks';
import { runChecks } from './check';
import { sortNewClothing } from './classes';
import { claimOnly } from './claim';
import { DEFAULT_SHOPS, type RunContext } from './context';
import { Db } from './db';
import { ROOT, loadEnv } from './env';
import { findForTarget } from './find';
import { weighFood } from './food';
import { weighHome, weighStateHome } from './home';
import { Lanes } from './lanes';
import { checkLiquids } from './liquids';
import { errorText, log, setLogTag, ShopStats } from './log';
import { heapFull, heapText, isChild, keepRunning, RESTART_CODE } from './memory';
import { describeNetError, resolveOverHttps } from './net';
import { placeOf, placeProfile, standFor, type Place } from './place';
import { Redo } from './redo';
import { readShelves } from './shelf';
import { importShelf } from './shelf-import';
import {
  emptyTotals,
  progressOf,
  saveProgress,
  totalsText,
  verifyCsv,
  verifyPage,
  type VerifyOptions,
} from './verify';
import { fillWeights } from './weights';

import type { Env } from './env';
import type { ProductType } from '@repo/shared/domain';
import type { SourcingPlan } from '@repo/shared/sourcing/auto';
import type { BrowserContext } from 'playwright';

/**
 * The sourcing runner (D-118). On a PC in India:
 *   pnpm sourcing setup [--type food]    open every shop once to set the hub's delivery address (kept in the profile;
 *                                        --type: that runner's own profile, which a plain setup does not reach)
 *   pnpm sourcing run                    the weekly checks that are due, then the queued targets
 *   pnpm sourcing run --checks           only the checks      (--targets: only the targets)
 *   pnpm sourcing run --type clothing --shops nishorama.com    one product type (and shop) only, so two runners
 *                                        can run at once in two terminals, each with its own browser profile
 *   pnpm sourcing run --targets --photo-gb 1.8    at most 1.8 GB of new photos in the store this run (D-171)
 *   pnpm sourcing run --targets --only "Gujarat:" --place ahmedabad --pin <pincode>    for a state's own store (D-240): the
 *                                        shops deliver there, the new pieces ship from it and stay drafts (place.ts); only
 *                                        the queued targets whose names begin so (claim.ts)
 *   pnpm sourcing run --weights          only clothing by class (D-132) and the weights listings lack (D-129; `run`
 *                                        ends with them too)
 *   pnpm sourcing classes                only clothing by class (D-132): no browser, no shops, no new listings
 *   pnpm sourcing food [--all]           only food's packed weights (D-133): no browser, no shops, no new listings
 *   pnpm sourcing home [--dry] [--all]   only home weights from each option's own page (D-134; --dry: home-weights.csv)
 *   pnpm sourcing liquids [--dry]        only the liquid check (D-135): liquids archived, shown as coming soon
 *   pnpm sourcing try "kasuri methi" --type food    a dry run: what it would add, nothing written
 *   pnpm sourcing doctor                 tests the road to Supabase and the worker sign-in
 *   pnpm sourcing verify --type food     every listing's own shop pages read once: stock (sold out where no shop has
 *                                        it), the pack's weight and the shop's title (README.md §Verify)
 * Windows Task Scheduler runs `run` once a day (README.md).
 */

const SETUP_PAGES = [
  'https://blinkit.com/',
  'https://www.zepto.com/',
  'https://www.swiggy.com/instamart',
  'https://www.bigbasket.com/',
  'https://www.amazon.in/',
  'https://www.flipkart.com/',
  'https://www.myntra.com/',
  'https://newme.asia/',
  'https://www.savana.com/',
];

async function setup(args: string[]): Promise<void> {
  const env = loadEnv(false);
  const type = PRODUCT_TYPES.find((t) => t === flag(args, '--type')) ?? null;
  // a runner with --type browses with its own copy of the profile (profileFor): set up that one
  const context = await openBrowser(env, {
    images: true,
    profile: profileFor(env, type),
  });
  for (const url of SETUP_PAGES) await (await context.newPage()).goto(url).catch(() => undefined);
  log(
    'Set the hub address (or its pincode) on each tab, then close the browser. The profile keeps it.',
  );
  await new Promise<void>((resolve) => context.on('close', () => resolve()));
}

/** What stands between this PC and IWC's database: DNS, public DNS, HTTPS, the worker sign-in. */
async function doctor(): Promise<number> {
  const env = loadEnv(true);
  const host = new URL(env.IWC_SUPABASE_URL).hostname;
  log(`database: ${host} (the project in Supabase → Project Settings must have this URL)`);
  const { lookup } = await import('node:dns/promises');
  const step = async (name: string, work: () => Promise<string>): Promise<boolean> => {
    try {
      log(`ok    ${name}: ${await work()}`);
      return true;
    } catch (error) {
      log(`FAIL  ${name}: ${describeNetError(error)}`);
      return false;
    }
  };
  await step("this network's DNS", async () =>
    (await lookup(host, { all: true })).map((a) => a.address).join(', '),
  );
  await step('public DNS (Cloudflare/Google)', async () =>
    (await resolveOverHttps(host)).join(', '),
  );
  await step('Supabase over HTTPS', async () => {
    const res = await fetch(`${env.IWC_SUPABASE_URL}/auth/v1/health`, {
      headers: { apikey: env.IWC_SUPABASE_ANON_KEY },
      signal: AbortSignal.timeout(15_000),
    });
    return `HTTP ${res.status}`;
  });
  const signedIn = await step('worker sign-in (with public DNS if needed)', async () => {
    await Db.signIn(env);
    return 'signed in as the worker';
  });
  return signedIn ? 0 : 1;
}

const flag = (args: string[], name: string): string | null =>
  args.includes(name) ? (args[args.indexOf(name) + 1] ?? null) : null;

async function run(args: string[]): Promise<number> {
  const env = loadEnv(true);
  const started = new Date();
  const type = (PRODUCT_TYPES as readonly string[]).includes(flag(args, '--type') ?? '')
    ? (flag(args, '--type') as ProductType)
    : null;
  if (args.includes('--type') && !type)
    throw new Error(`--type is one of ${PRODUCT_TYPES.join(', ')}`);
  const site =
    flag(args, '--shops')
      ?.replace(/^https?:\/\/(www\.)?/, '')
      .replace(/\/.*$/, '') ?? null;
  if (site && !type)
    throw new Error('--shops needs --type (for example: --type clothing --shops nishorama.com)');
  const at = placeOf(args);
  // the weekly checks and the weight searches are about the hub's pieces: read at another place, their stock would be wrong
  if (at && !args.includes('--targets')) throw new Error('--place needs --targets: only new pieces are looked for there');
  const only = flag(args, '--only')?.trim() || null;
  // a run takes every waiting target of its type: without this the hub's own would be bought to this store
  if (at && !only) throw new Error('--place needs --only "Gujarat:" (how the names of this store\'s targets begin)');
  if (only && !args.includes('--targets')) throw new Error('--only needs --targets');
  setLogTag([at?.name, type, site].filter(Boolean).join(' '));
  const db = await Db.signIn(env);
  const store = at ? (await db.places()).find((p) => p.slug === at.name) : null;
  if (at && !store) throw new Error(`save the store in ${at.name} first (Admin → States): its pieces must say where they ship from`);
  const spot: Place | null = at && store ? { ...at, lat: at.lat ?? (store.lat ? String(store.lat) : null), lon: at.lon ?? (store.lon ? String(store.lon) : null) } : null;
  const weightsOnly = args.includes('--weights');
  const plan = await db.plan(args.includes('--targets') || weightsOnly ? 0 : 400, { type, site });
  const targets =
    args.includes('--checks') || weightsOnly
      ? []
      : only
        ? await claimOnly(only, plan.targets, async () => (await db.plan(0, { type, site })).targets, (id) =>
            db.releaseTarget(id, null),
          )
        : plan.targets;
  log(
    `run: ${plan.checks.length} checks due, ${targets.length} targets, ${plan.shops.length} shops`,
  );
  // D-149: claimed targets not yet searched go back to the queue when the run is stopped (Ctrl+C), instead of
  // waiting six hours as "being searched"
  const unsearched = new Set(targets.map((t) => t.id));
  let stopping = false;
  const stop = (): void => {
    if (stopping) process.exit(130);
    stopping = true;
    log(`stopping: ${unsearched.size} target${unsearched.size === 1 ? '' : 's'} back to the queue`);
    // the targets handed back so far first (flushReleases ends the holding), then the ones not reached
    void db
      .flushReleases()
      .then(() =>
        Promise.all(
          [...unsearched].map((id) => db.releaseTarget(id, 'the run was stopped; searched again next run')),
        ),
      )
      .finally(() => process.exit(130));
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  const context = await openBrowser(env, {
    images: false,
    profile: spot ? placeProfile(env, spot, type) : profileFor(env, type),
  });
  if (spot)
    await standFor(context, spot).catch(async (error: unknown) => {
      await context.close();
      await Promise.all([...unsearched].map((id) => db.releaseTarget(id, 'the shops did not take the address; searched again next run')));
      throw error;
    });
  const ctx: RunContext = {
    db,
    store: store ? { slug: store.slug, state: store.state } : null,
    plan,
    lanes: new Lanes(context),
    stats: new ShopStats(),
    known: new Set(plan.known),
    now: started,
    // D-168: only a run that adds listings needs the photo redo service
    redo: targets.length ? await Redo.start(db) : null,
    budget: PhotoBudget.load(),
  };
  if (ctx.budget) log(`run: photo budget ${ctx.budget.text()}`);
  const spent = (): boolean => {
    if (!ctx.budget?.spent) return false;
    log(`run: photo budget spent (${ctx.budget.text()}): no new listings this run`);
    return true;
  };
  let added = 0;
  let errors = 0;
  let full = false;
  try {
    const checks =
      plan.checks.length && !weightsOnly
        ? await runChecks(ctx)
        : { products: 0, prices: 0, stock: 0, held: 0, errors: 0 };
    errors += checks.errors;
    // three targets at a time: each already spreads over every shop. A shop's collection ("collection:kurtis") goes
    // alone: its copies (kurtis 1 of 6, 2 of 6…) would otherwise race for the same first pieces.
    const lanes = (t: (typeof targets)[number]): string =>
      /^collection:/i.test(t.query.trim()) ? `collection ${t.query.trim().toLowerCase()}` : t.id;
    const searchAll = async (list: typeof targets): Promise<void> => {
      for (let i = 0; i < list.length && !stopping && !heapFull() && !spent();) {
        const batch: typeof targets = [];
        while (i < list.length && batch.length < 3 && !batch.some((t) => lanes(t) === lanes(list[i]!)))
          batch.push(list[i++]!);
        const found = await Promise.all(
          batch.map((t) =>
            findForTarget(ctx, t)
              .catch(async (error) => {
                errors += 1;
                log(`target "${t.name}" failed: ${errorText(error)}`);
                await db.releaseTarget(t.id, `the search stopped: ${errorText(error)}`);
                return 0;
              })
              .finally(() => unsearched.delete(t.id)),
          ),
        );
        added += found.reduce((a, b) => a + b, 0);
      }
    };
    // D-158 (founder 2026-10-24: "I will just add the csv and run it one time"): one run takes every queued target,
    // claim after claim (Settings' targets per run is the size of each claim), until none is left. A target handed
    // back during the run waits until it ends (db.holdReleases), so the next claim does not take it again at once.
    db.holdReleases();
    const seen = new Set(targets.map((t) => t.id));
    let searched = targets.length;
    try {
      await searchAll(targets);
      while (!only && targets.length && !stopping && !heapFull() && !spent()) {
        const next = await db.plan(0, { type, site });
        for (const key of next.known) ctx.known.add(key);
        const fresh = next.targets.filter((t) => !seen.has(t.id));
        if (!fresh.length) break;
        for (const t of fresh) {
          seen.add(t.id);
          unsearched.add(t.id);
        }
        searched += fresh.length;
        log(`next claim: ${fresh.length} more targets (${searched} this run, ${heapText()})`);
        await searchAll(fresh);
      }
    } finally {
      await db.flushReleases();
    }
    // memory.ts: near Node's memory limit a fresh runner takes over; the targets not searched go back to the queue
    full = !stopping && heapFull();
    // D-171: the photo budget spent: the targets not reached wait for the next run (with more space)
    if (!stopping && !full && ctx.budget?.spent && unsearched.size) {
      await Promise.all(
        [...unsearched].map((id) => db.releaseTarget(id, "the run's photo budget (--photo-gb) was spent")),
      );
    }
    if (full) {
      log(`run: ${heapText()}: ${unsearched.size} targets back to the queue for a fresh runner`);
      await Promise.all(
        [...unsearched].map((id) => db.releaseTarget(id, 'handed to a fresh runner (memory)')),
      );
    }
    // D-132: new clothing by class first (its weight is then settled); D-129: the weights the rest lack; D-133: then
    // food's packed weights (also from the net quantities the page search found)
    const onlyOne = full || args.includes('--checks') || args.includes('--targets');
    const classed = onlyOne || (type && type !== 'clothing') ? 0 : await sortNewClothing(db);
    // D-134: home from each option's own page first (the D-129 search below then skips home)
    const home =
      onlyOne || (type && type !== 'home') ? 0 : await weighHome(ctx, { limit: 40, dry: false });
    const weights = onlyOne ? 0 : await fillWeights(ctx, 40, type);
    // D-135: liquids out of sale (shown as coming soon) before their weights matter
    const liquid = onlyOne || type === 'clothing' ? 0 : await checkLiquids(db, { dry: false });
    const packed = onlyOne || (type && type !== 'food') ? 0 : await weighFood(db);
    await db.logRun({
      started_at: started.toISOString(),
      targets_searched: searched,
      listings_added: added,
      products_checked: checks.products,
      prices_changed: checks.prices,
      stock_changed: checks.stock,
      held: checks.held,
      errors,
      shops: ctx.stats.toJSON(),
    });
    log(
      `done: ${checks.products} checked (${checks.prices} prices, ${checks.stock} stock, ${checks.held} held), ${added} listings added, ${classed} clothing options weighed by class, ${liquid} liquids archived, ${packed} food options weighed, ${home} home options weighed, ${weights} weights found`,
    );
  } finally {
    await context.close();
  }
  return full ? RESTART_CODE : errors ? 1 : 0;
}

async function dryRun(args: string[]): Promise<void> {
  const flagValues = new Set(args.flatMap((a, i) => (a.startsWith('--') ? [i + 1] : [])));
  const query = args.find((a, i) => !a.startsWith('--') && !flagValues.has(i)) ?? '';
  const flag = (name: string): string | null =>
    args.includes(name) ? (args[args.indexOf(name) + 1] ?? null) : null;
  const match = flag('--match');
  const rupees = (name: string): number | null =>
    flag(name) ? Math.round(Number(flag(name)) * 100) || null : null;
  const type = PRODUCT_TYPES.find((t) => args.includes(t)) ?? 'food';
  if (query.length < 2)
    throw new Error(
      'Usage: pnpm sourcing try "<what to find>" --type food|clothing|home [--match words] [--shops myntra.com] [--min 600] [--max 1600] [--listings 3]',
    );
  const env = loadEnv(false);
  const plan: SourcingPlan = {
    settings: {
      max_delivery_days: 3,
      listings_per_target: 3,
      check_every_days: 7,
      qty_per_variant: 5,
      targets_per_run: 1,
      max_rise_pct: 60,
      max_drop_pct: 50,
      auto_publish: false,
    },
    shops: DEFAULT_SHOPS,
    targets: [],
    checks: [],
    known: [],
  };
  const spot = placeOf(args);
  const context = await openBrowser(env, {
    images: false,
    ...(spot ? { profile: placeProfile(env, spot, type) } : {}),
  });
  if (spot)
    await standFor(context, spot).catch(async (error: unknown) => {
      await context.close();
      throw error;
    });
  const ctx: RunContext = {
    db: null,
    plan,
    // a dry run rests a shop for itself only
    lanes: new Lanes(context),
    stats: new ShopStats(),
    known: new Set(),
    now: new Date(),
  };
  try {
    await findForTarget(ctx, {
      id: '00000000-0000-4000-8000-000000000000',
      name: query,
      query,
      must_match: match,
      product_type: type,
      category: 'dry-run',
      region: null,
      tier: null,
      sites: flag('--shops')?.split(',').filter(Boolean) ?? null,
      min_price_paise: rupees('--min'),
      max_price_paise: rupees('--max'),
      listings: Number(flag('--listings')) || null,
    });
    log(`shops: ${JSON.stringify(ctx.stats.toJSON())}`);
  } finally {
    await context.close();
  }
}

/** D-132: every clothing listing not yet sorted takes its class weight; nothing else runs. */
async function classes(): Promise<number> {
  const written = await sortNewClothing(await Db.signIn(loadEnv(true)));
  log(`done: ${written} clothing options weighed by class`);
  return 0;
}

const [command, ...args] = process.argv.slice(2);

/** D-133: every food listing not yet worked out takes its packed weight (`--all`: work them all out again). */
async function food(): Promise<number> {
  const written = await weighFood(await Db.signIn(loadEnv(true)), args.includes('--all'));
  log(`done: ${written} food options packed`);
  return 0;
}

/**
 * D-134: home weights alone, from each option's own page (`--dry`: nothing written, home-weights.csv to look at;
 * `--all`: read weights already read; `--limit 200`: listings per go, 40 by default; `--state gujarat`: that state's
 * pieces alone, all of them unless --limit says less, D-245). Its own browser profile.
 */
async function home(): Promise<number> {
  const state = flag(args, '--state');
  if (args.includes('--state') && (!state || args.includes('--dry') || args.includes('--all')))
    throw new Error('--state takes a state (gujarat) and goes without --dry and --all');
  const env = loadEnv(true);
  const db = await Db.signIn(env);
  const context = await openBrowser(env, {
    images: false,
    profile: profileFor(env, 'home'),
  });
  const ctx: RunContext = {
    db,
    plan: {
      settings: {
        max_delivery_days: 3,
        listings_per_target: 3,
        check_every_days: 7,
        qty_per_variant: 5,
        targets_per_run: 1,
        max_rise_pct: 60,
        max_drop_pct: 50,
        auto_publish: false,
      },
      shops: DEFAULT_SHOPS,
      targets: [],
      checks: [],
      known: [],
    },
    lanes: new Lanes(context),
    stats: new ShopStats(),
    known: new Set(),
    now: new Date(),
  };
  try {
    const limit = Number(flag(args, '--limit'));
    const n = state
      ? await weighStateHome(ctx, { state, limit: limit || Infinity })
      : await weighHome(ctx, {
          limit: limit || 40,
          dry: args.includes('--dry'),
          all: args.includes('--all'),
        });
    log(`done: ${n} home options weighed; shops: ${JSON.stringify(ctx.stats.toJSON())}`);
  } finally {
    await context.close();
  }
  return 0;
}

/** D-135: the liquid check alone (`--dry`: lists them, writes nothing; `--all`: checks checked ones again). */
async function liquids(): Promise<number> {
  const n = await checkLiquids(await Db.signIn(loadEnv(true)), {
    dry: args.includes('--dry'),
    all: args.includes('--all'),
  });
  log(`done: ${n} liquid listings ${args.includes('--dry') ? 'found' : 'archived'}`);
  return 0;
}
/**
 * D-194: each look of a live listing gets its own photo (`--dry-run`: reads and compares, writes only its CSV).
 * `--undo out/looks-….csv` takes a run back. One type per machine, at a quiet hour (docs/archive/plan-look-photos.md).
 */
async function looks(): Promise<number> {
  const env = loadEnv(true);
  const db = await Db.signIn(env);
  const undo = flag(args, '--undo');
  if (undo) {
    const { removed, untagged } = await undoLooks(db, undo);
    log(`done: ${removed} photos removed, ${untagged} tags taken off`);
    return 0;
  }
  const typeArg = flag(args, '--type');
  const types = typeArg === 'all' ? (['food', 'home', 'clothing'] as const) : PRODUCT_TYPES.filter((t) => t === typeArg);
  if (types.length === 0)
    throw new Error(
      'Usage: pnpm sourcing looks --type clothing|food|home|all [--until-done] [--limit 200] [--photo-gb 0.2] [--per-look 1] [--item-pages 4] [--site amazon.in] [--after <id>] [--from-start] [--dry-run] | --undo <csv>',
    );
  const gb = flag(args, '--photo-gb');
  const dryRun = args.includes('--dry-run');
  const untilDone = args.includes('--until-done');
  if (!dryRun && gb === null) throw new Error('--photo-gb is required: the photo store space this run may use, in GB (0.15)');
  startBudget(dryRun || gb === null ? null : Number(gb));
  // D-194: --until-done goes on where the last one stopped, type by type (out/looks-progress.json)
  const progressFile = join(ROOT, 'out', `looks-progress${dryRun ? '-dry' : ''}.json`);
  const progress: Record<string, string> = (() => {
    try {
      return args.includes('--from-start') ? {} : (JSON.parse(readFileSync(progressFile, 'utf8')) as Record<string, string>);
    } catch {
      return {};
    }
  })();
  const remember = (type: string, at: string | null): void => {
    if (!untilDone) return;
    if (at) progress[type] = at;
    else delete progress[type];
    writeFileSync(progressFile, JSON.stringify(progress, null, 2));
  };
  const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
  let after = flag(args, '--after');

  for (const type of types) {
    if (untilDone && !after && progress[type] === 'done') {
      log(`looks: ${type} was finished before (--from-start does it again)`);
      continue;
    }
    if (untilDone && !after && progress[type]) after = progress[type]!;
    let offline = 0;
    for (;;) {
      const context = await openBrowser(env, { images: false, profile: profileFor(env, type) });
      const ctx: RunContext = {
        db,
        plan: {
          settings: {
            max_delivery_days: 3,
            listings_per_target: 3,
            check_every_days: 7,
            qty_per_variant: 5,
            targets_per_run: 1,
            max_rise_pct: 60,
            max_drop_pct: 50,
            auto_publish: false,
          },
          shops: DEFAULT_SHOPS,
          targets: [],
          checks: [],
          known: [],
        },
        lanes: new Lanes(context),
        stats: new ShopStats(),
        known: new Set(),
        now: new Date(),
        budget: PhotoBudget.load(),
      };
      let t;
      try {
        t = await runLooks(ctx, db, {
          type,
          // until done: 200 listings a go, each with a fresh browser, so a long run stays light
          limit: untilDone ? 200 : Math.min(Number(flag(args, '--limit')) || 50, 500),
          perLook: Math.min(Math.max(Number(flag(args, '--per-look')) || 1, 1), 2),
          itemPages: Math.min(Math.max(Number(flag(args, '--item-pages')) || ITEM_PAGES_PER_LISTING, 0), 10),
          dryRun,
          site: flag(args, '--site'),
          after,
          siteUrl: env.IWC_SITE_URL,
        });
      } finally {
        await context.close();
      }
      log(
        `done: ${type}, ${t.listings} listings, ${t.tagged} tagged, ${t.added} added, ${t.skipped} skipped, ${(t.bytes / 1024 ** 3).toFixed(3)} GB` +
          (t.next && !t.ended ? `; go on with --after ${t.next}` : ''),
      );
      log(`shops: ${JSON.stringify(ctx.stats.toJSON())}`);
      remember(type, t.ended ? 'done' : t.next);
      if (!untilDone) return 0;
      if (t.stopped || t.blocked) {
        log(`looks: stopping (${t.stopped ?? 'a shop showed a robot check'}). The same command goes on from here.`);
        return 1;
      }
      if (t.offline) {
        // D-194: wait for the connection, up to an hour, then go on from the last listing finished
        if (++offline > 30) {
          log('looks: no connection for an hour. The same command goes on from here.');
          return 1;
        }
        log(`looks: waiting 2 minutes for the connection (${offline} of 30)`);
        after = t.next;
        await wait(120_000);
        continue;
      }
      offline = 0;
      if (t.ended) break;
      after = t.next;
      await wait(10_000);
    }
    log(`looks: ${type} finished`);
    after = null;
  }
  return 0;
}

/**
 * `pnpm sourcing verify` (founder, 2026-11-27): every listing from a shop, its own pages read once (verify.ts). Pages
 * of 50 listings, a fresh browser every 200; where it got to is kept (out/verify-progress.json), so the same command
 * goes on after a stop and starts over once a pass is done.
 */
async function verify(args: string[]): Promise<number> {
  const env = loadEnv(true);
  const type = (flag(args, '--type') ?? 'food') as ProductType;
  if (!(PRODUCT_TYPES as readonly string[]).includes(type))
    throw new Error(`--type is one of ${PRODUCT_TYPES.join(', ')}`);
  const site = flag(args, '--site')?.replace(/^https?:\/\/(www\.)?/, '').replace(/\/.*$/, '') ?? null;
  const limit = Number(flag(args, '--limit')) || Number.POSITIVE_INFINITY;
  const drafts = args.includes('--drafts');
  const opts: VerifyOptions = {
    dry: args.includes('--dry'),
    fixWeights: args.includes('--fix-weights') && type === 'food',
    fixNames: args.includes('--fix-names') && type === 'food',
    csv: verifyCsv(site ? `${type}-${site}` : type),
  };
  // D-240: --state gujarat: that state's pieces and its store's, also the ones waiting for its opening, read at the store's spot
  const state = flag(args, '--state');
  const key = [type, site, state].filter(Boolean).join(':');
  setLogTag(`verify ${key}`);
  const db = await Db.signIn(env);
  const place = state ? (await db.places()).find((p) => p.state === state) : undefined;
  if (state && !place?.lat) log(`verify: ${state} has no store with a spot saved (Admin → States): read at the hub's address`);
  let after = flag(args, '--after') ?? (args.includes('--from-start') ? null : progressOf(key));
  log(
    `verify: ${key}${after ? `, going on after ${after}` : ', from the start'}; ` +
      (opts.dry
        ? 'a dry run: nothing written'
        : `stock and shop titles written${opts.fixWeights ? ', weights fixed' : ''}${opts.fixNames ? ', names fixed' : ''}`) +
      `; every option in ${opts.csv}`,
  );
  const t = emptyTotals();
  let seen = 0;
  let ended = false;
  let stopping = false;
  process.once('SIGINT', () => {
    if (stopping) process.exit(130);
    stopping = true;
    log('verify: stopping after this page (Ctrl+C again stops at once); the same command goes on from here');
  });
  while (!ended && !stopping && seen < limit) {
    const context = await openBrowser(env, { images: false, profile: place ? placeProfile(env, { name: place.slug }, 'shelf') : profileFor(env, type) });
    if (place?.lat && place.lon) await standAt(context, { city: place.slug, state: place.state, lat: String(place.lat), lon: String(place.lon) });
    const ctx: RunContext = {
      db,
      plan: {
        settings: {
          max_delivery_days: 3,
          listings_per_target: 3,
          check_every_days: 7,
          qty_per_variant: 10,
          targets_per_run: 1,
          max_rise_pct: 60,
          max_drop_pct: 50,
          auto_publish: false,
        },
        shops: DEFAULT_SHOPS,
        targets: [],
        checks: [],
        known: [],
      },
      lanes: new Lanes(context),
      stats: new ShopStats(),
      known: new Set(),
      now: new Date(),
    };
    try {
      for (let n = 0; n < 200 && !stopping && seen < limit; ) {
        const page = await db.verifyPlan(type, after, Math.min(50, limit - seen), drafts, state);
        if (!page.length) {
          ended = true;
          break;
        }
        // --site: only listings every source of which is on that shop (one machine per shop)
        const todo = site ? page.filter((l) => l.sources.every((s) => s.site === site)) : page;
        await verifyPage(ctx, todo, opts, t);
        after = page[page.length - 1]!.product_id;
        seen += page.length;
        n += page.length;
        if (!opts.dry) saveProgress(key, after);
        log(`verify: ${seen} read so far; ${totalsText(t, opts)}`);
      }
      log(`shops: ${JSON.stringify(ctx.stats.toJSON())}`);
    } finally {
      await context.close();
    }
  }
  // a whole pass done: the next one starts over (run it again a few days later; stock moves every day)
  if (ended && !opts.dry) saveProgress(key, null);
  log(`verify: ${ended ? 'the pass is done' : `stopped after ${after}`}. ${totalsText(t, opts)}. Every option: ${opts.csv}`);
  return 0;
}

/** Where a run that names no --lat and --lon stands when the store has none saved either: the city's middle, said in the log. */
const CITY_MIDDLE: Record<string, { state: string; lat: string; lon: string }> = {
  ahmedabad: { state: 'gujarat', lat: '23.0225', lon: '72.5714' },
};
interface Spot {
  city: string;
  state: string;
  lat: string;
  lon: string;
}
/** D-240: a store's own spot: --lat and --lon, else Admin → States' saved ones, else the city's middle. */
function spotOf(args: string[], places: Awaited<ReturnType<Db['places']>>): Spot {
  const city = (flag(args, '--city') ?? '').toLowerCase();
  if (!/^[a-z0-9-]{2,40}$/.test(city)) throw new Error('--city is the store\'s city, such as ahmedabad');
  const saved = places.find((p) => p.slug === city);
  const middle = CITY_MIDDLE[city];
  const state = saved?.state ?? flag(args, '--state') ?? middle?.state;
  if (!state) throw new Error(`which state is ${city} in? add --state (or save its store in Admin → States)`);
  const [lat, lon] = [flag(args, '--lat'), flag(args, '--lon')];
  if (lat && lon && Number(lat) && Number(lon)) return { city, state, lat, lon };
  if (saved?.lat && saved.lon) return { city, state, lat: String(saved.lat), lon: String(saved.lon) };
  if (!middle) throw new Error(`no spot for ${city}: add --lat and --lon, or save them in Admin → States`);
  log(`${city}: no spot saved for its store: reading at the city's middle. Pass --lat and --lon for its own.`);
  return { city, state, lat: middle.lat, lon: middle.lon };
}
/** Blinkit answers for the place its cookies name: the store's, not the hub's this profile was set up with. */
async function standAt(context: BrowserContext, spot: Spot): Promise<void> {
  const cookie = (name: string, value: string) => ({ name, value, domain: 'blinkit.com', path: '/' });
  await context.clearCookies({ name: 'gr_1_locality' });
  await context.addCookies([cookie('gr_1_lat', spot.lat), cookie('gr_1_lon', spot.lon)]);
  // a profile that remembers another place puts it back as its first page opens (2026-12-28: Delhi's prices and stock)
  const page = await context.newPage();
  try {
    await page.goto('https://blinkit.com/', { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await page.waitForTimeout(4000);
    const at = (await context.cookies('https://blinkit.com')).find((c) => c.name === 'gr_1_lat')?.value;
    if (!at || Math.abs(Number(at) - Number(spot.lat)) > 0.05)
      throw new Error(`Blinkit does not stand in ${spot.city}: nothing was read. Run it again`);
  } finally {
    await page.close();
  }
}

/** D-240: a city's whole shelf into a CSV sorted for its state (shelf.ts). Needs no database: with the worker's sign-in it knows the store's spot. */
async function shelf(args: string[]): Promise<number> {
  if ((flag(args, '--shop') ?? 'blinkit') !== 'blinkit') throw new Error('--shop: only blinkit has a shelf reader so far');
  // the database is asked only for the store's saved spot, so with --lat and --lon it is not opened at all
  const asked = flag(args, '--lat') && flag(args, '--lon');
  const places = asked
    ? []
    : await Db.signIn(loadEnv(true))
        .then((db) => db.places())
        .catch((error: unknown) => {
          log(`shelf: the store's spot could not be read from the database (${errorText(error).slice(0, 120)})`);
          return [];
        });
  const spot = spotOf(args, places);
  await readShelves(profileFor(loadEnv(false), `shelf-${spot.city}`), {
    city: spot.city,
    state: spot.state,
    where: { lat: spot.lat, lon: spot.lon, locality: null },
    allAisles: args.includes('--all-aisles'),
    again: args.includes('--again'),
    limit: Number(flag(args, '--limit')) || Number.POSITIVE_INFINITY,
    pace: Math.max(800, Number(flag(args, '--pace')) || 1500),
  });
  return 0;
}

/** D-240: the CSV the founder went through, as drafts of that store (shelf-import.ts). `--dry`: reads the pages, writes nothing. */
async function shelfImport(args: string[]): Promise<number> {
  const file = flag(args, '--file');
  if (!file || !args.includes('--reviewed'))
    throw new Error('Usage: pnpm sourcing shelf-import --city ahmedabad --file tools/sourcing-runner/out/shelf-….csv --reviewed [--photo-gb 2] [--limit 20] [--dry]; --reviewed says the founder went through the file');
  const env: Env = loadEnv(true);
  const dry = args.includes('--dry');
  const gb = flag(args, '--photo-gb');
  if (!dry && gb === null) throw new Error('--photo-gb is required: the photo store space this run may use, in GB');
  const db = await Db.signIn(env);
  const places = await db.places();
  const spot = spotOf(args, places);
  if (!places.some((p) => p.slug === spot.city)) throw new Error(`save the store in ${spot.city} first (Admin → States): its pieces must say where they ship from`);
  startBudget(dry || gb === null ? null : Number(gb));
  const context = await openBrowser(env, { images: false, profile: placeProfile(env, { name: spot.city }, 'shelf') });
  try {
    await standAt(context, spot);
    const ctx: RunContext = {
      db: dry ? null : db,
      // its own plan: asking the database for one would claim the queued targets of the ordinary runs
      plan: {
        settings: {
          max_delivery_days: 3,
          listings_per_target: 1,
          check_every_days: 7,
          qty_per_variant: 10,
          targets_per_run: 1,
          max_rise_pct: 60,
          max_drop_pct: 50,
          auto_publish: false,
        },
        shops: DEFAULT_SHOPS,
        targets: [],
        checks: [],
        known: [],
      },
      lanes: new Lanes(context),
      stats: new ShopStats(),
      known: new Set(),
      now: new Date(),
      // D-168: these photos are made again before they go up too, as a run's are
      redo: dry ? null : await Redo.start(db),
      budget: PhotoBudget.load(),
    };
    return await importShelf(ctx, file, { slug: spot.city, state: spot.state }, Number(flag(args, '--limit')) || Number.POSITIVE_INFINITY);
  } finally {
    await context.close();
  }
}

/** `run` in this process: the photo budget it starts with (D-171), then its runners one after another (memory.ts). */
function supervise(runArgs: string[]): Promise<number> {
  const gb = flag(runArgs, '--photo-gb');
  startBudget(gb === null ? null : Number(gb));
  return keepRunning();
}

const main =
  command === 'shelf'
    ? shelf(args)
    : command === 'shelf-import'
    ? shelfImport(args)
    : command === 'verify'
    ? verify(args)
    : command === 'looks'
    ? looks()
    : command === 'liquids'
    ? liquids()
    : command === 'home'
      ? home()
      : command === 'food'
        ? food()
        : command === 'classes'
          ? classes()
          : command === 'setup'
            ? setup(args)
            : command === 'run'
              ? isChild()
                ? run(args)
                : supervise(args)
              : command === 'try'
                ? dryRun(args)
                : command === 'doctor'
                  ? doctor()
                  : null;
if (!main) {
  console.log(
    'Usage: pnpm sourcing setup [--type clothing|food|home] | verify --type food [--dry] [--fix-weights] [--fix-names] [--limit N] [--site amazon.in] [--drafts] [--from-start] [--state gujarat] | shelf --city ahmedabad [--lat --lon] [--limit N] [--all-aisles] [--again] | shelf-import --city ahmedabad --file <csv> --reviewed --photo-gb 2 | looks --type clothing|food|home | doctor | classes | food [--all] | home [--dry] [--all] [--limit N] | liquids [--dry] [--all] | run [--checks|--targets] [--type clothing|food|home [--shops nishorama.com]] | try "<query>" --type food|clothing|home [--match "regex"]',
  );
  process.exit(2);
}
/**
 * Ends with the code, letting open connections close first: process.exit() while a fetch's handle is still closing
 * crashes Node on Windows ("Assertion failed: !(handle->flags & UV_HANDLE_CLOSING)", 2026-12-10). The timer only
 * fires if something still holds the process open.
 */
function end(code: number): void {
  process.exitCode = code;
  setTimeout(() => process.exit(code), 2_000).unref();
}
main.then(
  (code) => end(typeof code === 'number' ? code : 0),
  (error) => {
    log(`stopped: ${errorText(error)}`);
    end(1);
  },
);
