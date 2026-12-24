import { expect, test, type Page } from '@playwright/test';

import { buyDemoProduct } from './buy';
import { serviceClient, stripeTestKeysPresent } from './env';
import { ownCaller } from './pay';

/**
 * A customer's account from the first email to the last (D-234). Until 2026-12-24 every test signed in with an account made
 * behind the scenes, so nobody noticed when a real sign-up, an emailed code or a password reset did not work. Here the
 * real email is read from local Supabase's mailbox and its code typed, as a customer does.
 */
const MAILBOX = 'http://127.0.0.1:54324/api/v1';

async function codeFrom(email: string, after: number): Promise<string> {
  let code = '';
  await expect
    .poll(
      async () => {
        const res = await fetch(`${MAILBOX}/search?query=${encodeURIComponent(`to:${email}`)}`);
        const { messages } = (await res.json()) as { messages: { Subject: string; Created: string }[] };
        const fresh = messages.filter((m) => new Date(m.Created).getTime() >= after);
        code = /^(\d{6,10}) /.exec(fresh[0]?.Subject ?? '')?.[1] ?? '';
        return code;
      },
      { timeout: 20_000, message: `the code emailed to ${email}` },
    )
    .not.toBe('');
  return code;
}
const typeCode = async (page: Page, code: string): Promise<void> => {
  await page.getByLabel('Digit 1').click();
  await page.keyboard.type(code);
};
const signedIn = (page: Page) => expect(page.getByRole('button', { name: 'Sign out' }).first()).toBeVisible({ timeout: 20_000 });
async function signOut(page: Page): Promise<void> {
  await page.goto('/account');
  await page.getByRole('button', { name: 'Sign out' }).first().click();
  await expect(page).toHaveURL(/\/$/, { timeout: 20_000 }); // signing out goes Home
}
const newAddress = (): string => `shopper-${Date.now()}-${Math.floor(Math.random() * 1e4)}@iwc.test`;

async function signUp(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/signup');
  await page.getByLabel('Full name').fill('Asha Rao');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel(/^Password/).fill(password);
  const asked = Date.now() - 1000;
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Confirm your email' })).toBeVisible({ timeout: 20_000 });
  await typeCode(page, await codeFrom(email, asked));
  await page.getByRole('button', { name: 'Finish' }).click();
  await signedIn(page);
}

test('sign up, details, address, sign out, sign in by code, forgotten password', async ({ page }) => {
  await ownCaller(page);
  const email = newAddress();
  await signUp(page, email, 'first-password-1');

  await page.goto('/account/details');
  await expect(page.getByLabel(/full name/i)).toHaveValue('Asha Rao');
  await signOut(page);

  // a code instead of the password; a wrong one says so and a new one works
  await page.goto('/login');
  await page.getByRole('button', { name: 'Email me a sign-in code' }).click();
  await page.getByLabel('Email').fill(email.toUpperCase());
  let asked = Date.now() - 1000;
  await page.getByRole('button', { name: 'Send code' }).click();
  await expect(page.getByRole('heading', { name: 'Enter the code' })).toBeVisible({ timeout: 20_000 });
  const code = await codeFrom(email, asked);
  await typeCode(page, code.replace(/\d/g, (d) => String((Number(d) + 1) % 10)));
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: "That code didn't work" })).toBeVisible();
  await page.waitForTimeout(1100);
  asked = Date.now();
  await page.getByRole('button', { name: 'Send a new code' }).click();
  await expect(page.getByText('A new code is on its way')).toBeVisible({ timeout: 20_000 });
  await typeCode(page, await codeFrom(email, asked));
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await signedIn(page);
  await signOut(page);

  // forgotten password: the same kind of code, then a new password that works
  await page.goto('/login');
  await page.getByRole('button', { name: 'Forgot password?' }).click();
  await page.getByLabel('Email').fill(email);
  await page.waitForTimeout(1100);
  asked = Date.now();
  await page.getByRole('button', { name: 'Send code' }).click();
  await expect(page.getByRole('heading', { name: 'Enter the code' })).toBeVisible({ timeout: 20_000 });
  await typeCode(page, await codeFrom(email, asked));
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('heading', { name: 'Set a new password' })).toBeVisible({ timeout: 20_000 });
  await page.getByLabel('New password').fill('second-password-2');
  await page.getByLabel('Type it again').fill('second-password-2');
  await page.getByRole('button', { name: 'Save and sign in' }).click();
  await signedIn(page);
  await signOut(page);
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('second-password-2');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await signedIn(page);
});

