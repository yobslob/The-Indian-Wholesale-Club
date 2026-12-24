'use server';

import { headers } from 'next/headers';
import { z } from 'zod';

import { lookupGuestOrder } from '@repo/db/server';

import { errorMessage, logger } from '@/lib/logger';
import { limitRequest } from '@/lib/rate-limit';
import { serviceClient } from '@/lib/supabase/service';

import type { OrderDetail } from '@repo/db/store';

/** `typed`: what they typed, put back with the error (a form empties itself after its action). */
export type LookupState = { order: OrderDetail | null; error: string | null; typed?: { orderNumber: string; email: string } };

const lookupSchema = z.object({
  orderNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^IWC-\d{6}-[0-9A-F]{10}$/),
  email: z.string().trim().toLowerCase().email(),
});

/**
 * Guest order lookup (storefront.md /orders/lookup): order number + the email
 * used at checkout. Rate-limited; the same answer for "wrong email" and "no
 * such order" so it can't be used to probe for orders.
 */
export async function lookupOrderAction(_prev: LookupState, form: FormData): Promise<LookupState> {
  const typed = { orderNumber: String(form.get('orderNumber') ?? ''), email: String(form.get('email') ?? '') };
  // The same shared limit as the app's lookup (B-3).
  if (await limitRequest(await headers(), 'orderLookup')) {
    return { order: null, error: 'Too many attempts. Please wait a minute and try again.', typed };
  }
  // as people copy it: with a # or spaces around or inside
  const parsed = lookupSchema.safeParse({ ...typed, orderNumber: typed.orderNumber.replace(/[#\s]/g, '') });
  const notFound: LookupState = { order: null, error: 'We could not find an order with that number and email.', typed };
  if (!parsed.success)
    return parsed.error.issues[0]?.path[0] === 'orderNumber'
      ? { order: null, error: 'That does not look like an order number. It is like IWC-261224-0A1B2C3D4E, in your order email.', typed }
      : notFound;
  try {
    const order = await lookupGuestOrder(
      serviceClient(),
      parsed.data.orderNumber,
      parsed.data.email,
    );
    return order ? { order, error: null } : notFound;
  } catch (error) {
    logger.error('orders.lookup_failed', { error: errorMessage(error) });
    return { order: null, error: 'Something went wrong. Please try again.' };
  }
}
