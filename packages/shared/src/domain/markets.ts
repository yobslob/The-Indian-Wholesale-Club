import { formatUsd } from './checkout';
import { wasCents } from './pricing';

import type { ProductType } from './product-types';

/**
 * Where a visitor shops from (D-197, D-198, D-243): Canada, Australia, New Zealand and Singapore see every price
 * in their own dollars, at the rate set in Settings; the US sees "$" as always. Since D-244 the caps and offers do too:
 * the free-delivery line, "under $99", coupons and savings. Prices are still worked out in US dollars by the founder's
 * rules (non-negotiable 5): this only shows them in another currency, so they are estimates. The card is charged in US
 * dollars, written US$ abroad (formatCharged): checkout's Pay, orders, emails and invoices. No permission is asked: the country comes from the device's time zone, a
 * `?market=` link or the footer's switch (MARKET_SCRIPT below, run before the first paint).
 */
/**
 * D-208: the visitor's country, any country IWC sells in (a lower-case ISO 3166 code; the open list is the database's,
 * store_countries). The US is 'us'. Canada, Australia, New Zealand and Singapore also have their own dollars
 * (D-197, D-243); every other country sees US dollars written US$. Its prices carry its own freight (store_country_prices).
 */
export type Market = string;
/** The countries with their own currency on the store (D-197), in the order the footer listed them. */
export const MARKETS = ['us', 'ca', 'au', 'nz', 'sg'] as const;
export type AbroadMarket = 'ca' | 'au' | 'nz' | 'sg';

/** US dollars to each currency, from Settings; null when not set (that market's prices then show in US dollars). */
export type MarketRates = Record<AbroadMarket, number | null>;
export const NO_RATES: MarketRates = { ca: null, au: null, nz: null, sg: null };

/** The founder's prefixes (2026-11-10): the US is just "$". Singapore's S$ is the usual one (D-243). */
export const MARKET_PREFIX: Record<(typeof MARKETS)[number], string> = { us: '$', ca: 'CA$', au: 'A$', nz: 'NZ$', sg: 'S$' };
export const MARKET_NAME: Record<(typeof MARKETS)[number], string> = {
  us: 'United States',
  ca: 'Canada',
  au: 'Australia',
  nz: 'New Zealand',
  sg: 'Singapore',
};

/** The cookie a choice is kept in (a `?market=` link or the footer's switch); a time-zone guess is never stored. */
export const MARKET_COOKIE = 'iwc_market';

/** A country code as the store keeps it (the database says which are open). */
export const isMarket = (value: unknown): value is Market => typeof value === 'string' && /^[a-z]{2}$/.test(value);

export const hasOwnCurrency = (market: Market): market is AbroadMarket => market !== 'us' && (MARKETS as readonly string[]).includes(market);

/** "$" in the US, CA$ / A$ / NZ$ / S$ where they have their own dollars, else US$ (D-208: "$" never reads as a local dollar). */
export function marketPrefix(market: Market): string {
  return market === 'us' ? '$' : hasOwnCurrency(market) ? MARKET_PREFIX[market] : 'US$';
}

/** The rate a market's prices use; null for the US, or when the rate is not set. */
export function marketRate(market: Market, rates: MarketRates): number | null {
  if (!hasOwnCurrency(market)) return null;
  const rate = rates[market];
  return typeof rate === 'number' && Number.isFinite(rate) && rate > 0 ? rate : null;
}

/** US cents × the rate, to the cent (half a cent away from zero, so a minus amount mirrors its plus one). */
const convert = (usdCents: number, rate: number): number => Math.sign(usdCents) * Math.round(Math.abs(usdCents) * rate);

const withPrefix = (cents: number, prefix: string): string => formatUsd(cents).replace('$', () => prefix);
/** US dollars as each country sees them: "$" in the US, "US$" abroad, also where a rate is not set (D-243: a bare "$" reads as S$ there). */
export const formatCharged = (cents: number, market: Market): string => withPrefix(cents, market === 'us' ? '$' : 'US$');

/** formatCharged for an order, by the country it ships to (its address keeps "US", "SG"; none = the US). */
export function chargedFor(address: Record<string, unknown> | null | undefined): (cents: number) => string {
  const country = typeof address?.country === 'string' && address.country ? address.country.toLowerCase() : 'us';
  return (cents) => formatCharged(cents, country);
}

/** D-244: said small where US dollars first show to a shopper who has seen their own. */
export const USD_NOTE = 'Local prices are estimates. Payments are processed in US dollars (USD).';
export const PAID_IN_USD_NOTE = 'Paid in US dollars (USD).';
/** True for an order shipped where the store shows local dollars: its page and emails say it was paid in US dollars. */
export const paidAbroad = (address: Record<string, unknown> | null | undefined): boolean =>
  typeof address?.country === 'string' && hasOwnCurrency(address.country.toLowerCase());

/** "$12.50" in the US (exactly formatUsd), "CA$17.66" in Canada: the US price × the rate, to the cent. */
export function formatMoney(usdCents: number, market: Market, rates: MarketRates): string {
  const rate = marketRate(market, rates);
  return rate === null ? formatCharged(usdCents, market) : withPrefix(convert(usdCents, rate), marketPrefix(market));
}

/**
 * The struck-through price beside a shown price (D-190, D-198): the same rule in every currency, applied to the price
 * as the visitor sees it (the shown price × the type's factor, wasCents), so a card, its product page and its buy bar
 * strike the same figure, and the US shows exactly what it always did.
 */
