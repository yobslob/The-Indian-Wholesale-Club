import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { FIRST_ORDER_WORDS } from '@repo/shared/domain';
import { cancelSentence, INFO_PAGES, infoBlocks, standardShipping, taxSentence } from '@repo/shared/info';

import { blocksText } from '../lib/json-ld';

import type { StorePolicy } from '@repo/db/store';

const policy: StorePolicy = {
  shipping_flat_cents: 0,
  free_shipping_min_cents: null,
  bulk_saving_from_cents: 9999,
  min_order_cents: null,
  delivery_days_min: 12,
  delivery_days_max: 16,
  food_delivery_days_min: 7,
  food_delivery_days_max: 7,
  us_delivery_days_min: 3,
  us_delivery_days_max: 7,
  fx: { ca: null, au: null, nz: null, sg: null },
  cancel_fee_pct: 0,
  replace_days: null,
  replace_fee_cents: null,
  tax: [{ state: 'NJ', rate_pct: 6.625, clothing: false, food: false, general: true }],
  save_pct: null,
  business: {},
};

describe('policy text (Shipping & replacements, FAQ)', () => {
  it('names the tax state and what it does not tax (D-073)', () => {
    assert.match(taxSentence(policy.tax), /New Jersey: 6\.625%, not on clothing or food/);
    assert.equal(taxSentence([]), 'No sales tax is added to orders today.');
  });

  it('free shipping says what a smaller order pays (D-111)', () => {
    assert.equal(standardShipping(policy), 'free');
    assert.equal(
      standardShipping({ ...policy, free_shipping_min_cents: 14999 }),
      "free on orders over $149.99; a smaller order pays its parcel's shipping. Your bag shows it, and the retailer charges every order pays, before checkout",
    );
    assert.equal(standardShipping({ ...policy, shipping_flat_cents: 500, free_shipping_min_cents: 10000 }), '$5.00, free from $100.00');
    assert.equal(
      standardShipping({ ...policy, min_order_cents: 14999 }),
      'free on orders over $149.99 (the smallest order we can send)',
    ); // D-109
  });

  it('D-187: the FAQ says the delivery days from Settings and what a delivery day is; no Express anywhere', () => {
    const live = { ...policy, free_shipping_min_cents: 4999 };
    const faq = JSON.stringify(infoBlocks('faq', { policy: live }));
    assert.match(faq, /Food arrives in 7 delivery days, clothing and home & gifts in 12 to 16, counted from your order/);
    assert.match(faq, /A bag with both comes in two parcels/);
    assert.match(faq, /What is a delivery day\?/);
    assert.match(faq, /A delivery day is a working day, Monday to Friday/);
    assert.match(faq, /free on orders over \$49\.99/);
    assert.ok(faq.indexOf('When will my order arrive?') < faq.indexOf('What is a delivery day?'));
    const shipping = JSON.stringify(infoBlocks('shipping', { policy: live }));
    assert.match(shipping, /Food/);
    assert.match(shipping, /7 delivery days/);
    assert.match(shipping, /12 to 16 delivery days/);
    assert.match(shipping, /Already in the US/);
    assert.match(shipping, /A delivery day is a working day/);
    for (const text of [faq, shipping]) assert.doesNotMatch(text, /express|7-day|cycle/i);
    // other numbers in Settings change the words: nothing is typed in
    assert.match(JSON.stringify(infoBlocks('faq', { policy: { ...live, food_delivery_days_max: 9, food_delivery_days_min: 8 } })), /Food arrives in 8 to 9 delivery days/);
  });

  it('mentions the cancel fee only when there is one (D-072)', () => {
    assert.doesNotMatch(cancelSentence(policy), /minus/);
    assert.match(cancelSentence({ ...policy, cancel_fee_pct: 5 }), /minus 5% of the items/);
  });
});

