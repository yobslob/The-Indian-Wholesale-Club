import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { problemOf } from '../features/auth/auth-client';
import { codeRequest } from '../features/auth/code-request';
import { signInCodeEmail } from '../lib/email/sign-in-code';

import type { EmailContext } from '../lib/email/frame';

const ctx: EmailContext = { siteName: 'The Indian Wholesale Club', siteUrl: 'https://iwc.example', supportEmail: 'help@example.com', photo: (p) => p };

describe('sign-in codes (D-234)', () => {
  it('the email leads with the code, has no link to open for it, and is not about an order', () => {
    for (const purpose of ['signin', 'signup', 'reset'] as const) {
      const { subject, html } = signInCodeEmail(purpose, '48151623', ctx);
      assert.match(subject, /^48151623 is /);
      assert.match(html, />48151623</);
      assert.doesNotMatch(html, /token|\/auth\//);
      assert.doesNotMatch(html, /because you ordered/);
    }
  });

  it('"wrong password" is said only when it is wrong', () => {
    const wrong = { text: 'Wrong email or password.' };
    assert.equal(problemOf(null, wrong), null);
    assert.equal(problemOf({ status: 400 }, wrong), wrong);
    for (const status of [undefined, 0, 500, 503]) assert.match(problemOf({ status }, wrong)!.text, /can't reach the store/);
    assert.match(problemOf({ status: 429 }, wrong)!.text, /wait a few minutes/);
  });

  it('an address is read as people type it; a short or endless password is refused, not cut', () => {
    const ask = { purpose: 'signup', email: ' Asha@Example.com ', password: 'long enough' };
    assert.equal(codeRequest.parse(ask).email, 'asha@example.com');
    assert.equal(codeRequest.safeParse({ ...ask, password: 'short' }).success, false);
    assert.equal(codeRequest.safeParse({ ...ask, password: 'x'.repeat(73) }).success, false);
    assert.equal(codeRequest.safeParse({ purpose: 'signin', email: 'asha@' }).success, false);
  });
});
