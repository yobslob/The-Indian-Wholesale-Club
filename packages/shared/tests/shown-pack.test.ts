// D-221: the weight a food page shows next to its price.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { shownPack } from '../src/domain';

describe('shownPack', () => {
  it("shows the listing's weight with one option, or before a pick", () => {
    assert.equal(shownPack('400 g', 1, { label: 'One size', pack: '400 g' }), '400 g');
    assert.equal(shownPack('150 g', 3, null), '150 g');
  });
  it("shows the picked flavour's own weight", () => {
    assert.equal(shownPack('150 g', 3, { label: 'Peri Peri', pack: '80 g' }), '80 g');
  });
  it('says nothing more when the option name already says it', () => {
    assert.equal(shownPack('200 g', 2, { label: 'Mango Pickle (500 Grams)', pack: '500 g' }), null);
    assert.equal(shownPack('1 kg', 2, { label: '400.0 Grams', pack: null }), null);
  });
  it("falls back to the listing's weight when the option has none", () => {
    assert.equal(shownPack('500 g', 2, { label: '2', pack: null }), '500 g');
    assert.equal(shownPack(null, 2, { label: 'Pudina' }), null);
  });
});
