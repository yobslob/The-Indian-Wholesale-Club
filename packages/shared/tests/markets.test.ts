import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { chargedFor, formatCharged, formatMoney, formatUsd, formatWas, localDollars, chosenCookie, chosenMarket, MARKET_SCRIPT, marketFromTimeZone, paidAbroad, wasCents, type Market, type LocalMoney } from '../src/domain';

const money = (currency: string, prefix: string, rate: number, digits = 2): LocalMoney => ({ currency, prefix, rate, digits });
const CA = money('CAD', 'CA$', 1.413);
const AU = money('AUD', 'A$', 1.457);
const NZ = money('NZD', 'NZ$', 1.806);
const SG = money('SGD', 'S$', 1.2991);
const PH = money('PHP', '₱', 64.265);

/** Runs MARKET_SCRIPT as the browser would, with a fake document, address and clock. */
function runScript(opts: { zone?: string; search?: string; cookie?: string; tab?: Record<string, string> }): { market: string | null; cookie: string; sure: boolean; tab: Record<string, string> } {
  let market: string | null = null;
  let sure = false;
  const tab = { ...opts.tab };
  const storage = { getItem: (k: string) => tab[k] ?? null, setItem: (k: string, v: string) => void (tab[k] = v) };
  const doc = {
    cookie: opts.cookie ?? '',
    documentElement: {
      setAttribute: (name: string, value: string) => {
        if (name === 'data-market') market = value;
        if (name === 'data-market-sure') sure = true;
      },
    },
  };
  const intl = { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: opts.zone ?? 'America/New_York' }) }) };
  new Function('document', 'location', 'Intl', 'sessionStorage', MARKET_SCRIPT)(doc, { search: opts.search ?? '' }, intl, storage);
  return { market, cookie: doc.cookie, sure, tab };
}

