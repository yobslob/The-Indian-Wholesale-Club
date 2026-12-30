/** D-250, D-251: the country over Home's question, written before the first paint, is the name the page itself writes. */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { countryLabel } from '@repo/shared/domain';

import { HERO_COUNTRY_SCRIPT } from '../features/home/hero-country-script';

/** What the script writes beside the house. */
function run(market: string, sure = true, here?: string): string {
  const where = { textContent: '' };
  const document = { documentElement: { dataset: sure ? { market, marketSure: '' } : { market, marketHere: here } }, querySelector: () => where };
  new Function('document', HERO_COUNTRY_SCRIPT)(document);
  return where.textContent;
}

describe("the opening's country", () => {
  it('is the same name as countryLabel, for every country there is', () => {
    const letters = [...'abcdefghijklmnopqrstuvwxyz'];
    const names = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });
    const codes = letters.flatMap((a) => letters.map((b) => a + b)).filter((c) => names.of(c.toUpperCase()));
    assert.ok(codes.length > 200);
    for (const code of codes) assert.equal(run(code), countryLabel(code), code);
  });

  it('says Singapore in Singapore, short names as people say them, and no country while it is not known', () => {
    assert.equal(run('sg'), 'Singapore');
    assert.deepEqual(['us', 'gb', 'ae', 'nl'].map((c) => run(c)), ['USA', 'UK', 'UAE', 'Netherlands']);
    assert.equal(run('us', false), '');
    assert.equal(run('us', false, 'in'), 'India'); // D-256: where IWC does not sell, still their own
  });
});
