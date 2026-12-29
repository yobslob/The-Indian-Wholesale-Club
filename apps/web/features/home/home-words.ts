/**
 * Home's opening (D-250). The words are the store's own from before: "Pass the achaar." and the line under it, which ends with the
 * shopper's country (hero-country.tsx), so they see the store is for them (founder, 2026-12-29). Slides 2 and 3 say what
 * Cook at home and Pick your home say further down Home.
 */
export const ROOM = {
  kicker: 'Festive Edit',
  first: 'Pass the',
  last: 'achaar.',
  line: 'The food, clothes and gifts you miss from India, sent to your door',
  go: 'Shop the Edit',
  href: '/clothing?category=traditional-wear',
} as const;

export const MORE_SLIDES = [
  { picture: 'green', dark: false, kicker: 'Recipes', first: 'Cook', last: 'at home.', line: 'The recipe’s on us.', go: 'All recipes', href: '/recipes' },
  { picture: 'marigold', dark: true, kicker: '36 states', first: 'Pick your', last: 'home.', line: 'All 28 states and 8 union territories.', go: 'See the states', href: '/states' },
] as const;

/** The four ways in as the founder drew them (D-250), each their own photo (D-230): public/images/door-<picture>.{avif,webp}. */
export const HOME_WAYS = [
  { picture: 'clothing', words: 'Clothing', href: '/clothing' },
  { picture: 'food', words: 'Food', href: '/food' },
  { picture: 'home', words: 'Home decor', href: '/home-and-gifts' },
  { picture: 'your-state', words: 'Order from your state', href: '/states' },
] as const;

/** The ways into the store on a state still to open (ways.tsx, D-224). */
export const WAYS = [
  { picture: 'clothing', words: 'Clothing' },
  { picture: 'food', words: 'Food' },
  { picture: 'home', words: 'Home & gifts' },
  { picture: 'state', words: 'Indian states' },
] as const;

/**
 * Under $5 (founder, 2026-12-29: one row, not Food Essentials and another): packs known by sight, each under $5 in the US. One that
 * is sold out, gone or dearer now is left out and the next moves up. Each has its pack cut out of its own photo, as the founder
 * drew them: public/visuals/under-5/<address>.webp. To change the row, change these addresses and their pictures.
 */
export const UNDER_5: readonly string[] = [
  'kurkure-namkeen-chilli-chataka-fcf1',
  'maggi-2-minute-special-masala-instant-noodles-da62',
  'lays-indias-magic-masala-crunchy-potato-chips-b24c',
  'beyond-snack-original-style-kerala-banana-chips-b884',
  'everest-kitchen-king-masala-77b9',
  'haldirams-fatafat-bhel-55c5',
  'cadbury-perk-plus-chocolate-coated-wafer-bar-aa32',
  'mr-makhana-makhana-piri-piri-paradise-fad8',
  'mdh-rajmah-masala-e670',
  'everest-turmeric-powder-66de',
];
export const UNDER_5_CENTS = 500;
