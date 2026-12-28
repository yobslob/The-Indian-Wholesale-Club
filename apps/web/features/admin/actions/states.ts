'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { z } from 'zod';

import {
  addPlaceStaff,
  closeStateBatch,
  emailStateOpenBatch,
  openStateBatch,
  removeFromWaitlists,
  removePlaceStaff,
  saveLaunch,
  savePlace,
  sayStateOnStoreFoods,
} from '@repo/db/admin';

import { STORE_TAG } from '@/features/catalog/data';
import { errorMessage } from '@/lib/logger';

import { requireAdminAction } from '../guard';

/**
 * D-240, Admin → States. Closing and opening run a batch a call (the button repeats it, D-146) and refresh the store once,
 * when the button says it is done (D-145): refreshing between batches would rebuild every page many times over.
 */

const PAGE = '/admin/regions';
const id = z.string().uuid();
const said = (error: unknown): string => {
  const m = error instanceof z.ZodError ? (error.issues[0]?.message ?? 'not valid') : errorMessage(error);
  if (m.includes('postal_address_missing')) return 'Fill in the postal address first (Settings → Business details → Emails): US law asks for one in this email.';
  if (m.includes('state_not_open')) return 'The state is not open yet.';
  return m;
};

export interface BatchResult {
  error: string | null;
  pieces: number;
  recipes: number;
  keptBack: number;
  left: number;
  run: string | null;
}
const failed = (error: unknown): BatchResult => ({ error: said(error), pieces: 0, recipes: 0, keptBack: 0, left: 0, run: null });

export async function closeStateAction(stateId: string): Promise<BatchResult> {
  try {
    const { client } = await requireAdminAction();
    const r = await closeStateBatch(client, id.parse(stateId));
    return { error: null, pieces: r.pieces, recipes: r.recipes, keptBack: 0, left: r.left, run: null };
  } catch (error) {
    return failed(error);
  }
}

export async function openStateAction(stateId: string, run: string | null): Promise<BatchResult> {
  try {
    const { client } = await requireAdminAction();
    const r = await openStateBatch(client, id.parse(stateId), z.string().max(60).nullable().parse(run));
    return { error: null, pieces: r.pieces, recipes: r.recipes, keptBack: r.kept_back, left: r.left, run: r.run };
  } catch (error) {
    return failed(error);
  }
}

/** Once, after the last batch of a closing or an opening: every page customers see, on its next visit. */
export async function refreshStoreAction(): Promise<void> {
  await requireAdminAction();
  revalidateTag(STORE_TAG);
  revalidatePath(PAGE, 'layout');
}

export async function emailStateOpenAction(stateId: string, customers: boolean): Promise<{ error: string | null; queued: number; left: number }> {
  try {
    const { client } = await requireAdminAction();
    const r = await emailStateOpenBatch(client, id.parse(stateId), z.boolean().parse(customers));
    revalidatePath(PAGE);
    return { error: null, ...r };
  } catch (error) {
    return { error: said(error), queued: 0, left: 0 };
  }
}

/** "Take me off" by email or phone: every state's list, for good. */
export async function removeSignUpAction(_: string | null, form: FormData): Promise<string | null> {
  try {
    const { client } = await requireAdminAction();
    await removeFromWaitlists(client, z.string().trim().email('that is not an email address').parse(form.get('email')));
    revalidatePath(PAGE);
    return 'Done: no more emails about states opening go there.';
  } catch (error) {
    return said(error);
  }
}

// ---------------------------------------------------------------- the launch the site shows

const launchForm = z.object({
  state: z.string().uuid('pick a state'),
  /** A date and an hour as New York's clock shows them. */
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'the day it opens'),
  hour: z.string().regex(/^\d{2}:\d{2}$/, 'the hour it opens'),
});

/** The instant New York's clock shows `day` `hour`: summer and winter time worked out, not assumed. */
function easternInstant(day: string, hour: string): string {
  const utc = Date.parse(`${day}T${hour}:00Z`);
  const shown = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', timeZoneName: 'longOffset' })
    .formatToParts(new Date(utc))
    .find((p) => p.type === 'timeZoneName')?.value;
  const m = /GMT([+-])(\d{2}):(\d{2})/.exec(shown ?? '');
  if (!m) throw new Error('the hour could not be read');
  const offset = (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3]));
  return new Date(utc - offset * 60_000).toISOString();
}

/** Saving changes the state or the hour; what is shown stays shown. */
export async function saveLaunchAction(_: string | null, form: FormData): Promise<string | null> {
  try {
    const { client } = await requireAdminAction();
    const f = launchForm.parse(Object.fromEntries(form));
    await saveLaunch(client, { region_id: f.state, opens_at: easternInstant(f.day, f.hour) });
    await refreshStoreAction();
    return 'Saved.';
  } catch (error) {
    return said(error);
  }
}

/** Showing it is also approving its words (D-019): the page lists them beside the button. */
export async function showLaunchAction(show: boolean): Promise<void> {
  const { client } = await requireAdminAction();
  await saveLaunch(client, show ? { shown: true, words_approved_at: new Date().toISOString() } : { shown: false });
  await refreshStoreAction();
}

// ---------------------------------------------------------------- the state's own store

const number = (min: number, max: number, what: string) =>
  z
    .string()
    .trim()
    .transform((v) => (v ? Number(v) : null))
    .refine((v) => v === null || (Number.isFinite(v) && v >= min && v <= max), what);
const placeForm = z
  .object({
    city: z.string().trim().min(2, 'the city').max(60),
    lat: number(6, 38, 'the latitude, such as 23.0225'),
    lon: number(68, 98, 'the longitude, such as 72.5714'),
    carrier: z.string().trim().min(2, 'the carrier').max(40),
    ready: z.literal('on').optional(),
  })
  .refine((f) => (f.lat === null) === (f.lon === null), 'both the latitude and the longitude, or neither');

export async function savePlaceAction(stateId: string, _: string | null, form: FormData): Promise<string | null> {
  try {
    const { client } = await requireAdminAction();
    const f = placeForm.parse(Object.fromEntries(form));
    const slug = f.city.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
    await savePlace(client, id.parse(stateId), { slug, city: f.city, lat: f.lat, lon: f.lon, carrier: f.carrier, is_ready: f.ready === 'on' });
    revalidatePath(`${PAGE}/${stateId}`);
    return 'Saved.';
  } catch (error) {
    return said(error);
  }
}

export async function addStaffAction(stateId: string, placeId: string, _: string | null, form: FormData): Promise<string | null> {
  try {
    const { client } = await requireAdminAction();
    await addPlaceStaff(client, id.parse(placeId), z.string().trim().email('that is not an email address').parse(form.get('email')));
    revalidatePath(`${PAGE}/${stateId}`);
    return null;
  } catch (error) {
    return said(error);
  }
}

export async function removeStaffAction(stateId: string, email: string): Promise<void> {
  const { client } = await requireAdminAction();
  await removePlaceStaff(client, z.string().email().parse(email));
  revalidatePath(`${PAGE}/${stateId}`);
}

/** D-246: a brand's store foods, found by the words in their name, say the state. Drafts only, so no store page changes. */
export async function sayStateAction(words: string, regionId: string): Promise<void> {
  const { client } = await requireAdminAction();
  await sayStateOnStoreFoods(client, z.string().trim().min(3).max(100).parse(words), id.parse(regionId));
  revalidatePath('/admin/catalog');
}
