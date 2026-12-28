import assert from 'node:assert/strict';
import { test } from 'node:test';

import { packAmount, packLabel, per100, samePacks, tilePack } from '../features/catalog/pack';

test('one pack has one spelling', () => {
  for (const s of ['200 g', '200g', '200gm', '200.0 Grams', '200 g (Pack of 1)', '1 pack (200 g)']) assert.equal(packLabel(s), '200 g');
  assert.equal(packLabel('1000 g'), '1 kg');
  assert.equal(packLabel('2 x 100 g'), '2 × 100 g');
  assert.equal(packLabel('100 g x 2'), '2 × 100 g');
  assert.equal(packLabel('1.5 l'), '1.5 L');
});

test('an unclear pack keeps its words and gets no price per 100 g', () => {
  for (const s of ['200 g (Pack of 2)', 'Pack of 2', 'One size', '15 pieces']) {
    assert.equal(packAmount(s), null);
    assert.equal(packLabel(s), s);
    assert.equal(per100(500, s), null);
  }
});

test('price per 100', () => {
  assert.deepEqual(per100(634, '200 g'), { cents: 317, unit: 'g' });
  assert.deepEqual(per100(675, '25 x 2 g'), { cents: 1350, unit: 'g' });
  assert.deepEqual(per100(374, '100 g'), { cents: 374, unit: 'g' }); // said on every pack, so a row compares
  assert.equal(per100(42, '5 g'), null);
  assert.equal(per100(100, null), null);
});

test('the filter joins spellings and sorts by amount', () => {
  const boxes = samePacks([
    { value: '1 kg', count: 3 },
    { value: '200g', count: 2 },
    { value: '200 g', count: 5 },
    { value: 'Pack of 2', count: 1 },
  ]);
  assert.deepEqual(boxes.map((b) => [b.label, b.count, b.values.length]), [['200 g', 7, 2], ['1 kg', 3, 1], ['Pack of 2', 1, 1]]);
});

test('no price per 100 g when the name and the pack disagree', () => {
  assert.equal(per100(491, '100 g', 'Aashirvaad Chilli Powder, 500g Pack'), null);
  assert.equal(per100(900, '200 g', 'Papad 300gm'), null);
  assert.deepEqual(per100(900, '400 g', 'Walnut 400g (200g x 2)'), { cents: 225, unit: 'g' });
  assert.deepEqual(per100(900, '200 g', 'Cookies 2 x 100 g'), { cents: 450, unit: 'g' });
  assert.deepEqual(per100(900, '200 g', 'Chips with 5g Protein'), { cents: 450, unit: 'g' });
  assert.deepEqual(per100(900, '200 g', 'Haldiram’s Bhujia'), { cents: 450, unit: 'g' });
});

test('a tile leaves out a pack its own name contradicts', () => {
  assert.equal(tilePack('100 g', 'Aashirvaad Chilli Powder, 500g Pack'), null);
  assert.equal(tilePack('500g', 'Aashirvaad Chilli Powder, 500g Pack'), '500 g');
  assert.equal(tilePack('400 g', 'Vishal Papad Moong Special'), '400 g');
  assert.equal(tilePack(null, 'Kurta'), null);
});
