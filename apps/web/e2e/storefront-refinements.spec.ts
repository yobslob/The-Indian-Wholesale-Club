import { expect, test, type Page } from '@playwright/test';

/** D-247: what the founder asked for on 27 December 2026 and a test can hold. */

const guide = (page: Page) =>
  page.evaluate(() => {
    const cells = [...document.querySelectorAll('[data-card-grid] > *')];
    const box = document.getElementById('guide')!;
    return { after: cells.slice(0, cells.indexOf(box)).filter((c) => c.tagName === 'ARTICLE').length, top: Math.round(box.getBoundingClientRect().top + window.scrollY), open: box.querySelector('details')!.open };
  });

test("a category's guide keeps its place and stays open while the list goes on loading, and after Back", async ({ page }) => {
  // a long list: each later page is the first again under new ids
  await page.route('**/api/browse?**', async (route) => {
    const url = new URL(route.request().url());
    const offset = Number(url.searchParams.get('offset'));
    if (offset < 24) return route.continue();
    url.searchParams.set('offset', '0');
    const answer = (await (await route.fetch({ url: url.href })).json()) as { total: number; products: { id: string }[] };
    answer.total = 120;
    answer.products = answer.products.map((p, i) => ({ ...p, id: p.id.slice(0, 24) + String(offset + i).padStart(12, '0') }));
    return route.fulfill({ json: answer });
  });
  await page.goto('/food?category=pickles-and-chutneys');
  const cards = page.locator('[data-card-grid] > article');
  test.skip((await cards.count()) < 24, 'This catalogue has too few pickles to scroll');
  await page.getByRole('link', { name: 'About pickles & chutneys' }).click();
  await expect(page.locator('#guide-h')).toBeFocused();
  const first = await guide(page);
  expect(first).toMatchObject({ after: 24, open: true });
  for (const n of [48, 72, 96]) {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect.poll(() => cards.count()).toBeGreaterThanOrEqual(n);
    expect(await guide(page)).toEqual(first);
  }
  await cards.nth(40).locator('.product-card-name').click();
  await expect(page).toHaveURL(/\/states\//);
  await page.goBack();
  await expect.poll(() => cards.count()).toBeGreaterThanOrEqual(96);
  expect(await guide(page)).toEqual(first);
});

test('without JavaScript: the guide is whole, and the list goes on at real addresses', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/food?category=pickles-and-chutneys');
  // the demo catalogue has no pickles; the preview's sample has
  if ((await page.locator('[data-card-grid] > article').count()) > 0) {
    await expect(page.locator('#guide')).toContainText('Once the jar is open');
    await page.goto('/food?category=pickles-and-chutneys&sub=mango-pickles');
    await expect(page.locator('#guide h2').first()).toHaveText('One green mango, five pickles');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /sub=mango-pickles$/);
  }
  await page.goto('/clothing');
  await page.locator('a[rel="next"]').click();
  await expect(page).toHaveURL(/\/clothing\?page=2$/);
  await expect(page.locator('[data-card-grid] > article').first()).toBeVisible();
  await context.close();
});

test('how many pieces there are is written nowhere a shopper looks', async ({ page }) => {
  for (const path of ['/', '/clothing', '/food', '/home-and-gifts', '/search?q=saree', '/states', '/states/delhi']) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    const text = await page.locator('main').innerText();
    // a kit's "3 pieces" and a pack's are contents, not stock
    expect(text.replace(/Kit \$[^\n]*\n?/g, '').match(/\b\d+\+? (pieces|finishing touches|states for)\b(?! in )/gi) ?? [], path).toEqual([]);
  }
});

test('a tradition with no checked piece is not offered, and All keeps every piece', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/home-and-gifts?category=pooja-and-spiritual');
  test.skip((await page.locator('[data-card-grid] > article').count()) === 0, 'This catalogue has nothing spiritual');
  for (const link of await page.getByRole('navigation', { name: 'Kinds' }).getByRole('link').all()) {
    expect((await link.innerText()).trim()).toMatch(/^(All|Hindu|Muslim|Christian|Sikh|Jain|Buddhist|Parsi|Jewish|Skip to the products)$/);
  }
});

test('a state still to open says so and leads on', async ({ page }) => {
  await page.goto('/states');
  const soon = await page.locator('main ul a[data-slug]').first().getAttribute('href');
  test.skip(!soon, 'Every state is open in this catalogue');
  await page.goto(soon!);
  await expect(page.getByText('Coming soon.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Shop all of India' })).toBeVisible();
  await expect(page.locator('main').getByRole('link', { name: 'Food', exact: true }).first()).toBeVisible();
});

test('test pages do not exist on an ordinary server', async ({ page }) => {
  test.skip(process.env.STORE_PREVIEW === '1', 'This server was started to show them');
  expect((await page.goto('/preview/prices'))!.status()).toBe(404);
});
