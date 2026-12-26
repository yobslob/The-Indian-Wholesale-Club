import { FIRST_ORDER_WORDS } from '@repo/shared/domain';

import type { SlotId } from '@/features/visuals/slots';

/**
 * Home's season: the dusk window's words and where it opens. The season is Homecoming (the umbrella, D-196), dressed for
 * Christmas since the founder's 2026-12-02 request (D-219: "Let's make the frontend Christmas oriented"); New Year is a
 * branch of its own (season/new-year, fireworks on). Before it Thanksgiving (founder 2026-11-10, D-196: "change my theme
 * from diwali to homecoming … change the theme to thanksgiving"); before that, Diwali
 * (founder 2026-10-31, D-174: "creative hooks like Host your Diwali under $99, Clothing starting from $19, snacks
 * starting from $0.99, Get snacks from your neighbourhood, Sorry for being this good"; then "clothing starting from
 * $11.45 and snacks starting from $0.39", D-175). The founder's words and prices, used as given (D-012), with the
 * festival's name swapped: change them here. The window has one photo slot (slots.ts, D-175). To change the season: SEASON and WIDE here, the drawings in homecoming-art.tsx, the colours under `.hc` in
 * globals.css, the hero's words in hero-words.ts and the photos in slots.ts.
 */

export const SEASON = {
  /** The day's name, before its date on the hero and the dusk card. */
  name: 'Christmas',
  /** Fri, Dec 25; null takes the date off both. */
  day: '2026-12-25' as string | null,
  /** The section's name for screen readers. */
  wide: 'Christmas at IWC',
  /** New Year's fireworks over the dusk and the band (D-219): read on the server, so off costs nothing. */
  fireworks: false as boolean,
} as const;

export const WIDE = {
  /** The founder's hook (D-174) with the festival's name swapped (D-196, D-219; Claude's draft, D-019). */
  hook: 'Host your Christmas under $99.',
  /** The hook's other side (founder 2026-11-07), turning over with it: the first-order coupon again since D-222. */
  flip: `Get ${FIRST_ORDER_WORDS.full}.`,
  /** Abroad in the visitor's currency, to the next whole dollar (D-244). */
  cta: 'Shop under $99',
  href: '/home-and-gifts?max=99',
  slot: 'homecoming-table' as const satisfies SlotId,
};
