import { expect, test, type Page } from '@playwright/test';

import { E2E_ADMIN, E2E_SLUG_PREFIX, serviceClient } from './env';

/**
 * D-240: an admin closes a state and opens it again. Its piece's address says Sold out meanwhile, with the sign-up; the state
 * page says it is coming; opening brings the same piece back. Goa on purpose: no other test touches it.
 */
const STATE = 'goa';
const stamp = Date.now().toString(36);
const slug = `${E2E_SLUG_PREFIX}goa-${stamp}`;
const name = `E2E Goa Kunbi ${stamp}`;
const email = `goa-${stamp}@iwc.test`;

async function region(): Promise<string> {
  const { data, error } = await serviceClient().from('regions').select('id').eq('slug', STATE).single();
  if (error) throw error;
  return data.id;
}

test.beforeAll(async () => {
  const service = serviceClient();
  const { data: category, error } = await service.from('categories').select('id').eq('product_type', 'clothing').eq('is_active', true).limit(1).single();
  if (error) throw error;
  const { data: product, error: failed } = await service
    .from('products')
    .insert({
      name, slug, region_id: await region(), category_id: category.id, product_type: 'clothing', wears: 'women',
      attributes: { fibre_content: '100% cotton', care: 'Hand wash cold' }, price_cents: 3900, price_auto: false, status: 'draft',
    })
    .select('id')
    .single();
  if (failed) throw failed;
  await service.from('product_variants').insert({
    product_id: product.id, sku: slug.toUpperCase(), label: 'One size', qty_listed: 3, weight_g: 400, weight_source: 'admin', qty_confirmed_at: new Date().toISOString(),
  });
  const { error: publish } = await service.from('products').update({ status: 'live', published_at: new Date().toISOString() }).eq('id', product.id);
  if (publish) throw publish;
});

test.afterAll(async () => {
  const service = serviceClient();
  const id = await region();
  await service.from('state_waitlist').delete().eq('email', email);
  await service.from('regions').update({ closed_at: null, is_live: false }).eq('id', id);
  // the piece itself goes with the other e2e- listings (global-teardown.ts)
});

async function press(page: Page, open: string, confirm: string): Promise<void> {
  await page.goto('/admin/regions');
  const row = page.getByRole('row').filter({ has: page.getByRole('link', { name: 'Goa', exact: true }) });
  await row.getByRole('button', { name: open }).click();
  await page.getByRole('dialog').getByRole('button', { name: confirm, exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0, { timeout: 30_000 });
}

test('a state closes and opens again, and its piece says Sold out in between', async ({ page, browser }) => {
  test.setTimeout(120_000);
  const shopper = await (await browser.newContext()).newPage();
  const piece = `/states/${STATE}/${slug}`;
  await shopper.goto(piece);
  await expect(shopper.getByRole('button', { name: 'Add to bag' }).filter({ visible: true }).first()).toBeVisible();

  await page.goto('/admin/login');
  await page.locator('input[name="email"]').fill(E2E_ADMIN.email);
  await page.locator('input[name="password"]').fill(E2E_ADMIN.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await press(page, 'Close…', 'Close Goa');

  await shopper.goto(piece);
  await expect(shopper.getByText('Sold out', { exact: true })).toBeVisible();
  await expect(shopper.getByRole('button', { name: 'Add to bag' })).toHaveCount(0);
  await expect(shopper.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await shopper.goto(`/states/${STATE}`);
  await expect(shopper.getByRole('heading', { name: 'Goa is coming soon.' })).toBeVisible();
  await shopper.getByLabel('Tell me when Goa opens').fill(email);
  await shopper.getByRole('button', { name: 'Tell me' }).click();
  await expect(shopper.getByText('Done. We will email you the day Goa opens.')).toBeVisible();
  const { data: asked } = await serviceClient().from('state_waitlist').select('email').eq('email', email);
  expect(asked).toHaveLength(1);

  await press(page, 'Open…', 'Open Goa');
  await shopper.goto(piece);
  await expect(shopper.getByRole('button', { name: 'Add to bag' }).filter({ visible: true }).first()).toBeVisible();
  await shopper.goto(`/states/${STATE}`);
  await expect(shopper.getByRole('heading', { name: 'Clothing' }).first()).toBeVisible();
  await expect(shopper.getByRole('heading', { name: 'Goa is coming soon.' })).toHaveCount(0);
});

test('the store desk is hidden from everyone who is not its store', async ({ page }) => {
  await page.goto('/admin/desk');
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await expect(page.locator('body')).not.toContainText(/desk|store in|ahmedabad/i);
});
