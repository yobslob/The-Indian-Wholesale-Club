import { getMyProfile } from '@repo/db/account';

import { DetailsForm } from '@/features/account/profile-forms';
import { customerOrNull } from '@/features/account/session';

import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Your details', robots: { index: false } };

/** Your details (D-089): the email (as signed in), full name and phone, Save. */
export default async function DetailsPage(): Promise<React.JSX.Element | null> {
  const me = await customerOrNull();
  if (!me) return null;
  const profile = await getMyProfile(me.client, me.user.id);
  return (
    <section aria-labelledby="details-h">
      <h2 id="details-h" className="font-heading m-0 mb-4 text-[22px] font-medium leading-tight text-[#1D1A17]">
        Your details
      </h2>
      <DetailsForm email={profile?.email ?? me.user.email ?? null} fullName={profile?.full_name ?? ''} phone={profile?.phone ?? ''} />
    </section>
  );
}
