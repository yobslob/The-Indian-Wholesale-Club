/**
 * Blinkit's recipes reader (D-229, `tools/blinkit-recipes`): the list's cards and one recipe's page. The fixture is
 * made up in the shape Blinkit's layout API answered on 2026-12-14 (its words are not Blinkit's).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  fillBlinkitRecipe,
  ingredientsWithoutProducts,
  minutesOf,
  packWeight,
  photoFileName,
  readBlinkitRecipe,
  readBlinkitRecipeList,
  splitHeading,
} from '../src/sourcing/auto';

const cart = (id: number, name: string, unit: string, price: number, mrp: number, inventory = 5) => ({
  product_id: id,
  product_name: name,
  unit,
  price,
  mrp,
  inventory,
  brand: name.split(' ')[0],
  image_url: `https://cdn.example.com/p/${id}.png`,
  group_id: id * 10,
});
const card = (c: ReturnType<typeof cart>, others: ReturnType<typeof cart>[] = [], soldOut = false) => ({
  widget_type: 'product_card_type_unbounded',
  data: {
    name: { text: c.product_name },
    atc_action: { add_to_cart: { cart_item: c }, type: 'add_to_cart' },
    is_sold_out: soldOut,
    variant_list: [c, ...others].map((v) => ({
      widget_type: 'product_card_type_unbounded',
      data: { atc_action: { add_to_cart: { cart_item: v } } },
    })),
  },
});
const header = (title: string, extra: object = {}) => ({
  widget_type: 'image_text_vr_type_header',
  data: { title: { text: title }, ...extra },
});
const list = (items: unknown[]) => ({ widget_type: 'horizontal_list', data: { horizontal_item_list: items } });
const pill = (title: string, subtitle: string) => ({
  widget_type: 'horizontal_attribute_pill_snippet',
  data: { title: { text: title }, subtitle: { text: subtitle } },
});

const page = {
  is_success: true,
  response: {
    snippets: [
      { widget_type: 'image_text_vr_type_13', data: { image: { url: 'https://cdn.example.com/usecase/banner/flat_rice_01.png' } } },
      {
        widget_type: 'v2_image_text_snippet_type_10',
        data: { title: { text: 'Flat Rice Bowl' }, subtitle1: { text: 'A test dish.\n\nIngredients: Flat rice, Salt, Oil' } },
      },
      {
        widget_type: 'grid_container_vr',
        data: {
          items: [
            { data: { title: { text: '1 hr 15min' }, subtitle: { text: 'Cook Time' } } },
            { data: { title: { text: '4' }, subtitle: { text: 'Servings' } } },
          ],
        },
      },
      header('200 g of Flat Rice'),
      list([
        card(cart(31, 'Brand A Thick Flat Rice', '500 g', 56, 80), [cart(32, 'Brand A Thick Flat Rice', '1 kg', 99, 150)]),
        card(cart(33, 'Brand B Flat Rice', '2 x 250 g', 60, 60), [], true),
        card(cart(31, 'Brand A Thick Flat Rice', '500 g', 56, 80)),
      ]),
      header('Salt to taste'),
      list([card(cart(40, 'Brand C Salt', '1 kg', 28, 28)), card(cart(41, 'Brand S Saffron', '0.25 g', 250, 300))]),
      header('2 tbsp of Cooking Oil'),
      list([card(cart(50, 'Brand D Oil', '1 l', 180, 210, 0)), card(cart(51, 'Brand E Oil Gift Box', '1 pack', 400, 400))]),
      header('All the tools you would need', { right_button: { text: 'see all' } }),
      list([card(cart(90, 'Brand F Pan', '1 unit', 900, 1200))]),
      header('Recipe'),
      { widget_type: 'ordered_list_snippet', data: { ordered_list_items: [{ text: 'Rinse.' }, { text: 'Cook.' }] } },
      header('Nutrition'),
      list([pill('270', 'kCal'), pill('6 g', 'Protein'), pill('10 g', 'Fat'), pill('40 g', 'Carbs')]),
    ],
  },
};

describe('Blinkit recipes reader (D-229)', () => {
  it('reads the words, photo, times and steps', () => {
    const r = readBlinkitRecipe(53949, page)!;
    assert.equal(r.name, 'Flat Rice Bowl');
    assert.equal(r.url, 'https://blinkit.com/recipe/53949');
    assert.equal(r.about, 'A test dish.');
    assert.deepEqual(r.ingredientNames, ['Flat rice', 'Salt', 'Oil']);
    assert.equal(r.bannerFile, 'flat_rice_01.png');
    assert.equal(r.cookMinutes, 75);
    assert.equal(r.servings, 4);
    assert.deepEqual(r.steps, ['Rinse.', 'Cook.']);
    assert.deepEqual(r.nutrition, { kcal: 270, proteinG: 6, fatG: 10, carbsG: 40 });
  });

  it('keeps every product under each ingredient, with its pack in grams and its other packs', () => {
    const r = readBlinkitRecipe(1, page)!;
    assert.deepEqual(r.lines.map((l) => [l.amount, l.item, l.products.length]), [
      ['200 g', 'Flat Rice', 2],
      ['to taste', 'Salt', 2],
      ['2 tbsp', 'Cooking Oil', 2],
    ]);
    const [a, b] = r.lines[0]!.products;
    assert.equal(a!.url, 'https://blinkit.com/prn/x/prid/31');
    assert.equal(a!.grams, 500);
    assert.equal(a!.pricePaise, 5600);
    assert.equal(a!.mrpPaise, 8000);
    assert.equal(a!.inStock, true);
    assert.deepEqual(a!.otherPacks.map((p) => [p.productId, p.grams]), [['32', 1000]]);
    assert.equal(b!.grams, 500);
    assert.equal(b!.inStock, false);
    const [oil, box] = r.lines[2]!.products;
    assert.deepEqual([oil!.grams, oil!.liquid, oil!.inStock], [1000, true, false]);
    assert.equal(box!.grams, null);
    assert.equal(r.lines[1]!.products[1]!.grams, 0.25);
    assert.deepEqual(r.tools.map((t) => t.name), ['Brand F Pan']);
  });

  it('returns null for a page that is not a recipe', () => {
    assert.equal(readBlinkitRecipe(1, { response: { snippets: [] } }), null);
    assert.equal(readBlinkitRecipe(1, 'nope'), null);
  });

  it('names the ingredients the store had none of, and fills them from another city in order', () => {
    const full = readBlinkitRecipe(1, page)!;
    const first = { ...full, lines: full.lines.filter((l) => l.item !== 'Salt') };
    assert.deepEqual(ingredientsWithoutProducts(full), []);
    assert.deepEqual(ingredientsWithoutProducts(first), ['Salt']);
    const filled = fillBlinkitRecipe(first, full, 'Mumbai');
    assert.deepEqual(filled.lines.map((l) => [l.item, l.place]), [
      ['Flat Rice', undefined],
      ['Salt', 'Mumbai'],
      ['Cooking Oil', undefined],
    ]);
    assert.deepEqual(
      ingredientsWithoutProducts({ ingredientNames: ['Potato', 'Green chilli', 'Hing'], lines: ['Potatoes', 'Green Chillies'].map((item) => ({ ...full.lines[0]!, item })) }),
      ['Hing'],
    );
  });

  it('reads a pack in grams', () => {
    assert.deepEqual(packWeight('75 g + 50 g'), { grams: 125, liquid: false });
    assert.deepEqual(packWeight('0.25 g'), { grams: 0.25, liquid: false });
    assert.deepEqual(packWeight('1 l'), { grams: 1000, liquid: true });
    assert.equal(packWeight('6 pcs'), null);
    assert.equal(packWeight(null), null);
  });

  it('splits a heading into amount and item', () => {
    assert.deepEqual(splitHeading('½ tsp of Red Chilli Powder'), { amount: '½ tsp', item: 'Red Chilli Powder' });
    assert.deepEqual(splitHeading('10 Curry Leaves'), { amount: '10', item: 'Curry Leaves' });
    assert.deepEqual(splitHeading('1 Green Chilli'), { amount: '1', item: 'Green Chilli' });
    assert.deepEqual(splitHeading('Coriander'), { amount: null, item: 'Coriander' });
    assert.deepEqual(splitHeading('Cream of Wheat'), { amount: null, item: 'Cream of Wheat' });
    assert.deepEqual(splitHeading('1-2 cups of Milk'), { amount: '1-2 cups', item: 'Milk' });
  });

  it('reads times and photo names', () => {
    assert.equal(minutesOf('25min'), 25);
    assert.equal(minutesOf('2 hrs'), 120);
    assert.equal(minutesOf('soon'), null);
    assert.equal(photoFileName('https://cdn.example.com/a/b/poha_01.png?w=3'), 'poha_01.png');
    assert.equal(photoFileName(null), null);
  });

  it('reads the list with its tags and next page', () => {
    const { cards, next } = readBlinkitRecipeList({
      usecases: [
        {
          id: 52063,
          name: 'chowmein',
          data: { image: { url: 'https://cdn.example.com/usecase/chowmein_01.png' }, preparation_time_minutes: 30 },
          tags: [
            { type: 'cuisine', name: 'chinese' },
            { type: 'cuisine', name: 'street_food' },
            { type: 'meal_time', name: 'lunch' },
          ],
        },
        { id: 'x', name: 'bad' },
      ],
      next_page_token: 'abc',
    });
    assert.equal(next, 'abc');
    assert.deepEqual(cards, [
      {
        id: 52063,
        name: 'chowmein',
        photoUrl: 'https://cdn.example.com/usecase/chowmein_01.png',
        photoFile: 'chowmein_01.png',
        prepMinutes: 30,
        tags: { cuisine: ['chinese', 'street_food'], meal_time: ['lunch'] },
      },
    ]);
    assert.equal(readBlinkitRecipeList({ usecases: [] }).next, null);
  });
});
