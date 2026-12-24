import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { cleanTitle, parseWeight, tidyName } from '../src/sourcing';

/** D-233: the cases the database runs too (supabase/tests/quality_words.test.sql), so the two readers cannot drift apart. */
const cases = JSON.parse(readFileSync(new URL('./fixtures/quality-words.json', import.meta.url), 'utf8')) as {
  weights: { text: string; grams: number | null }[];
  names: { name: string; food: boolean; tidy: string }[];
};

describe('the words of a listing, read as the database reads them (D-233)', () => {
  for (const c of cases.weights) {
    it(`"${c.text}" states ${c.grams ?? 'no'} g`, () => assert.equal(parseWeight(c.text)?.grams ?? null, c.grams));
  }
  for (const c of cases.names) {
    it(`"${c.name}" is named "${c.tidy}"`, () => {
      assert.equal(tidyName(c.name, c.food), c.tidy);
      assert.equal(cleanTitle(c.name, { productType: c.food ? 'food' : 'home' }), c.tidy);
    });
  }
});
