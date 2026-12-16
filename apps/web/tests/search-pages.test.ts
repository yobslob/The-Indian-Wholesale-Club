import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { countryWords } from '@repo/shared/domain';
import { infoBlocks, type InfoPolicy } from '@repo/shared/info';

import { feedRow, HEADER, type FeedProduct } from '../app/feeds/google.tsv/feed';
import { CATEGORY_PATHS, GUIDE_ENTRIES } from '../app/sitemaps/sitemap-data';
import { GUIDES } from '../features/guides';
import { blocksText, faqJsonLd, returnPolicy } from '../lib/json-ld';
import { listWords } from '../lib/seo-categories';

const policy: InfoPolicy = {
  shipping_flat_cents: 0,
  free_shipping_min_cents: 4999,
  min_order_cents: null,
  delivery_days_min: 12,
  delivery_days_max: 16,
  food_delivery_days_min: 7,
  food_delivery_days_max: 12,
  us_delivery_days_min: null,
  us_delivery_days_max: null,
  cancel_fee_pct: 0,
  return_claim_days: 7,
  return_tiers: [{ days: 7, kept_pct: 15 }, { days: 30, kept_pct: 50 }],
  tax: [],
};

describe('the Merchant Center file (D-223)', () => {
  const BASE = 'https://shop.test';
  const piece = (over: Partial<FeedProduct> = {}): FeedProduct => ({
    id: 'p1',
    slug: 'aloo-bhujia',
    name: 'aloo bhujia',
    summary: 'Crisp\tand\npeppery.',
    product_type: 'food',
    region_slug: 'rajasthan',
    region_name: 'Rajasthan',
    category_name: 'Snacks & Namkeen',
    made_in_india: true,
    primary_image_path: 'products/p1/s/abc.jpg',
    store_variants: [
      { price_cents: 305, available: 0, heavy_cents: 0 },
      { price_cents: 423, available: 4, heavy_cents: 0 },
    ],
    ...over,
  });
  const read = (p: FeedProduct): Record<string, string> => {
    const cells = feedRow(p, BASE)!.split('\t');
    const names = HEADER.split('\t');
    assert.equal(cells.length, names.length);
    return Object.fromEntries(names.map((n, i) => [n, cells[i]!]));
  };

  it('says the price, stock and page a customer finds, in one clean row', () => {
    const r = read(piece());
    assert.equal(r.title, 'Aloo Bhujia');
    assert.equal(r.description, 'Crisp and peppery.');
    assert.equal(r.price, '4.23 USD'); // the lowest in stock, as the page opens
    assert.equal(r.availability, 'in_stock');
    assert.match(r.link!, /^https:\/\/shop\.test\/states\/rajasthan\/aloo-bhujia\?utm_source=google/);
    assert.match(r.image_link!, /\/media\/jpeg\/.+\?w=1200$/);
    assert.equal(r.shipping_label, 'food');
  });
  it('sold out is out_of_stock, and a piece made elsewhere is never called Made in India (D-171)', () => {
    assert.equal(read(piece({ store_variants: [{ price_cents: 305, available: 0, heavy_cents: 0 }] })).availability, 'out_of_stock');
    assert.match(read(piece({ summary: null })).description!, /Made in India, from Rajasthan/);
    assert.doesNotMatch(read(piece({ summary: null, made_in_india: false })).description!, /Made in India/);
  });
  it('leaves out what it cannot say truly: no photo, no option, a second charge (D-155)', () => {
    assert.equal(feedRow(piece({ primary_image_path: null }), BASE), null);
    assert.equal(feedRow(piece({ store_variants: [] }), BASE), null);
    assert.equal(feedRow(piece({ store_variants: [{ price_cents: 10870, available: 2, heavy_cents: 6521 }] }), BASE), null);
  });
});

describe('the guides (D-223)', () => {
  const textOf = (g: (typeof GUIDES)[number], p = policy): string => [g.title, g.description, blocksText(g.blocks(p))].join(' ');

  it('have their own address, title and description each, short enough for a search result', () => {
    assert.equal(new Set(GUIDES.map((g) => g.slug)).size, GUIDES.length);
    assert.equal(new Set(GUIDES.map((g) => g.title)).size, GUIDES.length);
    for (const g of GUIDES) {
      assert.match(g.slug, /^[a-z0-9-]+$/);
      assert.ok(g.description.length <= 170, g.slug);
      assert.ok(textOf(g).split(/\s+/).length > 250, `${g.slug} is too thin to help anyone`);
    }
    assert.equal(GUIDE_ENTRIES.length, GUIDES.length + 1);
  });
  it('name no shop and no operations (D-003), and link only to pages that exist', () => {
    const open = new Set([...CATEGORY_PATHS, '/states', '/recipes', '/clothing', '/clothing?for=women', '/clothing?for=men', '/home-and-gifts', '/shipping-returns', '/faq']);
    for (const g of GUIDES) {
      assert.doesNotMatch(textOf(g), /amazon|blinkit|myntra|flipkart|zepto|supplier|the hub|air freight/i, g.slug);
      for (const [, path] of JSON.stringify(g.blocks(policy)).matchAll(/"to":"([^"]+)"/g))
        assert.ok(open.has(path!) || /^\/states\/[a-z-]+$/.test(path!), `${g.slug} → ${path}`);
    }
  });
  it('say the days, the free line and the return window from Settings, never typed in (D-008)', () => {
    const order = GUIDES.find((g) => g.slug === 'ordering-from-india')!;
    assert.match(textOf(order), /food takes 7 to 12 delivery days, and clothing and home & gifts take 12 to 16 delivery days/);
    assert.match(textOf(order), /\$49\.99/);
    const other = textOf(order, { ...policy, food_delivery_days_min: 8, food_delivery_days_max: 9, free_shipping_min_cents: 7500, return_tiers: [{ days: 21, kept_pct: 50 }] });
    assert.match(other, /8 to 9 delivery days/);
    assert.match(other, /within 21 days/);
    assert.doesNotMatch(other, /49\.99|7 to 12/);
  });
});

