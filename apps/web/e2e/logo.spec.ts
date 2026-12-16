import { expect, test } from '@playwright/test';

/**
 * D-226: the trolley and the store's name share a phone's row with four 44 px icons. At 320 px the menu button used to be
 * cut off by the screen's edge, where no horizontal scroll shows it.
 */
for (const width of [320, 360, 375, 390, 430]) {
  test(`the logo leaves the whole menu button on screen at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    for (const path of ['/', '/faq']) {
      await page.goto(path);
      const logo = (await page.locator('.site-logo').boundingBox())!;
      const icons = (await page.locator('.site-icons').boundingBox())!;
      expect(logo.x + logo.width, path).toBeLessThanOrEqual(icons.x + 1);
      expect(icons.x + icons.width, path).toBeLessThanOrEqual(width);
    }
  });
}

test('the logo is cream on the photo and wine on a light page', async ({ page }) => {
  const fill = (): Promise<string> => page.locator('.site-logo .site-mark').evaluate((el) => getComputedStyle(el).fill);
  await page.goto('/');
  expect(await fill()).toBe('rgb(245, 239, 231)');
  await page.evaluate(() => window.scrollTo({ top: 1200, behavior: 'instant' }));
  await expect.poll(fill).toBe('rgb(87, 20, 27)');
  await page.goto('/faq');
  expect(await fill()).toBe('rgb(87, 20, 27)');
});
