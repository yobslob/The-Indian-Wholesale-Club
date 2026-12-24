import { NextResponse } from 'next/server';
import { z } from 'zod';

import { leaveStateWaitlist } from '@repo/db/server';

import { errorMessage, logger } from '@/lib/logger';
import { limitRequest } from '@/lib/rate-limit';
import { serviceClient } from '@/lib/supabase/service';

const tokenSchema = z.string().uuid();

/**
 * POST /api/state-signup/leave?token=… (D-240): takes the address off every state's list. A POST only, so a mail scanner that
 * opens links takes nobody off; an email app's own Unsubscribe button posts here (RFC 8058), and so does /unsubscribe.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const limited = await limitRequest(request.headers, 'stateSignUp');
  if (limited) return limited;
  const url = new URL(request.url);
  const token = tokenSchema.safeParse(url.searchParams.get('token'));
  const done = NextResponse.redirect(new URL('/unsubscribe?done=1', url), 303);
  if (!token.success) return done; // the page says the same for a link that no longer means anything
  try {
    await leaveStateWaitlist(serviceClient(), token.data);
    return done;
  } catch (error) {
    logger.error('state_signup.leave_failed', { error: errorMessage(error) });
    return NextResponse.json({ error: 'Please try again in a minute.' }, { status: 503 });
  }
}
