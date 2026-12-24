import 'server-only';

import {
  claimEmail,
  getStateOpenEmail,
  listDueEmails,
  lookupGuestOrder,
  markEmailFailed,
  markEmailSent,
} from '@repo/db/server';
import { hasCopies, photoJpegUrl } from '@repo/shared/domain';

import { siteUrl, supportEmail } from '@/lib/env';
import { errorMessage, logger } from '@/lib/logger';
import { mediaUrl, SITE_NAME } from '@/lib/site';

import { adminNewOrderHtml, adminNewOrderSubject } from './admin-new-order';
import { homeGiftEmail } from './home-gift';
import { orderConfirmationHtml, orderConfirmationSubject } from './order-confirmation';
import { orderUpdateEmail } from './order-update';
import { isReservedAddress } from './reserved';
import { stateOpenEmail } from './state-open';
import { mailer } from './transport';

import type { EmailContext } from './frame';
import type { IwcClient } from '@repo/db';
import type { OrderDetail } from '@repo/db/store';

export interface OutboxRow {
  id: string;
  kind: string;
  recipient: string;
  payload: unknown;
  attempts: number;
}

/**
 * What every email needs from the site: its name and address, the support email, and small photos of the pieces
 * (D-094) through the site's own image resizer (128 px wide, a 56 px photo at 2x) instead of the full-size upload.
 */
export function emailContext(): EmailContext {
  const site = siteUrl().replace(/\/$/, '');
  return {
    siteName: SITE_NAME,
    siteUrl: site,
    supportEmail: supportEmail(),
    // D-140: a stored photo as a 160 px JPEG (every mail client shows JPEG, not all show AVIF), else the photo itself
    photo: (path) => `${site}${hasCopies(path) ? photoJpegUrl(mediaUrl(path), 160) : mediaUrl(path)}`,
  };
}

/** Subject and body for a row; null for an update that sends no email (it is marked sent and skipped). */
function compose(row: OutboxRow, order: OrderDetail): { subject: string; html: string } | null {
  const ctx = emailContext();
  if (row.kind === 'order_confirmation') {
    return { subject: orderConfirmationSubject(order), html: orderConfirmationHtml(order, ctx) };
  }
  if (row.kind === 'admin_new_order') return { subject: adminNewOrderSubject(order), html: adminNewOrderHtml(order, ctx) };
  // D-205: Send home reached them, or came back to the card
  if (row.kind === 'home_gift_sent' || row.kind === 'home_gift_failed') {
    // D-222: a gift turned into Coins when Send home went off says so, not that the UPI refused it
    const paused = (row.payload as { paused?: unknown } | null)?.paused === true;
    return homeGiftEmail(row.kind, order, ctx, paused);
  }
  const { kind, shipment } = row.payload as { kind?: unknown; shipment?: unknown };
  if (row.kind !== 'order_update' || typeof kind !== 'string') throw new Error(`Unsupported outbox row (${row.kind})`);
  // D-154: an update about one of two shipments names it
  return orderUpdateEmail(kind, order, ctx, typeof shipment === 'number' ? shipment : null);
}

/** What goes to Resend for a row; null: nothing to send (it is marked sent and skipped). */
async function build(
  service: IwcClient,
  row: OutboxRow,
): Promise<{ subject: string; html: string; headers?: Record<string, string> } | null> {
  if (row.kind === 'state_open') {
    // D-240: about a state, not an order
    const { state, leave, customer } = row.payload as { state?: unknown; leave?: unknown; customer?: unknown };
    if (typeof state !== 'string' || typeof leave !== 'string') throw new Error('Outbox row without a state');
    const about = await getStateOpenEmail(service, state);
    if (!about) throw new Error('No state or no postal address for the opening email');
    const { subject, html, leaveUrl } = stateOpenEmail({ slug: state, leave, customer: customer === true, ...about }, emailContext());
    // the email app's own Unsubscribe button (RFC 8058)
    return { subject, html, headers: { 'List-Unsubscribe': `<${leaveUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } };
  }
  const payload = row.payload as { orderNumber?: unknown; email?: unknown };
  if (typeof payload.orderNumber !== 'string') throw new Error(`Outbox row without an order (${row.kind})`);
  // D-140: an admin's copy is looked up with the customer's email, which the row keeps
  const orderEmail = row.kind === 'admin_new_order' && typeof payload.email === 'string' ? payload.email : row.recipient;
  const order = await lookupGuestOrder(service, payload.orderNumber, orderEmail);
  if (!order) throw new Error('Order not found for outbox row');
  return compose(row, order);
}

/**
 * Sends one email_outbox row after claiming it (so two runs never send it twice).
 * Unconfigured email (no RESEND_API_KEY / RESEND_FROM_EMAIL) leaves the row
 * pending, so nothing is lost; the outbox job sends it once email is configured.
 * The order is read fresh when sending, so an update email shows the order as it is now.
 */
export async function deliverOutboxRow(
  service: IwcClient,
  row: OutboxRow,
): Promise<'sent' | 'failed' | 'skipped'> {
  const mail = mailer();
  if (!mail) {
    logger.warn('email.not_configured', { outboxId: row.id, kind: row.kind });
    return 'skipped';
  }
  if (!(await claimEmail(service, row.id))) return 'skipped';
  if (isReservedAddress(row.recipient)) {
    await markEmailSent(service, row.id, null); // a test address: nothing can ever arrive there
    return 'skipped';
  }
  try {
    const email = await build(service, row);
    if (!email) {
      await markEmailSent(service, row.id, null);
      return 'skipped';
    }
    const result = await mail.client.emails.send({
      from: mail.from,
      to: [row.recipient],
      subject: email.subject,
      html: email.html,
      ...(email.headers ? { headers: email.headers } : {}),
    });
    if (result.error) throw new Error(result.error.message);
    await markEmailSent(service, row.id, result.data?.id ?? null);
    return 'sent';
  } catch (error) {
    logger.error('email.send_failed', { outboxId: row.id, error: errorMessage(error) });
    await markEmailFailed(service, row.id, row.attempts, errorMessage(error));
    return 'failed';
  }
}

/** Sends what is due now: after the server itself changed an order, so the customer hears at once. Never throws. */
export async function sendDueEmails(service: IwcClient, limit = 20): Promise<void> {
  if (!mailer()) return; // email not configured: everything waits in the outbox, nothing to log per row
  try {
    for (const row of await listDueEmails(service, limit)) await deliverOutboxRow(service, row);
  } catch (error) {
    logger.error('email.flush_failed', { error: errorMessage(error) });
  }
}
