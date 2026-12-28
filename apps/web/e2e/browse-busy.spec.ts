import { expect, test, type Page } from '@playwright/test';

/**
 * See all when its data is refused (too many requests from one shared connection, a busy database): found on CI on
 * 2026-12-16. The page used to keep the last filter's cards under the new filter for good ("Everything", 24 kurtas), or
 * to load itself again and again. Now it asks once more by itself, then says so and offers Try again.
 */
test.use({ reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } });

const heading = (page: Page) => page.getByRole('heading', { level: 1 });
const cards = (page: Page) => page.locator('[data-card-grid] > article');

/** Refuses the list's data while `busy`; counts what was asked. */
async function refusable(page: Page): Promise<{ busy: boolean; asked: number }> {
  const state = { busy: false, asked: 0 };
  await page.route('**/api/browse?**', (route) => {
    state.asked += 1;
    return state.busy ? route.fulfill({ status: 429, json: { error: 'Too many requests.' } }) : route.continue();
  });
  return state;
}

async function kurtas(page: Page): Promise<void> {
  await page.goto('/clothing');
  await page.evaluate(() => ((window as unknown as { kept: boolean }).kept = true));
  await page.getByRole('complementary', { name: 'Filters' }).getByRole('link', { name: /^Kurtas/ }).click();
  await expect(heading(page)).toContainText('Kurtas');
  await expect(page.locator('[data-card-grid]')).toHaveAttribute('aria-busy', 'false');
  for (const link of await cards(page).locator('.product-card-name').all()) await expect(link).toBeVisible();
}
const kept = (page: Page) => page.evaluate(() => (window as unknown as { kept?: boolean }).kept === true);

test('a refused filter says so, never shows the last filter’s cards, and Try again brings its own', async ({ page }) => {
  const list = await refusable(page);
  await kurtas(page);
  list.busy = true;
  list.asked = 0;
  await page.getByLabel('Sort by').filter({ visible: true }).selectOption('price-asc');
  await expect(page.getByText('These pieces did not load.')).toBeVisible();
  await expect(cards(page)).toHaveCount(0);
  await page.waitForTimeout(1_500);
  expect(list.asked).toBe(2); // once more by itself, then it waits for the shopper
  expect(await kept(page)).toBe(true); // the page was never loaded again

  list.busy = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page).toHaveURL(/category=kurtas&sort=price-asc$/);
  await expect(cards(page)).toHaveCount(24);
  await expect(page.getByText('These pieces did not load.')).toHaveCount(0);
});

test('one refusal is asked again without a word', async ({ page }) => {
  const list = await refusable(page);
  await kurtas(page);
  list.busy = true;
  await page.getByLabel('Sort by').filter({ visible: true }).selectOption('price-asc');
  await page.waitForTimeout(400);
  list.busy = false;
  await expect(page.locator('[data-card-grid]')).toHaveAttribute('aria-busy', 'false');
  await expect(cards(page)).toHaveCount(24);
  expect(await kept(page)).toBe(true);
});

test('back to everything while refused: the built page, with all its pieces', async ({ page }) => {
  const list = await refusable(page);
  await kurtas(page);
  list.busy = true;
  await page.getByRole('complementary', { name: 'Filters' }).getByRole('link', { name: 'Everything' }).click();
  // the server has this page built, so it is opened instead of asked for
  await expect.poll(() => kept(page).catch(() => true)).toBe(false);
  await expect(page).toHaveURL(/\/clothing$/);
  await expect(heading(page)).toHaveText('Clothing');
  list.busy = false;
  await cards(page).last().scrollIntoViewIfNeeded();
  await expect(cards(page)).toHaveCount(48);
});

test('a piece opened before the new cards land: Back shows the new filter’s cards, not the old ones', async ({ page }) => {
  await kurtas(page);
  await page.route('**/api/browse?**', async (route) => {
    await new Promise((done) => setTimeout(done, 4_000));
    await route.continue().catch(() => undefined); // the page left meanwhile
  });
  await page.getByRole('complementary', { name: 'Filters' }).getByRole('link', { name: 'Everything' }).click();
  await cards(page).first().locator('a[href*="/states/"]').first().click();
  await expect(page).toHaveURL(/\/states\/[^/]+\/[^/]+$/);
  await page.unroute('**/api/browse?**');
  await page.goBack();
  await expect(page).toHaveURL(/\/clothing$/);
  await expect(heading(page)).toHaveText('Clothing');
  await expect(page.getByRole('navigation', { name: 'Kinds' }).getByRole('link', { name: 'Silk Sarees' })).toBeVisible();
});

test('many new tabs on one connection leave the filters their own allowance', async ({ request }) => {
  const headers = { 'x-forwarded-for': `10.9.${Date.now() % 250}.7` };
  const tabs = await Promise.all(Array.from({ length: 130 }, () => request.get('/api/country', { headers })));
  expect(tabs.every((r) => r.ok())).toBe(true);
  expect((await request.get('/api/browse?type=clothing&sort=new', { headers })).status()).toBe(200);
});
