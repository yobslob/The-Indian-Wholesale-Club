import { expect, test } from '@playwright/test';

import { clickPay, ORDER_NUMBER } from './buy';
import { DEMO_PRODUCT, serviceClient, stripeTestKeysPresent } from './env';

/**
 * D-208 Phase 4: an order from Germany. The visitor's country fills checkout's Country field, the address takes Germany's
 * fields and a phone with its country code, the bag is priced at Germany's prices with no US sales tax, and the order
 * keeps its country and those prices. D-244: the same from Singapore, which sees its own dollars and is told that the card
 * is charged in US dollars, at checkout and on the order's page.
 */
const PLACES = [
  { name: 'Germany', code: 'de', phone: '+49 30 1234 5678', line1: 'Hauptstrasse 5', city: 'Berlin', zip: '10115', price: /^€[\d,]+\.\d{2}$/, local: true },
  { name: 'the Philippines', code: 'ph', phone: '+63 2 8123 4567', line1: '1 Test Street', city: 'Manila', zip: '1000', price: /^₱[\d,]+\.\d{2}$/, local: true },
  { name: 'Singapore', code: 'sg', phone: '+65 6123 4567', line1: '1 Test Street', city: 'Singapore', zip: '018956', price: /^S\$[\d,]+\.\d{2}$/, local: true },
];
for (const at of PLACES) {
  test(`an order from ${at.name}: its address, its prices, no US tax`, async ({ page }) => {
    test.skip(!stripeTestKeysPresent(), 'Stripe test keys are not set: checkout cannot price or pay');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/states/${DEMO_PRODUCT.region}/${DEMO_PRODUCT.slug}?market=${at.code}`);
    await expect(page.getByTestId('product-price')).toHaveText(at.price);
    await page.getByRole('button', { name: 'Add to bag' }).first().click();
    await page.getByRole('link', { name: 'View bag' }).click();
    await page.getByRole('link', { name: 'Checkout' }).first().click();

    await page.locator('input[name="phone"]').fill(at.phone);
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.getByRole('combobox', { name: 'Country' })).toHaveValue(at.code);
    await page.locator('input[name="fullName"]').fill('Priya Iyer');
    await page.locator('input[name="email"]').fill(`world-e2e-${at.code}@iwc.test`);
    await page.locator('input[name="line1"]').fill(at.line1);
    await page.locator('input[name="city"]').fill(at.city);
    await page.locator('input[name="zipCode"]').fill(at.zip);
    await page.getByRole('button', { name: 'Continue to payment' }).click();
    await expect(page.getByText('Estimated delivery:').first()).toBeVisible({ timeout: 20_000 });

    const card = page.getByRole('main').locator('iframe:not([aria-hidden="true"])').first().contentFrame();
    const number = card.locator('[name="number"]');
    const cardTab = card.getByRole('button', { name: 'Card', exact: true });
    await expect(number.or(cardTab).first()).toBeVisible({ timeout: 30_000 });
    if (!(await number.isVisible())) await cardTab.click();
    await number.fill('4242 4242 4242 4242');
    await card.locator('[name="expiry"]').fill('12 / 34');
    await card.locator('[name="cvc"]').fill('123');
    const postal = card.locator('[name="postalCode"]');
    if (await postal.isVisible().catch(() => false)) await postal.fill(at.zip);
    await expect(page.getByRole('button', { name: /^Pay US\$[\d,]+\.\d{2}$/ })).toBeVisible();
    await expect(page.getByText('Local prices are estimates. Payments are processed in US dollars (USD).')).toHaveCount(at.local ? 1 : 0);
    await clickPay(page);
    await expect(page.locator('strong').filter({ hasText: ORDER_NUMBER })).toBeVisible({ timeout: 70_000 });
    const orderNumber = (await page.locator('strong').filter({ hasText: ORDER_NUMBER }).textContent())?.trim() ?? '';

    const { data: order } = await serviceClient()
      .from('orders')
      .select('tax_cents, shipping_address, order_items(variant_id, unit_price_cents)')
      .eq('order_number', orderNumber)
      .single();
    expect((order?.shipping_address as { country?: string } | null)?.country).toBe(at.code.toUpperCase());
    expect(order?.tax_cents).toBe(0);
    const item = Array.isArray(order?.order_items) ? order.order_items[0] : null;
    const { data: us } = await serviceClient().from('store_variants').select('price_cents').eq('id', item?.variant_id ?? '').single();
    // its own freight makes its price differ from the US's
    expect(item?.unit_price_cents).not.toBe(us?.price_cents);

    // D-244: the order's page says what was paid, as US dollars
    await page.goto('/orders/lookup');
    await page.locator('input[name="orderNumber"]').fill(orderNumber);
    await page.locator('input[name="email"]').fill(`world-e2e-${at.code}@iwc.test`);
    await page.getByRole('main').locator('form').getByRole('button').first().click();
    const main = page.getByRole('main');
    await expect(main.getByText('Subtotal').first()).toBeVisible({ timeout: 20_000 });
    await expect(main).toContainText(/US\$[\d,]+\.\d{2}/);
    await expect(main).not.toContainText(/(^|[^A-Z])\$\d/);
    await expect(main.getByText('Paid in US dollars (USD).')).toHaveCount(at.local ? 1 : 0);
  });
}
