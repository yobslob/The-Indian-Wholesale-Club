import {
  CUSTOMER_STATUS_LABEL,
  CUSTOMER_TIMELINE,
  chargedFor,
  formatDeliveryWindow,
  orderEventLabel,
  PAID_IN_USD_NOTE,
  paidAbroad,
  replaceFeeSentence,
  timelineIndex,
  trackingUrl,
} from '@repo/shared/domain';

import { LinePhoto } from '@/features/cart/bag-lines';
import { OrderGift } from '@/features/send-home/order-gift';
import { SavingNote } from '@/features/send-home/saving-note';
import { SEND_HOME_WORDS } from '@/features/send-home/words';
import { SITE_NAME } from '@/lib/site';

import { InvoiceA } from './invoice-a';
import { OrderChoices } from './order-choices';
import { OrderShipments } from './order-shipments';
import { PrintInvoiceButton } from './print-invoice';
import { RatePieces } from './rate-pieces';
import { ReplacePiece } from './replace-piece';

import type { OrderDetail } from '@repo/db/store';

const dateTime = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

/** The update that marks each timeline step reached (order_events.kind, ORDER_EVENT_LABEL). */
const STEP_EVENT: Record<string, string> = {
  confirmed: 'order_confirmed',
  preparing: 'preparing',
  shipped: 'shipped',
  delivered: 'delivered',
};

/**
 * Confirmed → Preparing your order → Shipped → Delivered as a line that fills to the current step, each reached step
 * with the date of its update (D-088). Not drawn for cancelled or refunded orders (step -1).
 */
