import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { describe, it } from 'node:test';

import { infoBlocks } from '@repo/shared/info';

import { bagChanges, cleanHref, gaIds, isPrivatePath, mayMeasure, safeReferrer, scrub, worth, type Piece } from '../lib/analytics';
import { platformOf, SHORT_LINKS, withPlatform } from '../lib/platform';

describe('where Google Analytics records nothing (D-228)', () => {
  for (const path of ['/login', '/signup', '/account', '/account/addresses', '/cart', '/checkout', '/checkout/success', '/orders/lookup', '/orders/IWC-1'])
    it(`${path}: private`, () => assert.equal(isPrivatePath(path), true));
  for (const path of ['/', '/food', '/states/kerala/a-piece', '/recipes', '/search', '/privacy', '/cartoons'])
    it(`${path}: counted`, () => assert.equal(isPrivatePath(path), false));
});

describe('the referrer Google gets (D-228)', () => {
  const us = 'https://shop.test';
  it('a private page of ours is only the site, its address never sent', () => {
    assert.equal(safeReferrer(`${us}/checkout/success?payment_intent_client_secret=x`, us), `${us}/`);
    assert.equal(safeReferrer(`${us}/orders/IWC-1`, us), `${us}/`);
  });
  it('any other page, another site and none stay as they are', () => {
    for (const r of [`${us}/food`, 'https://www.instagram.com/', 'https://shop.test.example/cart', '']) assert.equal(safeReferrer(r, us), r);
  });
});

describe('who it never loads for (D-228)', () => {
  it('loads in the US, India, Canada and Australia', () => {
    for (const zone of ['America/New_York', 'Asia/Kolkata', 'America/Toronto', 'Australia/Sydney', ''])
      assert.equal(mayMeasure(zone, false), true, zone);
  });
  it('stays off in Europe, its islands and its overseas regions', () => {
    for (const zone of ['Europe/London', 'Europe/Paris', 'Atlantic/Canary', 'Atlantic/Reykjavik', 'Asia/Nicosia', 'Indian/Reunion'])
      assert.equal(mayMeasure(zone, false), false, zone);
  });
  it('stays off for Global Privacy Control', () => assert.equal(mayMeasure('America/New_York', true), false));
});

describe('the privacy page says what the site does (D-228)', () => {
  const text = (google = false, vercel = false): string => JSON.stringify(infoBlocks('privacy', { metrics: { google, vercel } }));
  it('with neither (the app): no analytics trackers', () => {
    for (const t of [text(), JSON.stringify(infoBlocks('privacy', {}))]) {
      assert.match(t, /no advertising or analytics trackers/);
      assert.doesNotMatch(t, /Google|also counts visits/);
    }
  });
  it('names each one that is on, and only those', () => {
    assert.match(text(true), /Google Analytics/);
    assert.doesNotMatch(text(true), /or analytics trackers|also counts visits/);
    assert.match(text(false, true), /Vercel, which runs the website, also counts visits/);
    assert.doesNotMatch(text(false, true), /or analytics trackers|Google/);
  });
});

describe('what no metric is ever told (D-223)', () => {
  const us = 'https://shop.test';
  it('a private page loses its query, order number and piece; a store page keeps its filters; no page keeps a #fragment', () => {
    assert.equal(cleanHref(`${us}/orders/IWC-1042?email=a@b.co`), `${us}/orders/number`);
    assert.equal(cleanHref(`${us}/orders/lookup`), `${us}/orders/lookup`);
    assert.equal(cleanHref(`${us}/checkout/success?payment_intent_client_secret=x`), `${us}/checkout/success`);
    assert.equal(cleanHref(`${us}/account/reviews/8c1f`), `${us}/account/reviews/piece`);
    assert.equal(cleanHref(`${us}/food?category=sweets#bag=secret`), `${us}/food?category=sweets`);
  });
  it('labels and errors lose emails and long numbers, and keep prices and sizes', () => {
    assert.equal(scrub('Failed for maa@home.in, +1 (201) 555-0134'), 'Failed for [email] [number]');
    assert.equal(scrub('Add 3 pieces to bag $16.30'), 'Add 3 pieces to bag $16.30');
  });
});

