/**
 * Server-only operations that need the SERVICE-ROLE client (never shipped to a
 * browser or the app bundle). Import from '@repo/db/server' in server code only.
 */
import { DbError, toDbError, unwrap, type IwcClient } from '../client';
import { orderDetailSchema, type OrderDetail } from '../store/schemas';

import { homeGiftPayload, savingPayload, type HomeGiftInput, type SavingInput } from './send-home';

import type { Json } from '../database.types';

export * from './auth-code';
export * from './checkout';
export * from './order-pages';
export * from './send-home';
export * from './state-waitlist';

export interface CreateOrderItemInput {
  variantId: string;
  quantity: number;
  /** The price the customer saw. The DB rejects it if it differs from the catalog. */
  unitPriceCents: number;
}

export interface CreateOrderInput {
  email: string;
  userId: string | null;
  shippingAddress: Record<string, Json>;
  items: CreateOrderItemInput[];
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  /** D-111: the part of shippingCents that is a small order's retailer charges. */
  retailerChargeCents?: number;
  /** D-119: the part of discountCents that is the bulk saving. */
  bulkSavingCents?: number;
  /** Heavy-item shipping: the part of shippingCents that is the heavy pieces' charge (founder 2026-10-24). */
  heavyShippingCents?: number;
  /** D-191: the coins used, inside discountCents (one coin is one cent). */
  coinsUsed?: number;
  taxCents: number;
  totalCents: number;
  paymentIntentId: string;
  promoCodeId: string | null;
  /** Standard only since D-187 (Y-1); a payment already priced with Express when the release lands stays Express. */
  shippingMethod?: 'standard' | 'express';
  /** D-205: the Send home gift, inside totalCents and beside the goods. */
  homeGift?: HomeGiftInput | null;
  /** D-208: the order's 5% saving, paid by IWC (never in totalCents): kept as Coins or sent home. */
  saving?: SavingInput | null;
}

/** Business reasons create_order can refuse (docs/data-model.md, business functions). */
export type CreateOrderRefusal =
  | 'delivery_window_unconfigured'
  | 'order_has_no_items'
  | 'variant_unavailable'
  | 'price_mismatch'
  | 'insufficient_stock'
  | 'subtotal_mismatch';

const REFUSALS: ReadonlySet<string> = new Set<CreateOrderRefusal>([
  'delivery_window_unconfigured',
  'order_has_no_items',
  'variant_unavailable',
  'price_mismatch',
  'insufficient_stock',
  'subtotal_mismatch',
]);

export type CreateOrderResult =
  | { ok: true; orderId: string; orderNumber: string }
  | { ok: false; reason: CreateOrderRefusal; detail: string | null };

/**
 * flows.md §3 step 4. Call ONLY after Stripe verified the payment. On a refusal
 * nothing was written; the caller must refund/cancel the PaymentIntent.
 */
export async function createOrder(
  service: IwcClient,
  input: CreateOrderInput,
): Promise<CreateOrderResult> {
  const payload: Json = {
    email: input.email,
    user_id: input.userId,
    shipping_address: input.shippingAddress,
    items: input.items.map((item) => ({
      variant_id: item.variantId,
      quantity: item.quantity,
      unit_price_cents: item.unitPriceCents,
    })),
    subtotal_cents: input.subtotalCents,
    discount_cents: input.discountCents,
    shipping_cents: input.shippingCents,
    tax_cents: input.taxCents,
    total_cents: input.totalCents,
    payment_intent_id: input.paymentIntentId,
    promo_code_id: input.promoCodeId,
    shipping_method: input.shippingMethod ?? 'standard',
    ...(input.homeGift ? { home_gift: homeGiftPayload(input.homeGift) } : {}),
    ...(input.saving ? { saving: savingPayload(input.saving) } : {}),
    // D-208: create_order spends the kept part of the coins used (they are also written beside the order below)
    coins_used: input.coinsUsed ?? 0,
  };
  const { data, error } = await service.rpc('create_order', { p_order: payload });
  if (error) {
    const dbError = toDbError(error);
    if (REFUSALS.has(dbError.code)) {
      return { ok: false, reason: dbError.code as CreateOrderRefusal, detail: dbError.detail };
    }
    throw dbError;
  }
  const row = Array.isArray(data) ? data[0] : undefined;
  if (!row) throw new DbError('create_order_empty', 'create_order returned no row');
  // The splits are for the admin's records only (the total already counts them), so they are written beside the order.
  if (input.retailerChargeCents || input.bulkSavingCents || input.heavyShippingCents || input.coinsUsed) {
    unwrap(
      await service
        .from('orders')
        .update({
          retailer_charge_cents: input.retailerChargeCents ?? 0,
          bulk_saving_cents: input.bulkSavingCents ?? 0,
          heavy_shipping_cents: input.heavyShippingCents ?? 0,
          coins_used: input.coinsUsed ?? 0,
        })
        .eq('id', row.order_id),
    );
  }
  return { ok: true, orderId: row.order_id, orderNumber: row.order_number };
}

