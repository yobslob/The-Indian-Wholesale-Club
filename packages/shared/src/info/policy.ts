import { formatUsd } from '../domain/checkout';
import { REPLACE_FREE, replaceFeeSentence } from '../domain/replacement';
import { US_STATES } from '../domain/us-states';

/**
 * What the info pages need from store_policy() (migration 27): the same settings the rules apply, so the pages state
 * the numbers the shop really uses (D-008: never a hard-coded promise). @repo/db's StorePolicy fits this shape.
 */
export interface InfoPolicy {
  shipping_flat_cents: number | null;
  free_shipping_min_cents: number | null;
  min_order_cents: number | null;
  /** D-187: clothing and home & gifts, and food, in delivery days. */
  delivery_days_min: number | null;
  delivery_days_max: number | null;
  food_delivery_days_min: number | null;
  food_delivery_days_max: number | null;
  us_delivery_days_min: number | null;
  us_delivery_days_max: number | null;
  cancel_fee_pct: number | null;
  /** D-235: a delivered piece is replaced: ask within these days (null: no last day), for this overseas handling fee (null: emailed first). */
  replace_days?: number | null;
  replace_fee_cents?: number | null;
  tax: { state: string; rate_pct: number; clothing: boolean; food: boolean }[];
  /** D-233: the saving on every order, in %, while there is one (none since D-222). */
  save_pct?: number | null;
}

/** D-233: who customers buy from, as Settings → Customers see this has it; a key is absent until it is filled in. */
export interface InfoBusiness {
  support_email?: string;
  about_text?: string;
}

export const pct = (n: number): string => `${Number(n.toFixed(3))}%`;

export const dayRange = (from: number | null, to: number | null): string | null =>
  from !== null && to !== null ? (from === to ? `${from} days` : `${from} to ${to} days`) : null;

/** D-187: "7 to 12 delivery days", "12 to 16 delivery days"; null when the days are not set. */
export const deliveryDays = (from: number | null, to: number | null): string | null =>
  from !== null && to !== null ? (from === to ? `${from} delivery days` : `${from} to ${to} delivery days`) : null;

/** D-187: what a delivery day is. The one place the definition is spelled out (the founder, §10 Y-5). */
export const DELIVERY_DAY =
  'A delivery day is a working day, Monday to Friday. Delays to flights are not counted in them: if a flight is late, your order can arrive later, and we email you the new date.';

/** "free", "$5.00", plus the free-shipping threshold when there is one (D-111: small orders pay their charges); with a smallest order (D-109), "free on orders over $x". */
export function standardShipping(p: InfoPolicy): string {
  if (p.min_order_cents !== null && p.shipping_flat_cents === 0)
    return `free on orders over ${formatUsd(p.min_order_cents)} (the smallest order we can send)`;
  // D-111: below the line a small order pays its own parcel's shipping; the retailer charges are on every order (D-191)
  if (p.shipping_flat_cents === 0 && p.free_shipping_min_cents !== null)
    return `free on orders over ${formatUsd(p.free_shipping_min_cents)}; a smaller order pays its parcel's shipping. Your bag shows it, and the retailer charges every order pays, before checkout`;
  const base =
    p.shipping_flat_cents === 0 ? 'free' : p.shipping_flat_cents !== null ? formatUsd(p.shipping_flat_cents) : 'shown at checkout';
  return p.free_shipping_min_cents !== null && p.shipping_flat_cents !== 0
    ? `${base}, free from ${formatUsd(p.free_shipping_min_cents)}`
    : base;
}

export function taxSentence(rows: InfoPolicy['tax']): string {
  if (rows.length === 0) return 'No sales tax is added to orders today.';
  const parts = rows.map((r) => {
    const name = US_STATES.find((s) => s.code === r.state)?.name ?? r.state;
    const exempt = [r.clothing ? null : 'clothing', r.food ? null : 'food'].filter(Boolean);
    return `${name}: ${pct(r.rate_pct)}${exempt.length ? `, not on ${exempt.join(' or ')}` : ''}`;
  });
  return `Sales tax is added where we are registered to collect it (${parts.join('; ')}). Checkout shows it before you pay.`;
}

/** D-235: who can ask for a replacement, and what it costs: nothing when the piece was damaged or wrong. Every sentence stands whatever Settings has. */
export function replacement(p: InfoPolicy): { broken: string; option: string } {
  const by = p.replace_days ? ` within ${p.replace_days} days of delivery` : '';
  return {
    broken: `ask for a replacement from your order page${by}, and tell us what is wrong. ${REPLACE_FREE}`,
    option: `if a piece of clothing or something for the home is unworn, unused and as it came, ask from your order page${by} for the size or colour you need. ${replaceFeeSentence(p.replace_fee_cents)}`,
  };
}

export function cancelSentence(p: InfoPolicy): string {
  return `You can cancel from your order page until your order leaves India, and get everything back${
    p.cancel_fee_pct ? `, minus ${pct(p.cancel_fee_pct)} of the items once we have started preparing it` : ''
  }. After that, reply to your order email and we will see what we can do.`;
}
