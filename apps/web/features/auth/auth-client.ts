'use client';

import type { CodeProblem, CodeRequest } from './code-request';

/**
 * The sign-in card's calls (D-091, D-234). Every code is made and sent by our own server (/api/auth/code); Supabase Auth
 * checks it here and sets the session. Its client is loaded on use, not with the page (~66 kB gzipped, engineering.md
 * §Budgets). Each call answers with a problem in words a customer can act on, or null when it worked: "wrong password" is
 * said only when it is, never for a dropped connection.
 */
export interface Problem {
  text: string;
  /** What to offer next: the account exists, there is none, or the address was never confirmed. */
  next?: 'signin' | 'create' | 'confirm';
}

const OFFLINE: Problem = { text: "We can't reach the store just now. Check your connection and try again." };
const BUSY: Problem = { text: 'Too many tries. Please wait a few minutes, then try again.' };

async function auth() {
  const { browserClient } = await import('@/lib/supabase/browser');
  return browserClient().auth;
}

/** `wrong` only for an answer that means it; a dropped connection, a busy service and a server error have their own words. */
export function problemOf(error: { status?: number; code?: string } | null, wrong: Problem): Problem | null {
  if (!error) return null;
  if (error.status === 429) return BUSY;
  if (!error.status || error.status >= 500) return OFFLINE;
  return wrong;
}

export async function signIn(email: string, password: string): Promise<Problem | null> {
  try {
    const { error } = await (await auth()).signInWithPassword({ email, password });
    if (error?.code === 'email_not_confirmed') return { text: 'Confirm your email first.', next: 'confirm' };
    return problemOf(error, { text: 'Wrong email or password.' });
  } catch {
    return OFFLINE;
  }
}

const NEXT: Partial<Record<CodeProblem, Problem['next']>> = { exists: 'signin', no_account: 'create' };

/** Asks our server for a code by email: how many digits it has, or what went wrong. */
export async function sendCode(ask: CodeRequest): Promise<{ digits: number } | Problem> {
  try {
    const res = await fetch('/api/auth/code', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(ask),
      signal: AbortSignal.timeout(20_000),
    });
    const data = (await res.json().catch(() => null)) as { digits?: number; error?: string; code?: CodeProblem } | null;
    if (res.ok && data?.digits) return { digits: data.digits };
    if (res.status === 429) return BUSY;
    if (!data?.error) return OFFLINE;
    return { text: data.error, next: data.code ? NEXT[data.code] : undefined };
  } catch {
    return OFFLINE;
  }
}

export async function verifyCode(email: string, code: string): Promise<Problem | null> {
  try {
    const { error } = await (await auth()).verifyOtp({ email, token: code, type: 'email' });
    return problemOf(error, { text: "That code didn't work. Check it, or send a new one." });
  } catch {
    return OFFLINE;
  }
}

/** "Set a new password", once the emailed code signed the customer in. */
export async function setNewPassword(password: string): Promise<Problem | null> {
  try {
    const { error } = await (await auth()).updateUser({ password });
    // the same password as before is fine: it is set, and they are signed in
    if (error?.code === 'same_password') return null;
    if (error?.code === 'weak_password') return { text: 'That password is easy to guess. Try a longer one.' };
    return problemOf(error, { text: 'We could not save it. Go back to "Forgot password?" and ask for a new code.' });
  } catch {
    return OFFLINE;
  }
}
