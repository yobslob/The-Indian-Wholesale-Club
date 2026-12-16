/**
 * Home hero's words (D-183, founder 2026-11-04: "think of something creative something out of the box, use the power of
 * vocabulary"; D-184: the festival's date over them; D-185: the button is the free line; D-187: delivery days). The
 * headline is Claude's draft for Christmas (D-219, D-019): the founder asked on 2026-12-02 to "change the hero line with
 * something else" and picked B of three drafts, a letter to Santa that asks for what the tap opens (Food). Before it
 * "Pass the achaar." through Thanksgiving (D-196; the founder turned down "Home is coming to dinner.") and "Mithai.
 * Masala. Memories." through Diwali. Never a Christmas delivery promise here (Q-74). Change it here. The date, the days
 * and the free line's amount are not words: they come from homecoming-hooks.ts and Settings (home-hero.tsx).
 */
export const HERO = {
  /** Read to screen readers before the date, and the kicker when the season has no date. */
  storeClosed: 'From all 36 states',
  /** One beat each, in Cormorant Garamond. */
  lines: ['Dear Santa,', 'skip the socks.'],
  /** The last beat, in its bow-red italic. */
  accent: 'Send namkeen.',
  /** Followed by "<days> delivery days". */
  when: 'From India to your door in',
  /** After the days, small: only food comes in 7 – 12 (D-186, D-207). */
  onFood: '(on food)',
  /** The button: its small top line, then "from <free line>". */
  free: 'Free delivery',
  /** The button with no free line. */
  shop: 'Shop the store',
} as const;

/**
 * The hero's four doors, each a picture with its words on it (D-224, founder 2026-12-16: "instead of simple text change it
 * to images clothing, food, home decor and order from your state"). The pictures: public/images/door-<picture>.{avif,webp},
 * 4:5, made from the category photos; the state one is the store's own map of India in colours.
 */
export const DOORS = [
  { picture: 'clothing', words: 'Clothing' },
  { picture: 'food', words: 'Food' },
  { picture: 'home', words: 'Home decor' },
  { picture: 'state', words: 'Order from your state' },
] as const;
