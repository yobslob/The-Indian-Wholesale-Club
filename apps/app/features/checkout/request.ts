import { emailSchema, shippingAddressSchema, US_STATES } from '@repo/shared/domain';

import type { BagLine } from '../cart/store';
import type { CheckoutRequestBody } from '@repo/shared/domain';

/** Checkout details → request body. Pure (no React Native), so it has unit tests. */

export interface Details {
  email: string;
  fullName: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  zipCode: string;
  phone: string;
  /** D-191: a coupon typed behind "Add a promo code" (off with D-208, back with D-222); empty = none. */
  promoCode: string;
  /** D-208: the address's country (lower-case code; empty = the US). */
  country: string;
}

export const EMPTY_DETAILS: Details = {
  email: '',
  fullName: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  zipCode: '',
  phone: '',
  promoCode: '',
  country: '',
};

/** "nj", "NJ" or "New Jersey" → "NJ"; anything else is left for the schema to reject. */
export function stateCode(value: string): string {
  const v = value.trim().toLowerCase();
  return (
    US_STATES.find((s) => s.code.toLowerCase() === v || s.name.toLowerCase() === v)?.code ?? value
  );
}

/**
 * The checkout request, checked on the phone with the same schemas the server
 * uses (quick messages only; the server checks everything again).
 */
export function toCheckoutRequest(
  details: Details,
  lines: BagLine[],
): { body: CheckoutRequestBody } | { error: string } {
  const email = emailSchema.safeParse(details.email);
  if (!email.success)
    return { error: email.error.issues[0]?.message ?? 'Enter a valid email address' };
  const country = (details.country || 'us').toUpperCase();
  const address = shippingAddressSchema.safeParse({
    ...details,
    state: country === 'US' ? stateCode(details.state) : details.state,
    country,
  });
  if (!address.success)
    return { error: address.error.issues[0]?.message ?? 'Please check your address' };
  return {
    body: {
      email: email.data,
      address: address.data,
      lines: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
      promoCode: details.promoCode.trim().toUpperCase() || null, // D-222: the coupons are back
      useCoins: true, // D-191: this bill draws their line
    },
  };
}
