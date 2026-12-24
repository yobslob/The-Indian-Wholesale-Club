import { expect, test, type Page } from '@playwright/test';

import { buyDemoProduct, openOrderAsGuest } from './buy';
import { E2E_ADMIN, E2E_CUSTOMER, serviceClient, stripeTestKeysPresent } from './env';
import { ownCaller } from './pay';

/**
 * Flow 6 (C4, C5): what a customer may decide on their order.
 */

async function signInAsAdmin(page: Page): Promise<void> {
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.locator('input[name="email"]').fill(E2E_ADMIN.email);
  await page.locator('input[name="password"]').fill(E2E_ADMIN.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: /^Good (morning|afternoon|evening)$/ })).toBeVisible();
}

async function orderRow(orderNumber: string) {
  const { data, error } = await serviceClient()
    .from('orders')
    .select('id, status, total_cents, tax_cents, refunded_cents')
    .eq('order_number', orderNumber)
    .single();
  if (error) throw error;
  return data;
}

const isoDay = (days: number): string => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
/** As the admin shows a calendar day (features/admin/time.ts): "Dec 7". */
const shortDay = (days: number): string =>
  new Date(`${isoDay(days)}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

test('before its pieces are collected, a customer cancels and gets everything back (D-072)', async ({ page }) => {
  test.skip(!stripeTestKeysPresent(), 'Stripe test keys are not set in apps/web/.env.local');
  await ownCaller(page); // each test its own visitor: checkout allows one only so many a minute
  const orderNumber = await buyDemoProduct(page);
  await openOrderAsGuest(page, orderNumber);

  await expect(page.getByRole('heading', { name: 'Changed your mind?' })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel my order' }).click();
  await page.getByRole('button', { name: /^Yes, cancel and refund \$/ }).click();
  await expect(page.getByText('Your order is cancelled. The refund is on its way.')).toBeVisible({ timeout: 30_000 });

  const order = await orderRow(orderNumber);
  expect(order.status).toBe('cancelled');
  expect(order.refunded_cents).toBe(order.total_cents);
  const { data: emails } = await serviceClient()
    .from('email_outbox')
    .select('payload')
    .eq('kind', 'order_update')
    .eq('recipient', E2E_CUSTOMER.email)
    .contains('payload', { orderNumber, kind: 'order_cancelled' });
  expect(emails?.length).toBe(1); // B-20: the cancellation is emailed
});

test('after a later delivery date, the customer keeps the order (D-008)', async ({ page }) => {
  test.skip(!stripeTestKeysPresent(), 'Stripe test keys are not set in apps/web/.env.local');
  await ownCaller(page); // each test its own visitor: checkout allows one only so many a minute
  const orderNumber = await buyDemoProduct(page);
  const { id } = await orderRow(orderNumber);

  await signInAsAdmin(page);
  await page.goto(`/admin/orders/${id}`);
  await page.getByRole('button', { name: 'New delivery date…' }).click();
  const estimate = page.getByRole('dialog', { name: 'New delivery date' });
  await estimate.locator('input[name="from"]').fill(isoDay(60));
  await estimate.locator('input[name="to"]').fill(isoDay(64));
  await estimate.locator('input[name="note"]').fill('E2E: export slipped');
  await estimate.getByRole('button', { name: 'Change window' }).click();
  // Saved at once; like Publish in admin.spec.ts, the admin page takes about 29 s to show it under `next start` (open in
  // docs/status.md). The customer's page below reads the saved window, so the change itself is still checked.
  await expect(page.getByText(`${shortDay(60)} – ${shortDay(64)}`)).toBeVisible({ timeout: 60_000 });

  await openOrderAsGuest(page, orderNumber);
  await expect(page.getByRole('heading', { name: 'Your delivery date moved' })).toBeVisible();
  await page.getByRole('button', { name: 'Keep my order' }).click();
  await expect(page.getByText('Thanks. Your order stays with the new date.')).toBeVisible({ timeout: 30_000 });

  const { data: kept } = await serviceClient()
    .from('order_events')
    .select('id')
    .eq('order_id', id)
    .eq('kind', 'delay_kept');
  expect(kept?.length).toBe(1);
});

test('a delivered piece is replaced: asked on the order page, marked sent by an admin (D-235)', async ({ page }) => {
  test.skip(!stripeTestKeysPresent(), 'Stripe test keys are not set in apps/web/.env.local');
  await ownCaller(page); // each test its own visitor: checkout allows one only so many a minute
  const orderNumber = await buyDemoProduct(page);
  const { id } = await orderRow(orderNumber);
  // Delivered two days ago (the steps in between are covered in SQL, simple_store.test.sql).
  const service = serviceClient();
  const { error: statusError } = await service.from('orders').update({ status: 'delivered' }).eq('id', id);
  if (statusError) throw statusError;
  const { error: eventError } = await service.from('order_events').insert({
    order_id: id,
    kind: 'delivered',
    visible_to_customer: true,
    created_at: new Date(Date.now() - 2 * 86_400_000).toISOString(),
  });
  if (eventError) throw eventError;

  // a customer rates a piece once: the stars an earlier run on this database gave it go first
  const { data: bought } = await service.from('order_items').select('product_id').eq('order_id', id).single();
  await service.from('reviews').delete().eq('product_id', bought!.product_id!);

  await openOrderAsGuest(page, orderNumber);
  await expect(page.getByRole('heading', { name: 'Need a replacement?' })).toBeVisible();
  await expect(page.getByText(/\breturn/i)).toHaveCount(0); // D-235: nothing on the page offers a return
  // D-239: a piece that arrived can be given stars, once, with no words
  await page.getByRole('radio', { name: '4 stars' }).check({ force: true });
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByText('Thank you.')).toBeVisible({ timeout: 30_000 });
  const { data: stars } = await service.from('reviews').select('rating, body, is_verified_buyer, status').order('created_at', { ascending: false }).limit(1).single();
  expect(stars).toEqual({ rating: 4, body: '', is_verified_buyer: true, status: 'approved' });

  await page.getByRole('button', { name: 'It arrived damaged' }).click();
  await expect(page.getByText('There is nothing to pay.')).toBeVisible(); // damaged or wrong is free (the founder, 2026-12-24)
  await page.getByRole('button', { name: 'Not now' }).click();
  await page.getByRole('button', { name: 'I need another size or colour' }).click();
  await expect(page.getByText('overseas handling fee', { exact: false })).toBeVisible();
  await page.getByLabel('Which size or colour do you need?').fill('The same saree in green');
  await page.getByRole('button', { name: 'Ask for a replacement' }).click();
  await expect(page.getByText('Asked for. We answer by email', { exact: false })).toBeVisible({ timeout: 30_000 });

  await signInAsAdmin(page);
  await page.goto('/admin/returns');
  const row = page.locator('tr').filter({ hasText: orderNumber });
  await expect(row).toContainText('The same saree in green');
  await row.getByRole('button', { name: 'Sent' }).click();
  await expect(row).toBeHidden({ timeout: 30_000 }); // it left the "requested" list (React may keep a hidden copy of the old one)
  const { data: ret } = await service.from('returns').select('status, refund_cents').eq('order_id', id).single();
  expect(ret).toEqual({ status: 'replaced', refund_cents: 0 });
  expect((await orderRow(orderNumber)).refunded_cents).toBe(0);
});
