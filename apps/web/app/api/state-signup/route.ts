import { NextResponse } from 'next/server';
import { z } from 'zod';

import { joinStateWaitlist } from '@repo/db/server';

import { getRegionHeadCached } from '@/features/catalog/data';
import { SIGN_UP } from '@/features/launch/words';
import { errorMessage, logger } from '@/lib/logger';
import { limitRequest } from '@/lib/rate-limit';
import { serviceClient } from '@/lib/supabase/service';

const bodySchema = z.object({
  state: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(60),
  email: z.string().trim().toLowerCase().email().max(254),
  /** A box people never see: a script that fills it in is told yes and ignored. */
  company: z.string().max(200).nullish(),
});

/**
 * POST /api/state-signup (D-240): an email that wants to hear when a closed state opens. Kept with the state and the words
 * the person agreed to, for that one email. The answer is the same for an email already there.
 */
export async function POST(request: Request): Promise<NextResponse<{ ok: true } | { error: string }>> {
  const limited = await limitRequest(request.headers, 'stateSignUp');
  if (limited) return limited;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: SIGN_UP.notEmail }, { status: 400 });
  const { state, email, company } = parsed.data;
  if (company) return NextResponse.json({ ok: true });
  try {
    const page = await getRegionHeadCached(state);
    const joined = page
      ? await joinStateWaitlist(serviceClient(), { state, email, consent: SIGN_UP.consent(page.region.name) })
      : false;
    if (!joined) return NextResponse.json({ error: SIGN_UP.failed }, { status: 409 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    logger.error('state_signup.failed', { state, error: errorMessage(error) });
    return NextResponse.json({ error: SIGN_UP.failed }, { status: 500 });
  }
}
