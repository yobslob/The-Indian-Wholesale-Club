'use client';

import { useActionState, useState } from 'react';

import {
  addStaffAction,
  removeSignUpAction,
  removeStaffAction,
  saveLaunchAction,
  savePlaceAction,
} from '../actions/states';
import { button, input, linkButton, secondaryButton } from '../styles';

import type { PlaceAdmin } from '@repo/db/admin';

const labelled = 'grid gap-1 text-[13px] font-medium';

function Said({ text }: { text: string | null }): React.JSX.Element | null {
  return text ? (
    <p role="status" className="m-0 text-[13px]">
      {text}
    </p>
  ) : null;
}

/** The state the site announces and its hour, as New York's clock shows it. */
export function LaunchForm({
  states,
  state,
  day,
  hour,
}: {
  states: { id: string; name: string }[];
  state: string;
  day: string;
  hour: string;
}): React.JSX.Element {
  const [said, action, busy] = useActionState(saveLaunchAction, null);
  // held here: React puts a form's own boxes back after its action, and a select went back to "Pick one"
  const [picked, setPicked] = useState(state);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <label className={labelled}>
        State
        <select
          name="state"
          value={picked}
          onChange={(e) => setPicked(e.target.value)}
          required
          className={input}
        >
          <option value="">Pick one</option>
          {states.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      <label className={labelled}>
        Day
        <input type="date" name="day" defaultValue={day} required className={input} />
      </label>
      <label className={labelled}>
        Hour, New York time
        <input type="time" name="hour" defaultValue={hour} required className={input} />
      </label>
      <button type="submit" disabled={busy} className={secondaryButton}>
        Save
      </button>
      <Said text={said} />
    </form>
  );
}

export function PlaceForm({
  stateId,
  place,
}: {
  stateId: string;
  place: PlaceAdmin | null;
}): React.JSX.Element {
  const [said, action, busy] = useActionState(savePlaceAction.bind(null, stateId), null);
  return (
    <form action={action} className="grid max-w-xl gap-3 sm:grid-cols-2">
      <label className={labelled}>
        City
        <input
          name="city"
          defaultValue={place?.city ?? ''}
          required
          maxLength={60}
          className={input}
        />
      </label>
      <label className={labelled}>
        Carrier
        <input
          name="carrier"
          defaultValue={place?.carrier ?? 'ShipGlobal'}
          required
          maxLength={40}
          className={input}
        />
      </label>
      <label className={labelled}>
        Latitude
        <input
          name="lat"
          defaultValue={place?.lat ?? ''}
          inputMode="decimal"
          placeholder="23.0225"
          className={input}
        />
      </label>
      <label className={labelled}>
        Longitude
        <input
          name="lon"
          defaultValue={place?.lon ?? ''}
          inputMode="decimal"
          placeholder="72.5714"
          className={input}
        />
      </label>
      <label className="flex min-h-11 items-center gap-2 text-[14px]">
        <input
          type="checkbox"
          name="ready"
          defaultChecked={place?.is_ready ?? false}
          className="size-[18px]"
        />{' '}
        Ready to buy, pack and ship
      </label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button type="submit" disabled={busy} className={button}>
          Save the store
        </button>
        <Said text={said} />
      </div>
    </form>
  );
}

export function StaffList({
  stateId,
  place,
}: {
  stateId: string;
  place: PlaceAdmin;
}): React.JSX.Element {
  const [said, action, busy] = useActionState(addStaffAction.bind(null, stateId, place.id), null);
  return (
    <div className="space-y-3">
      <ul className="space-y-1.5">
        {place.staff.map((s) => (
          <li key={s.email} className="flex items-center gap-3 text-[14px]">
            {s.email}
            <form action={removeStaffAction.bind(null, stateId, s.email)}>
              <button
                type="submit"
                className={`${linkButton} text-[13px]`}
                aria-label={`Remove ${s.email}`}
              >
                Remove
              </button>
            </form>
          </li>
        ))}
      </ul>
      <form action={action} className="flex flex-wrap items-end gap-3">
        <label className={labelled}>
          Email of someone at the store
          <input name="email" type="email" required className={input} />
        </label>
        <button type="submit" disabled={busy} className={secondaryButton}>
          Add
        </button>
        <Said text={said} />
      </form>
    </div>
  );
}

export function RemoveSignUp(): React.JSX.Element {
  const [said, action, busy] = useActionState(removeSignUpAction, null);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <label className={labelled}>
        Send no more emails about openings to
        <input name="email" type="email" required className={input} />
      </label>
      <button type="submit" disabled={busy} className={secondaryButton}>
        Remove
      </button>
      <Said text={said} />
    </form>
  );
}