export function formatWas(usdCents: number, type: ProductType | null | undefined, market: Market, rates: MarketRates): string {
  const rate = marketRate(market, rates);
  return rate === null ? formatCharged(wasCents(usdCents, type), market) : withPrefix(wasCents(convert(usdCents, rate), type), marketPrefix(market));
}

/**
 * D-244: the "$" figures inside a sentence ("up to $9", "Free delivery from $49.99") as the visitor sees money. `up`: to
 * the next whole dollar, for "under $99", so what is said stays true.
 */
export function localDollars(text: string, market: Market, rates: MarketRates, up = false): string {
  if (market === 'us') return text;
  const rate = marketRate(market, rates);
  const prefix = rate === null ? 'US$' : marketPrefix(market);
  return text.replace(/(^|[^A-Za-z])\$(\d[\d,]*(?:\.\d{2})?)/g, (_, before: string, figure: string) => {
    if (rate === null) return `${before}${prefix}${figure}`;
    const cents = Math.round(Number(figure.replaceAll(',', '')) * 100);
    const shown = up ? Math.ceil(convert(cents, rate) / 100) * 100 : convert(cents, rate);
    const said = withPrefix(shown, prefix);
    return before + (up ? said.replace(/\.00$/, '') : said);
  });
}

/** Countries English puts "the" before in a sentence. */
const WITH_THE = new Set('ae bq bs cc cf ck do fk fo gb gm im io km ky mh mp mv nl ph ps sb sc tc us va vg vi'.split(' '));

/** The two the browser's list names like labels ("Congo - Kinshasa"). */
const OWN_WORDS: Record<string, string> = { cd: 'the Democratic Republic of the Congo', cg: 'the Republic of the Congo' };

/**
 * A country as a sentence says it (D-224): "the United States", "Canada", "the Netherlands". `name`: the store's own name
 * for it, used where the device has no list of countries (the app).
 */
export function countryWords(code: Market, name?: string): string {
  if (code in OWN_WORDS) return OWN_WORDS[code]!;
  let said = name ?? '';
  try {
    said = new Intl.DisplayNames(['en'], { type: 'region' }).of(code.toUpperCase()) ?? said;
  } catch {
    // no list here, or not a country's code
  }
  // "Hong Kong SAR China", "Myanmar (Burma)", "St. Lucia"
  said = (said || code.toUpperCase()).replace(/ SAR China$/, '').replace(/ \(.*\)$/, '').replace(/^The /, '');
  return WITH_THE.has(code) ? `the ${said}` : said;
}

/** Canada's IANA time zones (the `Canada/*` aliases are matched by their prefix). */
export const CANADA_ZONES: readonly string[] = [
  'America/St_Johns',
  'America/Halifax',
  'America/Glace_Bay',
  'America/Moncton',
  'America/Goose_Bay',
  'America/Blanc-Sablon',
  'America/Toronto',
  'America/Montreal',
  'America/Nipigon',
  'America/Thunder_Bay',
  'America/Iqaluit',
  'America/Pangnirtung',
  'America/Atikokan',
  'America/Coral_Harbour',
  'America/Winnipeg',
  'America/Rainy_River',
  'America/Resolute',
  'America/Rankin_Inlet',
  'America/Regina',
  'America/Swift_Current',
  'America/Edmonton',
  'America/Cambridge_Bay',
  'America/Yellowknife',
  'America/Inuvik',
  'America/Creston',
  'America/Dawson_Creek',
  'America/Fort_Nelson',
  'America/Whitehorse',
  'America/Dawson',
  'America/Vancouver',
];

const AU_ZONE = /^Australia\//;
const NZ_ZONE = /^(Pacific\/(Auckland|Chatham)|NZ(-CHAT)?)$/;
const CA_ZONE = /^Canada\//;
const SG_ZONE = /^(Asia\/)?Singapore$/;

/** The market a device's time zone points to; anything else is the US. */
export function marketFromTimeZone(zone: string | null | undefined): Market {
  const z = zone ?? '';
  if (AU_ZONE.test(z)) return 'au';
  if (NZ_ZONE.test(z)) return 'nz';
  if (SG_ZONE.test(z)) return 'sg';
  if (CA_ZONE.test(z) || CANADA_ZONES.includes(z)) return 'ca';
  return 'us';
}

/**
 * Inline in <head> (app/layout.tsx), before the first paint: sets <html data-market> and the flag (`--flag`, D-208). A `?market=` link wins and is
 * kept in the cookie, then the cookie, then the time zone. The same rules as marketFromTimeZone (markets.test.ts runs
 * this very script against it). No request, no permission prompt.
 */
export const MARKET_SCRIPT = `(function(){try{var d=document.documentElement,k=${JSON.stringify(MARKET_COOKIE)},m=null,q=/[?&]market=([a-z]{2})(?:&|$)/.exec(location.search);if(q){m=q[1];document.cookie=k+'='+m+';path=/;max-age=31536000;samesite=lax'}else{var c=new RegExp('(?:^|; )'+k+'=([a-z]{2})(?:;|$)').exec(document.cookie);if(c)m=c[1]}if(!m){try{var s=sessionStorage.getItem('iwc_market_ip');if(s&&/^[a-z]{2}$/.test(s))m=s}catch(e){}}if(!m){var z='';try{z=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){}m=${AU_ZONE}.test(z)?'au':${NZ_ZONE}.test(z)?'nz':${SG_ZONE}.test(z)?'sg':(${CA_ZONE}.test(z)||${JSON.stringify(CANADA_ZONES)}.indexOf(z)>=0)?'ca':'us'}d.setAttribute('data-market',m);d.style&&d.style.setProperty('--flag','url(/flags/'+m+'.svg)')}catch(e){}})();`;
