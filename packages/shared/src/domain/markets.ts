import { formatUsd } from './checkout';
import { wasCents } from './pricing';

import type { ProductType } from './product-types';

/**
 * Where a visitor shops from (D-197, D-198, D-243, D-244, D-255): every price, cap and offer shows in the country's own
 * currency, at a rate the daily check keeps (fx_rates); the US sees "$" as always, and a country without a rate US$. Prices
 * are still worked out in US dollars by the founder's rules (non-negotiable 5): this only shows them in another currency, so
 * they are estimates. The card is charged in US dollars, written US$ abroad (formatCharged): checkout's Pay, orders, emails
 * and invoices. No permission is asked: the country comes from the device's time zone, a `?market=` link or Profile's pick
 * (MARKET_SCRIPT below, run before the first paint).
 */
/**
 * D-208: the visitor's country, any country IWC sells in (a lower-case ISO 3166 code; the open list is the database's,
 * store_countries). The US is 'us'. Its prices carry its own freight (store_country_prices).
 */
export type Market = string;
/** The countries named before the list of all of them arrives. */
export const NAMED_COUNTRIES = [
  { code: 'us', name: 'United States' },
  { code: 'ca', name: 'Canada' },
  { code: 'au', name: 'Australia' },
  { code: 'nz', name: 'New Zealand' },
  { code: 'sg', name: 'Singapore' },
] as const;

/**
 * D-255: how a country's shoppers see money (store_country_money): the currency, what stands before a figure (₱, €, KES),
 * the decimals it is written with and how many of it a US dollar is. null = US dollars.
 */
export interface LocalMoney {
  currency: string;
  prefix: string;
  digits: number;
  rate: number;
}

/** The cookie a pick on Profile is kept in (chosenCookie); a link, a guess and a fallback never are (D-250). */
export const MARKET_COOKIE = 'iwc_market';

/** A country code as the store keeps it (the database says which are open). */
export const isMarket = (value: unknown): value is Market => typeof value === 'string' && /^[a-z]{2}$/.test(value);

/** US cents in the currency's smallest shown unit (half a unit away from zero, so a minus amount mirrors its plus one). */
const convert = (usdCents: number, m: LocalMoney): number =>
  Math.sign(usdCents) * Math.round((Math.abs(usdCents) * m.rate * 10 ** m.digits) / 100);

/** "₱1,284.66", "KES 2,597": letters stand apart from the figure, a sign does not. */
function written(units: number, m: LocalMoney): string {
  const figure = (Math.abs(units) / 10 ** m.digits).toLocaleString('en-US', { minimumFractionDigits: m.digits, maximumFractionDigits: m.digits });
  return `${units < 0 ? '-' : ''}${m.prefix}${/[A-Za-z]$/.test(m.prefix) ? '\u00a0' : ''}${figure}`;
}

const withPrefix = (cents: number, prefix: string): string => formatUsd(cents).replace('$', () => prefix);
/** US dollars as each country sees them: "$" in the US, "US$" abroad, where they are charged and where there is no rate (D-243: a bare "$" reads as S$ in Singapore). */
export const formatCharged = (cents: number, market: Market): string => withPrefix(cents, market === 'us' ? '$' : 'US$');

/** formatCharged for an order, by the country it ships to (its address keeps "US", "SG"; none = the US). */
export function chargedFor(address: Record<string, unknown> | null | undefined): (cents: number) => string {
  const country = typeof address?.country === 'string' && address.country ? address.country.toLowerCase() : 'us';
  return (cents) => formatCharged(cents, country);
}

/** D-244: said small where US dollars first show to a shopper who has seen their own. */
export const USD_NOTE = 'Local prices are estimates. Payments are processed in US dollars (USD).';
export const PAID_IN_USD_NOTE = 'Paid in US dollars (USD).';
/** True for an order shipped abroad: its page and emails say it was paid in US dollars. */
export const paidAbroad = (address: Record<string, unknown> | null | undefined): boolean =>
  typeof address?.country === 'string' && address.country !== '' && address.country.toLowerCase() !== 'us';

/** "$12.50" in the US (exactly formatUsd), "₱803.31" in the Philippines: the US price × the rate; US$ without a rate. */
export function formatMoney(usdCents: number, market: Market, money: LocalMoney | null): string {
  return market === 'us' || !money ? formatCharged(usdCents, market) : written(convert(usdCents, money), money);
}

/**
 * The struck-through price beside a shown price (D-190, D-198): the same rule in every currency, applied to the price
 * as the visitor sees it (the shown price × the type's factor, wasCents), so a card, its product page and its buy bar
 * strike the same figure, and the US shows exactly what it always did.
 */
export function formatWas(usdCents: number, type: ProductType | null | undefined, market: Market, money: LocalMoney | null): string {
  return market === 'us' || !money ? formatCharged(wasCents(usdCents, type), market) : written(wasCents(convert(usdCents, money), type), money);
}

/** Up to a round figure: the next whole unit, from 1,000 up to three figures (₱6,362.24 → ₱6,370). */
function roundUp(value: number): number {
  const step = value >= 1000 ? 10 ** (Math.floor(Math.log10(value)) - 2) : 1;
  return Math.ceil(value / step) * step;
}

/**
 * D-244: the "$" figures inside a sentence ("up to $9", "Free delivery from $49.99") as the visitor sees money. `up`: to
 * a round figure above, for "under $99", so what is said stays true.
 */
export function localDollars(text: string, market: Market, money: LocalMoney | null, up = false): string {
  if (market === 'us') return text;
  return text.replace(/(^|[^A-Za-z])\$(\d[\d,]*(?:\.\d{2})?)/g, (_, before: string, figure: string) => {
    if (!money) return `${before}US$${figure}`;
    const cents = Math.round(Number(figure.replaceAll(',', '')) * 100);
    if (!up) return before + written(convert(cents, money), money);
    const whole = { ...money, digits: 0 };
    return before + written(roundUp((cents * money.rate) / 100), whole);
  });
}

