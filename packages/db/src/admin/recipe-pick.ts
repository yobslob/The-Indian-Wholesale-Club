import { z } from 'zod';

import { unwrap, type IwcClient } from '../client';

const pickAgainSchema = z.object({
  /** Live recipes whose kit changed: their pages refresh. */
  changed: z.array(z.string()),
  picked: z.number().int(),
  local: z.number().int(),
  next: z.string().nullable(),
});

/**
 * D-216, Pick again, one batch: recipes after `after` by address (archived ones skipped); each line with match words takes
 * the cheapest of its relevant pieces, keeping a piece that is already relevant (a hand-picked one stays); a main line
 * with none moves to the local shop. `next` is where the next batch starts (null: done).
 */
export async function pickRecipePiecesAgain(client: IwcClient, after: string | null, limit = 25) {
  const data = unwrap(
    await client.rpc('admin_recipes_pick_again', { p_after: after as string, p_limit: limit }),
  );
  return pickAgainSchema.parse(data);
}
