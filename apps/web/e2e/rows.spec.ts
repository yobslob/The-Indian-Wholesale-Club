import { expect, test } from '@playwright/test';

/**
 * Flow 5 (D-062): product lists are rows that scroll sideways, and See all opens the full list of that category.
 * Runs on the dev catalogue (supabase/seed/catalogue.sql, D-059), which gives Delhi a dozen new arrivals and a
 * kurtas row, and /clothing more than 48 pieces.
 */
test.use({ reducedMotion: 'reduce' });

test('a row scrolls sideways', async ({ page }) => {
  // the empty bag's Just listed (D-086): Home's rows, where this ran before, left with D-212
  await page.goto('/cart');
  const row = page.locator('#just-listed');
  await row.scrollIntoViewIfNeeded();
  const list = row.locator('ul').first();
  const size = await list.evaluate((el) => ({ scroll: el.scrollWidth, box: el.clientWidth }));
  expect(size.scroll).toBeGreaterThan(size.box);
  await row.getByRole('button', { name: 'Scroll Just listed on' }).click();
  await expect.poll(() => list.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
});

// D-157: a state's inventory is See all with the state fixed: its filters change the cards on the state's own address
test("a state's inventory has See all's filters and keeps the state's address", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/states/delhi');
  const filters = page.getByRole('complementary', { name: 'Filters' });
  await expect(filters.getByRole('heading', { name: 'State' })).toHaveCount(0);
  await filters.getByRole('link', { name: /^Kurtas/ }).click();
  await expect(page).toHaveURL(/\/states\/delhi\?category=kurtas$/);
  await expect(page.getByRole('heading', { level: 3, name: /Kurtas/ })).toBeVisible();
  const cards = page.locator('[data-card-grid] > article');
  await expect(cards.first()).toBeVisible();
  // the last filter's cards stay, dimmed, until the new ones land
  await expect(page.locator('[data-card-grid][aria-busy="true"]')).toHaveCount(0);
  // its own first; what comes from the rest of India stands under a heading that says so (D-247)
  const order = await page.locator('[data-card-grid] > *').evaluateAll((all) => all.map((el) => (el.tagName === 'ARTICLE' ? el.querySelector('a')!.getAttribute('href')!.split('/')[2]! : el.textContent!.trim())));
  const line = order.indexOf('From across India');
  const own = line < 0 ? order : order.slice(0, line);
  expect(own.every((from) => from === 'delhi')).toBe(true);
  if (line >= 0) expect(order.slice(line + 1)).not.toContain('delhi');

  await page.getByRole('tab', { name: /^Food/ }).click();
  await expect(page).toHaveURL(/\/states\/delhi\?type=food$/);
  await expect(page.getByRole('tab', { name: /^Food/ })).toHaveAttribute('aria-selected', 'true');
  // the switch replaces the entry (a type starts without the other type's filters); Back returns to Clothing
  await page.goBack();
  await expect(page).toHaveURL(/\/states\/delhi$/);
  await expect(page.getByRole('tab', { name: /^Clothing/ })).toHaveAttribute('aria-selected', 'true');
});

// D-191: the sub-categories' rail on a phone: beside the cards, a tap swaps them in place, and it stays in view while they scroll
test("the sub-categories' rail filters in place on a phone and stays beside the cards", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/clothing');
  await page.evaluate(() => ((window as unknown as { kept: boolean }).kept = true));
  const rail = page.getByRole('navigation', { name: 'Kinds' });
  await expect(rail.getByRole('link', { name: 'All', exact: true })).toHaveAttribute('aria-current', 'true');
  await rail.getByRole('link', { name: 'More Sarees' }).click();
  await expect(page).toHaveURL(/\/clothing\?sub=more-sarees$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('More Sarees');
  await expect(rail.getByRole('link', { name: 'More Sarees' })).toHaveAttribute('aria-current', 'true');
  expect(await page.evaluate(() => (window as unknown as { kept?: boolean }).kept)).toBe(true);
  // two cards a row, no sideways scroll
  const cards = page.locator('[data-card-grid] > article');
  await expect(cards.nth(3)).toBeVisible();
  const [a, b] = await Promise.all([cards.nth(0).boundingBox(), cards.nth(1).boundingBox()]);
  expect(a!.y).toBe(b!.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await cards.nth(3).scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 300));
  const top = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top-h')) || 56);
  expect((await rail.boundingBox())!.y).toBeLessThan(top + 80);
});

