'use client';

import { useState } from 'react';

import { useCountries } from './countries';
import { setMarket, useMoney } from './market';

import type { Market } from '@repo/shared/domain';

/** The flag as the Profile icon draws it (public/flags, D-199, D-208), larger. */
export function Flag({ m }: { m: Market }): React.JSX.Element {
  return (
    <span
      aria-hidden="true"
      className="block h-3 w-6 shrink-0 rounded-[2px] bg-cover bg-center shadow-[0_0_0_1px_rgba(30,27,22,0.15)]"
      style={{ backgroundImage: `url(/flags/${m}.svg)` }}
    />
  );
}

/**
 * Every country IWC sells in (store_countries) with a search field: Profile's Change and the menu's country open it (D-208,
 * D-252). A pick writes the cookie MARKET_SCRIPT reads (setMarket), so every price and flag follow at once.
 */
export function CountryList({ onPick }: { onPick: () => void }): React.JSX.Element {
  const { market } = useMoney();
  const countries = useCountries();
  const [find, setFind] = useState('');
  const q = find.trim().toLowerCase();
  const list = q ? countries.filter((c) => c.name.toLowerCase().includes(q) || c.code === q) : countries;
  return (
    <div className="country-list mt-3 grid gap-1.5">
      <input
        type="search"
        value={find}
        onChange={(e) => setFind(e.target.value)}
        placeholder="Search countries"
        aria-label="Search countries"
        className="border-line bg-paper h-11 rounded-[10px] border px-3 text-[15px]"
      />
      <ul role="radiogroup" aria-label="Country" className="m-0 grid max-h-[50dvh] list-none gap-1.5 overflow-y-auto p-0">
        {list.map((c) => (
          <li key={c.code} role="presentation">
            <button
              type="button"
              role="radio"
              aria-checked={c.code === market}
              onClick={() => {
                setMarket(c.code);
                onPick();
              }}
              className="border-line aria-checked:border-brand aria-checked:bg-canvas font-ui flex min-h-11 w-full items-center gap-3 rounded-[12px] border px-3 text-left text-[15px]"
            >
              <Flag m={c.code} />
              <span className="flex-1">{c.name}</span>
              <span className="text-ink-muted text-[13px]">{c.code === 'us' ? '$' : (c.prefix ?? 'US$')}</span>
              {c.code === market ? <span aria-hidden="true">✓</span> : null}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
