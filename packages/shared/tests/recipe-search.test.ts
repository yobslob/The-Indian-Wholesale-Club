import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { recipeQueryWords, searchRecipes } from '../src/domain';

const shelf = [
  {
    slug: 'palak-paneer',
    name: 'Palak Paneer',
    region_name: 'Punjab',
    kind: 'Dinner',
    words: 'garam masala kasuri methi paneer',
  },
  {
    slug: 'aloo-methi',
    name: 'Aloo Methi',
    region_name: null,
    kind: 'Dinner',
    words: 'kasuri methi jeera turmeric',
  },
  {
    slug: 'paneer-tikka',
    name: 'Paneer Tikka',
    region_name: 'Punjab',
    kind: 'Snacks',
    words: 'tandoori masala paneer',
  },
  {
    slug: 'masala-chai',
    name: 'Masala Chai',
    region_name: null,
    kind: 'Chai & drinks',
    words: 'chai masala tea leaves',
  },
  {
    slug: 'mirchi-bajji',
    name: 'Mirchi Bajji',
    region_name: 'Telangana',
    kind: 'Snacks',
    words: 'besan green chillies',
  },
];
const slugs = (q: string): string[] => searchRecipes(shelf, q).map((r) => r.slug);

describe('finding recipes (D-216)', () => {
  it('finds a dish by its name first, then by its ingredients', () => {
    assert.deepEqual(slugs('paneer'), ['palak-paneer', 'paneer-tikka']);
    assert.deepEqual(slugs('methi'), ['aloo-methi', 'palak-paneer']);
    assert.deepEqual(slugs('kasuri methi'), ['aloo-methi', 'palak-paneer']);
  });

  it('needs every typed word, each at the start of a word', () => {
    assert.deepEqual(slugs('paneer tikka'), ['paneer-tikka']);
    assert.deepEqual(slugs('pan'), ['palak-paneer', 'paneer-tikka']);
    assert.deepEqual(slugs('aneer'), []);
  });

  it('reads plurals, case and the words that say nothing', () => {
    assert.deepEqual(slugs('Chilli'), ['mirchi-bajji']);
    assert.deepEqual(slugs('how to make masala chai recipe'), ['masala-chai']);
    assert.deepEqual(recipeQueryWords('the recipes'), []);
  });

  it('finds by state and kind too, and keeps the shelf order on a tie', () => {
    assert.deepEqual(slugs('punjab'), ['palak-paneer', 'paneer-tikka']);
    assert.deepEqual(slugs('drinks'), ['masala-chai']);
    assert.deepEqual(slugs('all of india methi'), ['aloo-methi']);
  });

  it('caps the list and finds nothing for nothing', () => {
    assert.equal(searchRecipes(shelf, 'masala', 1).length, 1);
    assert.deepEqual(slugs('   '), []);
    assert.deepEqual(slugs('saree'), []);
  });
});

it('a recipe cached without its words is found by its name, never a crash', () => {
  const old = [{ slug: 'naan', name: 'Butter Garlic Naan', region_name: null, kind: 'Breads', words: null }];
  assert.deepEqual(
    searchRecipes(old, 'naan').map((r) => r.slug),
    ['naan'],
  );
  assert.deepEqual(searchRecipes(old, 'maida'), []);
});