test('every dead end says what is wrong and what to do next', async ({ page, context }) => {
  await ownCaller(page);
  const email = newAddress();
  const alert = page.locator('form').getByRole('alert');
  // no account: offered one, with the address kept
  await page.goto('/login');
  await page.getByRole('button', { name: 'Email me a sign-in code' }).click();
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: 'Send code' }).click();
  await expect(alert).toContainText('There is no account with this email yet.');
  await alert.getByRole('button', { name: 'Create an account' }).click();
  await expect(page.getByLabel('Email')).toHaveValue(email);

  // signed up but closed the page before the code: signing in with the password picks it up
  await page.getByLabel('Full name').fill('Asha Rao');
  await page.getByLabel(/^Password/).fill('first-password-1');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Confirm your email' })).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(1100);
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('first-password-1');
  const asked = Date.now();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Confirm your email' })).toBeVisible({ timeout: 20_000 });
  await typeCode(page, await codeFrom(email, asked));
  await page.getByRole('button', { name: 'Finish' }).click();
  await signedIn(page);
  await signOut(page);

  // signing up again with an address that has an account says so (it used to say "check your inbox", and nothing came)
  await page.goto('/signup');
  await page.getByLabel('Full name').fill('Asha Rao');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel(/^Password/).fill('another-password-1');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(alert).toContainText('You already have an account with this email.');

  // no connection is not a wrong password
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('not-the-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(alert).toContainText('Wrong email or password.');
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(alert).toContainText("We can't reach the store", { timeout: 30_000 });
  await context.setOffline(false);
});

test('a guest’s order is in the account they open later, and saved pieces show before signing in', async ({ page }) => {
  test.skip(!stripeTestKeysPresent(), 'Stripe test keys are not set in apps/web/.env.local');
  await ownCaller(page);
  const orderNumber = await buyDemoProduct(page);
  const { data } = await serviceClient().from('orders').select('email').eq('order_number', orderNumber).single();
  const email = newAddress();
  expect(data?.email).toBeTruthy();
  // every guest order of the tests uses one address: this one gets its own, as a real customer's would have
  await serviceClient().from('orders').update({ email }).eq('order_number', orderNumber);

  await page.goto('/clothing');
  await page.getByRole('button', { name: 'Save for later' }).first().click();
  await page.goto('/account/saved');
  await expect(page.getByRole('heading', { name: 'Saved on this device' })).toBeVisible({ timeout: 20_000 });

  await signUp(page, email, 'first-password-1');
  await page.goto('/account');
  await expect(page.getByText(orderNumber)).toBeVisible({ timeout: 20_000 });
  await page.goto('/account/saved');
  await expect(page.getByRole('button', { name: /^Remove .* from saved$/ }).first()).toBeVisible({ timeout: 20_000 });
});

test('a member’s pages answer where they are: from the bag and back, details, a mistyped ZIP, a mistyped order', async ({ page }) => {
  await ownCaller(page);
  await page.goto('/states/kerala/demo-kerala-kasavu-saree');
  await page.getByRole('button', { name: /add to bag/i }).first().click();
  await page.goto('/cart');
  await page.getByRole('main').getByRole('link', { name: 'Sign in' }).click();
  await page.getByRole('button', { name: 'Create an account' }).click();
  const email = newAddress();
  await page.getByLabel('Full name').fill('Asha Rao');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel(/^Password/).fill('first-password-1');
  const asked = Date.now() - 1000;
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Confirm your email' })).toBeVisible({ timeout: 20_000 });
  await typeCode(page, await codeFrom(email, asked));
  await page.getByRole('button', { name: 'Finish' }).click();
  // the bag itself: /login?next=/cart ends the same, and leaving it early cut the sign-in off (2026-12-24)
  await expect(page).toHaveURL((u) => u.pathname === '/cart', { timeout: 20_000 }); // back at the bag, signed in: the wallet is used
  await expect(page.getByRole('main').getByRole('link', { name: 'Sign in' })).toHaveCount(0, { timeout: 20_000 });

  await page.goto('/account/details');
  await page.getByLabel('Phone').fill('2125550100');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Saved.')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByLabel('Phone')).toHaveValue('2125550100');

  await page.goto('/account/addresses?add=1');
  await page.getByLabel('Full name').fill('Asha Rao');
  await page.getByLabel('Street address').fill('1 Main St');
  await page.getByLabel('City').fill('Newark');
  await page.getByLabel('State').selectOption('NJ');
  await page.getByLabel('ZIP code').fill('0710');
  await page.getByRole('button', { name: 'Save address' }).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Enter a US ZIP code', { timeout: 20_000 });
  await expect(page.getByLabel('Street address')).toHaveValue('1 Main St'); // nothing to type again
  await expect(page.getByLabel('State')).toHaveValue('NJ');
  await page.getByLabel('ZIP code').fill('07102');
  await page.getByRole('button', { name: 'Save address' }).click();
  await expect(page.getByText('Newark, NJ 07102')).toBeVisible({ timeout: 20_000 });

  await page.goto('/orders/lookup');
  await page.locator('input[name="orderNumber"]').fill('# IWC-12');
  await page.locator('input[name="email"]').fill(email);
  await page.getByRole('button', { name: 'Find my order' }).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('It is like IWC-', { timeout: 20_000 });
  await expect(page.locator('input[name="email"]')).toHaveValue(email);
});
