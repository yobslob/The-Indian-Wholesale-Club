/**
 * D-234: the codes the website emails itself. Supabase Auth makes them (admin.generateLink) and checks them in the
 * browser (verifyOtp, type "email", which takes all three kinds); nothing here sends anything.
 */
import { z } from 'zod';

import { DbError, unwrap, type IwcClient } from '../client';

const stateSchema = z.object({ user_id: z.string().uuid().nullable(), confirmed: z.boolean() });

export interface EmailState {
  userId: string | null;
  /** The address was confirmed once: the account is really its owner's. */
  confirmed: boolean;
}

export async function emailState(service: IwcClient, email: string): Promise<EmailState> {
  const s = stateSchema.parse(unwrap(await service.rpc('auth_email_state', { p_email: email })));
  return { userId: s.user_id, confirmed: s.confirmed };
}

type Ask = { purpose: 'signin' | 'reset'; email: string } | { purpose: 'signup'; email: string; password: string; fullName: string };

/**
 * A code for this address. A sign-up that was started but never confirmed takes the password and name typed now and gets
 * a fresh code, so a customer whose first email never came is not stuck with an account they can't enter.
 */
export async function makeSignInCode(service: IwcClient, ask: Ask, state: EmailState): Promise<{ code: string } | { weakPassword: true }> {
  const admin = service.auth.admin;
  const { purpose, email } = ask;
  if (purpose === 'signup' && state.confirmed) throw new DbError('email_exists', 'signup for a confirmed account');
  if (state.userId && !state.confirmed) {
    // Whoever started this account never proved the address was theirs. The code proves it now, so a password set before
    // must not survive it (someone else could have chosen it): the one typed now, or none until they set one.
    const password = purpose === 'signup' ? ask.password : `${crypto.randomUUID()}Aa1!`;
    const { error } = await admin.updateUserById(state.userId, { password });
    if (error?.code === 'weak_password') return { weakPassword: true };
    if (error) throw new DbError(error.code ?? 'auth', error.message);
    if (purpose === 'signup' && ask.fullName) unwrap(await service.from('profiles').update({ full_name: ask.fullName }).eq('id', state.userId));
  }
  const { data, error } =
    purpose === 'signup' && !state.userId
      ? await admin.generateLink({ type: 'signup', email, password: ask.password, options: { data: { full_name: ask.fullName } } })
      : await admin.generateLink({ type: purpose === 'reset' ? 'recovery' : 'magiclink', email });
  if (error?.code === 'weak_password') return { weakPassword: true };
  if (error || !data.properties?.email_otp) throw new DbError(error?.code ?? 'auth', error?.message ?? 'no code was made');
  return { code: data.properties.email_otp };
}
