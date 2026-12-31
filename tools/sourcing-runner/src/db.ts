import { randomUUID } from 'node:crypto';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';

import { hasCopies, PRODUCT_TYPES, tilePictureFor } from '@repo/shared/domain';
import {
  lookPlanSchema,
  planSchema,
  verifyPlanSchema,
  weightPlanSchema,
  type SourcingPlan,
  type VerifyListing,
  type WeightPlan,
  type WeightWrite,
} from '@repo/shared/sourcing/auto';
import {
  clothingPlanSchema,
  foodPlanSchema,
  referencesSchema,
  type ClassWrite,
  type ClothingListing,
  type FoodListing,
  type FoodPassDb,
  type FoodWrite,
  type WeightReferenceRow,
} from '@repo/shared/sourcing/estimate';

import { errorText, log } from './log';
import { describeNetError, supabaseFetch } from './net';
import { PhotoStore } from './photo-store';

import type { Env } from './env';
import type { ProductType } from '@repo/shared/domain';


/** D-135: a listing for the liquid check. */
const liquidPlanSchema = z.array(
  z.object({
    product_id: z.string().uuid(),
    name: z.string(),
    product_type: z.enum(PRODUCT_TYPES),
    status: z.string(),
    labels: z.array(z.string()),
  }),
);
type LiquidListing = z.infer<typeof liquidPlanSchema>[number];

const placesSchema = z.array(
  z.object({ slug: z.string(), city: z.string(), lat: z.number().nullable(), lon: z.number().nullable(), state: z.string() }),
);

/** D-134: one home option's weight read from its page (or another option's: similar). */
export interface HomeWrite {
  variant_id: string;
  weight_g: number;
  source: 'shop' | 'packed' | 'similar';
  note: string;
}

/** Waits before each new sign-in try: a busy Supabase answers 502–504 or times out for a minute or so (2026-12-10). */
const SIGN_IN_WAITS_MS = [10_000, 30_000, 60_000];

/**
 * Signs the worker in, trying again after a gateway error, a 429 or no answer at all (never after a wrong password).
 * Returns the last error, or null once signed in.
 */
