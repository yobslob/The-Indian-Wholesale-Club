import { createHash, timingSafeEqual } from 'node:crypto';

import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';

import { STORE_TAG } from '@/features/catalog/data';
import { logger } from '@/lib/logger';

/** Compared in constant time (as hashes, so the lengths match), as the payment sweep does. */
function sameSecret(given: string, expected: string): boolean {
  const hash = (v: string): Buffer => createHash('sha256').update(v).digest();
  return timingSafeEqual(hash(given), hash(expected));
}

/**
 * POST /api/internal/prices-moved (D-220): the price rate moved to a new whole rupee and the database has re-priced every
 * listing (`_reprice_step`, migration 20261210090000), so the store's pages are refreshed once, as a settings save does.
 * Called by the database (`_kick_prices_moved`) with `Authorization: Bearer $EMAIL_OUTBOX_CRON_SECRET`.
 */
export function POST(request: Request): NextResponse {
  const secret = process.env.EMAIL_OUTBOX_CRON_SECRET;
  if (!secret || !sameSecret(request.headers.get('authorization') ?? '', `Bearer ${secret}`)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  revalidateTag(STORE_TAG);
  logger.info('prices.rate_moved_store_refreshed', {});
  return NextResponse.json({ ok: true });
}
