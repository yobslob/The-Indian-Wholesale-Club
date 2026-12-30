'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { z } from 'zod';

import { closeCategoryBatch, openCategoryBatch, type CategoryBatch } from '@repo/db/admin';

import { STORE_TAG } from '@/features/catalog/data';
import { errorMessage, logger } from '@/lib/logger';

import { requireAdminAction } from '../guard';

export type CategoryBatchResult = { ok: true; batch: CategoryBatch } | { ok: false; error: string };

/** D-257: one batch of taking a category off sale or putting it back; the button repeats it until none is left (D-146). */
export async function categorySaleAction(categoryId: string, to: 'off' | 'on', run: string | null): Promise<CategoryBatchResult> {
  const { client } = await requireAdminAction();
  try {
    const id = z.string().uuid().parse(categoryId);
    const batch = z.enum(['off', 'on']).parse(to) === 'off' ? await closeCategoryBatch(client, id) : await openCategoryBatch(client, id, z.string().max(60).nullable().parse(run));
    return { ok: true, batch };
  } catch (error) {
    logger.error('admin.category_sale_failed', { error: errorMessage(error) });
    return { ok: false, error: 'It stopped. Press it again to finish.' };
  }
}

/** Once, after the last batch: every page customers see, on its next visit (D-145). */
export async function refreshAfterCategoryAction(): Promise<void> {
  await requireAdminAction();
  revalidateTag(STORE_TAG);
  revalidatePath('/admin/catalog/categories');
}
