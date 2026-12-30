import { NextResponse } from 'next/server';

import { getCountries } from '@repo/db/store';

import { errorMessage, logger } from '@/lib/logger';
import { limitRequestLocal } from '@/lib/rate-limit';
import { storeClient } from '@/lib/supabase/store';
import { visitorCountry, visitorHere } from '@/lib/visitor-country';

/**
 * GET /api/country (D-208): where the visitor is, when IWC sells there, else null: the country Vercel reads from their IP
 * (`x-vercel-ip-country`) checked against `?zone=`, the device's time zone (D-250, visitor-country.ts); asked once a tab when
 * no country has been chosen (market.tsx), never cached or kept. `here` (D-256): the country they are in, sold to or not, only for
 * the name over Home's question. With `?list`, the
 * countries IWC sells in (code and name), the same for everyone, kept by the CDN a day.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const limited = limitRequestLocal(request.headers, 'country');
  if (limited) return limited;
  try {
    const countries = await getCountries(storeClient());
    const query = new URL(request.url).searchParams;
    if (query.has('list'))
      return NextResponse.json({ countries }, { headers: { 'Cache-Control': 'public, s-maxage=86400' } });
    const ip = (request.headers.get('x-vercel-ip-country') ?? '').toLowerCase();
    const zone = query.get('zone') ?? '';
    const open = countries.map((c) => c.code);
    const country = visitorCountry(ip, zone, open);
    return NextResponse.json({ country, here: country ?? visitorHere(ip, zone, open) }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    logger.warn('country.read_failed', { error: errorMessage(error) });
    return NextResponse.json({ error: 'Not available' }, { status: 503 });
  }
}
