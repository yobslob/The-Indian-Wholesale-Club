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

test('Home opens on one picture, one question and four ways into the store (D-250, D-252)', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Forgot something in India?');
  await expect(page.getByRole('link', { name: 'Get it here' })).toHaveAttribute('href', '/search');
  // D-251: where delivery turns free is the store's own number; the page signs off in the footer, with no offer or list above it
  await expect(page.locator('.hero-line').first()).toHaveText(/^Free delivery from \$\d+(\.\d\d)?$/);
  await expect(page.locator('[data-home-hero] picture img[fetchpriority]')).toHaveCount(1);
  await expect(page.locator('[data-home-hero]').getByRole('button')).toHaveCount(0); // nothing to turn (D-252)
  await expect(page.locator('.sign-off')).toBeVisible();
  await expect(page.getByText(/off your first order/)).toHaveCount(0);
  const ways = page.getByRole('navigation', { name: 'Shop', exact: true }).getByRole('link');
  await expect(ways).toHaveText(['Clothing', 'Food', 'Home decor', 'Order from your state']);
  // one row of small prices, and every price in it is one (founder, 2026-12-29)
  const under = page.getByRole('region', { name: 'Under $5' });
  expect(await under.count()).toBeLessThanOrEqual(1); // none where the catalogue has nothing that cheap
  const prices = await under.locator('.product-card-price b').allTextContents();
  for (const p of prices) expect(Number(p.replace(/[^\d.]/g, '')), p).toBeLessThan(5);
});

test('on a phone the menu opens from the left with Profile first (D-250)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/food');
  await expect(page.locator('.site-icons').getByRole('link', { name: 'Profile' })).toBeHidden();
  const button = page.getByRole('button', { name: 'Menu', exact: true });
  expect((await button.boundingBox())!.x).toBeLessThan(30);
  await button.click();
  const panel = page.locator('#site-panel');
  const profile = panel.getByRole('link', { name: 'Profile' });
  await expect(profile).toBeVisible();
  await expect.poll(async () => Math.round((await panel.boundingBox())!.x)).toBe(0);
  const top = (await profile.boundingBox())!.y;
  for (const name of ['Clothing', 'Food', 'Saved']) expect((await panel.getByRole('link', { name, exact: true }).boundingBox())!.y, name).toBeGreaterThan(top);
  // D-252: no search and no Women or Men in here; the country opens its list in place and keeps the finger's place
  await expect(panel.getByRole('searchbox')).toHaveCount(0);
  await expect(panel.getByRole('link', { name: /^(Women|Men)$/ })).toHaveCount(0);
  const country = panel.getByRole('button', { name: /^Country and currency/ });
  expect((await country.boundingBox())!.y).toBeGreaterThan(top);
  await country.click();
  await panel.getByRole('radio', { name: /^United States/ }).click();
  await expect(country).toBeFocused();
  await expect(country).toHaveAttribute('aria-expanded', 'false');
  await profile.click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(panel).toBeHidden();
});

test('on a phone the circles under Shop by category follow the row, and the recipe kinds slide sideways only (D-252)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const dots = page.locator('.kinds-dots i');
  const row = page.locator('.kinds');
  if (await row.evaluate((el) => el.scrollWidth > el.clientWidth + 8)) {
    await expect(dots.first()).toHaveAttribute('data-on', '');
    await row.evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: 'instant' }));
    await expect(dots.last()).toHaveAttribute('data-on', '');
    await expect(page.locator('.kinds-dots i[data-on]')).toHaveCount(1);
  } else await expect(dots).toHaveCount(0);
  for (const path of ['/', '/recipes']) {
    await page.goto(path);
    for (const strip of await page.locator('.recipe-kinds > *').all()) {
      expect(await strip.evaluate((el) => el.scrollHeight - el.clientHeight), path).toBe(0);
      await expect(strip.locator('[aria-current="true"], [aria-pressed="true"]')).toHaveText('All');
    }
  }
});

test('the open menu is over the bag\u2019s pill (D-252)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/food');
  await page.getByRole('button', { name: /^Add .* to your bag$/ }).first().click();
  const pill = page.locator('.fd-pill');
  await expect(pill).toHaveCSS('opacity', '1');
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect(pill).toHaveCSS('opacity', '0');
  await page.keyboard.press('Escape');
  await expect(pill).toHaveCSS('opacity', '1');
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

test("a state's kinds open its shelf in place, and the page is the band, the kinds, one row and everything (D-253)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/states/andhra-pradesh');
  const kinds = page.getByRole('navigation', { name: 'Kinds of goods from Andhra Pradesh' }).getByRole('link');
  if ((await kinds.count()) === 0) return; // a short shelf is the whole page
  await expect(page.locator('main h2.section-title')).toHaveCount(2);
  const name = (await kinds.nth(1).textContent())!.trim();
  await kinds.nth(1).click();
  await expect(page).toHaveURL(/\/states\/andhra-pradesh\?type=[a-z-]+&category=[a-z-]+#shop$/);
  await expect(page.locator('#shop').getByRole('heading', { level: 3, name })).toBeVisible();
  await expect(page.locator('#shop')).toBeInViewport();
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

test('the footer leads to every kind of goods and to the four profiles, on a phone too (D-258)', async ({ page }) => {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/faq');
    const footer = page.locator('.site-footer');
    for (const name of ['Clothing', 'Food', 'Home & gifts', 'Recipes', 'States', 'About us'])
      await expect(footer.getByRole('link', { name, exact: true })).toBeVisible();
    const follow = footer.getByRole('list', { name: 'Follow us' }).getByRole('link');
    await expect(follow).toHaveText(['Instagram', 'TikTok', 'YouTube', 'Facebook']);
    for (const link of await follow.all()) {
      // a plain link a crawler may follow: never nofollow, and rel=me says the profile is ours
      await expect(link).toHaveAttribute('rel', 'me noopener');
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
  }
});
