/** D-240: the hour a state opens, what is left until it, and the one email about it. */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { dressOf, LAUNCH, openingDay, openingTime, SIGN_UP, timeLeft } from '../features/launch/words';
import { stateOpenEmail } from '../lib/email/state-open';

import type { EmailContext } from '../lib/email/frame';

const AT = '2027-01-26T14:00:00.000Z';

describe('the opening hour', () => {
  it('is said in New Jersey time whatever the clock of the server or the visitor', () => {
    assert.equal(openingTime(AT), 'Tue, Jan 26, 9:00 am ET');
    assert.equal(openingDay(AT), 'Jan 26');
    // an hour in summer: daylight time
    assert.equal(openingTime('2027-07-01T13:00:00Z'), 'Thu, Jul 1, 9:00 am ET');
    // late in the evening there is already the next day in India
    assert.equal(openingDay('2027-01-27T03:00:00Z'), 'Jan 26');
  });

  it('counts down and stops at the hour', () => {
    const at = Date.parse(AT);
    assert.deepEqual(timeLeft(AT, at - ((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000), { days: 2, hours: 3, minutes: 4, seconds: 5 });
    assert.equal(timeLeft(AT, at), null);
    assert.equal(timeLeft(AT, at + 5000), null);
  });
});

describe('the words', () => {
  it('never name a shop, a store or where a piece ships from (D-003)', () => {
    const all = ['gujarat', 'punjab'].flatMap((slug) => {
      const d = dressOf(slug);
      return [...d.ad, d.soon, d.here, ...LAUNCH.soonLines(slug), ...LAUNCH.hereLines(slug), SIGN_UP.consent(slug)];
    });
    for (const words of all) assert.doesNotMatch(words, /blinkit|ahmedabad|dark store|warehouse|shipglobal/i);
  });
});

describe("the opening's email", () => {
  const ctx: EmailContext = { siteName: 'The Indian Wholesale Club', siteUrl: 'https://iwc.example', supportEmail: null, photo: (p) => p };
  const mail = stateOpenEmail({ slug: 'gujarat', name: 'Gujarat', address: 'PO Box 1 <Edison>, NJ', leave: 'aaaaaaaa-0000-4000-8000-000000000001', customer: false }, ctx);

  it('says the state is open, once, with the way out and the postal address', () => {
    assert.equal(mail.subject, 'Gujarat is here.');
    assert.match(mail.html, /https:\/\/iwc\.example\/states\/gujarat\?utm_source=email/);
    assert.match(mail.html, /unsubscribe\?token=aaaaaaaa-0000-4000-8000-000000000001/);
    assert.match(mail.html, /PO Box 1 &lt;Edison&gt;, NJ/);
    assert.match(mail.leaveUrl, /\/api\/state-signup\/leave\?token=/);
    assert.doesNotMatch(mail.html, /have ordered/);
  });

  it('never tells a past customer that they asked for it, and gives them the same way out (D-241)', () => {
    const past = stateOpenEmail({ slug: 'gujarat', name: 'Gujarat', address: 'PO Box 1', leave: 'aaaaaaaa-0000-4000-8000-000000000002', customer: true }, ctx);
    assert.doesNotMatch(past.html, /you asked/i);
    assert.match(past.html, /because you have ordered from/);
    assert.match(past.html, /unsubscribe\?token=/);
  });
});
