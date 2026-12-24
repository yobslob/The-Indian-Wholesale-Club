/**
 * The in-memory sliding-window limiter: the fallback when the shared limiter (lib/rate-limit.ts, the database) can't
 * be reached. Pure, so it has unit tests (tests/rate-limit.test.ts).
 */
export interface Rule {
  limit: number;
  windowMs: number;
}

export const RULES = {
  checkout: { limit: 20, windowMs: 60_000 },
  orderLookup: { limit: 10, windowMs: 60_000 },
  /** Emailed sign-in codes (/api/auth/code, D-234): for one caller, and for one address whoever asks, so nobody's inbox
   * can be flooded from here. A person who mistypes or loses an email needs a few. */
  authCode: { limit: 15, windowMs: 600_000 },
  authCodeAddress: { limit: 5, windowMs: 600_000 },
  webhook: { limit: 120, windowMs: 60_000 },
  /** See all's filters and Show more (/api/browse, D-136): a person clicks a few a minute; this server only. */
  browse: { limit: 120, windowMs: 60_000 },
  /** Where a visitor is and the countries list (/api/country, D-208): two per new tab, whatever they came for. Its own
   * count, so many visitors behind one connection never use up each other's filters; this server only. */
  country: { limit: 240, windowMs: 60_000 },
  /** The bag's Send home card (/api/send-home, D-205): one read per tab every five minutes; its own count, so
   * browsing never hides the card; this server only. */
  sendHome: { limit: 60, windowMs: 60_000 },
  /** A card's + reading its options (/api/card-options, D-145): one per piece pressed; this server only. */
  cardOptions: { limit: 240, windowMs: 60_000 },
  /** The search boxes' suggestions list (/api/search/hints, D-160): one per visitor, then the CDN's; this server only. */
  searchHints: { limit: 60, windowMs: 60_000 },
  /** A search (the search pages, D-160): a person searches a few times a minute; this server only. */
  search: { limit: 60, windowMs: 60_000 },
  /** The bag's charges (/api/bag-charges, D-111): one per bag change a moment after the last tap, the rest from the
   * CDN; a script varying the bag to skip the CDN would otherwise reach the free database on every call; this server only. */
  bagCharges: { limit: 240, windowMs: 60_000 },
  /** The health check (/api/health): an uptime service asks every few minutes; one database read each; this server only. */
  health: { limit: 30, windowMs: 60_000 },
  /** Checkout's ZIP to city and state (/api/zip, D-233): one per ZIP typed; this server only. */
  zip: { limit: 60, windowMs: 60_000 },
  /** "Tell me when Punjab opens" and its way out (/api/state-signup, D-240): a person asks for a state or two. */
  stateSignUp: { limit: 10, windowMs: 600_000 },
  /** What happened on the bag, checkout and sign-in pages (/api/measure, D-223): a person makes a few a minute; this server only. */
  measure: { limit: 120, windowMs: 60_000 },
} satisfies Record<string, Rule>;

const hits = new Map<string, number[]>();
const MAX_KEYS = 20_000;

export function rateLimit(
  key: string,
  rule: Rule,
  now = Date.now(),
): { ok: boolean; retryAfterSeconds: number } {
  const recent = (hits.get(key) ?? []).filter((t) => t > now - rule.windowMs);
  if (recent.length >= rule.limit) {
    hits.set(key, recent);
    const oldest = recent[0] ?? now;
    return {
      ok: false,
      retryAfterSeconds: Math.max(1, Math.ceil((oldest + rule.windowMs - now) / 1000)),
    };
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > MAX_KEYS) hits.clear();
  return { ok: true, retryAfterSeconds: 0 };
}