async function signInWithRetry(client: SupabaseClient, env: Env) {
  for (let attempt = 0; ; attempt++) {
    const { error } = await client.auth.signInWithPassword({
      email: env.IWC_WORKER_EMAIL,
      password: env.IWC_WORKER_PASSWORD,
    });
    const passing = error && (!error.status || error.status === 429 || error.status >= 500);
    const wait = SIGN_IN_WAITS_MS[attempt];
    if (!error || !passing || wait === undefined) return error;
    log(`worker sign-in: ${error.message || 'no answer'}; trying again in ${wait / 1000} s`);
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
}

/**
 * The runner's door to IWC: the worker account (role `worker`, never a service key) and the worker_sourcing_*
 * functions (D-118). Photos go to product-media under the new listing's folder, which the storage policy allows
 * only for a listing the runner made that has no photos yet.
 */
export class Db implements FoodPassDb {
  private constructor(
    private readonly client: SupabaseClient,
    private readonly photos: PhotoStore | null,
    /** The database's host, for messages (never a key). */
    private readonly host: string,
  ) {}

  static async signIn(env: Env): Promise<Db> {
    const client = createClient(env.IWC_SUPABASE_URL, env.IWC_SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: true },
      global: { fetch: supabaseFetch },
    });
    const error = await signInWithRetry(client, env);
    if (error) {
      const why = (error as { originalError?: unknown }).originalError;
      throw new Error(
        `Worker sign-in failed: ${why ? describeNetError(why) : error.message}` +
          (error.status
            ? ''
            : ` (check IWC_SUPABASE_URL and this PC's internet; \`pnpm sourcing doctor\` tests the road)`),
      );
    }
    const photos = PhotoStore.from(env);
    if (!photos) log('No photo store set (IWC_PHOTO_STORE_*): new photos go to Supabase storage and the admin panel moves them.');
    return new Db(client, photos, new URL(env.IWC_SUPABASE_URL).hostname);
  }

  private async rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
    const { data, error } = await this.client.rpc(fn, args);
    if (error) throw new Error(`${fn}: ${error.message}`);
    return data as T;
  }

  /** The work: all of it, or one product type's (and one shop's) when two runners share it. */
  async plan(
    checks: number,
    only: { type: ProductType | null; site: string | null },
  ): Promise<SourcingPlan> {
    const args: Record<string, unknown> = { p_checks: checks };
    if (only.type) args.p_type = only.type;
    if (only.site) args.p_site = only.site;
    try {
      return planSchema.parse(await this.rpc('worker_sourcing_plan', args));
    } catch (error) {
      if (only.type && /function|p_type|schema cache/i.test(String(error)))
        throw new Error(
          `the database does not take --type yet: run the Deploy workflow (migration 20261016120000) (${String(error).slice(0, 120)})`,
        );
      throw error;
    }
  }

  add(target: string, listing: unknown): Promise<{ product_id: string; created: boolean }> {
    return this.rpc('worker_sourcing_add', { p_target: target, p_listing: listing });
  }

  /** D-240: the states' own stores and where they stand. */
  async places(): Promise<{ slug: string; city: string; lat: number | null; lon: number | null; state: string }[]> {
    return placesSchema.parse(await this.rpc('worker_places', {}));
  }

  /** D-240: one reviewed row of a store's shelf, as a draft that ships from that store. */
  shelfAdd(place: string, shows: 'own' | 'state_page' | 'everywhere', type: ProductType, category: string, listing: unknown): Promise<{ product_id: string; created: boolean }> {
    // one after another: two first pieces of a category at once would both make its shelf target
    const added = this.shelf.then(() =>
      this.rpc<{ product_id: string; created: boolean }>('worker_shelf_add', { p_place: place, p_shows: shows, p_type: type, p_category: category, p_listing: listing }),
    );
    this.shelf = added.catch(() => undefined);
    return added;
  }
  private shelf: Promise<unknown> = Promise.resolve();

  media(
    product: string,
    media: { path: string; alt_text: string; item_key?: string; redo?: 'face' | 'fresh' }[],
    publish: boolean,
  ) {
    // `redo`: true once the database keeps the photos' marks (D-168, migration 20261103100000)
    return this.rpc<{ published: boolean; note: string | null; redo?: boolean }>('worker_sourcing_media', {
      p_product: product,
      p_media: media,
      p_publish: publish,
    });
  }

  /** D-194, `pnpm sourcing looks`: live listings with a look without a photo, 25 at most. */
  async lookPlan(type: ProductType, after: string | null, limit: number) {
    try {
      return lookPlanSchema.parse(
        await this.rpc('worker_look_photo_plan', { p_type: type, p_after: after, p_limit: limit }),
      );
    } catch (error) {
      if (!/could not find the function|schema cache/i.test(String(error))) throw error;
      throw new Error(
        `${this.host} has no worker_look_photo_plan (migration 20261112090000). Check that IWC_SUPABASE_URL in ` +
          `tools/sourcing-runner/.env is the project the Deploy workflow pushes to (Supabase → Project Settings → its ` +
          `URL), and in that project's SQL editor: select proname from pg_proc where proname like 'worker_look%'; (4 rows). ` +
          `If the 4 are there, run notify pgrst, 'reload schema'; and try again.`,
      );
    }
  }

  lookAdd(product: string, media: { path: string; variant_id: string; alt_text: string }[]): Promise<string[]> {
    return this.rpc('worker_look_photos_add', { p_product: product, p_media: media });
  }

  /** A shared photo becomes a look's; `null` takes the tag off. False when the photo was not free to change. */
  lookTag(product: string, media: string, variant: string | null): Promise<boolean> {
    return this.rpc('worker_look_photo_tag', { p_product: product, p_media: media, p_variant: variant });
  }

  lookUndo(media: string[]): Promise<string[]> {
    return this.rpc('worker_look_photos_undo', { p_media: media });
  }

  /** A look's photo goes to the photo store or nowhere: a live listing's folder in Supabase's storage is closed. */
  async uploadStored(product: string, bytes: Buffer, contentType: string): Promise<string> {
    if (!this.photos) throw new Error('IWC_PHOTO_STORE_* is not set in tools/sourcing-runner/.env');
    const ext = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg';
    const path = `products/${product}/s/${randomUUID()}.${ext}`;
    await this.photos.put(path, bytes);
    return path;
  }

  async removeStored(path: string): Promise<void> {
    await this.photos?.remove(path);
  }

  /** Who a new clothing listing is for (its trigger reads the name or category; D-102); null when not known. */
  wears(product: string): Promise<string | null> {
    return this.rpc<string | null>('worker_product_wears', { p_product: product });
  }

  /**
   * A new listing's photos that could not be attached to it (worker_sourcing_media failed): their copies are deleted,
   * unless the answer was lost after they were recorded (worker_photo_stems_in_use, D-163). If even that can't be
   * asked, they stay for `pnpm photos:redo audit --delete`.
   */
  async discard(paths: string[]): Promise<void> {
    const stems = paths.map((p) => p.replace(/\.[A-Za-z0-9]+$/, ''));
    const shown = new Set(await this.rpc<string[]>('worker_photo_stems_in_use', { p_stems: stems }));
    const gone = paths.filter((_, i) => !shown.has(stems[i]!));
    const stored = gone.filter((p) => p.includes('/s/'));
    if (this.photos) await Promise.all(stored.map((p) => this.photos!.remove(p)));
    const plain = gone.filter((p) => !p.includes('/s/'));
    if (plain.length) await this.client.storage.from('product-media').remove(plain);
  }

  /**
   * D-158: while a run claims target after target, a target it hands back waits here until the run ends, so the
   * run's next claim does not take it again at once.
   */
  private held: { target: string; note: string | null }[] | null = null;

  holdReleases(): void {
    this.held ??= [];
  }

  /** The targets handed back during the run go back to the queue now. */
  async flushReleases(): Promise<void> {
    const held = this.held ?? [];
    this.held = null;
    await Promise.all(held.map((h) => this.releaseTarget(h.target, h.note)));
  }

  /** Back to the queue: no shop answered, so nothing is known yet. Before the deploy (no such function) it stays
   * claimed and the database queues it again after 6 hours. */
  async releaseTarget(target: string, note: string | null): Promise<void> {
    if (this.held) {
      this.held.push({ target, note });
      return;
    }
    await this.rpc('worker_sourcing_target_release', { p_target: target, p_note: note }).catch(
      () => undefined,
    );
  }

  targetDone(target: string, note: string | null): Promise<void> {
    return this.rpc('worker_sourcing_target_done', { p_target: target, p_note: note });
  }

  /** `pnpm sourcing verify`: listings that came from a shop, by id after `after` (migration 20261130090000). */
  async verifyPlan(
    type: ProductType | null,
    after: string | null,
    limit: number,
    drafts: boolean,
    state: string | null = null,
  ): Promise<VerifyListing[]> {
    try {
      return verifyPlanSchema.parse(
        await this.rpc('worker_verify_plan', { p_type: type, p_after: after, p_limit: limit, p_drafts: drafts, ...(state ? { p_state: state } : {}) }),
      );
    } catch (error) {
      if (!/could not find the function|schema cache/i.test(String(error))) throw error;
      throw new Error(
        `${this.host} has no worker_verify_plan yet: run the Deploy workflow (migration 20261130090000_verify_sources)`,
      );
    }
  }

  /** The shop's title where none was kept (or only the name was); worker only, never shown. */
  setShopTitles(titles: { product_id: string; title: string }[]): Promise<number> {
    return this.rpc('worker_set_shop_titles', { p_titles: titles });
  }

  /** A food name cut at its title's first "|", made again; only while the name is still `from`. */
  setFoodNames(names: { product_id: string; from: string; to: string }[]): Promise<number> {
    return this.rpc('worker_set_food_names', { p_names: names });
  }

  checked(product: string, results: unknown) {
    return this.rpc<{ price_changes: number; stock_changes: number; held: number; added: number }>(
      'worker_sourcing_checked',
      { p_product: product, p_results: results },
    );
  }

  /**
   * D-129: listings whose options have no weight (or only a matching item's or an estimate), of the types given.
   * D-202: never-tried first, then the longest ago (`weightsTried` marks them), so the whole backlog gets its turn.
   */
  async weightPlan(limit: number, types: ProductType[] | null = null): Promise<WeightPlan> {
    const { data, error } = await this.client.rpc('worker_weight_plan', { p_limit: limit, p_types: types });
    if (!error) return weightPlanSchema.parse(data);
    // before the deploy of 20261120090000_weights_found the plan takes only a limit
    if (!/worker_weight_plan/.test(error.message)) throw new Error(`worker_weight_plan: ${error.message}`);
    const old = weightPlanSchema.parse(await this.rpc('worker_weight_plan', { p_limit: limit }));
    return types ? old.filter((l) => types.includes(l.product_type)) : old;
  }

  /** D-202: these listings' shop pages (`page`) or photos (`label`) were read; false before the deploy. */
  async weightsTried(products: string[], what: 'page' | 'label'): Promise<boolean> {
    if (!products.length) return true;
    const { error } = await this.client.rpc('worker_weights_tried', { p_products: products, p_what: what });
    if (error && !/worker_weights_tried/.test(error.message))
      throw new Error(`worker_weights_tried: ${error.message}`);
    return !error;
  }

  setWeights(weights: WeightWrite[]): Promise<number> {
    return this.rpc('worker_set_weights', { p_weights: weights });
  }

  /** D-132: clothing listings to sort by class (200 at most, in id order after `after`). */
  async clothingPlan(after: string | null): Promise<ClothingListing[]> {
    return clothingPlanSchema.parse(
      await this.rpc('worker_clothing_plan', { p_after: after, p_limit: 200, p_all: false }),
    );
  }

  setClassWeights(weights: ClassWrite[]): Promise<number> {
    return this.rpc('worker_set_class_weights', { p_weights: weights });
  }

  /** D-133: up to 200 food listings to work out, in id order after `after` (`all`: every food listing). */
  async foodPlan(after: string | null, all: boolean): Promise<FoodListing[]> {
    return foodPlanSchema.parse(
      await this.rpc('worker_food_plan', { p_after: after, p_limit: 200, p_all: all }),
    );
  }

  setFoodWeights(weights: FoodWrite[]): Promise<number> {
    return this.rpc('worker_set_food_weights', { p_weights: weights });
  }

  /** D-134: up to `limit` home listings whose weights to read from their pages (`all`: also read ones). */
  async homePlan(limit: number, all: boolean): Promise<WeightPlan> {
    const { data, error } = await this.client.rpc('worker_home_plan', {
      p_limit: limit,
      p_all: all,
    });
    if (!error) return weightPlanSchema.parse(data);
    // before the deploy that adds it, a dry run reads the listings missing a weight (D-129's plan)
    if (!/worker_home_plan/.test(error.message))
      throw new Error(`worker_home_plan: ${error.message}`);
    return (await this.weightPlan(200, ['home'])).slice(0, limit);
  }

  setHomeWeights(weights: HomeWrite[]): Promise<number> {
    return this.rpc('worker_set_home_weights', { p_weights: weights });
  }

  /** D-135: up to 200 food and home listings for the liquid check, in id order after `after`. */
  async liquidPlan(after: string | null, all: boolean): Promise<LiquidListing[]> {
    return liquidPlanSchema.parse(
      await this.rpc('worker_liquid_plan', { p_after: after, p_limit: 200, p_all: all }),
    );
  }

  /** D-171: the country a new listing's page states, when not India (it then says "Imported" to customers). */
  setOrigin(productId: string, madeIn: string): Promise<boolean> {
    return this.rpc('worker_set_origin', { p_product: productId, p_made_in: madeIn });
  }

  setLiquids(
    items: { product_id: string; liquid: boolean; note: string | null }[],
  ): Promise<number> {
    return this.rpc('worker_set_liquids', { p_items: items });
  }

  /** Every weight IWC knows (weighed, typed, a shop's page): the hub's food weighings tune the pack weights. */
  async references(): Promise<WeightReferenceRow[]> {
    const all: WeightReferenceRow[] = [];
    let after: string | null = null;
    for (;;) {
      const page = referencesSchema.parse(
        await this.rpc('worker_weight_references', { p_after: after, p_limit: 1000 }),
      );
      all.push(...page);
      if (page.length < 1000) return all;
      after = page[page.length - 1]!.variant_id;
    }
  }

  logRun(run: Record<string, unknown>): Promise<void> {
    return this.rpc('worker_sourcing_log', { p_run: run });
  }

  /**
   * Stores one photo of a new listing and returns the path to record (D-140): with a photo store, its two AVIF copies go
   * there and the path is products/<id>/s/<name>; without one, or if the copies can't be made, the photo goes to
   * Supabase's storage under products/<id>/ as it is (the admin panel moves it later).
   */
  /** A food's tile picture beside its photo in the photo store (D-259). */
  async tile(photo: string, picture: Buffer): Promise<void> {
    // a photo that went to Supabase instead has no copies to stand beside
    if (!this.photos || !hasCopies(photo)) return;
    const path = tilePictureFor(photo, randomUUID().slice(0, 6));
    await this.photos.put(path, picture);
    const { data, error } = await this.client.rpc('worker_photo_tile_set', { p_path: photo, p_tile: path });
    if (error || data !== true) {
      await this.photos.remove(path).catch(() => undefined);
      throw new Error(error?.message ?? 'the photo is not its main one');
    }
  }

  async upload(product: string, bytes: Buffer, contentType: string): Promise<string> {
    const ext = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg';
    const name = `${randomUUID()}.${ext}`;
    if (this.photos) {
      try {
        await this.photos.put(`products/${product}/s/${name}`, bytes);
        return `products/${product}/s/${name}`;
      } catch (error) {
        log(`  photo store: ${errorText(error)}; stored in Supabase instead`);
      }
    }
    const path = `products/${product}/${name}`;
    const { error } = await this.client.storage
      .from('product-media')
      .upload(path, bytes, { contentType, upsert: false, cacheControl: '31536000' });
    if (error) throw new Error(`photo upload: ${error.message}`);
    return path;
  }
}
