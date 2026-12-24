import { FIRST_ORDER_WORDS } from '@repo/shared/domain';

/**
 * The first-order band's words (D-193, back with D-222 after D-208's 5%). The offer itself is the coupon WELCOME10 in
 * Admin → Promotions, 10% up to $9 for someone with no paid order (D-191): the store's pages stay cached, so they do not
 * read it. Its figures are said once, in packages/shared/src/domain/claims.ts, with the "up to $9" everywhere (D-233).
 */
export const FIRST_ORDER = {
  /** The band's name for screen readers. */
  label: 'Your first order',
  /** Bohni: a shop's first sale of the day, the one it sells at a good price for luck. Claude's draft (D-019). */
  kicker: 'Bohni · first sale, good price',
  headline: `Get ${FIRST_ORDER_WORDS.full}`,
  cta: 'Start your bag',
  href: '/food',
} as const;
