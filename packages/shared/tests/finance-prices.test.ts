import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// @ts-expect-error a plain script module (scripts/ has no types)
import { matchRows, plan, previewCents, sheetRows } from '../../../scripts/lib/finance-prices-match.mjs';

type Listing = { id: string; name: string; price_auto: boolean; markup_pct: number | null; shop_price_paise: number; options: { shop_price_paise: number; weight_g: number }[] };
const listing = (id: string, name: string, inr: number, g: number, over: Partial<Listing> = {}): Listing => ({
  id, name, price_auto: true, markup_pct: null, shop_price_paise: inr * 100, options: [{ shop_price_paise: inr * 100, weight_g: g }], ...over,
});
const row = (name: string, inr: number, g: number, markup: string): Record<string, string> => ({ row: '2', name, shop_inr: String(inr), weight_g: String(g), pct: markup, final_usd: '' });
const run = (rows: Record<string, string>[], listings: Listing[], type = 'clothing') =>
  plan(matchRows(sheetRows(rows, type), listings)) as { lines: { verdict: string }[]; setMarkups: { id: string; markup_pct: number | null }[]; setAuto: string[] };

describe("finance's prices onto the store (D-237)", () => {
  it('prices a row to the cent as the sheets do', () => {
    assert.equal(previewCents(229900, 1500, false, 20, 92, 'clothing'), 7245); // Beige Tie Up Waist Coat Suit Set, $72.45
    assert.equal(previewCents(89900, 620, false, 10, 92, 'home'), 2677); // the home sheet's worked example, $26.77
  });

  it('100% is the divisor’s own price for home, and a price of its own for clothing', () => {
    assert.deepEqual(run([row('Diya', 100, 200, '100')], [listing('a', 'Diya', 100, 200)], 'home').setMarkups, []);
    assert.deepEqual(run([row('Kurta', 100, 200, '100')], [listing('a', 'Kurta', 100, 200)]).setMarkups, [{ id: 'a', markup_pct: 100 }]);
  });

  it('food has a margin on its price, in a field of its own; 20% is the divisor’s own price (D-238)', () => {
    assert.equal(previewCents(24800, 1000, false, 25, 92, 'food'), 3298);
    assert.equal(previewCents(24800, 1000, false, null, 92, 'food'), 3092);
    const two = [listing('a', 'Mango Pickle', 100, 200), listing('b', 'Bhujia', 100, 200)];
    assert.deepEqual(run([row('Mango Pickle', 100, 200, '30'), row('Bhujia', 100, 200, '20')], two, 'food').setMarkups, [{ id: 'a', price_margin_pct: 30 }]);
  });

  it('two listings of one name are told apart by shop ₹, then weight', () => {
    const two = [listing('a', 'Cotton Saree', 500, 400), listing('b', 'Cotton Saree', 900, 400), listing('c', 'Cotton Saree', 900, 700)];
    const { setMarkups } = run([row('Cotton Saree', 500, 400, '20'), row('Cotton Saree', 900, 400, '35'), row('Cotton Saree', 900, 700, '250')], two);
    assert.deepEqual(setMarkups, [{ id: 'a', markup_pct: 20 }, { id: 'b', markup_pct: 35 }, { id: 'c', markup_pct: 250 }]);
  });

  it('what it cannot tell apart stays as it is; one name wanting one markup needs no telling apart', () => {
    const two = [listing('a', 'Cotton Saree', 510, 400), listing('b', 'Cotton Saree', 910, 400)];
    const unclear = run([row('Cotton Saree', 500, 400, '20'), row('Cotton Saree', 900, 400, '35')], two);
    assert.deepEqual([unclear.lines.map((l) => l.verdict), unclear.setMarkups], [['ambiguous', 'ambiguous'], []]);
    assert.equal(run([row('Cotton Saree', 500, 400, '20'), row('Cotton Saree', 900, 400, '20')], two).setMarkups.length, 2);
    assert.deepEqual(run([row('Same', 1, 1, '110'), row('Same', 1, 1, '115')], [listing('a', 'Same', 1, 1)]).setMarkups, []);
  });

  it('finds a listing by its old name or its tidied one', () => {
    const r = { ...row('Diya Set of', 100, 200, '20'), tidy: 'Diya' };
    assert.equal(run([r], [listing('a', 'Diya Set of', 100, 200)]).setMarkups.length, 1);
    assert.equal(run([r], [listing('a', 'Diya', 100, 200)]).setMarkups.length, 1);
  });

  it('finds a name Excel or the store changed a little; replaces a hand-set price; leaves a row with no final price', () => {
    const got = run([row("Barni Tales' Jar", 100, 200, '20'), row('Traditional', 999, 490, '')], [listing('a', "'Barni Tales' Jar |", 100, 200, { price_auto: false }), listing('b', 'Traditional', 999, 490)]);
    assert.deepEqual([got.lines.map((l) => l.verdict), got.setAuto, got.setMarkups], [['match, was set by hand', 'no final price'], ['a'], [{ id: 'a', markup_pct: 20 }]]);
  });
});
