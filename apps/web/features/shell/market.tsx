'use client';

import Link from 'next/link';
import { useEffect, useSyncExternalStore } from 'react';

import {
  formatMoney,
  formatCharged,
  formatWas,
  localDollars,
  isMarket,
  MARKET_COOKIE,
  MARKET_HERE_KEY,
  chosenCookie,
  chosenMarket,
  MARKET_IP_KEY,
  MARKET_LINK_KEY,
  USD_NOTE,
  type LocalMoney,
  type Market,
  type ProductType,
} from '@repo/shared/domain';

import { countryName, useCountries } from './countries';
import { askCountryMoney, countryMoney } from './country-money';
import { countryCents, pricesVersion, subscribePrices, whenClosed, type PriceOf } from './country-prices';

/**
 * Prices in the visitor's country (D-197, D-208). The country is <html data-market>, set before the first paint by
 * MARKET_SCRIPT (app/layout.tsx); its currency and rate are asked for once a tab (country-money.ts, D-255). Store pages are cached and the same for everyone, so they arrive with US prices; abroad each price asks for
 * its own (`of`, country-prices.ts) and stays hidden until it is drawn (`.money`, globals.css), so a US price never
 * shows abroad. What the card is charged is `charged`, in US dollars everywhere (D-244).
 */
interface MarketState {
  market: Market;
  /** Its currency and rate; null = US dollars. */
  money: LocalMoney | null;
  /** The currency is known (always, in the US). */
  ready: boolean;
  version: number;
}

const SERVER: MarketState = { market: 'us', money: null, ready: true, version: 0 };
let current: MarketState = SERVER;
const listeners = new Set<() => void>();
export const subscribeMarket = (on: () => void): (() => void) => {
  listeners.add(on);
  return () => listeners.delete(on);
};
const subscribe = (on: () => void): (() => void) => {
  listeners.add(on);
  const off = subscribePrices(on);
  return () => {
    listeners.delete(on);
    off();
  };
};

function snapshot(): MarketState {
  const attr = document.documentElement.dataset.market;
  const market: Market = isMarket(attr) ? attr : 'us';
  const known = countryMoney(market);
  const ready = known !== undefined;
  const money = known ?? null;
  const version = pricesVersion();
  if (current.market !== market || current.money !== money || current.ready !== ready || current.version !== version)
    current = { market, money, ready, version };
  return current;
}

const notify = (): void => {
  for (const on of listeners) on();
};

/** `sure`: this is where the visitor is or what they picked, not a stand-in, so a page may name it (useSureCountry). */
function show(market: Market, sure = true): void {
  document.documentElement.dataset.market = market;
  delete document.documentElement.dataset.marketHere;
  if (sure) document.documentElement.dataset.marketSure = '';
  else delete document.documentElement.dataset.marketSure;
  document.documentElement.style.setProperty('--flag', `url(/flags/${market}.svg)`);
  askCountryMoney(market, notify);
  notify();
}

const kept = (key: string): string | null => {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null; // storage blocked: asked each page
  }
};
const keep = (key: string, value: string | null): void => {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    // storage blocked
  }
};

/** A pick on Profile: kept a year in the cookie MARKET_SCRIPT reads. */
export function setMarket(market: Market): void {
  document.cookie = chosenCookie(market);
  keep(MARKET_IP_KEY, null);
  keep(MARKET_LINK_KEY, null);
  show(market);
}

/**
 * IWC does not sell in the country shown (a stale pick, a link): the US's prices for this tab. D-250: never the cookie. It
 * was, for a year, and a shopper whose country had opened since, or who had moved, stayed in the US.
 */
function closed(): void {
  document.cookie = `${MARKET_COOKIE}=;path=/;max-age=0;samesite=lax`;
  keep(MARKET_LINK_KEY, null);
  keep(MARKET_IP_KEY, '');
  show('us', false);
}

/** D-256: in a country IWC does not sell in, its name shows over Home's question; prices stay the US's. */
function showHere(here: string): void {
  keep(MARKET_HERE_KEY, here);
  if (!isMarket(here)) return;
  document.documentElement.dataset.marketHere = here;
  notify();
}

const zone = (): string => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  } catch {
    return '';
  }
};

/**
 * Asks for the currency of the country MARKET_SCRIPT settled on. With no choice made, it asks once
 * a tab where the visitor is (/api/country: the connection's country checked against the device's clock, D-250), kept for the
 * tab only, never in the cookie. A country IWC does not sell in shows the US's prices.
 */
