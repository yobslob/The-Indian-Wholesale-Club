import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

import { OWN_NAMES } from '../features/regions/own-names';
import { biggestType, crossSection, faces, kindPhotos, kindsShown, startWith } from '../features/regions/state-shelves';
import { STATE_TINT, tintOf } from '../features/regions/state-tints';
import { storyOf } from '../features/regions/stories';
import { colors } from '../theme';

/** Which states share a border (Puducherry's four towns stand inside three of them), or a coast a map puts side by side. */
const NEIGHBOURS: Record<string, string> = {
  'jammu-and-kashmir': 'ladakh himachal-pradesh punjab',
  ladakh: 'himachal-pradesh',
  'himachal-pradesh': 'punjab haryana uttarakhand uttar-pradesh chandigarh',
  punjab: 'haryana rajasthan chandigarh',
  chandigarh: 'haryana',
  haryana: 'delhi uttar-pradesh rajasthan uttarakhand',
  delhi: 'uttar-pradesh',
  uttarakhand: 'uttar-pradesh',
  rajasthan: 'gujarat madhya-pradesh uttar-pradesh',
  'uttar-pradesh': 'madhya-pradesh chhattisgarh jharkhand bihar',
  bihar: 'jharkhand west-bengal',
  jharkhand: 'west-bengal odisha chhattisgarh',
  'west-bengal': 'sikkim assam odisha',
  assam: 'arunachal-pradesh nagaland manipur mizoram tripura meghalaya',
  'arunachal-pradesh': 'nagaland',
  nagaland: 'manipur',
  manipur: 'mizoram',
  mizoram: 'tripura',
  odisha: 'chhattisgarh andhra-pradesh',
  chhattisgarh: 'madhya-pradesh maharashtra telangana andhra-pradesh',
  'madhya-pradesh': 'gujarat maharashtra',
  gujarat: 'maharashtra dadra-and-nagar-haveli-and-daman-and-diu',
  maharashtra: 'dadra-and-nagar-haveli-and-daman-and-diu goa karnataka telangana',
  telangana: 'karnataka andhra-pradesh',
  'andhra-pradesh': 'karnataka tamil-nadu puducherry',
  karnataka: 'goa kerala tamil-nadu',
  kerala: 'tamil-nadu puducherry',
  'tamil-nadu': 'puducherry',
  lakshadweep: 'kerala',
  'andaman-and-nicobar-islands': 'tamil-nadu',
};
const kind = (slug: string, count: number, product_type: 'food' | 'clothing' | 'home' = 'food') => ({ product_type, slug, name: slug, count });
const piece = (slug: string, category_slug: string) => ({ slug, category_slug, product_type: 'food' as const, primary_image_path: `${slug}.jpg` });

describe('the ground a state stands on (D-253)', () => {
  it('all 36 have one, and no two neighbours the same', () => {
    assert.equal(Object.keys(STATE_TINT).length, 36);
    for (const slug of Object.keys(OWN_NAMES)) assert.ok(STATE_TINT[slug], slug);
    for (const [state, near] of Object.entries(NEIGHBOURS)) for (const n of near.split(' ')) assert.notEqual(tintOf(state), tintOf(n), `${state} and ${n}`);
  });
  it('every word on every ground is AA', () => {
    const css = readFileSync(path.join(__dirname, '../features/regions/state-page.module.css'), 'utf8');
    const grounds = [...css.matchAll(/--ground: (#[0-9a-f]{6})/g)].map((m) => m[1]!);
    assert.equal(grounds.length, 5);
    const lum = (hex: string): number => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    for (const ground of grounds) for (const text of ['ink', 'ink-muted', 'brand-deep'] as const) assert.ok((lum(ground) + 0.05) / (lum(colors[text]) + 0.05) >= 4.5, `${text} on ${ground}`);
  });
});

describe("what a state's page shows (D-253)", () => {
  it('the kinds its story names come first, then the rest, eight at most', () => {
    const kinds = [kind('sarees', 9, 'clothing'), kind('sweets', 3), kind('pickles', 2)];
    assert.deepEqual(kindsShown(kinds, ['gone', 'sweets']).map((k) => k.slug), ['sweets', 'sarees', 'pickles']);
    assert.equal(kindsShown(Array.from({ length: 12 }, (_, i) => kind(`k${i}`, 12 - i))).length, 8);
  });
  it('the shelf opens on what the state has most of', () => {
    assert.equal(biggestType([kind('sarees', 4, 'clothing'), kind('sweets', 3), kind('pickles', 2)]), 'food');
    assert.equal(biggestType([]), null);
  });
  it('with nobody choosing, the row is one of each kind before a second of any', () => {
    const own = [piece('a1', 'a'), piece('a2', 'a'), piece('a3', 'a'), piece('b1', 'b'), piece('c1', 'c'), piece('c2', 'c')];
    assert.deepEqual(crossSection(own), ['a1', 'c1', 'b1', 'a2', 'c2', 'a3']);
    assert.deepEqual(crossSection(own, 2), ['a1', 'c1']);
    assert.deepEqual(crossSection([]), []);
  });
  it('a kind is pictured by a piece the row does not show, unless it is the only one', () => {
    const photos = kindPhotos([piece('a1', 'a'), piece('a2', 'a'), piece('b1', 'b')], ['a1', 'b1']);
    assert.deepEqual([...photos], [['a', 'a2.jpg'], ['b', 'b1.jpg']]);
  });
  it('a piece stands in the row once, the chosen ones first', () => {
    const p = (id: string) => ({ id });
    assert.deepEqual(startWith([p('x')], [p('y'), p('x')], [p('z')]).map((q) => q.id), ['x', 'y', 'z']);
  });
  it('at the top of a page without a picture: one to wear, one for the home, one to eat, gone from the row while the row stays a row', () => {
    const p = (id: string, product_type: 'food' | 'clothing' | 'home') => ({ id, product_type, primary_image_path: 'x' });
    const list = [p('f1', 'food'), p('f2', 'food'), p('c1', 'clothing'), p('c2', 'clothing'), p('h1', 'home'), p('f3', 'food'), p('f4', 'food')];
    assert.deepEqual(faces(list).top.map((q) => q.id), ['c1', 'h1', 'f1']);
    assert.deepEqual(faces(list).row.map((q) => q.id), ['f2', 'c2', 'f3', 'f4']);
    assert.equal(faces(list.slice(0, 5)).row.length, 5);
  });
  it('an openly licensed picture carries its credit; a state without a file asks for nothing', () => {
    assert.ok(storyOf('punjab')?.opening?.credit?.licence_url);
    assert.equal(storyOf('kerala'), undefined);
    const picks = storyOf('andhra-pradesh')?.start?.picks ?? [];
    assert.equal(new Set(picks).size, picks.length);
  });
});
