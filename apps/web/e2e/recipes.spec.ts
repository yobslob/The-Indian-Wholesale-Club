import { expect, test, type Page } from '@playwright/test';

/**
 * D-203, Cook at home (docs/archive/plan-recipes.md §6), on the local seed's placeholder recipes (supabase/seed/recipes.sql):
 * Pav Bhaji is pinned to Home with a kit of three pieces ($3.49 + $2.99 + $2.49 = $8.97, struck $10.76) and a coriander
 * powder swap; Rajma Chawal's rajma is sold out. Home's Cook at home row (D-204) leads with it; one product of each ingredient
 * starts chosen, the swap does not (D-254); the totals agree on Home, the shelf and the page; Add puts the chosen ones in the bag once;
 * abroad the total and the free line are in CA$ (D-244).
 */
const KIT = '$8.97';
const WAS = '$10.76';

const bagLines = (page: Page) =>
  page.evaluate(
    () =>
      (
        JSON.parse(localStorage.getItem('iwc-cart') ?? '{"state":{"lines":[]}}') as {
          state: { lines: { productName: string; quantity: number }[] };
        }
      ).state.lines,
  );

for (const width of [390, 1280]) {
  test(`Home's Cook at home row leads with the pinned recipe at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.locator('.hc-arch')).toHaveCount(0);
    const row = page.locator('#cook');
    await expect(row.getByRole('heading', { name: 'Cook at home' })).toBeVisible();
    const first = row.getByRole('link', { name: /Pav Bhaji/ }).first();
    await expect(first).toHaveAttribute('href', '/recipes/pav-bhaji');
    await expect(first).toContainText(KIT);
    await expect(first.locator('s')).toHaveCount(0); // D-249: no price that was never charged
    await expect(row.getByRole('link', { name: /^See all/ })).toHaveAttribute(
      'href',
      '/recipes',
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(0);
  });
}

test('the shelf filters by kind and its kit agrees with the page', async ({ page }) => {
  await page.goto('/recipes');
  const card = page.getByRole('link', { name: /Pav Bhaji/ }).first();
  await expect(card).toContainText(KIT);
  await expect(card).not.toContainText(WAS);
  await page.getByRole('button', { name: 'Dinner' }).click();
  await expect(page).toHaveURL(/kind=dinner/);
  await expect(page.getByRole('link', { name: /Pav Bhaji/ })).toBeHidden();
  await expect(page.getByRole('link', { name: /Rajma Chawal/ }).first()).toBeVisible();
});

/** The recipe's page with an empty bag. */
const open = async (page: Page, slug: string, width = 390) => {
  await page.setViewportSize({ width, height: 844 });
  await page.goto(`/recipes/${slug}`);
  await page.evaluate(() => localStorage.removeItem('iwc-cart'));
  await page.reload();
};
const sum = (page: Page) => page.getByRole('complementary', { name: 'What you’ve chosen' });
const pack = (page: Page, name: RegExp) => page.locator('main li').filter({ has: page.getByRole('button', { name }) });

test('one product of each ingredient is chosen, no stand-in; Add puts exactly those in the bag, once (D-254)', async ({ page }) => {
  await open(page, 'pav-bhaji');
  const chosen = page.locator('main').getByRole('button', { pressed: true });
  await expect(chosen).toHaveCount(3);
  await expect(page.getByTestId('recipe-total')).toHaveText(KIT);
  // D-204: the dry swap for fresh coriander is offered, not chosen and outside the total
  await expect(page.getByRole('heading', { name: 'If you can’t get it fresh' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Demo Coriander Powder/ })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByText('From a shop near you:').locator('..')).toContainText('potatoes, butter, pav, and coriander');

  await page.getByRole('button', { name: /^Demo Kashmiri Chilli Powder/ }).click();
  await sum(page).getByRole('button', { name: 'Add 2 to bag' }).click();
  expect((await bagLines(page)).map((l) => [l.productName, l.quantity])).toEqual([
    ['Demo Pav Bhaji Masala', 1],
    ['Demo Kasuri Methi', 1],
  ]);
  await expect(sum(page).getByRole('link', { name: 'View bag' })).toBeVisible();
  // another choice adds only itself; a change to one in the bag is a change to the bag
  await page.getByRole('button', { name: /^Demo Kashmiri Chilli Powder/ }).click();
  await sum(page).getByRole('button', { name: 'Add 1 to bag' }).click();
  await pack(page, /^Demo Kasuri Methi/).getByRole('button', { name: /^One more/ }).click();
  expect((await bagLines(page)).map((l) => l.quantity)).toEqual([1, 2, 1]);
});

test('several products of one ingredient, any number of each, all of them left out and put back (D-254)', async ({ page }) => {
  await open(page, 'pav-bhaji');
  const total = page.getByTestId('recipe-total');
  await page.getByRole('button', { name: 'Demo Pav Bhaji Masala, 200 g' }).click();
  await expect(total).toHaveText('$14.96'); // $8.97 + $5.99
  await pack(page, /Masala, 200 g/).getByRole('button', { name: /^One more/ }).click();
  await expect(total).toHaveText('$20.95');
  await sum(page).getByRole('button', { name: 'Clear all' }).click();
  await expect(total).toHaveText('$0.00');
  await expect(sum(page).getByRole('button', { name: 'Add to bag' })).toBeDisabled();
  await expect(page.locator('main').getByRole('button', { pressed: true })).toHaveCount(0);
  await sum(page).getByRole('button', { name: 'Put them back' }).click();
  await expect(total).toHaveText('$20.95');
  await sum(page).getByRole('button', { name: 'Add 5 to bag' }).click();
  expect((await bagLines(page)).map((l) => l.quantity).sort()).toEqual([1, 1, 1, 2]);
});

test('Cook mode reads one step at a time, with its amounts, a timer that runs on, and Escape', async ({ page }) => {
  await open(page, 'pav-bhaji');
  await page.getByRole('button', { name: 'Cook mode' }).click();
  const cook = page.getByRole('dialog', { name: 'Cook mode: Pav Bhaji' });
  await expect(cook.getByText('Demo step: boil the vegetables.')).toBeVisible();
  await cook.getByRole('button', { name: 'Start timer' }).click();
  await cook.getByRole('button', { name: 'Next' }).click();
  await expect(cook.getByRole('button', { name: /^Step 1: 1[45]:\d\d$/ })).toBeVisible();
  await cook.getByRole('button', { name: 'Quantities' }).click();
  await expect(cook.getByText('4 tbsp Butter')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(cook).toBeHidden();
  await expect(page.getByRole('button', { name: 'Cook mode' })).toBeFocused();
});

test('a sold-out ingredient has no shelf and is left to the shop near you', async ({ page }) => {
  await open(page, 'rajma-chawal');
  await expect(page.getByRole('heading', { name: /^Rajma/, level: 3 })).toHaveCount(0);
  await expect(page.getByText('From a shop near you:').locator('..')).toContainText('rajma and tomatoes');
  await expect(sum(page).getByRole('button', { name: 'Add 1 to bag' })).toBeVisible();
});

test('abroad the total and the free line are in CA$', async ({ page }) => {
  await page.goto('/recipes/pav-bhaji?market=ca');
  await expect(page.getByTestId('recipe-total')).toContainText('CA$');
  await expect(sum(page).getByText(/CA\$[\d.]+ more and delivery is free/)).toBeVisible();
});