export function MarketProvider(): null {
  useEffect(() => {
    whenClosed(closed);
    askCountryMoney(document.documentElement.dataset.market ?? 'us', notify);
    const picked = (): boolean => chosenMarket(document.cookie) !== null || kept(MARKET_LINK_KEY) !== null;
    // MARKET_SCRIPT has already read a pick, a link and the tab's answer
    if (picked() || kept(MARKET_IP_KEY) || kept(MARKET_HERE_KEY) !== null) return;
    void fetch(`/api/country?zone=${encodeURIComponent(zone())}`)
      .then((r) => (r.ok ? (r.json() as Promise<{ country?: string | null; here?: string | null }>) : null))
      .then((b) => {
        // no answer (offline, busy): the next page asks again
        if (!b || picked()) return;
        const country = b.country ?? '';
        keep(MARKET_IP_KEY, country);
        if (isMarket(country)) show(country);
        else showHere(b.here ?? '');
      })
      .catch(() => undefined);
  }, []);
  return null;
}

export interface MoneyApi {
  market: Market;
  ready: boolean;
  /** The price `of` (a piece, card or kit) in the visitor's country, in their currency; the figure as given without `of`. */
  format: (usdCents: number, of?: PriceOf) => string;
  /** The struck-through price beside that price (D-190, D-198). */
  formatWas: (usdCents: number, type: ProductType | null | undefined, of?: PriceOf) => string;
  /** That price in US cents (null while it is on its way abroad). */
  cents: (usdCents: number, of?: PriceOf) => number | null;
  /** What the card is charged: "$75.66" in the US, "US$75.66" abroad. */
  charged: (usdCents: number) => string;
  /** A sentence's "$" figures in the visitor's currency (localDollars); `usd` keeps them US dollars, written US$ abroad. */
  say: (text: string, how?: { up?: boolean; usd?: boolean }) => string;
  /** Prices are shown in the visitor's own currency, so they are estimates of the US dollars charged. */
  estimates: boolean;
  /** What stands before a price here: "$", "₱", "US$". */
  prefix: string;
}

/** The visitor's country and its formatters. */
export function useMoney(): MoneyApi {
  const s = useSyncExternalStore(subscribe, snapshot, () => SERVER);
  const at = (cents: number, of?: PriceOf): number | null => countryCents(s.market, cents, of);
  return {
    market: s.market,
    ready: s.ready,
    format: (cents, of) => formatMoney(at(cents, of) ?? cents, s.market, s.money),
    formatWas: (cents, type, of) => formatWas(at(cents, of) ?? cents, type, s.market, s.money),
    cents: at,
    charged: (cents) => formatCharged(cents, s.market),
    say: (text, how) => localDollars(text, s.market, how?.usd ? null : s.money, how?.up),
    estimates: s.money !== null,
    prefix: s.market === 'us' ? '$' : (s.money?.prefix ?? 'US$'),
  };
}

/** D-244: a sentence with "$" figures in it (a cap, a coupon) in the visitor's currency; hidden abroad until drawn, as a price is. */
export function Dollars({ text, up }: { text: string; up?: boolean }): React.JSX.Element {
  const { market, ready, say } = useMoney();
  return (
    <span className="money" data-m={ready ? market : undefined}>
      {say(text, { up })}
    </span>
  );
}

/** What the card was charged (an order's total), for a page drawn on the server. */
export function Charged({ cents }: { cents: number }): React.JSX.Element {
  const { market, charged } = useMoney();
  return (
    <span className="money" data-m={market}>
      {charged(cents)}
    </span>
  );
}

/**
 * A price from US cents, in the visitor's country. `of`: which piece, card or kit it is (abroad its own price is asked
 * for; the US shows `cents`). `from`: "From …"; `whole`: no ".00"; `wasOf`: the struck-through price beside it instead.
 * `data-m` says which country it is drawn for; a price not yet drawn for the visitor's is hidden (globals.css).
 */
export function Money({
  cents,
  of,
  from = false,
  whole = false,
  wasOf,
}: {
  cents: number;
  of?: PriceOf;
  from?: boolean;
  whole?: boolean;
  wasOf?: ProductType | null;
}): React.JSX.Element {
  const { market, ready, format, formatWas: was, cents: at } = useMoney();
  const drawn = ready && at(cents, of) !== null;
  const shown = wasOf !== undefined ? was(cents, wasOf, of) : format(cents, of);
  const text = whole ? shown.replace(/\.0+$/, '') : shown;
  return (
    <span className="money" data-m={drawn ? market : undefined}>
      {from ? `From ${text}` : text}
    </span>
  );
}

/** D-244: the small line where US dollars first show to a shopper who has been seeing their own. */
export function UsdNote({ className = '' }: { className?: string }): React.JSX.Element | null {
  const { estimates } = useMoney();
  return estimates ? <p className={`text-ink-muted font-ui m-0 text-[11.5px] leading-snug ${className}`}>{USD_NOTE}</p> : null;
}

/** The footer's country: its name and Change, which opens Profile's Country row (D-208). The menu has its own (menu-country.tsx). */
export function MarketSwitch(): React.JSX.Element {
  const { market, prefix } = useMoney();
  const countries = useCountries();
  return (
    <span className="text-canvas inline-flex items-center gap-2 text-[14px]">
      <span>
        {countryName(countries, market)} ({prefix})
      </span>
      <Link href="/account" className="soft-button">
        Change
      </Link>
    </span>
  );
}
