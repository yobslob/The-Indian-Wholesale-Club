/**
 * D-250: where a visitor is, from the connection's country (the IP) and the device's clock, asked of nobody. The IP is right
 * for most people; a VPN, an office network or a phone roaming on its home network's address puts it in another country,
 * which showed the United States to a shopper in Singapore. So the IP counts only where its country keeps the device's time; else
 * the clock says it. Neighbours on one clock (Malaysia and Singapore, the Netherlands and Germany) stay the IP's to tell apart.
 */

/** The zones browsers give to hide where they are, or a machine without one: no evidence of anywhere. */
const NOWHERE = /^(Etc\/|UTC$|GMT$|UCT$|Universal$|Zulu$|Atlantic\/Reykjavik$|Iceland$)/;

/** A zone by the one name this machine uses for it; null when it is not a zone. */
function canonical(zone: string): string | null {
  try {
    return new Intl.DateTimeFormat('en', { timeZone: zone }).resolvedOptions().timeZone;
  } catch {
    return null;
  }
}

/** Every country's code there is, for a clock in a country IWC does not sell in. */
let every: readonly string[] | null = null;
function allCountries(): readonly string[] {
  if (!every) {
    const letters = [...'abcdefghijklmnopqrstuvwxyz'];
    const names = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });
    every = letters.flatMap((a) => letters.map((b) => a + b)).filter((c) => names.of(c.toUpperCase()) && zonesOf(c).length > 0);
  }
  return every;
}

const zones = new Map<string, readonly string[]>();
/** A country's time zones, from the runtime's own list. */
function zonesOf(code: string): readonly string[] {
  let list = zones.get(code);
  if (!list) {
    try {
      const locale = new Intl.Locale(`und-${code.toUpperCase()}`) as Intl.Locale & { getTimeZones?: () => string[]; timeZones?: string[] };
      const found = locale.getTimeZones?.() ?? locale.timeZones ?? [];
      list = [...new Set(found.map((z) => canonical(z) ?? z))];
    } catch {
      list = [];
    }
    zones.set(code, list);
  }
  return list;
}

/** What a clock in a zone reads at an instant: equal readings, equal time. */
const reads = (zone: string, at: Date): string =>
  new Intl.DateTimeFormat('en-GB', { timeZone: zone, dateStyle: 'short', timeStyle: 'short' }).format(at);

/**
 * The open country a visitor is in, or null. `ip`: the connection's country; `zone`: the device's; `open`: the countries IWC
 * sells in (lower-case codes).
 */
export function visitorCountry(ip: string, zone: string, open: readonly string[], at = new Date()): string | null {
  const byIp = open.includes(ip) ? ip : null;
  const clock = zone && zone.length <= 64 && !NOWHERE.test(zone) ? canonical(zone) : null;
  if (!clock) return byIp;
  const now = reads(clock, at);
  // the IP's country, sold to or not, keeps this time (or its zones are unknown): believe it
  if (/^[a-z]{2}$/.test(ip)) {
    const its = zonesOf(ip);
    if (its.length === 0 || its.some((z) => reads(z, at) === now)) return byIp;
  }
  return open.find((code) => zonesOf(code).includes(clock)) ?? byIp;
}

/**
 * D-256: the country a visitor is in, sold to or not, for the name over Home's question: India reads "India". Null when
 * neither the connection nor the clock says. Prices and checkout go by visitorCountry, never by this.
 */
export function visitorHere(ip: string, zone: string, open: readonly string[], at = new Date()): string | null {
  const known = allCountries();
  const real = known.includes(ip) ? ip : '';
  // a zone several countries share is an open one's first, as visitorCountry reads it
  return visitorCountry(real, zone, open, at) ?? visitorCountry(real, zone, known, at);
}
