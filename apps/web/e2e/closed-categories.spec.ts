import { expect, test } from '@playwright/test';

import { E2E_ADMIN, serviceClient } from './env';

/** D-257: a category off sale is nowhere in the store, its old address leads to what sells, and an admin can switch one. */
const CLOSED = ['jeans-and-trousers', 'shirts-and-tops', 'co-ords-and-dresses', 'jackets-and-knitwear'];

test('the Western categories are nowhere in the store, and their old addresses lead to Traditional Wear', async ({ page, request }) => {
  for (const slug of CLOSED) {
    await page.goto(`/clothing?category=${slug}`);
    await expect(page).toHaveURL(/\/clothing\?category=traditional-wear$/);
    await expect(page.locator('[data-card-grid] > article').first()).toBeVisible();
  }
  for (const path of ['/', '/clothing', '/clothing?for=women', '/clothing?for=men'])
    for (const slug of CLOSED) expect(await (await request.get(path)).text(), `${path} links to ${slug}`).not.toContain(`category=${slug}`);
  for (const path of ['/sitemaps/pages.xml', '/llms.txt']) {
    const text = await (await request.get(path)).text();
    expect(text).toContain('category=sarees');
    for (const slug of CLOSED) expect(text, path).not.toContain(`category=${slug}`);
  }
});

test('an admin takes a category off sale and puts it back', async ({ page }) => {
  const service = serviceClient();
  const { data: cat, error } = await service.from('categories').select('id').eq('slug', 'fabrics').single();
  if (error) throw error;
  const live = async (): Promise<number> => (await service.from('products').select('id', { count: 'exact', head: true }).eq('category_id', cat.id).eq('status', 'live')).count ?? 0;
  const before = await live();
  expect(before).toBeGreaterThan(0);
  await page.goto('/admin/login');
  await page.locator('input[name="email"]').fill(E2E_ADMIN.email);
  await page.locator('input[name="password"]').fill(E2E_ADMIN.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: /^Good (morning|afternoon|evening)$/ })).toBeVisible();
  await page.goto('/admin/catalog/categories');
  const row = page.getByRole('listitem').filter({ has: page.getByText('Fabrics', { exact: true }) });
  try {
    await row.getByRole('button', { name: 'Take off sale: Fabrics' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Take off sale', exact: true }).click();
    await expect(page.getByText(/^Fabrics is off sale:/)).toBeVisible({ timeout: 60_000 });
    await expect(row).toContainText(`Off sale · ${before} pieces put away`);
    expect(await live()).toBe(0);
    await expect(async () => {
      await page.goto('/clothing?category=fabrics');
      await expect(page).toHaveURL(/category=traditional-wear$/, { timeout: 2_000 });
    }).toPass({ timeout: 30_000 });
    await page.goto('/admin/catalog/categories');
    await row.getByRole('button', { name: 'Put back on sale: Fabrics' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Put back on sale', exact: true }).click();
    await expect(page.getByText(/^Fabrics is back on sale:/)).toBeVisible({ timeout: 60_000 });
    expect(await live()).toBe(before);
    await expect(async () => {
      await page.goto('/clothing?category=fabrics');
      await expect(page).toHaveURL(/category=fabrics$/, { timeout: 2_000 });
    }).toPass({ timeout: 30_000 });
  } finally {
    // whatever stopped the test, the shared database is left as it was
    await service.from('categories').update({ is_active: true }).eq('id', cat.id);
    const { data: waiting } = await service.from('category_closures').select('product_id').eq('category_id', cat.id);
    if (waiting?.length) await service.from('products').update({ status: 'live' }).in('id', waiting.map((w) => w.product_id));
  }
});
