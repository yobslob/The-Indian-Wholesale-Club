import { expect, test } from '@playwright/test';

/**
 * The house look (docs/brand.md): what must stay true of it. Every page fits a 320 px screen, a price that was never charged is
 * never shown struck through, a tile's one action is its round plus, and every state's page is complete, open or not.
 */
test.use({ reducedMotion: 'reduce' });

test('no page is wider than a 320 px screen, and the menu button is on it', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of ['/', '/food', '/clothing', '/states', '/states/punjab', '/cart', '/search?q=saree', '/login', '/faq']) {
    await page.goto(path);
    const menu = (await page.locator('.site-burger').boundingBox())!;
    expect(menu.x + menu.width, path).toBeLessThanOrEqual(320);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(320);
  }
});

test('no struck-through price on a card: none is on record', async ({ page }) => {
  for (const path of ['/', '/clothing', '/food']) {
    await page.goto(path);
    await expect(page.locator('.product-card').first()).toBeVisible();
    await expect(page.locator('.product-card :is(s, del)')).toHaveCount(0);
  }
});

test('all 36 states by name on the directory, and a state in its own script on its page', async ({ page }) => {
  await page.goto('/states');
  await expect(page.locator('main a[data-slug]')).toHaveCount(36);
  await page.goto('/states/kerala');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('കേരളം');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Kerala');
});

test('Home opens on the room and four ways into the store', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pass the achaar.');
  const ways = page.getByRole('navigation', { name: 'Shop', exact: true }).getByRole('link');
  await expect(ways).toHaveText(['Clothing', 'Food', 'Home & gifts', 'Indian states']);
});

test('the plus: quick taps each add one, up to the stock, the pack size stays in sight, nothing below moves', async ({ page }) => {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/clothing?category=dupattas-and-stoles');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const plus = page.getByRole('button', { name: /^Add .* to your bag$/ }).first();
    const name = ((await plus.getAttribute('aria-label')) ?? '').replace(/^Add (.*) to your bag$/, '$1');
    // the list's order turns every week (D-191), so the piece can stand below the screen, where a click by position misses
    await plus.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const box = (await plus.boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
    const next = page.locator('[data-card-grid] > article').nth(4);
    const before = (await next.boundingBox())!.y;
    // the same spot, five times: the plus stays under the finger as it opens (the demo dupatta has 2 in stock)
    for (let i = 0; i < 5; i++) await page.mouse.click(box.x + box.width - 22, box.y + box.height - 22);
    await expect(page.getByRole('group', { name: `${name}: 2 in your bag` })).toBeVisible();
    expect((await next.boundingBox())!.y).toBe(before);
    await page.goto('/clothing');
    await page.goBack();
    await expect(page.getByRole('group', { name: `${name}: 2 in your bag` })).toBeVisible();
  }
});

test('no wide Add button under a tile, anywhere tiles are', async ({ page }) => {
  for (const path of ['/', '/food', '/clothing', '/search?q=saree']) {
    await page.goto(path);
    await expect(page.locator('.product-card').first()).toBeVisible();
    expect(await page.locator('.product-card-text button').count(), path).toBe(0);
  }
});

test('the keyboard keeps its place: Add, less, Escape, Remove and Undo', async ({ page }) => {
  await page.goto('/clothing?category=dupattas-and-stoles');
  const add = page.getByRole('button', { name: /^Add .* to your bag$/ }).first();
  const name = ((await add.getAttribute('aria-label')) ?? '').replace(/^Add (.*) to your bag$/, '$1');
  await add.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: `One more ${name}` }).first()).toBeFocused();
  await page.getByRole('button', { name: `One less ${name}` }).first().focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: `Add ${name} to your bag` }).first()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: `One more ${name}` }).first()).toBeFocused();

  await page.goto('/cart');
  await page.getByRole('button', { name: `Remove ${name}` }).click();
  const undo = page.getByRole('button', { name: 'Undo' });
  await expect(undo).toBeFocused();
  await undo.click();
  await expect(page.getByRole('button', { name: `Remove ${name}` })).toBeVisible();

  await page.goto('/clothing?category=kurtas');
  const choose = page.getByRole('button', { name: /^Choose size for / }).first();
  await choose.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: /^Choose for / })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: /^Choose for / })).toHaveCount(0);
  await expect(choose).toBeFocused();
});

test('a page that is not there offers a search', async ({ page }) => {
  await page.goto('/nothing-here');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await page.locator('main #q').fill('Saree');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/search\?q=saree/);
});
