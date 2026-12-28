import { expect, test } from '@playwright/test';

/**
 * D-140 (plan F8, F9): the card's + picks the size right on the card, a single choice is added at once, and a piece in
 * the bag shows − n + wherever its card appears. Runs on the dev catalogue (kurtas with colours and sizes, dupattas
 * with one option).
 */
test.use({ reducedMotion: 'reduce' });

test('The plus on a kurta opens the ribbon, M adds M, and the card names what is in the bag', async ({ page }) => {
  await page.goto('/clothing?category=kurtas');
  const plus = page.getByRole('button', { name: /^Choose size for / }).first();
  const name = ((await plus.getAttribute('aria-label')) ?? '').replace('Choose size for ', '');
  await plus.click();
  const ribbon = page.getByRole('dialog', { name: `Choose for ${name}` });
  await expect(ribbon).toBeVisible();
  const colours = ribbon.getByRole('group', { name: 'Colour' });
  if (await colours.isVisible()) await colours.getByRole('button').first().click();
  await ribbon.getByRole('button', { name: /^M\b/ }).click();
  await expect(page.getByRole('button', { name: `× 1: change ${name} in your bag` })).toHaveText(/\bM × 1$/);
  const lines = await page.evaluate(() => JSON.parse(localStorage.getItem('iwc-cart') ?? '{}').state.lines);
  expect(lines).toHaveLength(1);
  expect(lines[0].variantLabel).toMatch(/\bM$/);

  // the same piece elsewhere (a reload: the bag lives on the device) still shows its count; − takes it out
  await page.reload();
  const held = page.getByRole('button', { name: `× 1: change ${name} in your bag` });
  await expect(held).toBeVisible();
  // another piece may have the same name (2026-11-09: two Mirror-work kurtas on the first page): its plus is counted too
  const sizes = page.getByRole('button', { name: `Choose size for ${name}` });
  const before = await sizes.count();
  // the sheet has each size's own count, so it is clear which one goes
  await held.click();
  const sheet = page.getByRole('dialog', { name: `Choose for ${name}` });
  await sheet.getByRole('button', { name: /^One less .*\bM$/ }).click();
  await page.keyboard.press('Escape');
  await expect(sizes).toHaveCount(before + 1);
});

test('+ on a piece with one choice adds it at once', async ({ page }) => {
  await page.goto('/clothing?category=dupattas-and-stoles');
  const plus = page.getByRole('button', { name: /^Add .* to your bag$/ }).first();
  const name = ((await plus.getAttribute('aria-label')) ?? '').replace(/^Add (.*) to your bag$/, '$1');
  await plus.click();
  await expect(page.getByRole('group', { name: `${name}: 1 in your bag` })).toBeVisible();
});

test('a product page chooses no size until the customer does (D-140, L3)', async ({ page }) => {
  await page.goto('/clothing?category=kurtas');
  const plus = page.getByRole('button', { name: /^Choose size for / }).first();
  const name = ((await plus.getAttribute('aria-label')) ?? '').replace('Choose size for ', '');
  await page.getByRole('link', { name, exact: true }).first().click();
  const add = page.getByRole('button', { name: 'Choose a size' }).first();
  await expect(add).toBeVisible();
  await add.click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('iwc-cart') ?? '{"state":{"lines":[]}}').state.lines.length)).toBe(0);
  // CI clicked M before the page answered clicks and the size stayed unchosen (2026-11-03, every run): click until chosen
  await expect(async () => {
    await page.getByRole('button', { name: 'M', exact: true }).click();
    await expect(page.getByRole('group', { name: 'Size: M' })).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Add to bag' }).first().click();
  await expect(page.getByText('1 in your bag')).toBeVisible();
});
