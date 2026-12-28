'use client';

import { formatUsd } from '@repo/shared/domain';

import { useMoney } from '@/features/shell/market';

/**
 * A price, and when it was really higher before, that price beside it (D-247; previous-price.ts says when). What one pays now is the
 * strongest thing; the old price is smaller, muted and crossed by one thin line; the saving is green and said in words. Where the
 * tile is narrow the old price goes to its own line sooner than anything shrinks. A screen reader hears "Now" and "Was".
 * The record is in US dollars, so a shopper abroad gets the ordinary price of their country (`children`).
 */
export function SalePrice({ cents, wasCents, saving = false, children }: { cents: number; wasCents: number; saving?: boolean; children: React.ReactNode }): React.JSX.Element {
  const { market } = useMoney();
  if (market !== 'us') return <>{children}</>;
  return (
    <span className="sale-price">
      <b>
        <span className="sr-only">Now </span>
        {formatUsd(cents)}
      </b>{' '}
      <del>
        <span className="sr-only">Was </span>
        <span>{formatUsd(wasCents)}</span>
      </del>
      {saving ? (
        <>
          {' '}
          <span className="sale-saving">Save {formatUsd(wasCents - cents)}</span>
        </>
      ) : null}
    </span>
  );
}
