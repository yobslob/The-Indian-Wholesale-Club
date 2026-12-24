'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { approveHeld } from '@repo/db/admin';

import { requireAdminAction } from '../guard';
import { refreshListings } from '../refresh-listings';

/** D-233: "these are right": the ticked listings go on the store and stay until their words or weights change. */
export async function approveHeldAction(back: string, form: FormData): Promise<void> {
  const { client } = await requireAdminAction();
  const path = z.string().startsWith('/admin/catalog').parse(back);
  const ids = z.array(z.string().uuid()).max(200).parse(form.getAll('id'));
  if (ids.length === 0) return;
  const { live, refused } = await approveHeld(client, ids);
  await refreshListings(client, live, true);
  revalidatePath('/admin/catalog');
  if (refused.length > 0) redirect(`${path}${path.includes('?') ? '&' : '?'}note=${encodeURIComponent(`${refused.length} not approved: ${refused[0]}`)}`);
}
