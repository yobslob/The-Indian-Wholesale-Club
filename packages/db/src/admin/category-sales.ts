import { PRODUCT_TYPES } from '@repo/shared/domain';
import { z } from 'zod';

import { unwrap, type IwcClient } from '../client';

/** D-257, Admin → Products → Categories: what each clothing and home category sells and what waits while it is off sale. */
const salesSchema = z.array(
  z.object({
    id: z.string().uuid(),
    name: z.string(),
    product_type: z.enum(PRODUCT_TYPES),
    on_sale: z.boolean(),
    live: z.number().int(),
    waiting: z.number().int(),
    /** Of those waiting, the ones the publish checks refused at the last opening. */
    kept_back: z.number().int(),
  }),
);
export type CategorySales = z.infer<typeof salesSchema>[number];

export async function getCategorySales(client: IwcClient): Promise<CategorySales[]> {
  return salesSchema.parse(unwrap(await client.rpc('admin_category_sales', undefined, { get: true })));
}

const batchSchema = z.object({ pieces: z.number().int(), kept_back: z.number().int().default(0), left: z.number().int(), run: z.string().nullable().default(null) });
export type CategoryBatch = z.infer<typeof batchSchema>;

export async function closeCategoryBatch(client: IwcClient, id: string): Promise<CategoryBatch> {
  return batchSchema.parse(unwrap(await client.rpc('admin_close_category', { p_category: id, p_limit: 200 })));
}

/** `run`: null on the first call, then what that call answered. */
export async function openCategoryBatch(client: IwcClient, id: string, run: string | null): Promise<CategoryBatch> {
  return batchSchema.parse(unwrap(await client.rpc('admin_open_category', { p_category: id, p_limit: 150, ...(run ? { p_run: run } : {}) })));
}
