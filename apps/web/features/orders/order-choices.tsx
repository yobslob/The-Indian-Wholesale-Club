'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { formatDeliveryWindow } from '@repo/shared/domain';

import { useMoney } from '@/features/shell/market';

import type { OrderActions } from '@repo/db/store';

type Choice = 'cancel' | 'keep';

/**
 * What the customer may decide on their order (flows.md §7, §7b): after a delay, keep it with the new date or cancel
 * for everything back (D-008); until it leaves India, cancel for everything back, minus the cancel fee once we started
 * preparing it (D-072). Cancelling asks once more. The page never says why or where (D-003).
 */
export function OrderChoices({
  actions,
  orderNumber,
  email,
  window,
  paidCents,
  shipment = null,
}: {
  actions: OrderActions;
  orderNumber: string;
  email: string;
  window: { from: string; to: string } | null;
  /** What the customer paid and has not had back yet. */
  paidCents: number;
  /** D-154: the delay is about this shipment of two (its number and new dates); the choice is about it alone. */
  shipment?: { seq: number; from: string | null; to: string | null } | null;
}): React.JSX.Element | null {
  const router = useRouter();
  const { charged } = useMoney();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const refund = actions.delay_open ? actions.delay_refund_cents : actions.cancel_refund_cents;
  if (!actions.delay_open && !actions.can_cancel) return null;

  async function decide(choice: Choice): Promise<void> {
    setBusy(true);
    setMessage(null);
    // no answer: it may or may not have gone through, so the order itself is the one to ask (D-234)
    const res = await fetch('/api/orders/choice', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ orderNumber, email, choice }),
    }).catch(() => null);
    if (!res) {
      setBusy(false);
      return setMessage('We did not hear back. Check your connection, then open your order again to see if it went through.');
    }
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setBusy(false);
    if (!res.ok) return setMessage(data.error ?? 'Something went wrong. Please try again.');
    setMessage(
      shipment && actions.delay_open
        ? choice === 'keep'
          ? `Thanks. Shipment ${shipment.seq} stays with the new date.`
          : `Shipment ${shipment.seq} is cancelled. The refund is on its way.`
        : choice === 'keep'
          ? 'Thanks. Your order stays with the new date.'
          : 'Your order is cancelled. The refund is on its way.',
    );
    router.refresh();
  }

  return (
    <section className="border-line space-y-3 rounded-lg border p-4" aria-live="polite">
      {actions.delay_open && shipment ? (
        <>
          <h2 className="text-ink font-medium">Shipment {shipment.seq}&apos;s delivery date moved</h2>
          <p className="text-ink text-sm">
            {shipment.from && shipment.to ? `It now arrives ${formatDeliveryWindow(shipment.from, shipment.to)}. ` : ''}
            Keep it with the new date, or cancel just this shipment and get {charged(refund ?? 0)} back. The rest of your
            order keeps its date. Sorry about this.
          </p>
        </>
      ) : actions.delay_open ? (
        <>
          <h2 className="text-ink font-medium">Your delivery date moved</h2>
          <p className="text-ink text-sm">
            {window ? `It now arrives ${formatDeliveryWindow(window.from, window.to)}. ` : ''}
            Keep your order with the new date, or cancel and get all {charged(refund ?? 0)} back. Sorry about this.
          </p>
        </>
      ) : (
        <>
          <h2 className="text-ink font-medium">Changed your mind?</h2>
          <p className="text-ink text-sm">
            You can still cancel this order. You&apos;d get {charged(refund ?? 0)} back
            {(refund ?? 0) < paidCents
              ? `: ${charged(paidCents - (refund ?? 0))} is kept because we've already started preparing it.`
              : ', everything you paid.'}
          </p>
        </>
      )}
      {message ? (
        <p className="text-ink text-sm" role="status">
          {message}
        </p>
      ) : (
        <div className="flex flex-wrap gap-3">
          {actions.delay_open ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void decide('keep')}
              className="bg-brand text-on-brand font-ui min-h-12 rounded-pill px-6 text-[15px] disabled:opacity-50"
            >
              {shipment ? 'Keep it' : 'Keep my order'}
            </button>
          ) : null}
          {confirming ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void decide('cancel')}
              className="border-ink text-ink font-ui min-h-12 rounded-pill border px-6 text-[15px] disabled:opacity-50"
            >
              {busy ? 'Cancelling…' : `Yes, cancel and refund ${charged(refund ?? 0)}`}
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirming(true)}
              className="text-ink font-ui min-h-12 px-2 text-[15px] underline disabled:opacity-50"
            >
              {shipment && actions.delay_open ? `Cancel shipment ${shipment.seq}` : 'Cancel my order'}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