test('See all pages draw 24 cards at a time, the next as the last row comes into view (2026-10-30)', async ({
  page,
}) => {
  await page.goto('/clothing');
  // the list's own cards, not the finishing-touches drawer's (D-144)
  const cards = page.locator('[data-card-grid] > article');
  await expect(cards).toHaveCount(24);
  // by itself: the last card coming into view brings the next 24, and the address keeps no ?show=
  await cards.last().scrollIntoViewIfNeeded();
  await expect(cards).toHaveCount(48);
  await expect(page).toHaveURL(/\/clothing$/);
  // the link at the end is the next page's own address, for a reader without JavaScript (D-247)
  await expect(page.getByRole('link', { name: 'Show more' })).toHaveAttribute('href', /\/clothing\?page=3$/);
});

test('filters and the endless scroll change only the cards, never the page (D-136)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/clothing');
  await page.evaluate(() => ((window as unknown as { kept: boolean }).kept = true));
  // the list's own cards: the finishing touches' drawer (D-144) adds 12 more once it is drawn
  const cards = page.locator('[data-card-grid] > article');
  const panel = page.getByRole('complementary', { name: 'Filters' });
  await panel.getByRole('link', { name: /^Kurtas/ }).click();
  await expect(page).toHaveURL(/\/clothing\?category=kurtas$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Kurtas');
  await panel.getByRole('button', { name: 'M', exact: true }).click();
  await expect(page).toHaveURL(/category=kurtas&size=M$/);
  await page.getByLabel('Sort by').filter({ visible: true }).selectOption('price-asc');
  await expect(page).toHaveURL(/sort=price-asc/);
  await page.getByRole('link', { name: 'Clear all' }).click();
  await page.getByLabel('Sort by').filter({ visible: true }).selectOption('new');
  await expect(cards).toHaveCount(24);
  // the next 24 arrive below; the page stays where the shopper is (it used to load again from the top)
  // the sort may still be replacing the list these 24 were counted from
  await expect(() => cards.last().scrollIntoViewIfNeeded({ timeout: 2000 })).toPass({ timeout: 15_000 });
  const y = await page.evaluate(() => window.scrollY);
  await expect(cards).toHaveCount(48);
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - y)).toBeLessThan(40);
  expect(await page.evaluate(() => (window as unknown as { kept?: boolean }).kept)).toBe(true);
});

test('a row fits the page and scrolls inside it; its See all opens the list (D-140)', async ({ page }) => {
  await page.goto('/cart');
  const row = page.locator('#just-listed');
  await row.scrollIntoViewIfNeeded();
  const seeAll = row.getByRole('link', { name: /See all/ });
  await expect(seeAll).toHaveAttribute('href', '/clothing');
  // the row fits the page and scrolls inside it; See all sits on screen (a plain grid once made Home's rows 2,244 px
  // wide on a phone: the rows could not scroll and See all was off the page)
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const list = row.locator('ul').first();
    const size = await list.evaluate((el) => ({ scroll: el.scrollWidth, box: el.clientWidth }));
    expect(size.box).toBeLessThanOrEqual(width);
    expect(size.scroll).toBeGreaterThan(size.box);
    const box = await seeAll.boundingBox();
    expect(box && box.x + box.width).toBeLessThanOrEqual(width);
  }
  await seeAll.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/clothing$/);
});
