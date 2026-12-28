'use client';

import Link from 'next/link';

import { type Bill } from '@repo/shared/domain';

import { SEND_HOME_WORDS } from '@/features/send-home/words';
import { UsdNote, useMoney } from '@/features/shell/market';

/** The wallet's little coin (D-192). */
export function CoinIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" className="text-caution inline-block align-[-2px]" role="img" aria-label="coins">
      <circle cx="8" cy="8" r="7" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="8" cy="8" r="3.6" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

function Row({ label, children, good = false, strong = false, fresh = false }: { label: React.ReactNode; children: React.ReactNode; good?: boolean; strong?: boolean; fresh?: boolean }): React.JSX.Element {
  return (
    <div className={`flex items-baseline justify-between gap-3 ${good ? 'text-positive font-medium' : strong ? 'font-semibold' : ''}`} data-coupon-fresh={fresh || undefined}>
      <dt className={good || strong ? '' : 'text-ink-muted'}>{label}</dt>
      <dd className="m-0 whitespace-nowrap">{children}</dd>
    </div>
  );
}

const Was = ({ text }: { text: string }): React.JSX.Element => (
  <s className="text-ink-muted mr-1.5" aria-label={`was ${text}`}>
    {text}
  </s>
);

export const billTotalLabel = (bill: Bill | null): string => (bill && bill.taxCents !== null ? 'Total' : 'Bag total');

/**
 * D-192: the one bill, in the bag, at checkout and on the thank-you page. Top to bottom it adds up to the total: what is
 * taken off, what is paid, then the total; what was saved sits under the total, outside the sum. Sales tax joins once the
 * address is known, and until then the last line says "Bag total". Only free Shipping and the heavy-item discount are ever
 * struck through; every Retailer charge is paid (D-191).
 */
export function BillCard({
  bill,
  subtotalCents,
  updating = false,
  signInHref,
  charged = false,
  gift = null,
  after = null,
  fresh = false,
}: {
  bill: Bill | null;
  subtotalCents: number;
  updating?: boolean;
  /** A guest's way to the wallet, where signing in still helps. */
  signInHref?: string;
  /** Checkout and after: under the total, abroad, the US dollars the card is charged and the small note (D-244). */
  charged?: boolean;
  /** D-205: the Send home line's words ("₹368 to Maa") and, at checkout, its Remove. */
  gift?: { detail: string | null; onRemove?: () => void } | null;
  /** D-211: a quiet line under everything, outside the sum (the bag's 5% back). */
  after?: React.ReactNode;
  /** The server has this moment confirmed the coupon: its lines come in once, gently (D-247). */
  fresh?: boolean;
}): React.JSX.Element {
  const { format: fmt, charged: usd, estimates } = useMoney();
  return (
    <section aria-label="Bill" className="bg-paper border-line font-ui rounded-lg border p-4 text-[15px]">
      <dl className={`m-0 grid gap-2 transition-opacity ${updating ? 'opacity-60' : ''}`} aria-busy={updating || bill === null}>
        <Row label="Subtotal">{fmt(bill?.subtotalCents ?? subtotalCents)}</Row>
        {bill ? (
          <>
            {bill.couponCents > 0 ? (
              <>
                <Row good fresh={fresh} label={`Coupon (${bill.couponCode ?? ''})`}>
                  −{fmt(bill.couponCents)}
                </Row>
                <Row strong label="After coupon">
                  {fmt(bill.subtotalCents - bill.couponCents)}
                </Row>
              </>
            ) : null}
            {bill.bulkCents > 0 ? (
              <Row good label="Bulk saving">
                −{fmt(bill.bulkCents)}
              </Row>
            ) : null}
            {bill.coins > 0 ? (
              <Row
                good
                label={
                  <>
                    Wallet ({bill.coins} <CoinIcon />)
                  </>
                }
              >
                −{fmt(bill.coins)}
              </Row>
            ) : signInHref ? (
              <Row
                label={
                  <>
                    Wallet <CoinIcon />
                  </>
                }
              >
                <Link href={signInHref} className="text-ink font-medium underline underline-offset-[3px]">
                  Sign in
                </Link>
              </Row>
            ) : null}
            <Row label="Shipping">
              {bill.shippingCents > 0 ? (
                fmt(bill.shippingCents)
              ) : (
                <>
                  {bill.shippingWasCents > 0 ? <Was text={fmt(bill.shippingWasCents)} /> : null}
                  <span className="text-positive font-medium">Free</span>
                </>
              )}
            </Row>
            {bill.retailerCents > 0 ? <Row label="Retailer charges">{fmt(bill.retailerCents)}</Row> : null}
            {bill.heavyCents > 0 ? (
              <Row label="Heavy-item shipping">
                {bill.heavyWasCents > 0 ? <Was text={fmt(bill.heavyWasCents)} /> : null}
                {fmt(bill.heavyCents)}
              </Row>
            ) : null}
            {bill.taxCents !== null ? <Row label="Sales tax">{fmt(bill.taxCents)}</Row> : null}
            {bill.homeGiftCents > 0 ? (
              <Row
                label={
                  <>
                    {SEND_HOME_WORDS.bill.line}
                    {gift?.detail ? ` · ${gift.detail}` : ''}
                    {gift?.onRemove ? (
                      <button type="button" onClick={gift.onRemove} className="text-ink ml-2 min-h-6 text-[12.5px] font-medium underline underline-offset-[3px]">
                        {SEND_HOME_WORDS.bill.remove}
                      </button>
                    ) : null}
                  </>
                }
              >
                {fmt(bill.homeGiftCents)}
              </Row>
            ) : null}
            <div className="border-line text-ink mt-1 flex items-baseline justify-between gap-3 border-t pt-3 text-[18px] font-bold">
              <dt>{billTotalLabel(bill)}</dt>
              <dd className="m-0">{fmt(bill.totalCents)}</dd>
            </div>
            {charged && estimates ? <Row label="Charged in US dollars">{usd(bill.totalCents)}</Row> : null}
          </>
        ) : (
          <div aria-hidden="true" className="grid gap-2 pt-0.5">
            <div className="bg-land/70 h-3.5 w-full rounded motion-safe:animate-pulse" />
            <div className="bg-land/70 h-3.5 w-full rounded motion-safe:animate-pulse" />
          </div>
        )}
      </dl>
      {charged && bill ? <UsdNote className="mt-1.5" /> : null}
      {bill && bill.savingCents > 0 ? (
        <p data-saving="" data-coupon-fresh={fresh || undefined} className="bg-positive-soft text-positive m-0 mt-3 flex items-baseline justify-between gap-3 rounded-[10px] px-3 py-2 font-semibold">
          <span>You&apos;re saving</span>
          <span>{fmt(bill.savingCents)}</span>
        </p>
      ) : null}
      {bill ? after : null}
    </section>
  );
}
