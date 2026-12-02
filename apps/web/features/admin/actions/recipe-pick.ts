'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { pickRecipePiecesAgain } from '@repo/db/admin';

import { refreshRecipes } from '@/features/admin/refresh-recipes';
import { errorMessage } from '@/lib/logger';

import { requireAdminAction } from '../guard';

/**
 * D-216, Pick again: one batch (the button repeats it, D-146). Refreshes only the live recipes whose kits changed, the
 * shelf and Home's row (D-145).
 */
export async function pickAgainAction(
  after: string | null,
): Promise<{
  error: string | null;
  changed: number;
  picked: number;
  local: number;
  next: string | null;
}> {
  try {
    const { client } = await requireAdminAction();
    const r = await pickRecipePiecesAgain(
      client,
      after === null ? null : z.string().max(80).parse(after),
    );
    if (r.changed.length > 0) refreshRecipes(r.changed, true);
    revalidatePath('/admin/recipes');
    return {
      error: null,
      changed: r.changed.length,
      picked: r.picked,
      local: r.local,
      next: r.next,
    };
  } catch (error) {
    return { error: errorMessage(error), changed: 0, picked: 0, local: 0, next: null };
  }
}
