import { expect, test } from '@playwright/test';

/**
 * D-182: customers on phones scrolled too far to reach anything they could tap. On an iPhone's visible area (and the
 * smallest phone) the store's four doors and the poster are all on the first screen, with no scrolling. D-183 – D-185:
 * the poster's words are live text on the picture, its button the free line. D-187: it opens Food, in delivery days.
 * D-219: the 16:9 poster on wide landscape screens (1440 x 900), the 4:5 one beside the panel on narrow ones (1024 x 768).
 */
for (const [width, height] of [
  [390, 664],
  [320, 568],
  [1440, 900],
  [1024, 768],
] as const) {
  test(`Home's first screen opens the store at ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const hero = page.locator('[data-home-hero]');
    await expect(hero.getByRole('heading', { level: 1, name: 'Indian Wholesale Club' })).toBeVisible();
    const links = [
      hero.getByRole('link', { name: 'Clothing', exact: true }),
      hero.getByRole('link', { name: 'Food', exact: true }),
      hero.getByRole('link', { name: 'Home decor', exact: true }),
      hero.getByRole('link', { name: 'Order from your state', exact: true }),
      hero.getByRole('link', { name: /Dear Santa/ }),
    ];
    for (const link of links) {
      const box = await link.boundingBox();
      expect(box).toBeTruthy();
      expect(box!.y + box!.height).toBeLessThanOrEqual(height);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width);
      expect(box!.height).toBeGreaterThanOrEqual(40);
    }
    // D-185: the poster's button is the free line ("Free delivery from $…"), inside the first screen; the tap target
    // is the whole poster, measured above
    const cta = hero.getByText(/^Free delivery from \$/).first();
    const ctaBox = await cta.boundingBox();
    expect(ctaBox).toBeTruthy();
    expect(ctaBox!.y + ctaBox!.height).toBeLessThanOrEqual(height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}

test('the doors go where they say, and the header turns cream past the hero', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/');
  const hero = page.locator('[data-home-hero]');
  const poster = hero.getByRole('link', { name: /Dear Santa/ });
  // D-219: the season's own date and headline
  await expect(poster).toContainText(/Christmas · Fri, Dec 25/);
  await expect(poster).toContainText(/Dear Santa,\s*skip the socks\.\s*Send namkeen\./);
  // never a Christmas delivery promise (Q-74, non-negotiable 4)
  await expect(hero).not.toContainText(/in time for|before the 25|arrives? for christmas/i);
  await expect(poster).toHaveAttribute('href', '/food');
  await expect(poster).toContainText(/Free delivery from \$49\.99/);
  await expect(poster).toContainText(/From India to your door in 7 – 12\s+delivery days \(on food\)/);
  // D-183: the old offer is gone from the hero (it stays in the season's dusk further down)
  await expect(hero.getByText(/under \$99/i)).toHaveCount(0);
  const color = (): Promise<string> => page.locator('.site-header').evaluate((el) => getComputedStyle(el).color);
  expect(await color()).toBe('rgb(255, 255, 255)');
  await page.evaluate(() => window.scrollTo({ top: 800, behavior: 'instant' }));
  await expect(page.locator('html')).toHaveAttribute('data-hero-passed', '');
  await expect.poll(color).not.toBe('rgb(255, 255, 255)');
});

/** D-219: a <picture> that matched two sources would fetch both posters; each device downloads one. */
for (const [width, height, file] of [
  [390, 664, 'home-hero-christmas-mobile.'],
  [1440, 900, 'home-hero-christmas-desktop.'],
] as const) {
  test(`one hero picture at ${width} x ${height}`, async ({ page }) => {
    const hero: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/images/home-hero-')) hero.push(r.url());
    });
    await page.setViewportSize({ width, height });
    await page.goto('/', { waitUntil: 'networkidle' });
    expect(hero).toHaveLength(1);
    expect(hero[0]).toContain(file);
  });
}

test("D-187: Home's sections in the founder's order, with no second store", async ({ page }) => {
  await page.goto('/');
  const order = [
    '[data-home-hero]',
    '#categories',
    'section[aria-label="Christmas at IWC"]',
    '#pick',
    'aside[aria-label="How buying works"]',
  ];
  // A part with nothing to show (the local catalogue can hold no food) is left out; the rest keep their places.
  const tops = await page.evaluate(
    (selectors) =>
      selectors.flatMap((s) => {
        const el = document.querySelector(s);
        return el ? [{ s, top: el.getBoundingClientRect().top + window.scrollY }] : [];
      }),
    order,
  );
  expect(tops.map((t) => t.s)).toEqual(expect.arrayContaining(['[data-home-hero]', '#pick']));
  // D-212: no product rows on Home (What everyone missed this week, The kirana counter, Just listed)
  await expect(page.locator('#most-ordered, #under-5, #just-listed')).toHaveCount(0);
  for (let i = 1; i < tops.length; i += 1) expect(tops[i]!.top, `${tops[i]!.s} after ${tops[i - 1]!.s}`).toBeGreaterThan(tops[i - 1]!.top);

  if (tops.some((t) => t.s === '#categories')) {
    await expect(page.getByRole('heading', { name: 'Shop by category' })).toBeVisible();
    // D-195: Traditional wear first, then the categories
    await expect(page.locator('#categories a').first()).toHaveAttribute('href', '/clothing?state=any-state');
    await expect(page.locator('#categories a').nth(1)).toHaveAttribute('href', /^\/(clothing|food|home-and-gifts)\?category=/);
    // D-190: Tops and Kurtis open their category for women; Ground Spices has no tile
    await expect(page.locator('#categories a', { hasText: 'Tops' })).toHaveAttribute('href', '/clothing?category=shirts-and-tops&for=women');
    await expect(page.locator('#categories a[href*="ground-spices"]')).toHaveCount(0);
  }
  await expect(page.getByRole('link', { name: 'Shop under $99' })).toHaveAttribute('href', /max=99/);
  await expect(page.getByRole('navigation', { name: 'Store' })).toHaveCount(0);
  const text = await page.locator('body').innerText();
  expect(text).not.toMatch(/7-day/i);
  expect(text).not.toMatch(/order by/i);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--days-food'))).toContain('7 – 12 delivery days');
});

test('D-224: the flight lands on the shopper’s country, and one map is fetched', async ({ page }) => {
  const maps: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/maps/')) maps.push(new URL(r.url()).pathname);
  });
  for (const [code, words] of [
    ['gb', 'the United Kingdom'],
    ['jp', 'Japan'],
  ] as const) {
    maps.length = 0;
    await page.goto(`/?market=${code}`);
    await page.mouse.wheel(0, 300);
    await page.locator('.flight-band').scrollIntoViewIfNeeded();
    await expect(page.locator('.flight-home')).toHaveAttribute('href', `/maps/${code}.svg`);
    await expect(page.locator('.flight-band')).toContainText(`from India to your door in ${words}`);
    expect(maps).toEqual([`/maps/${code}.svg`]);
  }
});
