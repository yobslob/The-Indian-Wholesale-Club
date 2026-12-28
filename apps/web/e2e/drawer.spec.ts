import { expect, test } from '@playwright/test';

/**
 * D-144 (plan F11), D-191: See all opens on Popular; on Clothing the accessories and turbans leave the list for a drawer
 * after the second row of cards. Runs on the dev catalogue (supabase/seed/catalogue.sql: garlands, bangles, phetas).
 */
test.use({ reducedMotion: 'reduce' });

test('the drawer sits between the second and third rows, on a phone and a laptop', async ({ page }) => {
  for (const [width, columns] of [
    [375, 2],
    [1280, 3],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/clothing');
    await expect(page.getByLabel('Sort by').filter({ visible: true })).toHaveValue('popular');
    const cards = page.locator('[data-card-grid] > article');
    await expect(cards).toHaveCount(24);
    const drawer = page.locator('[data-drawer]');
    await expect(drawer).toHaveCount(1);
    await expect(drawer.getByRole('heading', { name: /Finishing touches/ })).toBeAttached();
    const row2 = await cards.nth(2 * columns - 1).boundingBox();
    const row3 = await cards.nth(2 * columns).boundingBox();
    const box = await drawer.boundingBox();
    expect(row2 && box && row3).toBeTruthy();
    expect(box!.y).toBeGreaterThan(row2!.y + row2!.height);
    expect(row3!.y).toBeGreaterThan(box!.y + box!.height);
    // no accessory or turban in the list itself (the turban is "Pheta" alone: the kids' dhoti-kurta with pheta is clothing)
    for (const text of await cards.allInnerTexts()) expect(text).not.toMatch(/garland|bangles|^pheta$/im);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  }
});

test("+ in the drawer adds to the bag, and its See all opens the accessories with no drawer", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/clothing');
  const drawer = page.locator('[data-drawer]');
  const plus = drawer.getByRole('button', { name: /^((Choose size|Choose an option) for |Add .* to your bag$)/ }).first();
  await plus.scrollIntoViewIfNeeded();
  const label = (await plus.getAttribute('aria-label')) ?? '';
  const name = label.replace(/^(Choose size|Choose an option) for /, '').replace(/^Add (.*) to your bag$/, '$1');
  await plus.click();
  const ribbon = page.getByRole('dialog', { name: `Choose for ${name}` });
  // one choice opens − 1 +; a chosen one is named in the same corner
  const added = drawer.getByRole('group', { name: `${name}: 1 in your bag` }).or(drawer.getByRole('button', { name: `× 1: change ${name} in your bag` }));
  // D-145: a piece with several options reads them first, so the ribbon opens a moment after the press
  await expect(ribbon.or(added)).toBeVisible();
  if (await ribbon.isVisible()) await ribbon.getByRole('group').getByRole('button').first().click();
  await expect(added).toBeVisible();

  await drawer.getByRole('link', { name: /See all/ }).click();
  await expect(page).toHaveURL(/\/clothing\?category=accessories$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Accessories');
  await expect(page.locator('[data-drawer]')).toHaveCount(0);
});

test('Newest is still a choice', async ({ page }) => {
  await page.goto('/clothing');
  // chosen before the page answered, Newest stayed unapplied (2026-11-04, also on b5af3ec): choose again until it takes
  const sort = page.getByLabel('Sort by').filter({ visible: true });
  await expect(async () => {
    await sort.selectOption('price-asc');
    await sort.selectOption('new');
    await expect(page).toHaveURL(/\/clothing\?sort=new$/, { timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await expect(page.locator('[data-drawer]')).toHaveCount(0);
});
