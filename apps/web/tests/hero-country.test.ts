/** D-250: the country at the end of Home's line, written before the first paint, is the name the page itself writes. */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { countryWords } from '@repo/shared/domain';

import { HERO_COUNTRY_SCRIPT } from '../features/home/hero-country-script';

/** What the script writes at the line's end. */
function run(market: string, sure = true): string {
  const where = { textContent: '' };
  const document = { documentElement: { dataset: sure ? { market, marketSure: '' } : { market } }, querySelector: () => where };
  new Function('document', HERO_COUNTRY_SCRIPT)(document);
  return where.textContent;
}

describe("the line's country", () => {
  it('is the same name as countryWords, for every country there is', () => {
    const letters = [...'abcdefghijklmnopqrstuvwxyz'];
    const names = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });
    const codes = letters.flatMap((a) => letters.map((b) => a + b)).filter((c) => names.of(c.toUpperCase()));
    assert.ok(codes.length > 200);
    for (const code of codes) assert.equal(run(code), ` in ${countryWords(code)}`, code);
  });

  it('says Singapore in Singapore, and no country while it is not known', () => {
    assert.equal(run('sg'), ' in Singapore');
    assert.equal(run('us', false), '');
  });
});
