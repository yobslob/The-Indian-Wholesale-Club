'use client';

import Link from 'next/link';

import { e164Phone } from '@repo/shared/domain';

import { useMoney } from '@/features/shell/market';

import { PaymentForm } from './payment-form';

import type { Delivery } from './delivery-step';
import type { CheckoutRequestBody } from './types';
import type { useCheckoutPayment } from './use-checkout-payment';

/**
 * Step 3 of /checkout: the card form and Pay. A re-price that failed shows its message with Try again and keeps Pay off
 * until the total is the one the payment holds (launch QA A-3, A-5). An order refused after payment (sold out meanwhile,
 * refunded) replaces the form.
 */
export function PaymentStep({
  payment,
  delivery,
  phone,
  notice,
  onPrice,
}: {
  payment: ReturnType<typeof useCheckoutPayment>;
  delivery: Delivery;
  phone: string | null;
  notice: string | null;
  onPrice: (body: CheckoutRequestBody) => void;
}): React.JSX.Element | null {
  const { started, request, busy, error } = payment;
  const { charged } = useMoney();

  if (payment.refused) {
    return (
      <div className="space-y-3" role="alert">
        <p className="text-danger text-sm">{payment.refused}</p>
        <Link href="/cart" className="font-ui text-sm underline">
          Back to your bag
        </Link>
      </div>
    );
  }
  if (!started || !request) return null;
  return (
    <>
      {error ? (
        <div className="mb-3 flex flex-wrap items-center gap-3" role="alert">
          <p className="text-danger text-sm">{error}</p>
          {payment.stale ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onPrice(request)}
              className="border-line font-ui rounded-pill min-h-11 border px-5 text-sm font-medium disabled:opacity-50"
            >
              {busy ? 'Checking…' : 'Try again'}
            </button>
          ) : null}
        </div>
      ) : null}
      <PaymentForm
        key={started.clientSecret}
        clientSecret={started.clientSecret}
        totalLabel={charged(started.quote.breakdown.totalCents)}
        amountCents={started.quote.breakdown.totalCents}
        disabled={busy || payment.stale}
        notice={notice}
        onPaid={(id, status) => void payment.paid(id, status)}
        billing={{
          name: delivery.fullName,
          email: delivery.email,
          phone: phone ? e164Phone(phone) : undefined,
          address: {
            line1: delivery.line1,
            line2: delivery.line2 || undefined,
            city: delivery.city,
            state: delivery.state || undefined,
            postal_code: delivery.zipCode,
            // D-208: the address's country (the US when the form had none)
            country: (delivery.country || 'us').toUpperCase(),
          },
        }}
      />
    </>
  );
}
