import { redirect } from 'next/navigation';

import { NewPasswordCard } from '@/features/auth/new-password-card';
import { safeNextPath } from '@/lib/site';
import { currentUser, sessionClient } from '@/lib/supabase/server';

import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Set a new password', robots: { index: false } };

/** After "Forgot password?" (D-234: the emailed code signed the customer in; before it a link did). Signed out: ask again. */
export default async function NewPasswordPage({ searchParams }: { searchParams: Promise<{ next?: string }> }): Promise<React.JSX.Element> {
  if (!(await currentUser(await sessionClient()))) redirect('/login?link=expired');
  return <NewPasswordCard next={safeNextPath((await searchParams).next, '/account')} />;
}
