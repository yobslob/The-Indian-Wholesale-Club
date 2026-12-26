import { expect, test, type Locator, type Page } from '@playwright/test';

import { DEMO_PRODUCT } from './env';

/**
 * D-197, D-198, D-243: Canada, Australia, New Zealand and Singapore see every price in their own dollars, worked out from the US price at
 * the rate in Settings, the caps too (the free-delivery line, "under $99", coupons and savings, D-244); the US sees "$"
 * as always. The country comes from the device's clock (no permission),
 * a ?market= link or the footer's switch. The local catalogue may hold only some product types, so the first See all
 * page with a card is used.
 */
async function firstCardPrice(page: Page, query = ''): Promise<Locator> {
  for (const path of ['/clothing', '/food', '/home-and-gifts']) {
    await page.goto(`${path}${query}`);
    const price = page.locator('.product-card .product-card-meta .money:not(s .money)').first();
    if ((await price.count()) > 0) return price;
  }
  throw new Error('no product card in the local catalogue');
}

test.describe('a Canadian clock', () => {
  test.use({ timezoneId: 'America/Toronto' });

  test('shows CA$ on cards and on the product page', async ({ page }) => {
    const price = await firstCardPrice(page);
    await expect(page.locator('html')).toHaveAttribute('data-market', 'ca');
    await expect(price).toHaveText(/^(From )?CA\$[\d,]+\.\d{2}$/);
    await expect(price).toBeVisible();
    await page.locator('.product-card a').first().click();
    await expect(page.getByTestId('product-price')).toHaveText(/^(From )?CA\$[\d,]+\.\d{2}$/);
    // the caps are in the visitor's dollars too, "under" at the next whole one (D-244)
    await page.goto('/');
    await expect(page.locator('[data-home-hero]')).toContainText(/from CA\$70\.64/);
    await expect(page.getByRole('link', { name: 'Shop under CA$140' })).toBeVisible();
  });
});

test.describe('an Australian clock', () => {
  test.use({ timezoneId: 'Australia/Sydney' });

  test("shows A$, and Profile's country (the footer's Change) brings back US dollars for good", async ({ page }) => {
    const price = await firstCardPrice(page);
    await expect(price).toHaveText(/^(From )?A\$[\d,]+\.\d{2}$/);
    const back = page.url();
    await page.locator('footer').getByRole('link', { name: 'Change' }).first().click();
    const row = page.getByRole('region', { name: 'Country' });
    await row.getByRole('button', { name: 'Change' }).click();
    await row.getByRole('radio', { name: /United States/ }).click();
    await page.goto(back);
    await expect(page.locator('html')).toHaveAttribute('data-market', 'us');
    await expect(page.locator('.product-card .product-card-meta .money:not(s .money)').first()).toHaveText(/^(From )?\$[\d,]+\.\d{2}$/);
  });
});

test.describe('a US clock', () => {
  test.use({ timezoneId: 'America/New_York' });

  test('shows $ with no prefix, and a ?market=nz link shows NZ$', async ({ page }) => {
    const price = await firstCardPrice(page);
    await expect(page.locator('html')).toHaveAttribute('data-market', 'us');
    await expect(price).toHaveText(/^(From )?\$[\d,]+\.\d{2}$/);
    const nz = await firstCardPrice(page, '?market=nz');
    await expect(nz).toHaveText(/^(From )?NZ\$[\d,]+\.\d{2}$/);
  });
});

test.describe('Singapore (D-243)', () => {
  test.use({ timezoneId: 'America/New_York' });

  test('picked on Profile, shows S$ on cards and the product page, and stays picked', async ({ page }) => {
    await page.goto('/account');
    const row = page.getByRole('region', { name: 'Country' });
    await row.getByRole('button', { name: 'Change' }).click();
    await row.getByRole('radio', { name: /Singapore/ }).click();
    const price = await firstCardPrice(page);
    await expect(page.locator('html')).toHaveAttribute('data-market', 'sg');
    await expect(price).toHaveText(/^(From )?S\$[\d,]+\.\d{2}$/);
    await expect(price).toBeVisible();
    await page.locator('.product-card a').first().click();
    await expect(page.getByTestId('product-price')).toHaveText(/^(From )?S\$[\d,]+\.\d{2}$/);
  });
});

test.describe('Singapore from the bag to checkout (D-244)', () => {
  test('the bag, its coupons and the free line are in S$; checkout says the card is charged in US dollars', async ({ page }) => {
    await page.goto(`/states/${DEMO_PRODUCT.region}/${DEMO_PRODUCT.slug}?market=sg`);
    await page.getByRole('button', { name: 'Add to bag' }).first().click();
    await page.goto('/cart');
    const main = page.getByRole('main');
    await expect(main.getByRole('region', { name: 'Bill' }).getByText('Bag total')).toBeVisible();
    await expect(main.getByRole('region', { name: 'Coupons' })).toContainText(/S\$/);
    // no bare or US dollar figure is left in the bag, so nothing to explain yet
    await expect(main).not.toContainText(/(^|[^A-Z])\$\d|US\$/);
    await expect(main.getByText('Local prices are estimates.')).toHaveCount(0);

    await page.goto('/checkout');
    const bill = page.getByRole('region', { name: 'Bill' });
    await expect(bill).toContainText(/S\$[\d,.]+/);
    await expect(bill).toContainText(/Charged in US dollars\s*US\$[\d,]+\.\d{2}/);
    await expect(bill.getByText('Local prices are estimates. Payments are processed in US dollars (USD).')).toBeVisible();
  });
});

test.describe('a German visitor (D-208)', () => {
  test.use({ timezoneId: 'Europe/Berlin' });

  test("sees US$ prices with Germany's own freight, and the US its own", async ({ page }) => {
    const us = await firstCardPrice(page, '?market=us');
    const usText = (await us.textContent()) ?? '';
    const de = await firstCardPrice(page, '?market=de');
    await expect(page.locator('html')).toHaveAttribute('data-market', 'de');
    await expect(de).toHaveText(/^(From )?US\$[\d,]+\.\d{2}$/);
    await expect(de).toBeVisible();
    // Germany's freight (₹1,500 a kg) is below the US's ₹2,000: its prices differ from the US's
    expect((await de.textContent())?.replace('US', '')).not.toBe(usText);
  });
});
