/**
 * The Gujarat list (D-240, `tools/sourcing-runner/targets/gujarat.csv`): every row uploads as a new target on Blinkit,
 * Amazon and Myntra, and its Must match leaves out what can't fly and gives the state only to a food named after it or
 * a handmade piece whose title names Gujarat's craft (D-004).
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { checkCategory } from '../src/sourcing/category-check';
import { parseTargetsCsv, targetMatcher, type SourcingTarget, type TargetRow } from '../src/sourcing/auto';

const folder = new URL('../../../tools/sourcing-runner/targets/', import.meta.url);
const read = (file: string) => parseTargetsCsv(readFileSync(new URL(file, folder), 'utf8'));
const { rows, errors } = read('gujarat.csv');

const target = (row: TargetRow): SourcingTarget => ({
  id: '00000000-0000-4000-8000-000000000001',
  name: row.name,
  query: row.query,
  must_match: row.must_match,
  product_type: row.product_type,
  category: row.category,
  region: row.region,
  tier: row.tier,
  sites: row.shops,
  min_price_paise: row.min_price_paise,
  max_price_paise: row.max_price_paise,
  listings: row.listings,
});
/** The row whose name starts so: the words in brackets after it only let the matcher take them. */
const rowOf = (name: string): TargetRow => {
  const found = rows.filter((r) => r.name.startsWith(`Gujarat: ${name}`));
  assert.equal(found.length, 1, `${found.length} rows start with "${name}"`);
  return found[0]!;
};
const fits = (name: string, title: string): boolean => targetMatcher(target(rowOf(name))).matches(title);

describe('the Gujarat targets', () => {
  it('uploads whole: valid patterns, the three shops, the bands of the earlier lists', () => {
    assert.deepEqual(errors, []);
    for (const r of rows) {
      assert.ok(r.name.startsWith('Gujarat: '), r.name);
      assert.ok(r.must_match && r.must_match.length <= 300, r.name);
      assert.doesNotThrow(() => new RegExp(r.must_match!, 'i'), r.name);
      assert.deepEqual(r.shops, r.product_type === 'clothing' ? ['myntra', 'amazon'] : ['blinkit', 'amazon'], r.name);
      const max = { food: 60_000, home: 90_000, clothing: 160_000 }[r.product_type];
      assert.ok(r.max_price_paise && r.max_price_paise <= max, r.name);
      assert.ok(r.region === null || r.region === 'gujarat', r.name);
    }
  });

  it('adds new targets: no name is already in another list (D-150 would only widen it)', () => {
    const names = new Set(rows.map((r) => r.name.toLowerCase()));
    assert.equal(names.size, rows.length);
    for (const file of readdirSync(folder).filter((f) => f.endsWith('.csv') && !/^gujarat/.test(f)))
      for (const r of read(file).rows) assert.ok(!names.has(r.name.toLowerCase()), `${file}: ${r.name}`);
  });

  it("gives the state to foods named after it, and to no brand the founder hasn't approved", () => {
    assert.equal(rowOf('khakhra, every').region, 'gujarat');
    assert.equal(rowOf('mohanthal').region, 'gujarat');
    for (const brand of ['Balaji', 'Gopal', 'Samrat', 'Jabsons', 'Ramdev', 'Wagh Bakri', 'Jivraj'])
      assert.equal(rowOf(brand).region, null, brand);
    assert.ok(fits('chikki', 'Peanut Chikki 200 g'));
    assert.ok(!fits('chikki', 'Lonavala Peanut Chikki 200 g'));
  });

  it('gives the state to a craft only when it is handmade and its title names it', () => {
    for (const r of rows.filter((x) => x.region === 'gujarat' && x.product_type === 'clothing')) {
      const m = targetMatcher(target(r));
      assert.ok(!m.matches('Bandhani Printed Saree'), r.name);
      assert.ok(!m.matches('Kutch Style Digital Print Kurta'), r.name);
    }
    assert.equal(rowOf('patola sarees').region, null);
    assert.equal(rowOf('bandhani sarees').region, null);
    assert.ok(fits('Kutch torans', 'Handmade Kutch Work Toran for Door'));
    assert.ok(!fits('Kutch torans', 'Rajasthani Door Toran'));
  });

  it('leaves out what cannot fly, needs a plug or spoils', () => {
    assert.ok(!fits('garbo', 'LED Garba Pot Electric'));
    assert.ok(!fits('agarbatti', 'Camphor Dhoop Cones'));
    assert.ok(!fits('kites', 'Kite with Manjha Thread'));
    assert.ok(!fits('dhokla and khaman steamers', 'Electric Dhokla Steamer'));
    assert.ok(!fits('dhokla and khaman mix', 'Dhokla Mix with Paneer'));
    assert.ok(!fits('kokum', 'Kokum Juice'));
  });

  it('files every food and home row where its own name belongs', () => {
    for (const r of rows.filter((x) => x.product_type !== 'clothing')) {
      const plain = r.name.replace(/^Gujarat: /, '').replace(/\(.*?\)/g, '');
      const fit = checkCategory(r.query, r.product_type, r.category);
      assert.equal(fit.kind, 'ok', `${plain}: ${JSON.stringify(fit)}`);
    }
  });

  it('keeps clay sold under a snack name out of food', () => {
    const kind = (name: string) => checkCategory(name, 'food', 'snacks-and-namkeen').kind;
    assert.equal(kind('Fafda Butter Clay, Traditional Indian Clay, Grey Black khane wali matti'), 'not_type');
    assert.equal(kind('Gathiya Fafda 250g | Ready to Eat Gujarati Snacks'), 'ok');
    assert.equal(kind('Punjabi Matti with Achar Masala'), 'ok');
  });
});
