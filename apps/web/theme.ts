/**
 * The website's colours (docs/brand.md): the store's own warm paper, natural ink and one wine. They sit over
 * packages/tokens, which the app ships with; the website only adds what reading needs (a clearer edge for fields).
 * tests/theme.test.ts holds the text pairs to WCAG AA.
 */
export const colors = {
  canvas: '#F4EFE6', // the page
  surface: '#EBE4D8', // quiet panels
  paper: '#FBF8F3', // controls, fields, the lightest layer
  ink: '#1E1B16',
  'ink-muted': '#645C51',
  line: '#D9D0C1',
  edge: '#8B8172', // the outline of a field or a button (3:1 on canvas and paper, WCAG 1.4.11)
  brand: '#7A2E23', // wine: the main button, where you are, what is in the bag
  'brand-deep': '#57141B', // the logo (D-226)
  'on-brand': '#FFFFFF',
  region: '#7A2E23',
  land: '#E0D6C4', // under a photo until it comes
  positive: '#166534',
  'positive-soft': '#D5EFD8', // a saving, a coupon that counts (D-192's own green, back with D-247)
  caution: '#8A5A00',
  danger: '#B91C1C',
} as const;

export const radius = { sm: '6px', md: '14px', lg: '20px', pill: '999px' } as const;
