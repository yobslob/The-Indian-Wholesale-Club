import { chromium, type BrowserContext, type Page } from 'playwright';

/**
 * Blinkit in a real Chrome window, off-screen (never headless: its Cloudflare refuses headless Chrome, D-151). The
 * page is opened once; every read after that is Blinkit's own JSON API called from inside it (the cookies, the
 * delivery location and Cloudflare's pass come with it), so nothing is rendered per recipe.
 */

export interface Where {
  lat: string;
  lon: string;
  /** Blinkit's locality id for the spot ("1849" is Gurugram); left out when unknown. */
  locality: string | null;
}

export interface Answer {
  status: number;
  json: unknown;
}

const HOME = 'https://blinkit.com/recipes';

export async function openBlinkit(profile: string, where: Where): Promise<{ context: BrowserContext; page: Page }> {
  const context = await chromium.launchPersistentContext(profile, {
    channel: process.env.IWC_BLINKIT_CHANNEL ?? 'chrome',
    headless: false,
    viewport: { width: 1280, height: 860 },
    locale: 'en-IN',
    timezoneId: 'Asia/Kolkata',
    ignoreDefaultArgs: ['--enable-automation'],
    args: ['--disable-blink-features=AutomationControlled', '--window-position=-2400,0'],
  });
  // nothing on the page is needed but its JSON: no photos, fonts or media
  await context.route(/\.(png|jpe?g|webp|avif|gif|svg|woff2?|ttf|mp4)(\?|$)/i, (r) => r.abort());
  const cookie = (name: string, value: string) => ({ name, value, domain: 'blinkit.com', path: '/' });
  await context.addCookies([
    cookie('gr_1_lat', where.lat),
    cookie('gr_1_lon', where.lon),
    ...(where.locality ? [cookie('gr_1_locality', where.locality)] : []),
  ]);
  const page = context.pages()[0] ?? (await context.newPage());
  await reload(page);
  return { context, page };
}

/** (Re)opens the recipes page and waits until Blinkit's app is up in it (Cloudflare's check passed). */
export async function reload(page: Page): Promise<void> {
  await page.goto(HOME, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await page.waitForFunction(() => 'grofers' in window || '__reduxStore__' in window, null, { timeout: 60_000 });
}

/** No answer at all: the internet is down, or the page was lost (a reload cut it off). */
export const NO_ANSWER = 599;

/**
 * One call to Blinkit's API from inside the page; a refusal or a broken answer comes back as its status. It never
 * throws while the browser is open: on 2026-12-14 a dropped connection ended a run at recipe 550.
 */
export async function call(page: Page, where: Where, path: string, body?: object): Promise<Answer> {
  if (page.isClosed()) throw new Error('the Blinkit window was closed');
  const answer = page.evaluate(
    async ({ path, body, lat, lon }) => {
      try {
        const res = await fetch(path, {
          method: 'POST',
          headers: {
            app_client: 'consumer_web',
            app_version: '1010101010',
            lat,
            lon,
            ...(body ? { 'content-type': 'application/json' } : {}),
          },
          body: body ? JSON.stringify(body) : undefined,
        });
        const text = await res.text();
        try {
          return { status: res.status, json: JSON.parse(text) as unknown };
        } catch {
          return { status: res.ok ? 598 : res.status, json: null };
        }
      } catch {
        return { status: 599, json: null };
      }
    },
    { path, body, lat: where.lat, lon: where.lon },
  );
  return answer.catch(() => ({ status: NO_ANSWER, json: null }));
}
