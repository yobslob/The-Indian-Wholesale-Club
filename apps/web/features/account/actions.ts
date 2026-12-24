'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import {
  addMyAddress,
  deleteMyAddress,
  saveProduct,
  setDefaultAddress,
  updateMyAddress,
  unsaveProduct,
  updateMyProfile,
} from '@repo/db/account';
import { shippingAddressSchema } from '@repo/shared/domain';

import { errorMessage, logger } from '@/lib/logger';
import { currentUser, sessionClient } from '@/lib/supabase/server';

async function signedIn() {
  const client = await sessionClient();
  const user = await currentUser(client);
  if (!user) redirect('/login');
  return { client, user };
}

export async function signOutAction(): Promise<void> {
  const client = await sessionClient();
  await client.auth.signOut();
  redirect('/');
}

/** What a profile form hears back (profile-forms.tsx): the problem with what was typed kept, or that it is saved. */
export interface FormAnswer {
  error?: string;
  saved?: boolean;
  typed?: Record<string, string>;
}

const typedIn = (form: FormData): Record<string, string> =>
  Object.fromEntries([...form].flatMap(([k, v]) => (typeof v === 'string' && !k.startsWith('$') ? [[k, v]] : [])));

const NOT_SAVED = 'We could not save it just now. Please try again in a minute.';

export async function updateProfileAction(_was: FormAnswer, form: FormData): Promise<FormAnswer> {
  const { client, user } = await signedIn();
  const typed = typedIn(form);
  const parsed = z.object({ fullName: z.string().trim().max(120), phone: z.string().trim().max(40) }).safeParse({ fullName: '', phone: '', ...typed });
  if (!parsed.success) return { error: 'That is too long. Please shorten it.', typed };
  try {
    await updateMyProfile(client, user.id, { full_name: parsed.data.fullName || null, phone: parsed.data.phone || null });
  } catch (error) {
    logger.error('account.details_failed', { error: errorMessage(error) });
    return { error: NOT_SAVED, typed };
  }
  revalidatePath('/account/details');
  return { saved: true, typed };
}

/** "Add an address" (no id) and the pencil on a card (D-089): the same form; a problem is said under it. */
export async function saveAddressAction(id: string | null, _was: FormAnswer, form: FormData): Promise<FormAnswer> {
  const { client, user } = await signedIn();
  const typed = typedIn(form);
  const parsed = shippingAddressSchema.safeParse(typed);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Check the address.', typed };
  if (parsed.data.country !== 'US') return { error: 'Only US addresses can be saved here.', typed };
  const address = { ...parsed.data, label: (typed.label ?? '').trim().slice(0, 40) || null };
  try {
    if (id) await updateMyAddress(client, z.string().uuid().parse(id), address);
    else await addMyAddress(client, user.id, address);
  } catch (error) {
    logger.error('account.address_failed', { error: errorMessage(error) });
    return { error: NOT_SAVED, typed };
  }
  revalidatePath('/account/addresses');
  redirect('/account/addresses');
}

export async function deleteAddressAction(id: string): Promise<void> {
  const { client } = await signedIn();
  await deleteMyAddress(client, z.string().uuid().parse(id));
  revalidatePath('/account/addresses');
}

export async function setDefaultAddressAction(id: string): Promise<void> {
  const { client, user } = await signedIn();
  await setDefaultAddress(client, user.id, z.string().uuid().parse(id));
  revalidatePath('/account/addresses');
}

/** Save button on product pages. Returns 'signin' for visitors so the page can send them to /login. */
export async function saveProductAction(productId: string): Promise<'saved' | 'signin'> {
  const client = await sessionClient();
  const user = await currentUser(client);
  if (!user) return 'signin';
  await saveProduct(client, user.id, z.string().uuid().parse(productId));
  revalidatePath('/account/saved');
  return 'saved';
}

export async function unsaveProductAction(productId: string): Promise<void> {
  const { client } = await signedIn();
  await unsaveProduct(client, z.string().uuid().parse(productId));
  revalidatePath('/account/saved');
}
