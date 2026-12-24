import { z } from 'zod';

import { unwrap, type IwcClient, type Update } from '../client';

/**
 * D-240, Admin → States: closing and opening a state, the launch the site shows, the sign-ups, and the states' own stores.
 * Every function checks is_admin() in the database; the big ones do one batch a call (D-146).
 */

const stateSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: z.string(),
  is_live: z.boolean(),
  closed_at: z.string().nullable(),
  content_status: z.string(),
  greeting: z.string().nullable(),
  pieces: z.number().int(),
  recipes: z.number().int(),
  waiting_pieces: z.number().int(),
  waiting_recipes: z.number().int(),
  kept_back: z.number().int(),
  store_city: z.string().nullable(),
  store_ready: z.boolean(),
});
export type AdminState = z.infer<typeof stateSchema>;

const statesSchema = z.object({
  global: z.object({ pieces: z.number().int(), recipes: z.number().int() }),
  states: z.array(stateSchema),
});

export async function getStatesAdmin(client: IwcClient): Promise<z.infer<typeof statesSchema>> {
  return statesSchema.parse(unwrap(await client.rpc('admin_states', undefined, { get: true })));
}

const closeSchema = z.object({ pieces: z.number(), recipes: z.number(), left: z.number() });
export async function closeStateBatch(client: IwcClient, id: string): Promise<z.infer<typeof closeSchema>> {
  return closeSchema.parse(unwrap(await client.rpc('admin_close_state', { p_region: id, p_limit: 200 })));
}

const openSchema = z.object({
  pieces: z.number(),
  recipes: z.number(),
  kept_back: z.number(),
  left: z.number(),
  run: z.string(),
});
/** `run`: null on the first call, then what that call answered. */
export async function openStateBatch(
  client: IwcClient,
  id: string,
  run: string | null,
): Promise<z.infer<typeof openSchema>> {
  return openSchema.parse(
    unwrap(await client.rpc('admin_open_state', { p_region: id, p_limit: 150, ...(run ? { p_run: run } : {}) })),
  );
}

const keptSchema = z.array(
  z.object({
    product_id: z.string().uuid().nullable(),
    recipe_id: z.string().uuid().nullable(),
    name: z.string(),
    why: z.string(),
  }),
);
export type KeptBack = z.infer<typeof keptSchema>[number];
export async function listKeptBack(client: IwcClient, id: string): Promise<KeptBack[]> {
  return keptSchema.parse(unwrap(await client.rpc('admin_kept_back', { p_region: id }, { get: true })));
}

// ---------------------------------------------------------------- sign-ups

const countsSchema = z.record(z.object({ waiting: z.number().int(), told: z.number().int() }));
export async function getWaitlistCounts(client: IwcClient): Promise<z.infer<typeof countsSchema>> {
  return countsSchema.parse(unwrap(await client.rpc('admin_waitlist_counts', undefined, { get: true })));
}

const queuedSchema = z.object({ queued: z.number().int(), left: z.number().int() });
/** `customers`: every past customer is added first, once a state (D-241). */
export async function emailStateOpenBatch(client: IwcClient, id: string, customers: boolean): Promise<z.infer<typeof queuedSchema>> {
  return queuedSchema.parse(unwrap(await client.rpc('admin_email_state_open', { p_region: id, p_customers: customers })));
}

/** Past customers the email about an opening would reach: not the ones who opted out. */
export async function countPastCustomers(client: IwcClient): Promise<number> {
  return unwrap(await client.rpc('admin_past_customers', undefined, { get: true }));
}

/** Someone asked to be taken off (privacy page): off every state's list, and never added again. */
export async function removeFromWaitlists(client: IwcClient, email: string): Promise<void> {
  const address = email.trim().toLowerCase();
  const kept = await client.from('email_optouts').insert({ email: address });
  if (kept.error && kept.error.code !== '23505') unwrap(kept);
  unwrap(await client.from('state_waitlist').delete().eq('email', address).select('id'));
}

// ---------------------------------------------------------------- the launch the site shows

export async function getLaunchAdmin(client: IwcClient) {
  return unwrap(
    await client
      .from('state_launch')
      .select('region_id, opens_at, shown, words_approved_at')
      .eq('id', 1)
      .single(),
  );
}
export type LaunchAdmin = Awaited<ReturnType<typeof getLaunchAdmin>>;

export async function saveLaunch(client: IwcClient, patch: Update<'state_launch'>): Promise<void> {
  unwrap(await client.from('state_launch').update(patch).eq('id', 1));
}

// ---------------------------------------------------------------- the states' own stores (never on a customer surface, D-003)

export async function getPlaceOfState(client: IwcClient, regionId: string) {
  return unwrap(
    await client
      .from('ship_places')
      .select('id, slug, city, lat, lon, carrier, is_ready, staff:place_staff(email)')
      .eq('region_id', regionId)
      .maybeSingle(),
  );
}
export type PlaceAdmin = NonNullable<Awaited<ReturnType<typeof getPlaceOfState>>>;

export async function savePlace(
  client: IwcClient,
  regionId: string,
  place: { slug: string; city: string; lat: number | null; lon: number | null; carrier: string; is_ready: boolean },
): Promise<void> {
  unwrap(await client.from('ship_places').upsert({ region_id: regionId, ...place }, { onConflict: 'region_id' }));
}

export async function addPlaceStaff(client: IwcClient, placeId: string, email: string): Promise<void> {
  unwrap(
    await client.from('place_staff').upsert({ email: email.trim().toLowerCase(), place_id: placeId }, { onConflict: 'email' }),
  );
}

export async function removePlaceStaff(client: IwcClient, email: string): Promise<void> {
  unwrap(await client.from('place_staff').delete().eq('email', email));
}

const placePieceSchema = z.array(
  z.object({
    pickup_id: z.string().uuid(),
    city: z.string(),
    order_id: z.string().uuid(),
    order_number: z.string(),
    ordered_on: z.string(),
    product_name: z.string(),
    variant_label: z.string(),
    quantity: z.number().int(),
    step: z.enum(['to_buy', 'bought', 'packed']),
    problem: z.string().nullable(),
    item_url: z.string().nullable(),
  }),
);
export type PlacePiece = z.infer<typeof placePieceSchema>[number];
/** Every open piece the states' stores buy and ship, the ones they cannot get first. */
export async function listPlacePieces(client: IwcClient): Promise<PlacePiece[]> {
  return placePieceSchema.parse(unwrap(await client.rpc('admin_place_pieces', undefined, { get: true })));
}
