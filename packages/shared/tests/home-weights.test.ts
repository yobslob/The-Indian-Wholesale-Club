/**
 * D-134: home & gifts are priced on the weight their own page states, the packed weight first, else the piece plus
 * its packing; a reading that cannot be right for its box is marked for the hub instead of becoming a price.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { homeVariants, homeWanting, pieceWeight, type VerifyListing } from '../src/sourcing/auto';
import { cleanTitle } from '../src/sourcing';
import { boxVolume, homePacking, homeWeight, vesselWeight } from '../src/sourcing/estimate';

const page = (title: string, specs: [string, string][]) => ({ title, specs });

describe('reading a home piece’s weight from its page (D-134)', () => {
  it('the packed weight wins: Package Dimensions "…; 640 g"', () => {
    const w = homeWeight(
      page('Brass Kerala Diya Samai 11 inch', [
        ['Item Weight', '500 Grams'],
        ['Package Dimensions', '30 x 20 x 10 cm; 640 g'],
      ]),
    );
    assert.equal(w.grams, 640);
    assert.equal(w.source, 'shop');
    assert.equal(w.sizeG, 1200); // 6 L box ÷ 5,000: kept for Q-36, not priced
  });
  it('the piece alone gets its packing by what it is made of', () => {
    const brass = homeWeight(
      page('Brass Peacock Diya', [
        ['Material', 'Brass'],
        ['Item Weight', '1.2 Kilograms'],
      ]),
    );
    assert.equal(brass.grams, 1405); // 1,200 g + box and wrapping 204 g
    assert.equal(brass.source, 'packed');
    const glass = homeWeight(
      page('Hand painted tea light holder', [
        ['Material', 'Glass'],
        ['Item Weight', '300 g'],
      ]),
    );
    assert.equal(glass.grams, 495); // fragile: 120 g + 25%
    assert.match(glass.look ?? '', /fragile/);
    assert.equal(
      homeWeight(page('Warli Art Stretched Canvas Painting', [['Item Weight', '700 g']])).grams,
      885,
    );
    assert.equal(
      homeWeight(page('Crewel Embroidered Cushion Cover 14 x 14 Inch', [['Item Weight', '150 g']]))
        .grams,
      180,
    );
  });
  it('reads Product Dimensions with a weight, and the new dropdown rows', () => {
    const w = homeWeight(
      page('Kathakali Face Stand', [['Product Dimensions', '10L x 8W x 25H Centimeters; 450 g']]),
    );
    assert.equal(w.grams, 565); // 450 g + box and wrapping 114 g
  });
  it('a package lighter than its piece is doubted, and the piece is used', () => {
    const w = homeWeight(
      page('Brass Urli', [
        ['Item Weight', '900 g'],
        ['Item Package Weight', '200 g'],
      ]),
    );
    assert.equal(w.source, 'packed');
    assert.match(w.look ?? '', /lighter than the piece/);
  });
  it('a weight that cannot be right for its size is not used', () => {
    const w = homeWeight(
      page('Brass Kerala Samai', [
        ['Item Weight', '1 g'],
        ['Product Dimensions', '30 x 20 x 10 cm'],
      ]),
    );
    assert.equal(w.grams, null);
    assert.match(w.look ?? '', /cannot be right/);
  });
  it('no weight: none, for the hub', () => {
    assert.equal(homeWeight(page('Bastar Dhokra Art Musician', [['Brand', 'Bastar']])).grams, null);
  });
  it('box sizes in cm, mm and inches', () => {
    assert.equal(boxVolume('30 x 20 x 10 cm; 640 g'), 6000);
    assert.equal(boxVolume('300 x 200 x 100 Millimeters'), 6000);
    assert.equal(Math.round(boxVolume('10 x 5 x 2 inches')!), 1639);
    assert.equal(boxVolume('Medium'), null);
  });
  it('what it is made of: its Material row before its name', () => {
    assert.equal(homePacking('Wooden ladle set', [['Material', 'Ceramic']]).packing, 'fragile');
    assert.equal(homePacking('Terracotta pots').packing, 'fragile');
    assert.equal(homePacking('Pichwai art wall plate').packing, 'flat');
    assert.equal(homePacking('Jaipuri cotton bedsheet').packing, 'soft');
    assert.equal(homePacking('Rosewood elephant').packing, 'sturdy');
  });
});

describe('the runner weighs a new home listing from its page (D-134)', () => {
  const v = (key: string, label: string) => ({
    item_key: key,
    item_url: `https://www.amazon.in/dp/${key}`,
    label,
    options: { size: label },
    price_paise: 50000,
    mrp_paise: null,
    in_stock: true,
    delivery_days: 2,
    weight_g: 500,
    weight_source: 'shop' as const,
    weight_note: 'Item Weight: 500 g',
  });
  it('only the page’s own item takes the page’s weight; the other sizes read their own pages later', () => {
    const [small, large] = homeVariants([v('B0SMALL001', 'Small'), v('B0LARGE001', 'Large')], {
      url: 'https://www.amazon.in/dp/B0SMALL001',
      title: 'Brass diya',
      specs: [
        ['Item Weight', '500 g'],
        ['Material', 'Brass'],
      ],
    });
    assert.deepEqual([small?.weight_g, small?.weight_source], [620, 'packed']);
    assert.equal(large?.weight_g, null);
    assert.equal(large?.weight_source, undefined);
  });
});

// Founder, 2026-10-24: "the bottles are 450-550gms, the lunch boxes are 600-800gms"
describe('a bottle or lunch box: its litres are what it holds, not its weight', () => {
  it('a "1 L" bottle with no weight in grams: the founder\'s 500 g, not 1 kg and its packing', () => {
    const w = homeWeight(page('Milton Thermosteel Flip Lid Bottle 1 L', []), { labels: ['1 L'] });
    assert.equal(w.grams, 500);
    assert.equal(w.source, 'packed');
  });
  it('a lunch box from its option "1.2 L": 700 g; a tiffin with a bottle is a lunch box', () => {
    assert.equal(
      homeWeight(page('Steel Lunch Box, 3 containers', []), { labels: ['1.2 L'] }).grams,
      700,
    );
    assert.equal(homeWeight(page('Tiffin with bottle', []), { labels: ['750 ml'] }).grams, 700);
  });
  it('a weight in grams on its page still wins', () => {
    const w = homeWeight(page('Steel Water Bottle 1 L', [['Item Weight', '380 g']]));
    assert.equal(w.source, 'packed');
    assert.ok(w.grams! > 380 && w.grams! < 500);
  });
  it('anything else keeps its litres as before (a 1 L pooja kalash of water is not a bottle)', () => {
    assert.equal(vesselWeight('Brass Kalash'), null);
    assert.equal(vesselWeight('Copper water bottle')?.grams, 500);
  });
  it("the weights pass ignores a bottle's litres too", () => {
    assert.equal(pieceWeight({ title: 'Cello Steel Bottle 1000 ml', specs: [] }, 'home'), null);
  });
});

describe('cookware: its litres are what it holds, not its weight (2026-12-28)', () => {
  it('a pan, a tope or a kadai with only litres has no weight: the hub weighs it', () => {
    for (const [title, label] of [
      ['CutTales 1.5 L Sauce Pan (Stainless Steel)', '1.5 L'],
      ['HAZEL Stainless Steel Tope with Lid, 2900 ml, Silver', '1 set'],
      ['Food Grade Iron Kadai', '3 litre'],
    ] as const)
      assert.equal(homeWeight(page(title, []), { labels: [label] }).grams, null, title);
    assert.equal(pieceWeight({ title: 'Steel Casserole 1500 ml', specs: [] }, 'home'), null);
  });
  it('its grams still count, beside its litres', () => {
    const w = homeWeight(page('Sauce Pan 1.5 L', [['Item Weight', '480 g']]), { labels: ['1.5 L'] });
    assert.ok(w.grams! > 480 && w.grams! < 700);
  });
  it('a name keeps no "by" whose brand is gone', () => {
    const name = (title: string, brand: string) => cleanTitle(title, { brand, productType: 'home' });
    assert.equal(name('Rope by - Chandar', 'Chandar'), 'Rope');
    assert.equal(name('Judge by Prestige Non-Stick Tawa', 'Judge'), 'Prestige Non-Stick Tawa');
    assert.equal(name('eCraftIndia Ganesha Idol in Palm by (6.2 inch)', 'eCraftIndia'), 'Ganesha Idol in Palm (6.2 inch)');
    assert.equal(name('Hand Block Printed by Artisans Table Runner', 'X Home'), 'Hand Block Printed by Artisans Table Runner');
  });
});

describe('one state’s home pieces that want a weight (D-245)', () => {
  const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
  const piece = (n: number, w: number | null, source: string | null, more = {}): VerifyListing => ({
    product_id: id(n),
    name: `Piece ${n}`,
    status: 'draft',
    product_type: 'home',
    shop_title: null,
    sources: [
      {
        id: id(n),
        variant_id: id(n),
        site: 'amazon.in',
        page_url: 'https://www.amazon.in/dp/A',
        item_url: 'https://www.amazon.in/dp/B',
        item_key: 'B',
        label: 'Small',
        options: { size: 'Small', odd: 3 },
      },
    ],
    variants: [
      {
        id: id(n),
        label: 'Small',
        weight_g: w,
        weight_source: source,
        net_qty: null,
        is_active: true,
      },
    ],
    ...more,
  });
  it('no weight first, then a borrowed one; never a read, weighed or archived one', () => {
    const got = homeWanting([
      piece(1, 300, 'similar'),
      piece(2, null, null),
      piece(3, 300, 'shop'),
      piece(4, 300, 'admin'),
      piece(5, null, null, { status: 'archived' }),
      piece(6, 300, 'weighed'),
    ]);
    assert.deepEqual(
      got.map((l) => l.name),
      ['Piece 2', 'Piece 1'],
    );
    assert.deepEqual(got[0]!.variants[0]!.options, { size: 'Small' });
    assert.equal(got[0]!.sources[0]!.item_url, 'https://www.amazon.in/dp/B');
  });
});