describe('the currency abroad (D-197)', () => {
  it('formats the US exactly as before and the others with their prefix, to the cent', () => {
    for (const cents of [0, 1, 1999, 4999, 123456]) assert.equal(formatMoney(cents, 'us', null), formatUsd(cents));
    assert.equal(formatMoney(1999, 'ca', CA), 'CA$28.25'); // 19.99 × 1.413 = 28.2459
    assert.equal(formatMoney(1999, 'au', AU), 'A$29.13'); // × 1.457 = 29.1254
    assert.equal(formatMoney(1999, 'nz', NZ), 'NZ$36.10'); // × 1.806 = 36.1019
    assert.equal(formatMoney(1999, 'sg', SG), 'S$25.97'); // D-243: × 1.2991 = 25.9690
    assert.equal(formatMoney(123456, 'ca', CA), 'CA$1,744.43');
    assert.equal(formatMoney(-500, 'au', AU), '-A$7.29');
  });

  it('strikes the same figure in every currency: the shown price × the type\'s factor (D-198)', () => {
    for (const type of ['food', 'clothing', 'home'] as const) {
      assert.equal(formatWas(1999, type, 'us', null), formatUsd(wasCents(1999, type)));
    }
    // CA$28.25 shown → × 1.2 food, × 1.4 clothing, × 1.5 home & gifts, from the shown cents
    assert.equal(formatWas(1999, 'food', 'ca', CA), 'CA$33.90');
    assert.equal(formatWas(1999, 'clothing', 'ca', CA), 'CA$39.55');
    assert.equal(formatWas(1999, 'home', 'ca', CA), 'CA$42.38');
    assert.equal(formatWas(1999, 'food', 'sg', SG), 'S$31.16'); // from the shown S$25.97
    assert.equal(formatWas(1999, 'clothing', 'au', null), `US${formatUsd(wasCents(1999, 'clothing'))}`);
  });

  it('falls back to US dollars, written US$, when a rate is not set or not usable (D-243)', () => {
    assert.equal(formatMoney(1999, 'ca', null), 'US$19.99');
    assert.equal(formatMoney(1999, 'sg', null), 'US$19.99');
  });

  it('reads the country from the time zone, and the script agrees for every zone', () => {
    const cases: [string, Market][] = [
      ['America/Toronto', 'ca'],
      ['America/Vancouver', 'ca'],
      ['America/St_Johns', 'ca'],
      ['Canada/Eastern', 'ca'],
      ['Australia/Sydney', 'au'],
      ['Australia/Perth', 'au'],
      ['Pacific/Auckland', 'nz'],
      ['Pacific/Chatham', 'nz'],
      ['NZ', 'nz'],
      ['Asia/Singapore', 'sg'],
      ['Singapore', 'sg'],
      ['Asia/Kuala_Lumpur', 'us'],
      ['America/New_York', 'us'],
      ['America/Detroit', 'us'],
      ['Asia/Kolkata', 'us'],
      ['', 'us'],
    ];
    for (const [zone, market] of cases) {
      assert.equal(marketFromTimeZone(zone), market, zone);
      assert.equal(runScript({ zone }).market, market, `script: ${zone}`);
    }
  });

  it('lets a ?market= link win, for the tab only; a pick beats the time zone', () => {
    const linked = runScript({ zone: 'America/New_York', search: '?q=1&market=au' });
    assert.equal(linked.market, 'au');
    assert.equal(linked.cookie, ''); // D-250: it was kept a year
    assert.equal(runScript({ zone: 'America/New_York', tab: linked.tab }).market, 'au');
    assert.equal(runScript({ zone: 'Australia/Sydney', cookie: `a=1; ${chosenCookie('us').split(';')[0]}` }).market, 'us');
    assert.equal(runScript({ zone: 'America/Toronto', search: '?market=x1' }).market, 'ca');
    // D-208: any country's code (the database says which are open; a closed one falls back to the US on the page)
    assert.equal(runScript({ zone: 'America/New_York', search: '?market=de' }).market, 'de');
    assert.equal(runScript({ zone: 'America/New_York', cookie: 'iwc_market=gb' }).market, 'gb');
    // a guess is never stored
    assert.equal(runScript({ zone: 'America/Toronto' }).cookie, '');
  });

  it('never leaves a shopper in the US by an old fallback or link (D-250), and the script reads a pick as chosenMarket does', () => {
    assert.equal(runScript({ zone: 'Asia/Singapore', cookie: 'iwc_market=us' }).market, 'sg');
    for (const cookie of ['', 'iwc_market=us', 'iwc_market=us.1', 'iwc_market=gb', 'x=1; iwc_market=sg.1; y=2', 'iwc_market=', 'iwc_market=usa'])
      assert.equal(runScript({ zone: 'America/New_York', cookie }).market, chosenMarket(cookie) ?? 'us', cookie);
    assert.equal(chosenMarket('iwc_market=us.1'), 'us');
    assert.equal(chosenMarket('iwc_market=us'), null);
  });

  it('says when the country is known, so a page never names a stand-in (D-250)', () => {
    assert.equal(runScript({ zone: 'Asia/Singapore' }).sure, true);
    assert.equal(runScript({ zone: 'America/Los_Angeles' }).sure, true);
    assert.equal(runScript({ zone: 'Europe/Berlin' }).sure, false);
    assert.equal(runScript({ zone: 'Asia/Kolkata' }).sure, false);
    assert.deepEqual(runScript({ zone: 'Europe/Berlin', tab: { iwc_market_ip: 'de' } }), { market: 'de', cookie: '', sure: true, tab: { iwc_market_ip: 'de' } });
  });
});

