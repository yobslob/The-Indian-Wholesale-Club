import { NextResponse } from 'next/server';
import { z } from 'zod';

import { getOrderForCustomer, ratePiece } from '@repo/db/server';

import { revalidateProduct } from '@/features/catalog/revalidate';
import { errorMessage, logger } from '@/lib/logger';
import { limitRequest } from '@/lib/rate-limit';
import { serviceClient } from '@/lib/supabase/service';

const bodySchema = z.object({
  orderNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^IWC-\d{6}-[0-9A-F]{10}$/),
  email: z.string().trim().toLowerCase().email(),
  itemId: z.string().uuid(),
  stars: z.number().int().min(1).max(5),
});

const NOT_OPEN = 'This piece can’t be rated: it was rated already, or it has not arrived yet.';

/**
 * POST /api/orders/rate (D-239), website and app: 1 to 5 stars for a piece the customer received. The order is found by
 * number + email (the guest-lookup proof); the database takes stars only for a delivered piece, once. The piece's page is
 * rebuilt on its next visit.
 */
export async function POST(request: Request): Promise<NextResponse<{ ok: true } | { error: string }>> {
  const limited = await limitRequest(request.headers, 'orderLookup');
  if (limited) return limited;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: NOT_OPEN }, { status: 404 });
  const { orderNumber, email, itemId, stars } = parsed.data;
  try {
    const service = serviceClient();
    const order = await getOrderForCustomer(service, orderNumber, email);
    if (!order) return NextResponse.json({ error: NOT_OPEN }, { status: 404 });
    const page = await ratePiece(service, { orderId: order.id, itemId, stars });
    if (!page) return NextResponse.json({ error: NOT_OPEN }, { status: 409 });
    revalidateProduct(page);
    return NextResponse.json({ ok: true });
  } catch (error) {
    logger.error('orders.rate_failed', { orderNumber, error: errorMessage(error) });
    return NextResponse.json({ error: 'Something went wrong on our side. Please try again in a minute.' }, { status: 500 });
  }
}