describe('where IWC delivers (D-224)', () => {
  const everyPage = (['how-it-works', 'faq', 'shipping-returns', 'terms'] as const).map((slug) => blocksText(infoBlocks(slug, { policy, countries: 233 }))).join(' ');
  it('no page says the US only, and the FAQ answers for any country', () => {
    assert.doesNotMatch(everyPage, /US only/);
    assert.match(everyPage, /Yes, we deliver to your country\. We deliver to 233 countries/);
    assert.match(JSON.stringify(infoBlocks('faq', { policy, countries: 233 })), /"here":"your country"/);
  });
  it('a country reads right in a sentence', () => {
    const said = { us: 'the United States', ca: 'Canada', gb: 'the United Kingdom', ae: 'the United Arab Emirates', hk: 'Hong Kong', mm: 'Myanmar', bs: 'the Bahamas', nl: 'the Netherlands', ci: 'Côte d’Ivoire' };
    for (const [code, words] of Object.entries(said)) assert.equal(countryWords(code), words);
  });
  it('every open country has its map (the flight on Home)', () => {
    const sql = readFileSync(new URL('../../../supabase/migrations/20261129090000_world_prices.sql', import.meta.url), 'utf8');
    const open = [...sql.matchAll(/\('([A-Z]{2})', '[A-Z]{3}', '(?:[^']|'')*',.*?(true|false)\)/g)].filter((m) => m[2] === 'true').map((m) => m[1]!.toLowerCase());
    assert.ok(open.length > 200);
    for (const code of open) {
      const svg = readFileSync(new URL(`../public/maps/${code}.svg`, import.meta.url), 'utf8');
      assert.match(svg, /<path d="M/, code);
      assert.ok(svg.length < 9000, `${code}: ${svg.length}`);
    }
  });
  it('every list has its own title', () => {
    assert.equal(listWords('clothing', { category: 'sarees' }).title, 'Sarees online');
    assert.equal(listWords('clothing', { category: 'sarees', from: 'Kerala' }).title, 'Sarees from Kerala');
    assert.equal(listWords('clothing', { who: 'women' }).title, 'Indian clothing for women');
    assert.equal(listWords('food', { from: 'Punjab' }).title, 'Indian food from Punjab');
  });
});

describe('data for search engines (D-223)', () => {
  it('the FAQ page gives every question it shows, with its own answer', () => {
    const faq = faqJsonLd(infoBlocks('faq', { policy })) as { mainEntity: { name: string; acceptedAnswer: { text: string } }[] };
    const arrive = faq.mainEntity.find((q) => q.name === 'When will my order arrive?');
    assert.match(arrive!.acceptedAnswer.text, /7 to 12 delivery days|Food arrives in 7 to 12/);
    assert.ok(faq.mainEntity.every((q) => q.acceptedAnswer.text.length > 0));
  });
  it('the return window is clothing’s; food is final sale; nothing is claimed for the rest', () => {
    assert.equal((returnPolicy('clothing', policy) as { merchantReturnDays: number }).merchantReturnDays, 30);
    assert.match(JSON.stringify(returnPolicy('food', policy)), /NotPermitted/);
    assert.equal(returnPolicy('home', policy), undefined);
    // D-225: from every country; Google reads at most 50
    const { applicableCountry } = returnPolicy('clothing', policy) as { applicableCountry: string[] };
    assert.ok(applicableCountry.length <= 50 && ['US', 'CA', 'GB', 'AU'].every((c) => applicableCountry.includes(c)));
    for (const slug of ['faq', 'shipping-returns'] as const) assert.match(blocksText(infoBlocks(slug, { policy })), /from your door, just as it was delivered, in every country we deliver to/);
    assert.equal(returnPolicy('clothing', { ...policy, return_tiers: [] }), undefined);
  });
});
