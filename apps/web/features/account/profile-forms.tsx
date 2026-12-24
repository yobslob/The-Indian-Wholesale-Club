'use client';

import Link from 'next/link';
import { useActionState } from 'react';

import { US_STATES } from '@repo/shared/domain';

import { saveAddressAction, updateProfileAction, type FormAnswer } from './actions';

/**
 * The profile's two forms (D-089, D-234). Each answers where it is: a wrong ZIP is said under the form with everything typed
 * kept (it used to end on the error page), and "Saved." is said when it is. They work without JavaScript too.
 */
export interface AddressValues {
  id: string;
  label: string | null;
  full_name: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  zip_code: string;
  phone: string | null;
}

const input = 'border-line bg-paper focus:border-ink mt-1.5 block min-h-12 w-full rounded-md border px-3.5 text-[15px] font-normal outline-none';
const field = 'font-ui block text-[13px] font-medium';
const none: FormAnswer = {};

function Answer({ answer }: { answer: FormAnswer }): React.JSX.Element | null {
  if (answer.error)
    return (
      <p role="alert" className="text-danger m-0 text-sm font-normal">
        {answer.error}
      </p>
    );
  return answer.saved ? (
    <p role="status" className="text-positive m-0 text-sm font-normal">
      Saved.
    </p>
  ) : null;
}

export function DetailsForm({ email, fullName, phone }: { email: string | null; fullName: string; phone: string }): React.JSX.Element {
  const [answer, action, busy] = useActionState(updateProfileAction, none);
  const kept = answer.typed;
  return (
    <form action={action} key={JSON.stringify(kept)} className="font-ui grid max-w-[420px] gap-3.5 text-[13px] font-medium">
      <p className="m-0">
        Email
        <span className="border-line text-ink-muted mt-1.5 block min-h-12 rounded-md border px-3.5 text-[15px] font-normal leading-[46px]">{email}</span>
      </p>
      <label>
        Full name
        <input name="fullName" defaultValue={kept?.fullName ?? fullName} maxLength={120} autoComplete="name" className={input} />
      </label>
      <label>
        Phone
        <input name="phone" type="tel" defaultValue={kept?.phone ?? phone} maxLength={40} autoComplete="tel" className={input} />
      </label>
      <Answer answer={answer} />
      <button type="submit" disabled={busy} className="bg-brand text-on-brand mt-1 min-h-[52px] justify-self-start rounded-pill px-7 text-base font-semibold disabled:opacity-50">
        Save
      </button>
    </form>
  );
}

/** Empty for "Add an address", filled in for the pencil. */
export function AddressForm({ address }: { address?: AddressValues }): React.JSX.Element {
  const [answer, action, busy] = useActionState(saveAddressAction.bind(null, address?.id ?? null), none);
  const was = (name: string, stored: string | null | undefined): string => answer.typed?.[name] ?? stored ?? '';
  return (
    <form action={action} key={JSON.stringify(answer.typed)} className="bg-surface grid max-w-xl gap-4 rounded-lg p-[clamp(18px,2vw,28px)]">
      <h3 className="font-heading m-0 text-xl font-medium text-[#1D1A17]">{address ? 'Edit address' : 'Add an address'}</h3>
      <p className="text-ink-muted font-body m-0 text-sm">Addresses in the US. For another country, type yours at checkout.</p>
      <label className={field}>
        Label (optional)
        <input name="label" defaultValue={was('label', address?.label)} maxLength={40} className={input} />
      </label>
      <label className={field}>
        Full name
        <input name="fullName" required defaultValue={was('fullName', address?.full_name)} autoComplete="name" className={input} />
      </label>
      <label className={field}>
        Street address
        <input name="line1" required defaultValue={was('line1', address?.line1)} autoComplete="address-line1" className={input} />
      </label>
      <label className={field}>
        Apartment, suite
        <input name="line2" defaultValue={was('line2', address?.line2)} autoComplete="address-line2" className={input} />
      </label>
      <div className="grid grid-cols-2 gap-4">
        <label className={field}>
          City
          <input name="city" required defaultValue={was('city', address?.city)} autoComplete="address-level2" className={input} />
        </label>
        <label className={field}>
          State
          <select name="state" required className={input} defaultValue={was('state', address?.state)} autoComplete="address-level1">
            <option value="" disabled>
              Choose…
            </option>
            {US_STATES.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <label className={field}>
          ZIP code
          <input name="zipCode" required inputMode="numeric" defaultValue={was('zipCode', address?.zip_code)} autoComplete="postal-code" className={input} />
        </label>
        <label className={field}>
          Phone
          <input name="phone" type="tel" defaultValue={was('phone', address?.phone)} autoComplete="tel" className={input} />
        </label>
      </div>
      <Answer answer={answer} />
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={busy} className="bg-brand text-on-brand font-ui min-h-12 rounded-pill px-6 text-[15px] font-semibold disabled:opacity-50">
          Save address
        </button>
        <Link href="/account/addresses" className="font-ui text-sm font-medium underline underline-offset-[3px]">
          Cancel
        </Link>
      </div>
    </form>
  );
}
