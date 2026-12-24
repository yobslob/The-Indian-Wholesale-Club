/**
 * D-233: what the store promises in more than one place, said once. Titles, search results, Home, the navbar's ads, the
 * app and the nightly audit (scripts/live-audit.mjs) all read these, so a promise cannot say one thing here and another
 * there. The words are Claude's drafts (D-019).
 */

/** Where IWC delivers, for a sentence: "delivered to …" (D-224). The countries most shoppers are in, then the rest. */
export const DELIVERY_AREA = 'the US, Canada, the UK, Australia and most of the world';

/**
 * The first-order coupon (D-191, D-222): 10% off, up to $9. The coupon itself is a row in Admin → Promotions; store pages
 * stay cached and do not read it, so a SQL test holds the two together (supabase/tests/no_silent_gaps.test.sql). Change both.
 */
export const FIRST_ORDER_OFFER = { code: 'WELCOME10', pct: 10, maxCents: 900 } as const;
const most = `up to $${FIRST_ORDER_OFFER.maxCents / 100}`;
export const FIRST_ORDER_WORDS = {
  /** "10%" on the coin and the drawings. */
  pct: `${FIRST_ORDER_OFFER.pct}%`,
  /** "up to $9": said wherever the offer has room for a sentence. */
  most,
  /** "10% off your first order, up to $9". */
  full: `${FIRST_ORDER_OFFER.pct}% off your first order, ${most}`,
} as const;
