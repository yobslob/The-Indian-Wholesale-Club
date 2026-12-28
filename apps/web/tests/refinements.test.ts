import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { browseHref, inStatePage, parseBrowseQuery, stateType } from '../features/catalog/browse-query';
import { guideKey, loadGuide } from '../features/catalog/guides';
import { markdownFrom, type PreviousPrice } from '../features/catalog/previous-price';
import { inTraditionOrder } from '../features/catalog/traditions';
import { kindsShown } from '../features/regions/state-shelves';
import { storyOf, storyPicks } from '../features/regions/stories';

describe('an old price beside a new one (D-247)', () => {
  const before: PreviousPrice = { variantId: 'a', cents: 899, basis: '250 g', market: 'us', currency: 'USD', lastSoldAt: '2026-12-01' };
  const now = { variantId: 'a', cents: 699, basis: '250 g', market: 'us' };
  it('shows when it is the same option, amount and country, and higher', () => assert.equal(markdownFrom(before, now), 899));
  it('is nothing without a record', () => assert.equal(markdownFrom(undefined, now), null));
  it('is nothing for another option, pack or country, or when it is not higher', () => {
    assert.equal(markdownFrom(before, { ...now, variantId: 'b' }), null);
    assert.equal(markdownFrom(before, { ...now, basis: '500 g' }), null);
    assert.equal(markdownFrom(before, { ...now, market: 'ca' }), null);
    assert.equal(markdownFrom(before, { ...now, cents: 899 }), null);
    assert.equal(markdownFrom(before, { ...now, cents: 999 }), null);
  });
});

describe('category guides (D-247)', () => {
  it("a sub-category shows its own guide or none, never its category's", () => {
    assert.equal(guideKey({ category: 'pickles-and-chutneys' }), 'pickles-and-chutneys');
    assert.equal(guideKey({ category: 'pickles-and-chutneys', sub: 'mango-pickles' }), 'mango-pickles');
    assert.equal(guideKey({ category: 'pickles-and-chutneys', sub: 'chutneys' }), null);
    assert.equal(guideKey({ category: 'sweets' }), null);
  });
  it('types no price, fee or day, and links only inside the store', async () => {
    for (const key of ['pickles-and-chutneys', 'mango-pickles']) {
      const words = JSON.stringify(await loadGuide(key));
      assert.doesNotMatch(words, /\$\s?\d|\bdelivery days?\b|https?:/);
    }
  });
});

describe('state pages (D-247)', () => {
  it('the plain address is what its story opens on; an old link with a filter and no kind is still Clothing', () => {
    assert.equal(stateType('', 'food'), 'food');
    assert.equal(stateType('?type=clothing', 'food'), 'clothing');
    assert.equal(stateType('?category=sarees', 'food'), 'clothing');
    const q = inStatePage(parseBrowseQuery({}), 'andhra-pradesh', 'food');
    assert.equal(browseHref('food', q), '/states/andhra-pradesh');
    assert.equal(browseHref('clothing', q), '/states/andhra-pradesh?type=clothing');
    assert.equal(browseHref('clothing', { ...q, category: 'sarees' }), '/states/andhra-pradesh?category=sarees');
    assert.equal(browseHref('food', { ...q, category: 'sweets' }), '/states/andhra-pradesh?type=food&category=sweets');
  });
  it('leads with the kinds its story names, and only those the state has', () => {
    const kinds = [
      { product_type: 'food' as const, slug: 'sweets', name: 'Sweets', count: 3 },
      { product_type: 'clothing' as const, slug: 'sarees', name: 'Sarees', count: 9 },
    ];
    assert.deepEqual(kindsShown(kinds, ['pickles-and-chutneys', 'sweets']).map((k) => k.slug), ['sweets']);
    assert.deepEqual(kindsShown(kinds).map((k) => k.slug), ['sweets', 'sarees']);
  });
  it('an openly licensed opening carries its credit, and a state without a file asks for nothing', () => {
    for (const slug of ['andhra-pradesh', 'punjab']) assert.ok(storyOf(slug)?.opening?.credit?.licence_url);
    assert.deepEqual(storyPicks(storyOf('kerala')), []);
    assert.equal(new Set(storyPicks(storyOf('andhra-pradesh'))).size, storyPicks(storyOf('andhra-pradesh')).length);
  });
});

it('traditions stand in one order, whichever has more', () => {
  const sub = (slug: string, count: number) => ({ slug, name: slug, category_slug: 'pooja-and-spiritual', count, image_path: null });
  assert.deepEqual(inTraditionOrder([sub('faith-buddhist', 90), sub('showpieces', 5), sub('faith-hindu', 2)]).map((s) => s.slug), ['faith-hindu', 'faith-buddhist']);
});
