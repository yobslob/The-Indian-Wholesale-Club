import { log } from './log';

import type { Env } from './env';
import type { BrowserContext } from 'playwright';

/**
 * Where a run's shops deliver when it is a state's own store, not the hub (D-240): `run --targets` and `try` take
 * `--place ahmedabad --pin <pincode>`, and `--lat --lon` when the store has no spot saved in Admin → States. Blinkit answers for
 * the spot in its cookies and Amazon dates its deliveries by pincode, so no street address is typed anywhere (and none
 * belongs in this public repository). Myntra's search needs neither.
 */
export interface Place {
  /** The store's name in Admin → States: "ahmedabad". */
  name: string;
  lat: string | null;
  lon: string | null;
  pin: string;
}

const value = (args: string[], name: string): string | null =>
  args.includes(name) ? (args[args.indexOf(name) + 1] ?? null) : null;

/** The place a command names, or null (the hub). */
export function placeOf(args: string[]): Place | null {
  const [name, lat, lon, pin] = ['--place', '--lat', '--lon', '--pin'].map((f) => value(args, f));
  if (!name && !lat && !lon && !pin) return null;
  if (!name || !/^[a-z0-9-]{2,30}$/.test(name)) throw new Error("--place is the store's city, such as ahmedabad");
  if (!pin || !/^[1-9]\d{5}$/.test(pin)) throw new Error('--place needs --pin, the six-digit pincode');
  return { name, lat: lat ?? null, lon: lon ?? null, pin };
}

/** Its own browser profile, begun empty: the hub's keeps its addresses, and no shop account signed in there is copied. */
export const placeProfile = (env: Env, place: Pick<Place, 'name'>, type: string | null): string =>
  `${env.IWC_SOURCING_PROFILE}-${place.name}-${type ?? 'all'}`;

/** Sets the place on Blinkit and Amazon; fails when Amazon does not show the pincode, rather than run at another one. */
export async function standFor(context: BrowserContext, place: Place): Promise<void> {
  const inIndia = Number(place.lat) > 6 && Number(place.lat) < 38 && Number(place.lon) > 68 && Number(place.lon) < 98;
  if (!place.lat || !place.lon || !inIndia)
    throw new Error(`no spot for ${place.name}: add --lat and --lon, or save them in Admin → States`);
  const cookie = (name: string, v: string) => ({ name, value: v, domain: 'blinkit.com', path: '/' });
  await context.clearCookies({ name: 'gr_1_locality' });
  await context.addCookies([cookie('gr_1_lat', place.lat), cookie('gr_1_lon', place.lon)]);
  const page = await context.newPage();
  let why = 'it shows another place';
  try {
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      // Amazon reloads itself once it has a new pincode, which can cancel this opening: that is one try, not the end
      const opened = await page
        .goto('https://www.amazon.in/', { waitUntil: 'domcontentloaded', timeout: 60_000 })
        .then(() => true)
        .catch((error: unknown) => {
          why = String(error instanceof Error ? error.message : error).split('\n')[0]!.slice(0, 160);
          return false;
        });
      if (!opened) {
        await page.waitForTimeout(3000);
        continue;
      }
      const shown = await page.locator('#glow-ingress-line2').first().textContent({ timeout: 20_000 }).catch(() => '');
      if (shown?.includes(place.pin)) {
        log(`place: ${place.name}: Blinkit and Amazon deliver there`);
        return;
      }
      if (attempt === 4) break;
      try {
        // the link does nothing until the page's own script is ready
        await page.waitForLoadState('load', { timeout: 30_000 }).catch(() => undefined);
        await page.locator('#nav-global-location-popover-link').click({ timeout: 10_000 });
        await page.locator('#GLUXZipUpdateInput').fill(place.pin, { timeout: 15_000 });
        const saved = page.waitForResponse((r) => r.url().includes('address-change'), { timeout: 15_000 }).catch(() => null);
        await page.locator('#GLUXZipUpdate input').first().click({ timeout: 10_000 });
        await saved;
      } catch (error) {
        why = String(error instanceof Error ? error.message : error).split('\n')[0]!.slice(0, 160);
      }
    }
    throw new Error(`Amazon did not take the pincode (${why}): run it again`);
  } finally {
    await page.close();
  }
}