function Timeline({ order, step }: { order: OrderDetail; step: number }): React.JSX.Element {
  const when = (status: string): string | null => {
    const event = order.events.find((e) => e.kind === STEP_EVENT[status]);
    return event ? shortDate.format(new Date(event.created_at)) : null;
  };
  const last = CUSTOMER_TIMELINE.length - 1;
  return (
    <ol
      className="relative m-0 mt-[clamp(22px,2.4vw,32px)] grid list-none grid-cols-4 p-0"
      aria-label="Order progress"
    >
      <span
        aria-hidden="true"
        className="bg-line absolute left-[12.5%] right-[12.5%] top-[9px] h-0.5 rounded-sm"
      />
      <span
        aria-hidden="true"
        // D-140 (F7): the done part of the track is the brand's running stitch
        className="absolute left-[12.5%] top-[9px] h-0.5 rounded-sm bg-[repeating-linear-gradient(90deg,theme(colors.ink)_0_7px,transparent_7px_12px)]"
        style={{ width: `${(75 * step) / last}%` }}
      />
      {CUSTOMER_TIMELINE.map((s, i) => {
        const reached = i <= step;
        const date = reached ? when(s) : null;
        return (
          <li
            key={s}
            className={`font-ui relative z-[1] text-center text-[13px] font-medium leading-snug ${reached ? 'text-black' : 'text-ink-muted'}`}
            aria-current={i === step ? 'step' : undefined}
          >
            <i
              aria-hidden="true"
              className={`mx-auto mb-2 block size-5 rounded-full border-2 ${reached ? 'border-ink bg-ink' : 'border-line bg-canvas'} ${
                i === step ? 'shadow-[0_0_0_5px_rgb(30_27_22/0.12)]' : ''
              }`}
            />
            {CUSTOMER_STATUS_LABEL[s]}
            {date ? (
              <small className="text-ink-muted mt-0.5 block text-xs font-normal">{date}</small>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * One order as the customer sees it (flows.md §8, D-088): a status card (number, status, delivery window, Track the
 * parcel once shipped, the timeline), the choices when they apply, the items with photos, totals and
 * updates. Only customer-safe fields exist in OrderDetail (store_my_order / guest_order_lookup), so nothing internal
 * can show.
 */
export function OrderView({ order }: { order: OrderDetail }): React.JSX.Element {
  const o = order.order;
  const paid = chargedFor(o.shipping_address);
  const step = timelineIndex(o.customer_status);
  // D-154: an order of two shipments shows each with its date, tracking and pieces
  const split = order.shipments.length > 1;
  const tracking = split ? null : trackingUrl(o.carrier, o.tracking_number);
  const delayed = order.actions?.delay_shipment ? order.shipments.find((sh) => sh.seq === order.actions?.delay_shipment) : undefined;
  const itemRow = (item: OrderDetail['items'][number]): React.JSX.Element => (
    <li
      key={item.id}
      className="border-line font-ui grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3.5 border-b py-3"
    >
      <LinePhoto path={item.image_path ?? null} className="w-14 rounded-[10px]" />
      <span className="min-w-0">
        <b className="block text-[15px] font-semibold leading-snug">{item.product_name}</b>
        <small className="text-ink-muted text-[13px]">
          {[/^one size$/i.test(item.variant_label ?? '') ? null : item.variant_label, item.region_name, `× ${item.quantity}`].filter(Boolean).join(' · ')}
        </small>
        {item.status !== 'active' ? (
          <span className="text-caution block text-[13px]">
            {item.status === 'unavailable'
              ? 'No longer available, being refunded'
              : 'Refunded'}
          </span>
        ) : null}
      </span>
      <span className="text-[15px] font-medium">{paid(item.total_price_cents)}</span>
    </li>
  );
  return (
    <div className="max-w-[860px] space-y-6">
      <section className="bg-surface rounded-lg p-[clamp(22px,2.6vw,36px)]">
        <p className="font-ui text-ink-muted m-0 text-sm font-medium">Order {o.order_number}</p>
        <h1 className="font-heading mt-2.5 text-[clamp(30px,3.4vw,48px)] font-medium leading-tight tracking-[-0.02em] text-ink">
          {CUSTOMER_STATUS_LABEL[o.customer_status]}
        </h1>
        {o.est_delivery_from && o.est_delivery_to ? (
          <p className="font-body mt-2.5 text-[17px]">
            Estimated delivery{' '}
            <b className="font-semibold">
              {formatDeliveryWindow(o.est_delivery_from, o.est_delivery_to)}
            </b>
          </p>
        ) : null}
        {!split && (o.carrier || o.tracking_number) ? (
          // D-066: a button for USPS, UPS and FedEx; any other carrier shows its number.
          <div className="mt-[18px] flex flex-wrap items-center gap-x-4 gap-y-2.5">
            {tracking ? (
              <a
                href={tracking}
                target="_blank"
                rel="noreferrer"
                className="bg-brand text-on-brand font-ui rounded-pill inline-flex h-12 items-center gap-2 px-[22px] text-[15px] font-semibold"
              >
                Track the parcel <span aria-hidden="true">↗</span>
                <span className="sr-only"> (opens the carrier&apos;s site)</span>
              </a>
            ) : null}
            <small className="font-ui text-ink-muted text-[13px]">
              {[o.carrier, o.tracking_number].filter(Boolean).join(' · ')}
            </small>
          </div>
        ) : null}
        {step >= 0 ? <Timeline order={order} step={step} /> : null}
      </section>

      {order.actions ? (
        <OrderChoices
          actions={order.actions}
          orderNumber={o.order_number}
          email={o.email}
          window={
            o.est_delivery_from && o.est_delivery_to
              ? { from: o.est_delivery_from, to: o.est_delivery_to }
              : null
          }
          paidCents={o.total_cents - o.refunded_cents}
          shipment={delayed ? { seq: delayed.seq, from: delayed.est_delivery_from, to: delayed.est_delivery_to } : null}
        />
      ) : null}
      {order.actions && order.actions.ratings.length > 0 ? (
        <RatePieces ratings={order.actions.ratings} items={order.items} orderNumber={o.order_number} email={o.email} />
      ) : null}
      {order.actions && order.actions.replacements.length > 0 ? (
        <ReplacePiece
          replacements={order.actions.replacements}
          fee={replaceFeeSentence(order.actions.replace_fee_cents)}
          items={order.items}
          orderNumber={o.order_number}
          email={o.email}
        />
      ) : null}

      {split ? (
        <OrderShipments order={order} renderItem={itemRow} />
      ) : (
        <ul className="border-line m-0 list-none border-t p-0">{order.items.map(itemRow)}</ul>
      )}

      {order.home_gift ? <OrderGift gift={order.home_gift} /> : null}
      {/* D-208: a saving kept as Coins (or one that could not go home, or was taken back with a cancel) */}
      {order.saving && (order.saving.outcome === 'coins' || order.saving.taken_back) && !(order.home_gift && !order.saving.taken_back) ? (
        <SavingNote
          cents={order.saving.save_cents}
          credited={order.saving.credited}
          giftFailed={order.saving.gift_failed}
          takenBack={order.saving.taken_back}
          name={order.home_gift?.call_name ?? null}
        />
      ) : null}

      <dl className="font-ui ml-auto grid max-w-[360px] gap-1.5 text-sm">
        <div className="flex justify-between">
          <dt className="text-ink-muted">Subtotal</dt>
          <dd className="m-0">{paid(o.subtotal_cents)}</dd>
        </div>
        {o.discount_cents > 0 ? (
          <div className="flex justify-between">
            <dt className="text-ink-muted">Discount</dt>
            <dd className="m-0">−{paid(o.discount_cents)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between">
          <dt className="text-ink-muted">
            {/* D-111: a small order's shipping includes its retailer charges. */}
            {o.shipping_method === 'express' ? 'Express shipping' : o.shipping_cents > 0 ? 'Shipping & retailer charges' : 'Shipping'}
          </dt>
          <dd className="m-0">{paid(o.shipping_cents)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-ink-muted">Sales tax</dt>
          <dd className="m-0">{paid(o.tax_cents)}</dd>
        </div>
        {o.home_gift_cents > 0 ? (
          <div className="flex justify-between">
            <dt className="text-ink-muted">{SEND_HOME_WORDS.bill.line}</dt>
            <dd className="m-0">{paid(o.home_gift_cents)}</dd>
          </div>
        ) : null}
        <div className="border-line flex justify-between border-t pt-2 text-base font-bold">
          <dt>Total</dt>
          <dd className="m-0">{paid(o.total_cents)}</dd>
        </div>
        {o.refunded_cents > 0 ? (
          <div className="text-positive flex justify-between">
            <dt>Refunded</dt>
            <dd className="m-0">{paid(o.refunded_cents)}</dd>
          </div>
        ) : null}
        {paidAbroad(o.shipping_address) ? <p className="text-ink-muted m-0 text-right text-[11.5px]">{PAID_IN_USD_NOTE}</p> : null}
        <div className="flex justify-end">
          <PrintInvoiceButton />
        </div>
      </dl>
      {/* D-140 (F4): invoice A, shown only when the page is printed */}
      <div className="invoice-print hidden print:block">
        <InvoiceA
          data={{
            orderNumber: o.order_number,
            placedAt: o.created_at,
            email: o.email,
            address: o.shipping_address,
            express: o.shipping_method === 'express',
            items: order.items.map((i) => ({
              id: i.id,
              name: i.product_name,
              label: i.variant_label,
              region: i.region_name,
              madeInIndia: i.made_in_india !== false,
              quantity: i.quantity,
              unitCents: i.unit_price_cents,
              totalCents: i.total_price_cents,
              status: i.status,
            })),
            subtotalCents: o.subtotal_cents,
            discountCents: o.discount_cents,
            shippingCents: o.shipping_cents,
            taxCents: o.tax_cents,
            homeGiftCents: o.home_gift_cents,
            totalCents: o.total_cents,
            refundedCents: o.refunded_cents,
            sellerName: SITE_NAME,
            supportEmail: null,
          }}
        />
      </div>

      {order.events.length > 0 ? (
        <section>
          <h2 className="font-heading m-0 mb-2.5 text-lg font-medium leading-none text-ink">
            Updates
          </h2>
          <ul className="font-body m-0 grid list-none gap-1.5 p-0 text-sm">
            {order.events.map((e) => (
              <li key={e.id}>
                <span className="text-ink-muted">{dateTime.format(new Date(e.created_at))}</span> ·{' '}
                {orderEventLabel(e.kind)}
                {e.message ? ` · ${e.message}` : ''}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
