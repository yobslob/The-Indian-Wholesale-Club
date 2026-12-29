import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { checkFeed, checkPage, checkTogether, grouped, readFeed, visibleText, type LivePage } from '../src/audit';

const HEADERS = { 'strict-transport-security': 'x', 'content-security-policy': 'x', 'x-content-type-options': 'nosniff', 'cross-origin-opener-policy': 'same-origin-allow-popups' };
const page = (path: string, body: string, over: Partial<LivePage> = {}): LivePage => ({
  path,
  status: 200,
  headers: HEADERS,
  html: `<html><head><meta name="description" content="About ${path}"/><meta property="og:image" content="/images/share.png"/><script>var amazon = undefined</script></head><body>${body}</body></html>`,
  ...over,
});
const says = (f: { what: string }[]): string => f.map((x) => x.what).join('\n');
const HEAD = 'id\ttitle\tdescription\tlink\tavailability\tprice\tproduct_type';
const row = (title: string, price: string, type = 'Food > Snacks & Namkeen', description = 'Good.'): string => `x\t${title}\t${description}\t/x\tin_stock\t${price} USD\t${type}`;

describe('the nightly live audit (D-233)', () => {
  it('a right page passes, and code is not read as words', () => {
    assert.deepEqual(checkPage(page('/', '<p>Get 10% off your first order, up to $9</p>')), []);
    assert.equal(visibleText('<p>You&#x27;re <b>home</b></p><script>x</script>'), "You're home");
  });

  it('finds an unfinished page, a shop’s name, a missing header, picture or description, and an open page', () => {
    assert.match(says(checkPage(page('/contact', 'Contact details are coming soon.'))), /unfinished/);
    assert.match(says(checkPage(page('/about', 'This page is being written.'))), /unfinished/);
    assert.match(says(checkPage(page('/food', 'Chana by Flipkart Grocery'))), /names a shop/);
    assert.match(says(checkPage(page('/', '', { headers: {} }))), /strict-transport-security[\s\S]*cross-origin-opener-policy/);
    assert.match(says(checkPage(page('/', '', { headers: { ...HEADERS, 'access-control-allow-origin': '*' } }))), /any website/);
    assert.match(says(checkPage(page('/', '', { html: '<p>hi</p>' }))), /no description[\s\S]*no picture/);
    assert.match(says(checkPage(page('/', '', { status: 500 }))), /answers 500/);
  });

  const good = [
    page('/', 'Get 10% off your first order, up to $9'),
    page('/shipping', 'Food: 7 to 12 delivery days. Damaged: ask for a replacement from your order page'),
    page('/contact', 'help@example.test New Jersey, USA'),
    page('/terms', 'Prices are in US dollars.'),
  ];
  it('finds promises that disagree and settings that emptied a page', () => {
    assert.deepEqual(checkTogether(good), []);
    const bad = [
      page('/', '10% off your first order'),
      page('/shipping', 'Food can come back', { html: page('/', '').html }),
      page('/contact', ''),
      page('/terms', 'Every order saves 5% of what its pieces cost. Unworn clothing can come back'),
    ];
    assert.match(says(checkTogether(bad)), /same description as \/[\s\S]*does not say the offer[\s\S]*5% saving[\s\S]*damaged piece[\s\S]*still promises a return[\s\S]*delivery days[\s\S]*no email/);
  });

  it('says one problem once, with the pages that have it', () => {
    const f = grouped(['/', '/a', '/b', '/c'].map((where) => ({ level: 'fail' as const, where, what: 'is missing the x header' })));
    assert.deepEqual(f, [{ level: 'fail', what: 'is missing the x header', where: '4 pages (/, /a, /b, …)' }]);
  });

  it('many foods on a nutrient claim fail the night, a few are only listed', () => {
    const rows = (n: number): ReturnType<typeof readFeed> => readFeed([HEAD, ...Array.from({ length: n }, (_, i) => row(`Bar ${i} 5g Protein`, '0.90'))].join('\n'));
    assert.equal(checkFeed(rows(20), 0)[0]!.level, 'fail');
    assert.equal(checkFeed(rows(3), 0)[0]!.level, 'note');
  });

  it('judges the whole catalogue from one file', () => {
    const rows = readFeed([HEAD, row('Haldiram Bhujia 200 g', '4.20'), row('Tata Sampann Haldi 27g Protein 500 g', '1.20')].join('\n'));
    assert.deepEqual(checkFeed(rows, 2), []);
    const bad = readFeed(
      [HEAD, row('Ritebite Chips 5g Protein', '0.42'), row('Naru', '1031.87'), row('Chana by Flipkart Grocery', '15.10'), row('Masala Weight:', '3.00'), row('Naru', '1031.87')].join('\n'),
    );
    const found = says(checkFeed(bad, 10));
    for (const rule of [/only 5 listings/, /1 listings name a shop/, /2 names end/, /nutrient claim/, /under \$0\.60/, /2 listings cost more/, /look like another/]) assert.match(found, rule);
  });
});
