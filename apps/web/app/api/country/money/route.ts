import { NextResponse } from 'next/server';

import { getCountryMoney } from '@repo/db/store';
import { isMarket } from '@repo/shared/domain';

import { errorMessage, logger } from '@/lib/logger';
import { limitRequestLocal } from '@/lib/rate-limit';
import { storeClient } from '@/lib/supabase/store';

/**
 * GET /api/country/money?country=ph (D-255): the currency and rate that country's prices are shown at; `money: null` = US
 * dollars. The same for everyone there, so the CDN keeps each country's answer an hour: the daily check reaches shoppers
 * within the hour and no page is rebuilt for it.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const limited = limitRequestLocal(request.headers, 'country');
  if (limited) return limited;
  const country = new URL(request.url).searchParams.get('country');
  if (!isMarket(country)) return NextResponse.json({ error: 'country' }, { status: 400 });
  try {
    const money = await getCountryMoney(storeClient(), country);
    return NextResponse.json({ money }, { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=3600' } });
  } catch (error) {
    logger.warn('country.money_failed', { error: errorMessage(error) });
    return NextResponse.json({ error: 'Not available' }, { status: 503 });
  }
}
