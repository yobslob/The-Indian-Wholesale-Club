/**
 * What a piece really sold for before (D-247). Nothing in the store fills this in today: there is no price history to read, and the
 * struck prices of D-190 were a multiple of the price that nobody ever paid. When a history exists, it must name the same option,
 * the same amount, the same country and the same currency as the price beside it, or nothing is shown.
 */
export interface PreviousPrice {
  variantId: string;
  cents: number;
  /** What the price bought: the pack as sold ("250 g"), or null for one piece. */
  basis: string | null;
  market: 'us';
  currency: 'USD';
  /** The day it was last charged. */
  lastSoldAt: string;
}

/** The previous price in cents when it may stand beside this one, else null. */
export function markdownFrom(previous: PreviousPrice | null | undefined, now: { variantId: string; cents: number; basis: string | null; market: string }): number | null {
  if (!previous) return null;
  const same = previous.variantId === now.variantId && previous.basis === now.basis && previous.market === now.market;
  return same && Number.isInteger(previous.cents) && previous.cents > now.cents ? previous.cents : null;
}
