import 'server-only';

import { Resend } from 'resend';

import { supabaseUrl } from '@/lib/env';

import { isReservedAddress } from './reserved';

let resend: Resend | null = null;

export interface Mail {
  to: string;
  subject: string;
  html: string;
}

/** Resend and the sender, or null when email is not configured (RESEND_API_KEY / RESEND_FROM_EMAIL). */
export function mailer(): { client: Resend; from: string } | null {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!key || !from) return null;
  resend ??= new Resend(key);
  return { client: resend, from };
}

/** Local Supabase's own mailbox (http://127.0.0.1:54324), so a developer and the e2e tests read the real email. */
function localMailbox(): string | null {
  const host = new URL(supabaseUrl()).hostname;
  return ['127.0.0.1', 'localhost'].includes(host) ? `http://${host}:54324/api/v1/send` : null;
}

/**
 * Sends one email now and throws when it did not go: someone is waiting for it on the page (a sign-in code, D-234).
 * Order emails go through the outbox instead (send.ts), which waits and tries again.
 */
export async function sendNow(mail: Mail): Promise<void> {
  const real = mailer();
  if (real) {
    if (isReservedAddress(mail.to)) return; // a test address: nothing can ever arrive there
    const { error } = await real.client.emails.send({ from: real.from, to: [mail.to], subject: mail.subject, html: mail.html });
    if (error) throw new Error(error.message);
    return;
  }
  const box = localMailbox();
  if (!box) throw new Error('Email is not configured (RESEND_API_KEY, RESEND_FROM_EMAIL)');
  const res = await fetch(box, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ From: { Email: 'orders@iwc.test' }, To: [{ Email: mail.to }], Subject: mail.subject, HTML: mail.html }),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`Local mailbox answered ${res.status}`);
}
