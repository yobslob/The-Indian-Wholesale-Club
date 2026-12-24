import { createHash, timingSafeEqual } from 'node:crypto';

import { NextResponse } from 'next/server';
import { z } from 'zod';

import { revalidateMoved } from '@/features/catalog/revalidate';
import { logger } from '@/lib/logger';

/** Compared in constant time (as hashes, so the lengths match), as the payment sweep does. */
function sameSecret(given: string, expected: string): boolean {
  const hash = (v: string): Buffer => createHash('sha256').update(v).digest();
  return timingSafeEqual(hash(given), hash(expected));
}

const slug = z.string().min(1).max(200);
const bodySchema = z.union([
  z.object({ all: z.literal(true) }),
  z.object({ pages: z.array(z.object({ region: slug.nullable(), slug })).max(100), recipes: z.array(slug).max(500) }),
]);

/**
 * POST /api/internal/listings-moved (D-233): the database took listings off the store, or put them back
 * (`_judge_listings`, migration 20261223090000), so the pages that show them are rebuilt now, not within the day. It
 * sends their addresses itself. Called by the database (`_kick_listings_moved`) with
 * `Authorization: Bearer $EMAIL_OUTBOX_CRON_SECRET`.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const secret = process.env.EMAIL_OUTBOX_CRON_SECRET;
  if (!secret || !sameSecret(request.headers.get('authorization') ?? '', `Bearer ${secret}`)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: 'pages, recipes' }, { status: 400 });
  revalidateMoved(body.data);
  logger.info('listings.moved_refreshed', { count: 'all' in body.data ? 'all' : body.data.pages.length });
  return NextResponse.json({ ok: true });
}
