import { displayTitle } from '@repo/shared/domain';

/**
 * The metrics' rules (D-222, D-223), apart from the browser so they can be tested: what is never sent, for whom Google's
 * tag never loads, where a visitor came from (platform.ts) and what changed in the bag. The engine itself:
 * features/shell/analytics-run.tsx.
 */

/**
 * Pages where a person signs in, pays, or types an email, phone, address or UPI ID: Google's tag can collect those by
 * itself (a setting of the Google account, outside this code), so it is switched off there. What happened on them
 * (a step, the pieces) goes through our own server instead (app/api/measure), with no detail of a person or an order.
 */
const PRIVATE_PATH = /^\/(account|auth|cart|checkout|login|orders|signup)(\/|$)/;

export const isPrivatePath = (path: string): boolean => PRIVATE_PATH.test(path);

/**
 * Time zones of the EU, EEA, UK and Switzerland (and the rest of Europe), whose laws ask for a yes before an analytics
 * cookie. The store has no consent question, so Google's tag stays off there; Vercel's count, without cookies, stays on.
 */
const CONSENT_ZONE =
  /^(Europe\/|Africa\/Ceuta$|America\/(Cayenne|Guadeloupe|Martinique)$|Arctic\/Longyearbyen$|Asia\/(Famagusta|Nicosia)$|Atlantic\/(Azores|Canary|Faroe|Madeira|Reykjavik)$|Indian\/(Mayotte|Reunion)$)/;

/** Whether Google's tag may load: not where consent comes first, nor for a browser sending Global Privacy Control. */
export const mayMeasure = (timeZone: string, privacyControl: boolean): boolean =>
  !privacyControl && !CONSENT_ZONE.test(timeZone);

/** The page before this one as Google may know it: a private page of ours (an order, Stripe's return) only as the site. */
export function safeReferrer(referrer: string, origin: string): string {
  if (!referrer.startsWith(`${origin}/`)) return referrer;
  return isPrivatePath(new URL(referrer).pathname) ? `${origin}/` : referrer;
}

/** An address as the metrics may know it: no #fragment, and on a private page no ?query, order number or piece id. */
export function cleanHref(href: string): string {
  const { origin, pathname, search } = new URL(href);
  if (!isPrivatePath(pathname)) return origin + pathname + search;
  return (
    origin +
    pathname
      .replace(/^\/orders\/(?!lookup(\/|$))[^/]+/, '/orders/number')
      .replace(/^\/account\/reviews\/[^/]+/, '/account/reviews/piece')
  );
}

/** A label or an error's words without an email address or a long number (a phone, an order, a card). */
export const scrub = (text: string, most = 100): string =>
  text
    .replace(/[^\s@]+@[^\s@]+/g, '[email]')
    .replace(/\+?\d[\d\s().-]{5,}\d/g, '[number]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, most);

// ---------------------------------------------------------------- pieces

/** A piece as Google Analytics' shopping reports read it; `item_id` is the listing's id, as in the Merchant feed. */
export interface Item {
  item_id?: string;
  item_name?: string;
  item_category?: string;
  item_category2?: string;
  item_variant?: string;
  price?: number;
  quantity?: number;
}

/** What a bag line needs to become an Item (features/cart/store.ts CartLine fits). */
export interface Piece {
  variantId: string;
  productId: string;
  productName: string;
  regionName: string | null;
  variantLabel: string;
  unitPriceCents: number;
  quantity: number;
  productType?: string;
}

const dollars = (cents: number): number => Math.round(cents) / 100;

const itemOf = (p: Piece): Item => ({
  item_id: p.productId,
  // as the store shows it: the bag and the order keep the shop's own letters
  item_name: displayTitle(p.productName),
  ...(p.productType ? { item_category: p.productType } : {}),
  item_category2: p.regionName ?? 'All India',
  item_variant: p.variantLabel,
  price: dollars(p.unitPriceCents),
  quantity: p.quantity,
});

/** The shopping events' shared fields: the pieces and what they come to. */
export const worth = (pieces: readonly Piece[]): { currency: 'USD'; value: number; items: Item[] } => ({
  currency: 'USD',
  value: dollars(pieces.reduce((sum, p) => sum + p.unitPriceCents * p.quantity, 0)),
  items: pieces.map(itemOf),
});

/** What was put in and taken out between two states of the bag; a price that moved is neither. */
export function bagChanges(before: readonly Piece[], after: readonly Piece[]): { added: Piece[]; removed: Piece[] } {
  const more = (list: readonly Piece[], other: readonly Piece[]): Piece[] =>
    list.flatMap((p) => {
      const n = p.quantity - (other.find((o) => o.variantId === p.variantId)?.quantity ?? 0);
      return n > 0 ? [{ ...p, quantity: n }] : [];
    });
  return { added: more(after, before), removed: more(before, after) };
}

// ---------------------------------------------------------------- Google's cookies, read by our server

/**
 * The visitor and visit Google's tag numbered, from its two cookies: `_ga` "GA1.1.<a>.<b>" and `_ga_<ID>`
 * "GS1.1.<visit>.…" or "GS2.1.s<visit>$…". Null without them: the tag never ran for this visitor, so nothing is sent.
 */
export function gaIds(cookies: string, id: string): { clientId: string; sessionId: string | null } | null {
  const value = (name: string): string =>
    cookies
      .split(/;\s*/)
      .find((c) => c.startsWith(`${name}=`))
      ?.slice(name.length + 1) ?? '';
  const client = /^GA\d\.\d\.(\d+\.\d+)$/.exec(value('_ga'));
  if (!client) return null;
  const visit = /^GS\d\.\d\.s?(\d+)/.exec(value(`_ga_${id.replace(/^G-/, '')}`));
  return { clientId: client[1]!, sessionId: visit?.[1] ?? null };
}
