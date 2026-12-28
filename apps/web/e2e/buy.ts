import { expect, type Page } from '@playwright/test';

import { DEMO_PRODUCT, E2E_CUSTOMER } from './env';

export const ORDER_NUMBER = /IWC-\d{6}-[0-9A-F]{10}/;

/** Region → product → bag → checkout (phone, delivery, payment) with the Stripe test card. Returns the order number from the thank-you page. */
export async function buyDemoProduct(page: Page): Promise<string> {
  await page.goto(`/states/${DEMO_PRODUCT.region}`);
  await page
    .locator(`a[href="/states/${DEMO_PRODUCT.region}/${DEMO_PRODUCT.slug}"]`)
    .first()
    .click();
  await expect(page).toHaveURL(new RegExp(`/states/${DEMO_PRODUCT.region}/${DEMO_PRODUCT.slug}$`));
  await expect(page.getByText('Made in India').first()).toBeVisible();

  await page.getByRole('button', { name: 'Add to bag' }).click();
  await page.getByRole('link', { name: 'View bag' }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await page.getByRole('link', { name: 'Checkout' }).click();

  // D-087: phone → delivery (the ZIP fills the city and state from our own list, D-098) → payment.
  await page.locator('input[name="phone"]').fill('(732) 555-0142');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.locator('input[name="fullName"]').fill('E2E Customer');
  await page.locator('input[name="email"]').fill(E2E_CUSTOMER.email);
  await page.locator('input[name="zipCode"]').fill('08817');
  await expect(page.getByText('✓ Edison, NJ')).toBeVisible();
  await page.locator('input[name="line1"]').fill('1 Test Street');
  await page.getByRole('button', { name: 'Continue to payment' }).click();

  // Server-priced summary with a delivery window (D-008) before any payment.
  await expect(page.getByText('Estimated delivery:')).toBeVisible();

  // Stripe's Payment Element: the visible iframe inside our page (Stripe's own dev-tools
  // iframe sits outside <main>). Newer Stripe versions list the methods collapsed, so pick
  // "Card" first when the card fields aren't open yet.
  const card = page
    .getByRole('main')
    .locator('iframe:not([aria-hidden="true"])')
    .first()
    .contentFrame();
  const number = card.locator('[name="number"]');
  const cardTab = card.getByRole('button', { name: 'Card', exact: true });
  await expect(number.or(cardTab).first()).toBeVisible({ timeout: 30_000 });
  if (!(await number.isVisible())) await cardTab.click();
  await number.fill('4242 4242 4242 4242');
  await card.locator('[name="expiry"]').fill('12 / 34');
  await card.locator('[name="cvc"]').fill('123');
  const postal = card.locator('[name="postalCode"]');
  if (await postal.isVisible().catch(() => false)) await postal.fill('08817');
  await clickPay(page);

  // The thank-you page has the order number in its address when the order was made before the page opened, and the
  // payment's id when the page confirmed it itself (use-order-status.ts, a slow or busy moment): both are a success.
  await expect(page).toHaveURL(/\/checkout\/success\?(order=|payment_intent=)/, { timeout: 45_000 });
  await expect(page.getByRole('heading', { name: /Clear a shelf|Thank you!/ })).toBeVisible({ timeout: 70_000 });
  // The fuller thank-you (D-087): the pieces and the total from this tab's priced bag.
  await expect(page.getByRole('heading', { name: 'Your order' })).toBeVisible();
  const orderNumber = (await page.locator('strong').filter({ hasText: ORDER_NUMBER }).textContent())?.trim() ?? '';
  expect(orderNumber).toMatch(ORDER_NUMBER);
  return orderNumber;
}

/** A guest sees the order only after confirming the checkout email. */
export async function openOrderAsGuest(page: Page, orderNumber: string): Promise<void> {
  await page.goto(`/orders/${orderNumber}`);
  await page.locator('input[name="email"]').fill(E2E_CUSTOMER.email);
  await page.getByRole('button', { name: 'Find my order' }).click();
  await expect(page.getByText(`Order ${orderNumber}`)).toBeVisible();
}

/**
 * Pay from the middle of the window. In test mode Stripe lays its developer-tools frame along the bottom of the page
 * (the "stripe" badge, localhost only), so a Pay button scrolled just into view at the bottom edge gets the click in
 * Stripe's frame instead: no click, no payment, the test waiting for a page that never comes.
 */
export async function clickPay(page: Page): Promise<void> {
  const pay = page.getByRole('button', { name: /^Pay (US)?\$/ });
  // Stripe's form may still grow after the card is typed (its "Save my information" row): scroll again until it holds
  await expect
    .poll(
      async () => {
        await pay.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        return ((await pay.boundingBox())?.y ?? 0) < (page.viewportSize()?.height ?? 720) - 160;
      },
      { timeout: 15_000 },
    )
    .toBe(true);
  await pay.click();
}
