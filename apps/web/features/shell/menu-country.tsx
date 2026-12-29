'use client';

import dynamic from 'next/dynamic';
import { useContext, useEffect, useRef, useState } from 'react';

import { countryName, useCountries } from './countries';
import { useMoney } from './market';
import { MenuOpen } from './site-menu';

// asked for as a finger reaches the row, not with every page (D-011)
const loadList = () => import('./country-list');
const CountryList = dynamic(() => loadList().then((m) => m.CountryList), { ssr: false });

const DOLLARS: Record<string, string> = { ca: 'Canadian dollars', au: 'Australian dollars', nz: 'New Zealand dollars', sg: 'Singapore dollars' };

/**
 * The menu's country and currency (D-252): the flag, the country, and the money its prices are shown in, in one row that opens the list
 * of countries where it stands. Before, a "Change" beside it left the menu for Profile (D-208).
 */
export function MenuCountry(): React.JSX.Element {
  const { market, estimates } = useMoney();
  const countries = useCountries();
  const menuOpen = useContext(MenuOpen);
  const [open, setOpen] = useState(false);
  const row = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!menuOpen) setOpen(false);
  }, [menuOpen]);
  const warm = (): void => void loadList();
  return (
    <div className="menu-country">
      <button ref={row} type="button" aria-expanded={open} onPointerDown={warm} onFocus={warm} onClick={() => setOpen((o) => !o)}>
        <span className="site-flag" aria-hidden="true" />
        <span>
          <span className="sr-only">Country and currency: </span>
          <b>{countryName(countries, market)}</b> <small>{(estimates && DOLLARS[market]) || 'US dollars'}</small>
        </span>
        <svg viewBox="0 0 24 24" aria-hidden="true" className="site-svg" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="m7 10 5 5 5-5" />
        </svg>
      </button>
      {open ? (
        <CountryList
          onPick={() => {
            setOpen(false);
            row.current?.focus();
          }}
        />
      ) : null}
    </div>
  );
}
