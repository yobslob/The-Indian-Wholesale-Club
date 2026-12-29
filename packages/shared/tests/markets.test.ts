import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { chargedFor, formatCharged, formatMoney, formatUsd, formatWas, localDollars, chosenCookie, chosenMarket, MARKET_SCRIPT, marketFromTimeZone, NO_RATES, paidAbroad, wasCents, type Market, type MarketRates } from '../src/domain';

const RATES: MarketRates = { ca: 1.413, au: 1.457, nz: 1.806, sg: 1.2991 };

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
    for (const cents of [0, 1, 1999, 4999, 123456]) assert.equal(formatMoney(cents, 'us', RATES), formatUsd(cents));
    assert.equal(formatMoney(1999, 'ca', RATES), 'CA$28.25'); // 19.99 × 1.413 = 28.2459
    assert.equal(formatMoney(1999, 'au', RATES), 'A$29.13'); // × 1.457 = 29.1254
    assert.equal(formatMoney(1999, 'nz', RATES), 'NZ$36.10'); // × 1.806 = 36.1019
    assert.equal(formatMoney(1999, 'sg', RATES), 'S$25.97'); // D-243: × 1.2991 = 25.9690
    assert.equal(formatMoney(123456, 'ca', RATES), 'CA$1,744.43');
    assert.equal(formatMoney(-500, 'au', RATES), '-A$7.29');
  });

  it('strikes the same figure in every currency: the shown price × the type\'s factor (D-198)', () => {
    for (const type of ['food', 'clothing', 'home'] as const) {
      assert.equal(formatWas(1999, type, 'us', RATES), formatUsd(wasCents(1999, type)));
    }
    // CA$28.25 shown → × 1.2 food, × 1.4 clothing, × 1.5 home & gifts, from the shown cents
    assert.equal(formatWas(1999, 'food', 'ca', RATES), 'CA$33.90');
    assert.equal(formatWas(1999, 'clothing', 'ca', RATES), 'CA$39.55');
    assert.equal(formatWas(1999, 'home', 'ca', RATES), 'CA$42.38');
    assert.equal(formatWas(1999, 'food', 'sg', RATES), 'S$31.16'); // from the shown S$25.97
    assert.equal(formatWas(1999, 'clothing', 'au', NO_RATES), `US${formatUsd(wasCents(1999, 'clothing'))}`);
  });

  it('falls back to US dollars, written US$, when a rate is not set or not usable (D-243)', () => {
    assert.equal(formatMoney(1999, 'ca', NO_RATES), 'US$19.99');
    assert.equal(formatMoney(1999, 'sg', NO_RATES), 'US$19.99');
    assert.equal(formatMoney(1999, 'nz', { ...RATES, nz: 0 }), 'US$19.99');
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
    assert.equal(localDollars(offer, 'us', RATES), offer);
    assert.equal(localDollars(offer, 'sg', RATES), '10% off your first order, up to S$11.69');
    assert.equal(localDollars(offer, 'de', RATES), '10% off your first order, up to US$9');
    assert.equal(localDollars(offer, 'sg', NO_RATES), '10% off your first order, up to US$9');
    assert.equal(localDollars('$20 to $30', 'ca', RATES), 'CA$28.26 to CA$42.39');
    assert.equal(localDollars('Free from $1,049.99', 'sg', RATES), 'Free from S$1,364.04');
    // never twice, and a cap reads as the price of the same amount does
    assert.equal(localDollars('US$5 and S$6', 'sg', RATES), 'US$5 and S$6');
    assert.equal(localDollars('from $49.99', 'sg', RATES), `from ${formatMoney(4999, 'sg', RATES)}`);
  });

  it('says "under" at the next whole dollar, so it stays true', () => {
    assert.equal(localDollars('Host your Christmas under $99.', 'sg', RATES, true), 'Host your Christmas under S$129.'); // 128.61
    assert.equal(localDollars('Under $5', 'ca', RATES, true), 'Under CA$8'); // 7.07
    assert.equal(localDollars('Under $5', 'us', RATES, true), 'Under $5');
  });

  it('writes what the card is charged as US dollars everywhere', () => {
    assert.equal(formatCharged(7566, 'us'), '$75.66');
    assert.equal(formatCharged(7566, 'sg'), 'US$75.66');
    assert.equal(chargedFor({ country: 'SG' })(7566), 'US$75.66');
    assert.equal(chargedFor({ country: 'US' })(7566), '$75.66');
    assert.equal(chargedFor({})(7566), '$75.66');
    assert.deepEqual([{ country: 'SG' }, { country: 'DE' }, { country: 'US' }, {}].map(paidAbroad), [true, false, false, false]);
  });
});

describe('every country (D-208)', () => {
  it('writes US$ where a country has no dollars of its own, and its own where it has', () => {
    assert.equal(formatMoney(1999, 'de', RATES), 'US$19.99');
    assert.equal(formatMoney(1999, 'gb', RATES), 'US$19.99');
    assert.equal(formatMoney(1999, 'ca', RATES), 'CA$28.25');
    assert.equal(formatMoney(1999, 'us', RATES), '$19.99');
    assert.equal(formatWas(1999, 'food', 'de', RATES), `US${formatUsd(wasCents(1999, 'food'))}`);
  });
});