/** /orders/lookup: guest order by number + email; null when they don't match. */
export async function lookupGuestOrder(
  service: IwcClient,
  orderNumber: string,
  email: string,
): Promise<OrderDetail | null> {
  const data = unwrap(
    await service.rpc('guest_order_lookup', { p_order_number: orderNumber, p_email: email }),
  );
  return data === null ? null : orderDetailSchema.parse(data);
}

/** Atomic, limit-checked promo redemption. False = limit reached / expired / inactive. */
export async function redeemPromo(service: IwcClient, promoCodeId: string): Promise<boolean> {
  return unwrap(await service.rpc('increment_promo_uses', { p_promo: promoCodeId })) === true;
}

/** The order an order number + its email point to (the same proof as the guest lookup). Null when they don't match. */
export async function findOrderIdByNumberAndEmail(
  service: IwcClient,
  orderNumber: string,
  email: string,
): Promise<string | null> {
  const row = unwrap(
    await service
      .from('orders')
      .select('id')
      .eq('order_number', orderNumber)
      .eq('email', email.trim().toLowerCase())
      .maybeSingle(),
  );
  return row?.id ?? null;
}

// ---------------------------------------------------------------- the customer's own choices (D-008, D-042)

/** The order behind a number + email, with what the server needs to refund it. Null when they don't match. */
export async function getOrderForCustomer(service: IwcClient, orderNumber: string, email: string) {
  return unwrap(
    await service
      .from('orders')
      .select('id, order_number, payment_intent_id')
      .eq('order_number', orderNumber)
      .eq('email', email.trim().toLowerCase())
      .maybeSingle(),
  );
}

/** D-008: the customer keeps the order with its new estimate. */
export async function keepAfterDelay(service: IwcClient, orderId: string) {
  unwrap(await service.rpc('keep_after_delay', { p_order: orderId }));
}

/** D-008 / D-042: after a delay, a full refund. Call after the Stripe refund; the database re-checks the amount. */
export async function cancelAfterDelay(
  service: IwcClient,
  input: { orderId: string; amountCents: number; refundRef: string },
) {
  unwrap(
    await service.rpc('cancel_after_delay', {
      p_order: input.orderId,
      p_amount_cents: input.amountCents,
      p_refund_ref: input.refundRef,
    }),
  );
}

/**
 * D-072: the customer's own cancel until the order leaves India: everything back, minus the cancel fee once its
 * pieces are being collected. Call after the Stripe refund; the database re-checks the amount.
 */
export async function customerCancel(
  service: IwcClient,
  input: { orderId: string; amountCents: number; refundRef: string },
) {
  unwrap(
    await service.rpc('customer_cancel', {
      p_order: input.orderId,
      p_amount_cents: input.amountCents,
      p_refund_ref: input.refundRef,
    }),
  );
}

/**
 * D-235: the customer asks for a delivered piece to be replaced. No money moves: a person answers by email with the
 * overseas handling fee. Refuses ('not_replaceable') when the piece can't be asked about (anymore).
 */
export async function requestReplacement(
  service: IwcClient,
  input: { orderId: string; itemId: string; reason: 'damaged' | 'wrong' | 'other_option'; wish: string },
): Promise<{ ok: true } | { ok: false; reason: 'not_replaceable' }> {
  const { error } = await service.rpc('request_replacement', {
    p_order: input.orderId,
    p_item: input.itemId,
    p_reason: input.reason,
    p_wish: input.wish,
  });
  if (!error) return { ok: true };
  const dbError = toDbError(error);
  if (dbError.code === 'not_replaceable' || dbError.code === 'item_not_in_order') {
    return { ok: false, reason: 'not_replaceable' };
  }
  throw dbError;
}
/**
 * D-239: a customer's stars for a piece they received. Answers with the piece's page (to rebuild), or null when it can't be
 * rated: not delivered, not in this order, or rated already.
 */
export async function ratePiece(
  service: IwcClient,
  input: { orderId: string; itemId: string; stars: number },
): Promise<{ regionSlug: string | null; productSlug: string } | null> {
  const { data, error } = await service.rpc('rate_piece', { p_order: input.orderId, p_item: input.itemId, p_stars: input.stars });
  if (error) {
    const dbError = toDbError(error);
    if (['not_received', 'already_rated'].includes(dbError.code) || error.code === '23505') return null;
    throw dbError;
  }
  const page = data as { region_slug: string | null; slug: string };
  return { regionSlug: page.region_slug, productSlug: page.slug };
}
export * from './reconciliation';
export * from './stripe-events';
