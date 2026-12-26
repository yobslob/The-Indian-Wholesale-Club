import { chargedFor, CUSTOMER_STATUS_LABEL, formatDeliveryWindow, formatInr, PAID_IN_USD_NOTE, paidAbroad } from '@repo/shared/domain';

import { SEND_HOME_WORDS } from '@/features/send-home/words';

import { button, escapeHtml, frame, paragraph, pieces, small, totals, type EmailContext } from './frame';
import { arrives, piecesOf, shipmentName } from './shipments';

import type { OrderDetail } from '@repo/db/store';

export { escapeHtml };

/**
 * Order confirmation email (storefront.md §Emails), in the D-094 frame with a photo of each piece. Built ONLY from the
 * customer-safe order shape (guest_order_lookup / store_my_order), so it can never contain operations data (D-003).
 * Every dynamic value is escaped.
 */
function addressLines(address: Record<string, unknown>): string[] {
  const text = (key: string) => (typeof address[key] === 'string' ? (address[key] as string) : '');
  return [
    text('fullName'),
    text('line1'),
    text('line2'),
    [text('city'), [text('state'), text('zipCode')].filter(Boolean).join(' ')].filter(Boolean).join(', '),
    // D-208: an address abroad says its country
    text('country') && text('country') !== 'US' ? text('country') : '',
  ].filter(Boolean);
}

/** D-161: the homesick plan's subject (the site's name is the sender's). */
export function orderConfirmationSubject(order: OrderDetail): string {
  return `Home's on the way: order ${order.order.order_number}`;
}

export function orderConfirmationHtml(order: OrderDetail, ctx: EmailContext): string {
  const o = order.order;
  const paid = chargedFor(o.shipping_address);
  const window = o.est_delivery_from && o.est_delivery_to ? formatDeliveryWindow(o.est_delivery_from, o.est_delivery_to) : null;
  const rows: [string, string][] = [['Subtotal', paid(o.subtotal_cents)]];
  if (o.discount_cents > 0) rows.push(['Discount', `−${paid(o.discount_cents)}`]);
  rows.push(
    [o.shipping_method === 'express' ? 'Express shipping' : o.shipping_cents > 0 ? 'Shipping & retailer charges' : 'Shipping', paid(o.shipping_cents)],
    ['Sales tax', paid(o.tax_cents)],
  );
  // D-205: the gift is its own line, after the tax and outside the goods
  if (o.home_gift_cents > 0) rows.push([SEND_HOME_WORDS.bill.invoice, paid(o.home_gift_cents)]);
  rows.push(['Total', paid(o.total_cents)]);
  const gift = order.home_gift;
  const body = [
    paragraph(
      `Thank you. Your order <strong>${escapeHtml(o.order_number)}</strong> is ${escapeHtml(CUSTOMER_STATUS_LABEL[o.customer_status].toLowerCase())}.${
        window ? ` It lands <strong>${escapeHtml(window)}</strong>.` : ''
      } We'll write once more when it's on its way.`,
    ),
    // D-154, D-187: two shipments, each with its date and its pieces
    ...(order.shipments.length > 1
      ? order.shipments.flatMap((sh) => [
          paragraph(`<strong>${escapeHtml(shipmentName(sh))}</strong>${arrives(sh) ? ` · ${escapeHtml(arrives(sh)!)}` : ''}`),
          pieces(piecesOf(order, sh), ctx, { money: paid }),
          '<div style="height:14px"></div>',
        ])
      : [window ? paragraph(`Estimated delivery: <strong>${escapeHtml(window)}</strong>`) : '', pieces(order.items, ctx, { money: paid })]),
    totals(rows),
    paidAbroad(o.shipping_address) ? small(PAID_IN_USD_NOTE) : '',
    gift ? paragraph(escapeHtml(SEND_HOME_WORDS.emails.confirmation(formatInr(gift.inr_paise), gift.call_name))) : '',
    // D-208: the 5% saving kept as Coins
    order.saving?.outcome === 'coins' ? paragraph(escapeHtml(SEND_HOME_WORDS.emails.kept(order.saving.save_cents.toLocaleString('en-US')))) : '',
    small(`Shipping to:<br>${addressLines(o.shipping_address).map(escapeHtml).join('<br>')}`),
    button(`${ctx.siteUrl}/orders/${encodeURIComponent(o.order_number)}`, 'See your order'),
  ].join('\n');
  return frame(ctx, { title: o.order_number, orderLine: `Order ${o.order_number}`, heading: 'Thank you', body });
}