describe('caps, coupons and what is charged (D-244)', () => {
  it('writes the "$" figures of a sentence in the currency of the visitor, and leaves the US alone', () => {
    const offer = '10% off your first order, up to $9';
    assert.equal(localDollars(offer, 'us', null), offer);
    assert.equal(localDollars(offer, 'sg', SG), '10% off your first order, up to S$11.69');
    assert.equal(localDollars(offer, 'de', null), '10% off your first order, up to US$9');
    assert.equal(localDollars(offer, 'sg', null), '10% off your first order, up to US$9');
    assert.equal(localDollars('$20 to $30', 'ca', CA), 'CA$28.26 to CA$42.39');
    assert.equal(localDollars('Free from $1,049.99', 'sg', SG), 'Free from S$1,364.04');
    // never twice, and a cap reads as the price of the same amount does
    assert.equal(localDollars('US$5 and S$6', 'sg', SG), 'US$5 and S$6');
    assert.equal(localDollars('from $49.99', 'sg', SG), `from ${formatMoney(4999, 'sg', SG)}`);
  });

  it('says "under" at the next whole dollar, so it stays true', () => {
    assert.equal(localDollars('Host your Christmas under $99.', 'sg', SG, true), 'Host your Christmas under S$129.'); // 128.61
    assert.equal(localDollars('Under $5', 'ca', CA, true), 'Under CA$8'); // 7.07
    assert.equal(localDollars('Under $5', 'us', null, true), 'Under $5');
  });

  it('writes what the card is charged as US dollars everywhere', () => {
    assert.equal(formatCharged(7566, 'us'), '$75.66');
    assert.equal(formatCharged(7566, 'sg'), 'US$75.66');
    assert.equal(chargedFor({ country: 'SG' })(7566), 'US$75.66');
    assert.equal(chargedFor({ country: 'US' })(7566), '$75.66');
    assert.equal(chargedFor({})(7566), '$75.66');
    assert.deepEqual([{ country: 'SG' }, { country: 'DE' }, { country: 'US' }, {}].map(paidAbroad), [true, true, false, false]);
  });
});

describe('every country (D-208)', () => {
  it('writes US$ where a country has no dollars of its own, and its own where it has', () => {
    assert.equal(formatMoney(1999, 'de', null), 'US$19.99');
    assert.equal(formatMoney(1999, 'gb', null), 'US$19.99');
    assert.equal(formatMoney(1999, 'ca', CA), 'CA$28.25');
    assert.equal(formatMoney(1999, 'us', null), '$19.99');
    assert.equal(formatWas(1999, 'food', 'de', null), `US${formatUsd(wasCents(1999, 'food'))}`);
  });
});

describe('every country in its own currency (D-255)', () => {
  it('starts with the Philippines: pesos to the centavo, the caps and the struck price too', () => {
    assert.equal(formatMoney(1999, 'ph', PH), '₱1,284.66'); // 19.99 × 64.265 = 1284.657
    assert.equal(formatMoney(-500, 'ph', PH), '-₱321.33');
    assert.equal(formatWas(1999, 'food', 'ph', PH), '₱1,541.59'); // the shown ₱1,284.66 × 1.2
    assert.equal(localDollars('Free delivery from $49.99', 'ph', PH), 'Free delivery from ₱3,212.61');
    assert.equal(localDollars('up to $9', 'ph', PH), 'up to ₱578.39');
  });

  it('writes each currency with its own decimals, and letters apart from the figure', () => {
    assert.equal(formatMoney(1999, 'jp', money('JPY', '¥', 162.71, 0)), '¥3,253');
    assert.equal(formatMoney(1999, 'kw', money('KWD', 'KWD', 0.31142, 3)), 'KWD\u00a06.225');
    assert.equal(formatMoney(1999, 'ke', money('KES', 'KES', 129.89, 0)), 'KES\u00a02,597');
    assert.equal(formatMoney(1999, 'de', money('EUR', '€', 0.93814)), '€18.75');
    assert.equal(formatWas(1999, 'food', 'jp', money('JPY', '¥', 162.71, 0)), '¥3,904'); // ¥3,253 × 1.2 = 3903.6
  });

  it('rounds "under" up to a figure people say, never below the real one', () => {
    assert.equal(localDollars('under $99', 'ph', PH, true), 'under ₱6,370'); // 6,362.24
    assert.equal(localDollars('under $99', 'vn', money('VND', '₫', 25993, 0), true), 'under ₫2,580,000'); // 2,573,307
    assert.equal(localDollars('Under $5', 'kw', money('KWD', 'KWD', 0.31142, 3), true), 'Under KWD\u00a02'); // 1.557
  });
});
