import { NextResponse } from 'next/server';
import { z } from 'zod';

import { cardsByIds } from '@repo/db/account';

import { errorMessage, logger } from '@/lib/logger';
import { limitRequestLocal } from '@/lib/rate-limit';
import { storeClient } from '@/lib/supabase/store';

const query = z.object({ ids: z.string().max(48 * 37).transform((v) => v.split(',')).pipe(z.array(z.string().uuid()).min(1).max(48)) });

/** GET /api/saved-cards?ids= (D-234): the store's light cards of pieces saved on a device, for a signed-out Saved page. */
export async function GET(request: Request): Promise<NextResponse> {
  const limited = limitRequestLocal(request.headers, 'browse');
  if (limited) return limited;
  const parsed = query.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return NextResponse.json({ error: 'Unknown pieces.' }, { status: 400 });
  try {
    return NextResponse.json({ cards: await cardsByIds(storeClient(), parsed.data.ids) }, { headers: { 'cache-control': 'private, max-age=60' } });
  } catch (error) {
    logger.error('saved.cards_failed', { error: errorMessage(error) });
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
