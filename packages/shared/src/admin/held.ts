/**
 * D-233: what the database's gate found (`_listing_problems`), for the admin: the finding, and what to do about it. The
 * codes are the database's; tests/held.test.ts reads them from the migration, so none is ever shown without its words.
 */
export interface HeldWords {
  what: string;
  todo: string;
  /** False: it cannot be approved as it is, only fixed. */
  approvable: boolean;
}

export const HELD_WORDS: Record<string, HeldWords> = {
  nutrient: {
    what: 'Weight is a nutrient claim',
    todo: 'The name says grams of protein, fibre or sugar, and that was taken for the pack. Type the pack’s weight.',
    approvable: true,
  },
  weight: {
    what: 'Option says another weight',
    todo: 'The option’s own words and its weight disagree. Type the right one.',
    approvable: true,
  },
  per_kilo: {
    what: 'Price a kilo is far off',
    todo: 'Far from what its category costs a kilo, so the weight or the shop’s price is probably wrong.',
    approvable: true,
  },
  price: { what: 'Very expensive', todo: 'Check the weight and the shop’s price before it sells.', approvable: true },
  shop_name: { what: 'Names a shop', todo: 'Take the shop’s name out of its words (customers never see a source).', approvable: false },
  meat: { what: 'Meat or poultry', todo: 'Left out of the store. Approve it only if it holds no meat, or has its own import papers.', approvable: true },
  not_food: { what: 'Not food', todo: 'Move it to its right category, or archive it.', approvable: true },
  not_checked: { what: 'Not checked by finance', todo: 'It is not on finance’s sheets. Check its price and weight, then approve it.', approvable: true },
  duplicate: { what: 'Listed twice', todo: 'Another live listing has the same name, options and price. Archive one.', approvable: true },
};

export const heldWords = (code: string): HeldWords => HELD_WORDS[code] ?? { what: code, todo: 'Check it before it sells.', approvable: true };