describe('which platform a visit came from (D-223)', () => {
  const us = 'https://shop.test/';
  const IG = 'Mozilla/5.0 (iPhone) AppleWebKit/605 Mobile/21A Instagram 350.0';
  const SAFARI = 'Mozilla/5.0 (iPhone) AppleWebKit/605 Version/18.0 Safari/604.1';
  it('the link says it, else the site before, else the app it opened in', () => {
    assert.equal(platformOf(`${us}?utm_source=tiktok`, 'https://www.instagram.com/', IG), 'tiktok');
    assert.equal(platformOf(`${us}?utm_source=chatgpt.com`, '', SAFARI), 'chatgpt');
    for (const [from, name] of [
      ['https://l.instagram.com/', 'instagram'], ['https://lm.facebook.com/', 'facebook'], ['https://t.co/', 'x'],
      ['https://www.google.com/', 'google'], ['https://gemini.google.com/', 'gemini'], ['https://www.perplexity.ai/', 'perplexity'],
      ['android-app://com.google.android.gm/', 'gmail'], ['https://netflix.com/', 'netflix.com'], ['https://shop.test/food', 'direct'],
    ])
      assert.equal(platformOf(us, from!, SAFARI), name, from);
    assert.equal(platformOf(us, '', IG), 'instagram');
    assert.equal(platformOf(us, '', SAFARI), 'direct');
  });
  it('an app that names no source is written into the first address, and nothing already said is overwritten', () => {
    assert.equal(withPlatform(us, '', IG), `${us}?utm_source=instagram&utm_medium=social`);
    assert.equal(withPlatform(`${us}?utm_source=email`, '', IG), `${us}?utm_source=email`);
    assert.equal(withPlatform(us, 'https://l.instagram.com/', IG), us);
    assert.equal(withPlatform(us, '', SAFARI), us);
  });
  it('the short links say the platforms the list names', async () => {
    const config = createRequire(__filename)('../next.config.js') as { redirects: () => Promise<{ source: string; destination: string; permanent: boolean }[]> };
    const rules = await config.redirects();
    for (const [short, name] of Object.entries(SHORT_LINKS)) {
      const rule = rules.find((r) => r.source === `/${short}/:path*`);
      assert.equal(rule?.destination, `/:path*?utm_source=${name}&utm_medium=social`);
      assert.equal(rule?.permanent, false);
    }
  });
});

describe('the bag, told once (D-223)', () => {
  const piece = (variantId: string, quantity: number, unitPriceCents = 423): Piece => ({
    variantId, productId: `p-${variantId}`, productName: 'aloo bhujia', regionName: null, variantLabel: '200 g', unitPriceCents, quantity, productType: 'food',
  });
  it('counts what went in and out, never a price that moved', () => {
    const { added, removed } = bagChanges([piece('a', 1), piece('b', 3)], [piece('a', 3), piece('b', 1), piece('c', 1)]);
    assert.deepEqual(added.map((p) => [p.variantId, p.quantity]), [['a', 2], ['c', 1]]);
    assert.deepEqual(removed.map((p) => [p.variantId, p.quantity]), [['b', 2]]);
    assert.deepEqual(bagChanges([piece('a', 1)], [piece('a', 1, 999)]), { added: [], removed: [] });
  });
  it('is worth its pieces, in dollars', () => {
    const w = worth([piece('a', 2), piece('b', 1, 1630)]);
    assert.equal(w.value, 24.76);
    assert.deepEqual(w.items[0], { item_id: 'p-a', item_name: 'Aloo Bhujia', item_category: 'food', item_category2: 'All India', item_variant: '200 g', price: 4.23, quantity: 2 });
  });
});

describe('the visitor numbers Google set (D-223)', () => {
  it('reads both cookie forms, and gives nothing where the tag never ran', () => {
    const client = '_ga=GA1.1.1234567890.1765800000';
    assert.deepEqual(gaIds(`a=b; ${client}; _ga_TEST=GS2.1.s1765800001$o1$g0`, 'G-TEST'), { clientId: '1234567890.1765800000', sessionId: '1765800001' });
    assert.deepEqual(gaIds(`${client}; _ga_TEST=GS1.1.1765800001.1.0`, 'G-TEST'), { clientId: '1234567890.1765800000', sessionId: '1765800001' });
    assert.deepEqual(gaIds(client, 'G-TEST'), { clientId: '1234567890.1765800000', sessionId: null });
    assert.equal(gaIds('_ga=anything; sb-x-auth-token=y', 'G-TEST'), null);
  });
});

describe('the Content-Security-Policy opens to Google only with an ID (D-228)', () => {
  const require_ = createRequire(__filename);
  interface Rule {
    source: string;
    headers: { key: string; value: string }[];
  }
  async function policies(id: string | undefined): Promise<Record<string, string>> {
    const before = process.env.NEXT_PUBLIC_GA_ID;
    const file = require_.resolve('../next.config.js');
    try {
      if (id === undefined) delete process.env.NEXT_PUBLIC_GA_ID;
      else process.env.NEXT_PUBLIC_GA_ID = id;
      delete require_.cache[file];
      const rules = await (require_(file) as { headers: () => Promise<Rule[]> }).headers();
      return Object.fromEntries(rules.map((r) => [r.source, r.headers.find((h) => h.key === 'Content-Security-Policy')?.value ?? '']));
    } finally {
      delete require_.cache[file];
      if (before === undefined) delete process.env.NEXT_PUBLIC_GA_ID;
      else process.env.NEXT_PUBLIC_GA_ID = before;
    }
  }
  const STORE = '/((?!admin/import).*)';

  it('no ID: Google is in no policy', async () => {
    for (const value of Object.values(await policies(undefined))) assert.doesNotMatch(value, /google/);
  });
  it('an ID: the store may load and reach it, the admin may not', async () => {
    const csp = await policies('G-TEST123456');
    assert.match(csp[STORE]!, /script-src[^;]*googletagmanager\.com/);
    assert.match(csp[STORE]!, /connect-src[^;]*google-analytics\.com/);
    for (const admin of ['/admin/:path*', '/admin/import']) assert.doesNotMatch(csp[admin]!, /google/);
  });
  it('a GTM container in its place stops the build', async () => {
    await assert.rejects(policies('GTM-ABC1234'), /measurement ID/);
  });
});
