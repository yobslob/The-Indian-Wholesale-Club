import Link from 'next/link';

import type { CheckoutQuote } from './types';
import type { CheckoutOffers } from '@repo/shared/domain';

/** D-192: why the server took a coupon off once it knew the customer: said once, with the way back to the bag. */
export function whyOff(code: string, quote: CheckoutQuote, offers: CheckoutOffers | null | undefined): string {
  const c = offers?.coupons.find((x) => x.code === code);
  if (quote.breakdown.promoBeatenByBulk) return `Your bulk saving is bigger than ${code}, so we kept it.`;
  if (c?.newCustomersOnly && offers && !offers.isNewCustomer) return `${code} is for a first order, so it came off.`;
  return `${code} can't be used on this order, so it came off.`;
}

/** D-192 (back with D-222): coupons are chosen in the bag only; one the server refused says so above Pay. */
export function CouponOff({ text }: { text: string | null }): React.JSX.Element | null {
  if (!text) return null;
  return (
    <p role="status" className="bg-caution/10 text-ink font-ui mb-3 rounded-[14px] px-3.5 py-2.5 text-sm">
      {text}{' '}
      <Link href="/cart" className="font-semibold underline underline-offset-[3px]">
        Choose another in your bag
      </Link>
    </p>
  );
}