describe('the pages never promise what is off, nor say they are unfinished (D-233)', () => {
  const text = (slug: Parameters<typeof infoBlocks>[0], over: Partial<Parameters<typeof infoBlocks>[1]> = {}): string =>
    blocksText(infoBlocks(slug, { policy, countries: 215, ...over }));

  it('the Terms state a saving only while there is one, at its own %', () => {
    assert.doesNotMatch(text('terms'), /saving|UPI|rupees/i);
    assert.match(text('terms', { policy: { ...policy, save_pct: 5 } }), /Your 5% saving.*saves 5% of/);
    assert.match(text('terms', { policy: { ...policy, save_pct: 3 } }), /saves 3% of/);
  });

  it('no page is a placeholder, with nothing filled in at all', () => {
    for (const { slug } of INFO_PAGES) {
      const said = text(slug, { email: null });
      assert.doesNotMatch(said, /coming soon|being written|to fill|lorem|undefined|null/i, slug);
      assert.ok(said.length > 120, `${slug}: ${said.length} letters`);
    }
  });

  it('Contact and About show what Settings has, and Settings wins over the site’s own address', () => {
    const business = { support_email: 'help@example.test', about_text: 'First.\n\nSecond.' };
    assert.match(text('contact', { email: 'old@example.test', business }), /help@example\.test.*New Jersey, USA/);
    assert.doesNotMatch(text('contact', { email: 'old@example.test', business }), /old@/);
    assert.equal(infoBlocks('about', { business }).length, 2);
  });

  it('About tells the story, and no page gives a phone, a street or a person (D-234)', () => {
    assert.match(text('about'), /brothers and sisters.*customs.*all our brothers and sisters.*215 countries.*New Jersey, USA/);
    for (const { slug } of INFO_PAGES) assert.doesNotMatch(text(slug, { email: 'help@example.test' }), /\+1|\(\d{3}\)|\bNJ\b|legal name|LLC|founder/i, slug);
  });

  it('damaged or wrong is replaced free, another size or colour for a handling fee, and no page promises a return (D-235)', () => {
    for (const slug of ['shipping', 'faq'] as const) {
      assert.match(text(slug), /ask for a replacement from your order page, and tell us what is wrong\. There is nothing to pay\./);
      assert.match(text(slug), /size or colour you need\. Exchanging it across the sea has an overseas handling fee\. We email you the amount first\. Nothing is charged until you say yes/);
      const set = text(slug, { policy: { ...policy, replace_fee_cents: 1900, replace_days: 10 } });
      assert.match(set, /within 10 days of delivery, and tell us what is wrong\. There is nothing to pay/);
      assert.match(set, /overseas handling fee of \$19\.00\. Nothing/);
      assert.equal(set.match(/handling fee/g)?.length, 1); // once, for the size or colour alone
    }
    for (const { slug } of INFO_PAGES) assert.doesNotMatch(text(slug), /\breturn(s|ed|ing)?\b|final sale|can come back/i, slug);
  });
});

describe('one source for each claim (D-233)', () => {
  const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
  const sources = (dir: string): string[] =>
    readdirSync(new URL(dir, import.meta.url), { recursive: true, encoding: 'utf8' })
      .filter((f) => /\.tsx?$/.test(f))
      .map((f) => `${dir}/${f.replace(/\\/g, '/')}`);
  // comments may name the figures; words customers read may not
  const code = (path: string): string => read(path).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

  it('the offer and the delivery area are written in claims.ts alone', () => {
    const files = [...sources('../app'), ...sources('../features'), ...sources('../lib')].filter((f) => !f.includes('/admin/'));
    const offers = files.filter((f) => /10% off|10%\s+off|10% OFF/i.test(code(f)));
    const places = files.filter((f) => /delivered worldwide|the US and most of the world|the UK, Australia and most of the world/i.test(code(f)));
    assert.deepEqual(offers, []);
    assert.deepEqual(places, []);
    assert.equal(FIRST_ORDER_WORDS.full, '10% off your first order, up to $9');
  });

  it('every page a search engine keeps has its own description', () => {
    const pages = sources('../app/(store)').filter((f) => f.endsWith('/page.tsx') && !f.includes('/@info/'));
    // a page kept out of search needs none; these read theirs from a list of their own
    const elsewhere = ['/page.tsx', '/recipes/[slug]/page.tsx', '/account/orders/page.tsx'].map((p) => `../app/(store)${p}`);
    const without = pages.filter((f) => !/description|robots/.test(read(f)) && !elsewhere.includes(f));
    assert.deepEqual(without, []);
  });
});