/** Countries English puts "the" before in a sentence. */
export const COUNTRY_WITH_THE = new Set('ae bq bs cc cf ck do fk fo gb gm im io km ky mh mp mv nl ph ps sb sc tc us va vg vi'.split(' '));

/** The two the browser's list names like labels ("Congo - Kinshasa"). */
export const COUNTRY_OWN_WORDS: Record<string, string> = { cd: 'the Democratic Republic of the Congo', cg: 'the Republic of the Congo' };

/**
 * A country as a sentence says it (D-224): "the United States", "Canada", "the Netherlands". `name`: the store's own name
 * for it, used where the device has no list of countries (the app).
 */
export function countryWords(code: Market, name?: string): string {
  if (code in COUNTRY_OWN_WORDS) return COUNTRY_OWN_WORDS[code]!;
  let said = name ?? '';
  try {
    said = new Intl.DisplayNames(['en'], { type: 'region' }).of(code.toUpperCase()) ?? said;
  } catch {
    // no list here, or not a country's code
  }
  // "Hong Kong SAR China", "Myanmar (Burma)", "St. Lucia"
  said = (said || code.toUpperCase()).replace(/ SAR China$/, '').replace(/ \(.*\)$/, '').replace(/^The /, '');
  return COUNTRY_WITH_THE.has(code) ? `the ${said}` : said;
}

/** The countries people call by their letters, or by a shorter name than the browser's list gives. */
export const COUNTRY_SHORT: Record<string, string> = { us: 'USA', gb: 'UK', ae: 'UAE', cd: 'DR Congo', cg: 'Congo' };

/** A country as a label standing alone (D-251): "USA", "Singapore", "Netherlands". */
export const countryLabel = (code: Market): string => COUNTRY_SHORT[code] ?? countryWords(code).replace(/^the /, '');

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

/** The US's own zones, said to be sure of the US; a clock in none of the zones above says nothing yet (D-250). */
const US_ZONE = /^(US\/|America\/(New_York|Detroit|Chicago|Menominee|Denver|Boise|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Metlakatla|Yakutat|Nome|Adak|Indiana\/|Kentucky\/|North_Dakota\/|Indianapolis|Louisville)|Pacific\/Honolulu)/;

/** Kept for the tab only (D-250): the country a `?market=` link asked for, and the one /api/country answered ('' = none). */
export const MARKET_LINK_KEY = 'iwc_market_link';
export const MARKET_IP_KEY = 'iwc_market_ip';
/** D-256: the country they are in when IWC does not sell there ('' = not known): named over Home's question, never priced. */
export const MARKET_HERE_KEY = 'iwc_market_here';

/** What a pick on Profile is kept as: "sg.1". The ".1" says a person picked it (D-250). */
export const chosenCookie = (market: Market): string => `${MARKET_COOKIE}=${market}.1;path=/;max-age=31536000;samesite=lax`;

/**
 * The country a person picked, from document.cookie; null when nobody did. D-250: until 2026-12-29 a fallback and any
 * `?market=us` link also wrote "us" here for a year, so a shopper in Singapore stayed in the US. That bare "us" is not a pick.
 */
export function chosenMarket(cookie: string): Market | null {
  const m = new RegExp(`(?:^|; )${MARKET_COOKIE}=([a-z]{2})(\\.1)?(?:;|$)`).exec(cookie);
  return m && (m[2] || m[1] !== 'us') ? m[1]! : null;
}

/**
 * Inline in <head> (app/layout.tsx), before the first paint: sets <html data-market> and the flag (`--flag`, D-208). A
 * `?market=` link wins and holds for the tab (D-250), then the pick on Profile, then the tab's settled country, then the
 * clock's zone. `data-market-sure` says it is known and not a stand-in, so a page may name it. The same rules as
 * marketFromTimeZone and chosenMarket (markets.test.ts runs this very script against them). No request, no permission prompt.
 */
export const MARKET_SCRIPT = `(function(){try{
var d=document.documentElement,C=/^[a-z]{2}$/,m=null,z='';
function kept(k){try{var v=sessionStorage.getItem(k);return v&&C.test(v)?v:null}catch(e){return null}}
var q=/[?&]market=([a-z]{2})(?:&|$)/.exec(location.search);
if(q){m=q[1];try{sessionStorage.setItem('${MARKET_LINK_KEY}',m)}catch(e){}}
if(!m)m=kept('${MARKET_LINK_KEY}');
if(!m){var c=/(?:^|; )${MARKET_COOKIE}=([a-z]{2})(\\.1)?(?:;|$)/.exec(document.cookie);if(c&&(c[2]||c[1]!=='us'))m=c[1]}
if(!m)m=kept('${MARKET_IP_KEY}');
var sure=!!m;
if(!m){try{z=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){}
m=${AU_ZONE}.test(z)?'au':${NZ_ZONE}.test(z)?'nz':${SG_ZONE}.test(z)?'sg':(${CA_ZONE}.test(z)||${JSON.stringify(CANADA_ZONES)}.indexOf(z)>=0)?'ca':'us';
sure=m!=='us'||${US_ZONE}.test(z)}
d.setAttribute('data-market',m);if(sure)d.setAttribute('data-market-sure','');
var h=sure?null:kept('${MARKET_HERE_KEY}');if(h)d.setAttribute('data-market-here',h);
d.style&&d.style.setProperty('--flag','url(/flags/'+m+'.svg)')}catch(e){}})();`;
