/**
 * D-240, "State by state": which states are closed, and the state that opens next (only while an admin shows it). Customer
 * pages read nothing else of it (D-003, D-017).
 */
import { PRODUCT_TYPES } from '@repo/shared/domain';
import { z } from 'zod';

import { unwrap, type IwcClient } from '../client';

export const launchSchema = z.object({
  /** The slugs of the states an admin closed: their own pieces wait. A state that is only "not live" is not here. */
  closed: z.array(z.string()),
  launch: z
    .object({ slug: z.string(), name: z.string(), opens_at: z.string(), open: z.boolean() })
    .nullable(),
});
export type StoreLaunch = z.infer<typeof launchSchema>;
export type Launch = NonNullable<StoreLaunch['launch']>;

export const NO_LAUNCH: StoreLaunch = { closed: [], launch: null };

export async function getLaunch(client: IwcClient): Promise<StoreLaunch> {
  return launchSchema.parse(unwrap(await client.rpc('store_launch', undefined, { get: true })));
}

const waitingPieceSchema = z.object({
  name: z.string(),
  product_type: z.enum(PRODUCT_TYPES),
  image_path: z.string().nullable(),
  /** The closed state the listing itself names; null for a piece without a state. */
  state: z.object({ slug: z.string(), name: z.string() }).nullable(),
});
export type WaitingPiece = z.infer<typeof waitingPieceSchema>;

/** A piece that was on sale and waits for a state to open: its page says Sold out. Null: no such piece. */
export async function getWaitingPiece(
  client: IwcClient,
  regionSlug: string,
  productSlug: string,
): Promise<WaitingPiece | null> {
  const data = unwrap(
    await client.rpc(
      'store_waiting_piece',
      { p_region_slug: regionSlug, p_product_slug: productSlug },
      { get: true },
    ),
  );
  return data === null ? null : waitingPieceSchema.parse(data);
}
