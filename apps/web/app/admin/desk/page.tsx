import { notFound } from 'next/navigation';

import { getDeskPlace, listDeskOrders, type DeskOrder } from '@repo/db/admin';
import { shippingAddressSchema } from '@repo/shared/domain';

import { signOutAction } from '@/features/account/actions';
import { DeskOrderCard } from '@/features/admin/desk/order-card';
import { RefreshEachMinute } from '@/features/admin/desk/refresh';
import { linkButton } from '@/features/admin/styles';
import { AuthForm } from '@/features/auth/auth-form';
import { mediaUrl } from '@/lib/site';
import { currentUser, sessionClient } from '@/lib/supabase/server';

const INDIA = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });

function addressLines(address: DeskOrder['address']): string[] {
  const a = shippingAddressSchema.safeParse(address);
  if (!a.success) return ['The address could not be read: ask before you pack.'];
  const { fullName, line1, line2, city, state, zipCode, phone, country } = a.data;
  return [fullName, line1, line2, [city, state, zipCode].filter(Boolean).join(', '), country, phone ? `Phone ${phone}` : null].filter((x): x is string => Boolean(x));
}

/**
 * D-240: a state store's desk. Signed out: the plain sign-in. Signed in as anyone but that store's people: a 404, as every
 * hidden page (D-006). The database answers only this store's parcels, with no price, no margin and no customer email.
 */
export default async function DeskPage(): Promise<React.JSX.Element> {
  const client = await sessionClient();
  if (!(await currentUser(client))) {
    return (
      <main className="font-ui mx-auto max-w-sm px-4 py-20 md:py-28">
        <div className="border-line bg-paper space-y-5 rounded-[18px] border p-6">
          <h1 className="font-heading text-[26px] font-semibold leading-tight">Sign in</h1>
          <AuthForm afterSignIn="/admin/desk" />
        </div>
      </main>
    );
  }
  const place = await getDeskPlace(client);
  if (!place) notFound();
  const orders = await listDeskOrders(client);
  const open = orders.filter((o) => o.status === 'open' && o.pieces.length > 0);
  const sent = orders.filter((o) => o.status === 'shipped');
  return (
    <main className="font-ui mx-auto max-w-3xl space-y-5 px-4 py-8">
      <RefreshEachMinute />
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-[26px] font-semibold leading-tight">{place.city}</h1>
          <p className="text-ink-muted m-0 mt-1 text-[14px]">
            {open.length === 0 ? 'Nothing to buy or ship right now.' : `${open.length} parcel${open.length === 1 ? '' : 's'} to send, the oldest first.`}
          </p>
        </div>
        <form action={signOutAction}>
          <button type="submit" className={`${linkButton} text-[14px]`}>
            Sign out
          </button>
        </form>
      </header>
      {open.map((o) => (
        <DeskOrderCard
          key={o.shipment_id}
          order={o}
          photos={o.pieces.map((p) => (p.image_path ? mediaUrl(p.image_path) : null))}
          ordered={INDIA.format(new Date(o.ordered_at))}
          carrier={place.carrier}
          address={addressLines(o.address)}
        />
      ))}
      {sent.length > 0 ? (
        <section className="space-y-2">
          <h2 className="font-heading text-[17px] font-semibold">Sent in the last 14 days</h2>
          <ul className="border-line rounded-[14px] border bg-paper px-[18px] text-[14px]">
            {sent.map((o) => (
              <li key={o.shipment_id} className="border-line flex flex-wrap justify-between gap-2 border-t py-2.5 first:border-t-0">
                <b>{o.order_number}</b>
                <span>{o.tracking_number}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
