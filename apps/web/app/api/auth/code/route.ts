import { NextResponse } from 'next/server';

import { emailState, makeSignInCode } from '@repo/db/server';

import { codeRequest, type CodeProblem } from '@/features/auth/code-request';
import { emailContext } from '@/lib/email/send';
import { signInCodeEmail } from '@/lib/email/sign-in-code';
import { sendNow } from '@/lib/email/transport';
import { errorMessage, logger } from '@/lib/logger';
import { limitAddress, limitRequest } from '@/lib/rate-limit';
import { serviceClient } from '@/lib/supabase/service';

const refuse = (status: number, code: CodeProblem, error: string): NextResponse => NextResponse.json({ error, code }, { status });

/**
 * POST /api/auth/code (D-234), website and app: one emailed code to sign in, to finish a new account or to set a new
 * password. Supabase Auth makes and checks the code; we send it, through the same sender as the order emails, so none of
 * it depends on a setting kept only in Supabase's dashboard. The answer says how many digits to ask for, and says so when
 * the email did not go (before, the page said "sent" whatever happened). The browser checks the code with Supabase itself,
 * which sets the session.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const parsed = codeRequest.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const password = parsed.error.issues.some((i) => i.path[0] === 'password');
    return password
      ? refuse(400, 'password', 'Choose a password of 8 to 72 characters.')
      : refuse(400, 'email', 'Check the email address: something in it looks off.');
  }
  const { purpose, email } = parsed.data;
  const limited = (await limitRequest(request.headers, 'authCode')) ?? (await limitAddress(email, 'authCodeAddress'));
  if (limited) return limited;

  const service = serviceClient();
  try {
    const state = await emailState(service, email);
    if (purpose === 'signup' && state.confirmed) return refuse(409, 'exists', 'You already have an account with this email.');
    if (purpose !== 'signup' && !state.userId) return refuse(404, 'no_account', 'There is no account with this email yet.');
    const made = await makeSignInCode(service, parsed.data, state);
    if ('weakPassword' in made) return refuse(422, 'password', 'That password is easy to guess. Try a longer one.');
    await sendNow({ to: email, ...signInCodeEmail(purpose, made.code, emailContext()) });
    return NextResponse.json({ ok: true, digits: made.code.length });
  } catch (error) {
    logger.error('auth.code_failed', { purpose, error: errorMessage(error) });
    return refuse(502, 'not_sent', "We couldn't send the email just now. Please try again in a minute.");
  }
}
