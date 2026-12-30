import { expect, test, type BrowserContext, type Page } from '@playwright/test';

/**
 * D-250: a shopper in Singapore was shown the United States. Where a visitor is comes from the connection (Vercel's header, set here
 * as Vercel sets it) and the device's clock together; Home names it; nothing but a pick on Profile is kept past the tab.
 */
async function from(context: BrowserContext, ip: string | null): Promise<void> {
  await context.route('**/api/country?zone=*', (route) => {
    const headers = { ...route.request().headers() };
    delete headers['x-vercel-ip-country'];
    if (ip) headers['x-vercel-ip-country'] = ip;
    return route.continue({ headers });
  });
}
const says = async (page: Page, market: string, name: string): Promise<void> => {
  await expect(page.locator('.hero-home').first()).toHaveText(`Your country: ${name}`);
  await expect(page.locator('html')).toHaveAttribute('data-market', market);
};
const settled = (page: Page): Promise<unknown> => page.waitForResponse((r) => r.url().includes('/api/country?zone='));

test.describe('a phone in Singapore', () => {
  test.use({ timezoneId: 'Asia/Singapore' });

  test('is in Singapore whatever its connection says', async ({ browser }) => {
    for (const ip of ['SG', 'US', null]) {
      const context = await browser.newContext({ timezoneId: 'Asia/Singapore' });
      await from(context, ip);
      const page = await context.newPage();
      const answer = settled(page);
      await page.goto('/');
      await says(page, 'sg', 'Singapore');
      await answer;
      await page.waitForTimeout(300);
      await says(page, 'sg', 'Singapore');
      await context.close();
    }
  });

  test('gets out of the US an old fallback or link had left it in; a link holds for its tab only', async ({ page, context, baseURL }) => {
    await from(context, 'SG');
    await context.addCookies([{ name: 'iwc_market', value: 'us', url: baseURL! }]);
    await page.goto('/');
    await says(page, 'sg', 'Singapore');
    await page.goto('/?market=us');
    await says(page, 'us', 'USA');
    await page.goto('/');
    await says(page, 'us', 'USA');
    const other = await context.newPage();
    await other.goto('/');
    await says(other, 'sg', 'Singapore');
  });

  test('keeps the country a person picks', async ({ page, context }) => {
    await from(context, 'SG');
    await page.goto('/account');
    const row = page.getByRole('region', { name: 'Country' });
    await row.getByRole('button', { name: 'Change' }).click();
    await row.getByRole('radio', { name: /^\s*United States \$/ }).click();
    const other = await context.newPage();
    await other.goto('/');
    await says(other, 'us', 'USA');
  });
});

test.describe('elsewhere', () => {
  test.use({ timezoneId: 'Asia/Dubai' });

  test('the clock says Dubai behind a US address, and no country is named before it is known', async ({ page, context }) => {
    await context.route('**/api/country?zone=*', async (route) => {
      await new Promise((done) => setTimeout(done, 700));
      await route.continue({ headers: { ...route.request().headers(), 'x-vercel-ip-country': 'US' } });
    });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.hero-home').first()).toBeHidden();
    await says(page, 'ae', 'UAE');
  });
});

/** D-256: the founder, in India, saw no country at all: the name was left out wherever IWC does not sell. */
test.describe('in India, where IWC does not sell', () => {
  test.use({ timezoneId: 'Asia/Kolkata' });

  for (const [size, width, height] of [['a phone', 390, 844], ['a tablet', 820, 1180], ['a desktop', 1440, 900]] as const)
    test(`${size} says India, and prices stay the US's`, async ({ page, context }) => {
      await page.setViewportSize({ width, height });
      await from(context, 'IN');
      await page.goto('/');
      await says(page, 'us', 'India');
      await expect(page.locator('.hero-home').first()).toBeVisible();
      await expect(page.locator('.hero-line').first()).toHaveText('Free delivery from $49.99');
      // the next page of the tab has it before anything is asked
      await context.unroute('**/api/country?zone=*');
      await context.route('**/api/country?zone=*', (route) => route.abort());
      await page.reload();
      await says(page, 'us', 'India');
    });

  test('a country picked on Profile takes its place', async ({ page, context }) => {
    await from(context, 'IN');
    await page.goto('/');
    await says(page, 'us', 'India');
    await page.goto('/account');
    const row = page.getByRole('region', { name: 'Country' });
    await row.getByRole('button', { name: 'Change' }).click();
    await row.getByRole('radio', { name: /Australia/ }).click();
    await page.goto('/');
    await says(page, 'au', 'Australia');
  });
});
