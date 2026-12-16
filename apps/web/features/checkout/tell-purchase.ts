import 'server-only';

import { getOrderForMetrics } from '@repo/db/server';

import { gaIds, worth } from '@/lib/analytics';
import { analyticsId, analyticsSecret } from '@/lib/env';
import { errorMessage, logger } from '@/lib/logger';
import { tellGoogle } from '@/lib/measure';
import { serviceClient } from '@/lib/supabase/service';

/**
 * D-223: a paid order, told to Google Analytics from the order itself: its number, pieces, shipping, tax and total;
 * nothing of who bought it. The order number keeps it counted once however often the browser asks (Google's rule for a
 * transaction). Reads the order only for a visitor Google's tag numbered, after the customer has their answer.
 */
export async function tellPurchase(headers: Headers, orderNumber: string): Promise<void> {
  const id = analyticsId();
  if (!id || !analyticsSecret() || !gaIds(headers.get('cookie') ?? '', id)) return;
  try {
    const order = await getOrderForMetrics(serviceClient(), orderNumber);
    if (!order) return;
    const pieces = order.items.map((i) => ({
      variantId: i.variant_id ?? '',
      productId: i.product_id ?? '',
      productName: i.product_name,
      regionName: i.region_name,
      variantLabel: i.variant_label,
      unitPriceCents: i.unit_price_cents,
      quantity: i.quantity,
    }));
    await tellGoogle(headers, [
      {
        name: 'purchase',
        params: {
          transaction_id: orderNumber,
          ...worth(pieces),
          shipping: order.shipping_cents / 100,
          tax: order.tax_cents / 100,
        },
      },
    ]);
  } catch (error) {
    logger.warn('measure.purchase_not_sent', { orderNumber, error: errorMessage(error) });
  }
}
