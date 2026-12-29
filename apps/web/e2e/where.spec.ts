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
  await expect(page.locator('.hero-line').first()).toHaveText(`The food, clothes and gifts you miss from India, sent to your door in ${name}.`);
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
    await says(page, 'us', 'the United States');
    await page.goto('/');
    await says(page, 'us', 'the United States');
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
    await says(other, 'us', 'the United States');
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
    await expect(page.locator('.hero-line').first()).toHaveText('The food, clothes and gifts you miss from India, sent to your door.');
    await says(page, 'ae', 'the United Arab Emirates');
  });
});
