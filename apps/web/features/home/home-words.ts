/**
 * Home's words on the wall. "Pass the achaar." was the store's line from Homecoming to Thanksgiving (D-196) and holds all
 * year; the line under it is Claude's draft (D-019, D-059) until the founder approves it.
 */
export const ROOM = {
  first: 'Pass the',
  last: 'achaar.',
  line: 'The food, clothes and gifts you miss from India',
  /** On wide screens the line runs on; a phone ends it at India. */
  more: ', sent to your door.',
  go: 'Shop food',
} as const;

/** The four ways in (D-224), each the founder's own photo (D-230): public/images/door-<picture>.{avif,webp}. */
export const WAYS = [
  { picture: 'clothing', words: 'Clothing' },
  { picture: 'food', words: 'Food' },
  { picture: 'home', words: 'Home & gifts' },
  { picture: 'state', words: 'Indian states' },
] as const;
