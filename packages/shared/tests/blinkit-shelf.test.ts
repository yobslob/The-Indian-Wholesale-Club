/**
 * D-240: a city's shelf read and sorted (`pnpm sourcing shelf`). The answers are made up in the shape Blinkit's pages and
 * layout API had on 2026-12-24; the names are ordinary product names, no text of Blinkit's.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  approvedBrands,
  isBlinkitShelfEnd,
  isSellingAisle,
  packsCell,
  readBlinkitShelfPage,
  readBlinkitShelves,
  readPacksCell,
  SHELF_MARKS,
  sortShelfItem,
  type ShelfItem,
} from '../src/sourcing/auto';

const cart = (id: number, name: string, unit: string, price: number, inventory = 5) => ({
  add_to_cart: { cart_item: { product_id: id, product_name: name, unit, price, mrp: price + 5, inventory, brand: 'Test', group_id: 7, image_url: `https://cdn.example.com/${id}.png` } },
});
const card = (id: number, name: string, unit: string, others: object[] = []) => ({
  widget_type: 'product_card_snippet_type_2',
  tracking: { common_attributes: { ptype: 'Khakhra' } },
  data: { atc_action: cart(id, name, unit, 50), variant_list: others },
});

describe('the shelf reader', () => {
  it('reads every shelf under its aisle, once', () => {
    const link = (group: string) => `/dc/chips/x/?collection_uuid=abc%3D&collection_group_id=${group}`;
    assert.deepEqual(
      readBlinkitShelves([
        ['a', 'Before any heading', link('1')],
        ['h2', 'Chips & Namkeen'],
        ['a', 'Bhujia & Mixtures', link('11')],
        ['a', 'Bhujia again', link('11')],
        ['a', 'A page of theirs', '/about'],
        ['h2', 'Atta, Rice & Dal'],
        ['a', 'Atta', link('12')],
      ]),
      [
        { aisle: 'Chips & Namkeen', shelf: 'Bhujia & Mixtures', collection: 'abc=', group: '11' },
        { aisle: 'Atta, Rice & Dal', shelf: 'Atta', collection: 'abc=', group: '12' },
      ],
    );
  });

  it('reads a page of products with their packs and kind, and only follows its own API', () => {
    const page = (next: string) => ({
      response: {
        snippets: [card(1, 'Methi Khakhra', '200 g', [{ data: { atc_action: cart(2, 'Methi Khakhra', '400 g', 90) } }]), card(1, 'Methi Khakhra', '200 g'), { widget_type: 'banner' }],
        pagination: { next_url: next },
      },
    });
    const read = readBlinkitShelfPage(page('/v1/layout/listing_widgets?offset=15'))!;
    assert.equal(read.products.length, 1);
    assert.deepEqual([read.products[0]!.kind, read.products[0]!.grams, read.products[0]!.otherPacks.map((p) => p.grams)], ['Khakhra', 200, [400]]);
    assert.equal(read.next, '/v1/layout/listing_widgets?offset=15');
    assert.equal(readBlinkitShelfPage(page('https://elsewhere.example/x'))!.next, null);
    assert.equal(readBlinkitShelfPage({ response: { snippets: [], pagination: { next_url: '/v1/layout/listing_widgets?x' } } })!.next, null);
    assert.equal(readBlinkitShelfPage({ error: 'refused' }), null);
    // past its 200th product Blinkit says yes with no list; a refusal is not that
    assert.ok(isBlinkitShelfEnd({ is_success: true, response: { snippets: null, pagination: { next_url: '/v1/x' } } }));
    assert.ok(!isBlinkitShelfEnd({ error: 'refused' }) && !isBlinkitShelfEnd({ is_success: false, response: { snippets: null } }));
  });
});

describe('the three marks', () => {
  const item = (name: string, over: Partial<ShelfItem> = {}): ShelfItem => ({ name, brand: null, pack: '200 g', grams: 200, liquid: false, aisle: 'Chips & Namkeen', shelf: 'Namkeen Snacks', ...over });
  const sort = (i: ShelfItem, brands: string[] = []) => sortShelfItem(i, { slug: 'gujarat', brands });

  it("marks the state's own by its name or an approved brand, never by the shop it came from", () => {
    for (const name of ['Jeera Khakhra', 'Methi Thepla', 'Vanela Gathiya', 'Bhavnagari Ganthiya', 'Farali Chevdo', 'Peanut Chikki', 'Mohanthal'])
      assert.equal(sort(item(name)).mark, 'own', name);
    assert.equal(sort(item('Aloo Bhujia', { brand: 'Gopal' })).mark, 'everyday');
    assert.equal(sort(item('Aloo Bhujia', { brand: 'Gopal' }), ['gopal']).mark, 'own');
    assert.equal(sort(item('Bikaneri Bhujia')).mark, 'everyday');
    assert.equal(sort(item('Surti Raw Kolam Rice')).mark, 'everyday', 'a kind of rice, not where it is from');
  });

  it('leaves the whole store to the founder: no piece is marked everywhere by itself (D-241)', () => {
    for (const name of ['Sona Masoori Rice', 'Jeera Khakhra', 'Marie Biscuits']) assert.notEqual(sort(item(name)).mark, 'everywhere');
    assert.ok(SHELF_MARKS.includes('everywhere'));
  });

  it('another state has none of Gujarat\'s words', () => {
    assert.equal(sortShelfItem(item('Jeera Khakhra'), { slug: 'punjab', brands: [] }).mark, 'everyday');
  });

  it('skips what cannot be sent or sold, and says why', () => {
    const skips: [ShelfItem, RegExp][] = [
      [item('Mango Fruit Drink', { pack: '600 ml', liquid: true, aisle: 'Sweets & Chocolates', shelf: 'Candies & Gum' }), /liquid/],
      [item('Chicken Seekh Kebab', { aisle: 'Instant Food', shelf: 'Ready to Eat' }), /meat/],
      [item('Veg Momos', { aisle: 'Instant Food', shelf: 'Frozen Veg Snacks' }), /fresh, chilled or frozen/],
      [item('Idli Batter', { aisle: 'Instant Food', shelf: 'Idli & Dosa Batter' }), /fresh, chilled or frozen/],
      [item('Papad Combo', { pack: '1 pack', grams: null, shelf: 'Papad & Fryums' }), /no weight/],
      [item('Floor Cleaner', { aisle: 'Cleaners & Repellents', shelf: 'Floor Cleaners' }), /not something IWC sells/],
      [item('King Size Cigarettes', { aisle: 'Paan Corner', shelf: 'Cigarettes' }), /not something IWC sells/],
      [item('Adult Chew Treats', { aisle: 'Pet Care', shelf: 'Dog Treats' }), /not something IWC sells/],
    ];
    for (const [i, why] of skips) {
      const s = sort(i);
      assert.equal(s.mark, 'skip', i.name);
      assert.match(s.why, why, i.name);
    }
    assert.equal(sort(item('Chicken Masala', { aisle: 'Oil, Ghee & Masala', shelf: 'Non Veg Spices' })).mark, 'everyday', 'a masala for meat is not meat (D-201)');
  });

  it('does not take a shelf\'s word for fresh when it is dry', () => {
    for (const [name, aisle, shelf] of [['Roasted Almonds', 'Dry Fruits & Cereals', 'Dry Fruits'], ['Orange Cream Biscuits', 'Bakery & Biscuits', 'Cream Biscuits'], ['Crunchy Peanut Butter', 'Sauces & Spreads', 'Peanut Butter'], ['Kesar Badam Milk Powder', 'Tea, Coffee & Milk Drinks', 'Milk Drinks']] as const)
      assert.equal(sort(item(name, { aisle, shelf })).mark, 'everyday', name);
  });

  it('files a piece in a category the store has', () => {
    assert.deepEqual(['type', 'category'].map((k) => sort(item('Moong Papad', { shelf: 'Papad & Fryums' }))[k as 'type']), ['food', 'papad-and-wadi']);
    assert.equal(sort(item('Brass Diya', { grams: null, pack: '1 pc', aisle: 'Home & Lifestyle', shelf: 'Pooja Needs' })).category, 'pooja-and-spiritual');
  });

  it('reads by default only the aisles that can hold something to sell', () => {
    assert.ok(isSellingAisle('Chips & Namkeen') && isSellingAisle('Oil, Ghee & Masala'));
    assert.ok(!isSellingAisle('Health & Pharma') && !isSellingAisle('Electronics') && !isSellingAisle('Vegetables & Fruits'));
  });

  it('keeps the other packs through the file', () => {
    const packs = [{ pack: '10 kg', productId: '2', pricePaise: 85050, inStock: true }, { pack: '2 x 1 kg', productId: '3', pricePaise: 17000, inStock: false }];
    assert.deepEqual(readPacksCell(packsCell(packs)), packs);
    assert.deepEqual(readPacksCell(packsCell([{ pack: null, productId: '4', pricePaise: 1, inStock: null }])), []);
  });

  it('counts a brand only once the founder said yes', () => {
    assert.deepEqual(approvedBrands('brand,approved,note\nBalaji,,draft\nGopal,yes,\n'), { brands: ['Gopal'], waiting: 1 });
    assert.throws(() => approvedBrands('name\nX\n'), /columns/);
  });
});
