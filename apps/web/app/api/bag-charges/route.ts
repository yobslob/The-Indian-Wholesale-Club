import { NextResponse } from 'next/server';
import { z } from 'zod';

import { getBagCharges } from '@repo/db/store';

import { limitRequestLocal } from '@/lib/rate-limit';
import { storeClient } from '@/lib/supabase/store';

const itemsParam = z
  .string()
  .max(50 * 40)
  .transform((v) => v.split(',').filter(Boolean))
  .pipe(z.array(z.string().regex(/^[0-9a-f-]{36}:\d{1,2}$/)).max(50))
  .transform((list) =>
    list.map((i) => ({ variantId: i.slice(0, 36), quantity: Number(i.slice(37)) })),
  );

/**
 * D-111: the bag's small-order charges (`?items=<variant id>:<quantity>,…`), for the bag, the free-delivery bar and the
 * app. Worked out in the database where the weights are (INV-1); only the charges and the free-shipping line come
 * back. The same bag always gets the same answer until a setting changes, so it is cached for a minute. D-187:
 * `shipments` says whether the food travels apart. Never which shop decides it.
 */
export async function GET(request: Request): Promise<NextResponse> {
  // a bag the CDN has not seen reaches the database: a per-server count stops a script varying the bag
  const limited = limitRequestLocal(request.headers, 'bagCharges');
  if (limited) return limited;
  const url = new URL(request.url);
  const items = itemsParam.safeParse(url.searchParams.get('items') ?? '');
  // D-208: the visitor's country, for a heavy piece's Heavy-item shipping (its freight); the US when absent
  const country = /^[a-z]{2}$/.test(url.searchParams.get('country') ?? '') ? url.searchParams.get('country')! : undefined;
  if (!items.success)
    return NextResponse.json(
      { error: 'items: <variant id>:<quantity>, comma separated' },
      { status: 400 },
    );
  try {
    const charges = await getBagCharges(storeClient(), items.data, { country });
    return NextResponse.json(charges, {
      headers: {
        'cache-control': 'public, max-age=60, s-maxage=60',
        'access-control-allow-origin': '*',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Charges are not available right now.' }, { status: 503 });
  }
}
