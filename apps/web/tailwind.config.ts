import tokens from '@repo/tokens';

import { colors, radius } from './theme';

import type { Config } from 'tailwindcss';

/** Two voices (docs/brand.md §Type): Cormorant Garamond for a few large words, Karla for everything one reads or presses. */
const display = ['var(--font-display)', 'Georgia', 'serif'];
const text = ['var(--font-text)', 'system-ui', 'sans-serif'];

const config = {
  // Roles only (theme.ts, docs/brand.md): bg-canvas, text-ink, border-line, bg-brand, font-heading, …
  presets: [require('@repo/tokens/preset')],
  content: ['./app/**/*.{ts,tsx}', './features/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { ...tokens.colors, ...colors },
      borderRadius: { ...radius },
      fontFamily: {
        display,
        heading: text,
        body: text,
        ui: text,
        foot: text,
        sans: text,
        // the logo's own lettering (D-077), nothing else
        logo: ['Georgia', 'var(--font-gelasio)', 'serif'],
      },
    },
  },
} satisfies Config;

export default config;
