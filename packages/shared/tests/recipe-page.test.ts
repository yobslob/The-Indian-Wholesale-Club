import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { chosenOf, picksTotal, shortName, startPicks, stepIngredients, toolListings, toolsFor } from '../src/domain';

const rice = { suggest: true, options: [{ variant_id: 'r1' }, { variant_id: 'r2' }] };
const chilli = { suggest: true, options: [{ variant_id: 'c1' }, { variant_id: 'c2' }] };
const dried = { suggest: false, options: [{ variant_id: 'm1' }] };
const tools = { suggest: false, options: [{ variant_id: 't1' }] };
const price = (id: string): number | null => ({ r1: 1519, r2: 1538, c1: 364, c2: 390, m1: 357, t1: 5685 })[id] ?? null;
const all = ['r1', 'r2', 'c1', 'c2', 'm1', 't1'];

describe('what is chosen on a recipe (D-254)', () => {
  it('starts with the pick of each ingredient; tools and stand-ins with nothing', () => {
    assert.deepEqual(startPicks([rice, chilli, dried, tools], {}), { r1: 1, c1: 1 });
  });
  it('suggests nothing for an ingredient the bag already has, whichever product it is', () => {
    assert.deepEqual(startPicks([rice, chilli], { r2: 3 }), { c1: 1 });
  });
  it('several products of one ingredient, each with its own quantity', () => {
    const t = picksTotal(all, { r1: 2, r2: 1, c1: 1 }, {}, price);
    assert.equal(t.cents, 2 * 1519 + 1538 + 364);
    assert.equal(t.products, 3);
    assert.deepEqual(t.toAdd, [{ id: 'r1', quantity: 2 }, { id: 'r2', quantity: 1 }, { id: 'c1', quantity: 1 }]);
  });
  it('nothing chosen is nothing to pay and nothing to add', () => {
    assert.deepEqual(picksTotal(all, {}, {}, price), { products: 0, cents: 0, inBag: 0, toAdd: [] });
    assert.deepEqual(picksTotal(all, { r1: 0 }, {}, price).toAdd, []);
  });
  it('a product in the bag counts as the bag has it and is not added again', () => {
    const t = picksTotal(all, { r1: 1, c1: 1 }, { r1: 4 }, price);
    assert.equal(chosenOf('r1', { r1: 1 }, { r1: 4 }), 4);
    assert.equal(t.cents, 4 * 1519 + 364);
    assert.equal(t.inBag, 1);
    assert.deepEqual(t.toAdd, [{ id: 'c1', quantity: 1 }]);
  });
  it('a tool counts only once it is chosen', () => {
    assert.equal(picksTotal(all, { r1: 1 }, {}, price).cents, 1519);
    assert.equal(picksTotal(all, { r1: 1, t1: 1 }, {}, price).cents, 1519 + 5685);
  });
  it('one product under two ingredients is one choice', () => {
    assert.equal(picksTotal(['c1', 'c1'], { c1: 1 }, {}, price).cents, 364);
  });
});

describe('a listing’s short name', () => {
  for (const [name, heading, want] of [
    ['Daawat Biryani Pure Basmati Rice (Extra Long Grain)', 'Basmati rice', 'Daawat Biryani Pure'],
    ['Everest Chaat Masala', 'Chaat masala', 'Everest'],
    ['bb Royal Bay Leaf/Tej Patta', 'Bay leaf', 'bb Royal'],
    ['TMI COLMAN Kaali Sarson/Mustard Seeds', 'Mustard seeds', 'TMI COLMAN Kaali Sarson'],
    ['Kashmiri Red Chilli Whole (Without Stem)', 'Kashmiri chilli', 'Kashmiri Red Chilli Whole'],
    ['Dried Mint Leaves, Culinary Grade Sukha Pudina', 'Dried mint leaves', 'Dried Mint Leaves'],
    ['FORTUNE Gram Flour - Besan, 500g Pouch', 'Besan', 'FORTUNE Gram Flour'],
    ['Stainless Steel Kadai 24cm', '', 'Stainless Steel Kadai 24cm'],
  ] as const)
    it(name, () => assert.equal(shortName(name, heading), want));
});

describe('the tools a recipe asks for', () => {
  const t = (name: string, ...steps: string[]) => toolsFor(name, steps.map((text) => ({ text })));
  it('reads them from the steps', () => {
    assert.deepEqual(t('Dal Tadka', 'Pressure cook both dals with turmeric and salt.', 'Fry onion and tomato, add the dal and simmer.'), ['pressure-cooker', 'kadai', 'ladle']);
    assert.ok(t('Koki', 'Knead stiff with water.', 'Roll thick rounds and prick them.', 'Cook slowly on a tawa with ghee.').includes('rolling-pin'));
    assert.ok(t('Chicken Biryani', 'Boil the rice.').includes('pot'));
  });
  it('shallow frying wants a frying pan, not a kadai; rolling in crumbs is no rolling pin', () => {
    const tikki = t('Aloo Tikki', 'Shape tikkis and shallow-fry until crisp.', 'Roll in breadcrumbs.');
    assert.ok(tikki.includes('frying-pan') && !tikki.includes('kadai') && !tikki.includes('rolling-pin'));
  });
  it('a dish that needs none has none', () => assert.deepEqual(t('Thandai', 'Chill.'), []));
  it('one of each before a second of any, never a third', () => {
    const l = ['kadai', 'kadai', 'kadai', 'board'].map((tool, i) => ({ tool, i }));
    assert.deepEqual(toolListings(['kadai', 'board'], l).map((x) => x.i), [0, 3, 1]);
  });
});

describe('a step’s ingredients', () => {
  const lines = [
    { label: 'Basmati rice', amount: '2 cups' }, { label: 'Saffron', amount: 'a pinch' }, { label: 'Fried onions', amount: '1 cup' },
    { label: 'Onions', amount: '2' }, { label: 'Biryani masala', amount: '3 tbsp' }, { label: 'Yogurt', amount: '1 cup' }];
  const got = stepIngredients(
    [{ text: 'Soak the rice for 30 minutes. Soak the saffron.' }, { text: 'Mix with yogurt, biryani masala and half the fried onions.' },
      { text: 'Fry the sliced onions.' }, { text: 'Layer the rice; top with the rest of the fried onions.' }], lines).map((s) => s.map((l) => l.label));
  it('each where it is first used, and fried onions are not onions', () => {
    assert.deepEqual(got, [['Basmati rice', 'Saffron'], ['Fried onions', 'Biryani masala', 'Yogurt'], ['Onions'], []]);
  });
});
