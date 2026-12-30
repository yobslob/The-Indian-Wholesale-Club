import { createHash, timingSafeEqual } from 'node:crypto';

import { NextResponse } from 'next/server';

import { checkDayRate } from '@/features/send-home/day-rate';
import { checkWorldRates } from '@/features/shell/world-rates';
import { errorMessage, logger } from '@/lib/logger';
import { serviceClient } from '@/lib/supabase/service';

/** Compared in constant time (as hashes, so the lengths match), as the payment sweep does. */
function sameSecret(given: string, expected: string): boolean {
  const hash = (v: string): Buffer => createHash('sha256').update(v).digest();
  return timingSafeEqual(hash(given), hash(expected));
}

/**
 * POST /api/internal/send-home-rate (D-206): the daily rate check: the rupee's (Send home, the price rate) and, since D-255,
 * every currency prices are shown in abroad. One failing never stops the other. Called once a day by the database's timer
 * (`iwc-send-home-rate`, migration 20261126090000) with `Authorization: Bearer $EMAIL_OUTBOX_CRON_SECRET`, the same
 * secret as the email timer and the payment sweep.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const secret = process.env.EMAIL_OUTBOX_CRON_SECRET;
  if (!secret || !sameSecret(request.headers.get('authorization') ?? '', `Bearer ${secret}`)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  const client = serviceClient();
  const [rupee, world] = await Promise.allSettled([checkDayRate(client), checkWorldRates(client)]);
  if (rupee.status === 'rejected') logger.error('send_home.rate_check_failed', { error: errorMessage(rupee.reason) });
  if (world.status === 'rejected') logger.error('world_rates.check_failed', { error: errorMessage(world.reason) });
  return NextResponse.json(
    {
      rate: rupee.status === 'fulfilled' ? rupee.value : null,
      world: world.status === 'fulfilled' ? world.value : null,
    },
    { status: rupee.status === 'fulfilled' && world.status === 'fulfilled' ? 200 : 502 },
  );
}
