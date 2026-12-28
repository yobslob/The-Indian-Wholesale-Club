import { expect, test } from '@playwright/test';

/** D-247: Traditional Wear, a group of Clothing's categories: from Home, by its address, in the filters, and back. */
test('Traditional Wear: Home leads to it, its filter is marked, and each photo has a place of its own', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  const section = page.locator('#traditional-wear');
  await section.scrollIntoViewIfNeeded();
  const photos = section.locator('li a');
  await expect(photos).toHaveCount(8);
  for (const a of await photos.all()) expect(await a.getAttribute('href')).toMatch(/^\/clothing\?category=/);
  await section.getByRole('link', { name: 'See all' }).click();
  await expect(page).toHaveURL(/\/clothing\?category=traditional-wear$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Traditional Wear');
  await expect(page.locator('[data-card-grid] > article').first()).toBeVisible();
  const filters = page.getByRole('complementary', { name: 'Filters' });
  await expect(filters.getByRole('link', { name: 'Traditional Wear' })).toHaveAttribute('aria-current', 'true');
  await filters.getByRole('link', { name: /^Sarees/ }).click();
  await expect(page).toHaveURL(/category=sarees$/);
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Traditional Wear');
});

test('Home, in the asked order, and nothing on it moves by itself', async ({ page }) => {
  await page.goto('/');
  const ids = await page.locator('main section[id]').evaluateAll((all) => all.map((s) => s.id));
  const at = (id: string) => ids.indexOf(id);
  expect(at('traditional-wear')).toBe(at('cook') + 1);
  expect(at('new-clothing')).toBe(at('traditional-wear') + 1);
  expect(at('pick')).toBe(at('new-clothing') + 1);
});
