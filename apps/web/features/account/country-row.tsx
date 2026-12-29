'use client';

import { useId, useState } from 'react';

import { countryName, useCountries } from '@/features/shell/countries';
import { CountryList, Flag } from '@/features/shell/country-list';
import { useMoney } from '@/features/shell/market';

/**
 * D-208: the visitor's country on Profile, always: its flag and name, and Change, which lists every country IWC sells in
 * (store_countries) with a search field. A pick writes the same cookie MARKET_SCRIPT reads (setMarket), so every price
 * and the Profile icon's flag follow at once. Signed in or not: no account is needed.
 */
export function CountryRow(): React.JSX.Element {
  const { market } = useMoney();
  const countries = useCountries();
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <section aria-labelledby={`${id}-h`} className="bg-paper border-line mb-5 rounded-lg border p-3.5">
      <div className="font-ui flex items-center gap-3">
        <Flag m={market} />
        <span className="min-w-0 flex-1">
          <small id={`${id}-h`} className="text-ink-muted block text-[12px]">
            Country
          </small>
          <b className="block text-[15px] font-semibold">{countryName(countries, market)}</b>
        </span>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="text-ink min-h-11 px-1 text-sm font-semibold underline underline-offset-[3px]"
        >
          {open ? 'Close' : 'Change'}
        </button>
      </div>
      {open ? <CountryList onPick={() => setOpen(false)} /> : null}
    </section>
  );
}
