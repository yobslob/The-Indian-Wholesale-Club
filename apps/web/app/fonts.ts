import localFont from 'next/font/local';

/**
 * The website's two voices (docs/brand.md §Type), self-hosted, Latin subset (app/fonts/README.md). Cormorant Garamond, the
 * hand Home has always spoken in, for a page's name and Home's and a state's large words. Karla for all shopping text.
 * Cormorant's small letters are low, so it is drawn 12 % larger (size-adjust): a size in code looks like that size.
 * Gelasio only stands in for Georgia in the logo where a device has no Georgia. The states' own scripts are Anek
 * (features/regions/script-fonts.ts).
 */
export const displayFont = localFont({
  src: './fonts/cormorant-garamond-latin-variable.woff2',
  weight: '400 700',
  variable: '--font-display',
  display: 'swap',
  declarations: [{ prop: 'size-adjust', value: '112%' }],
  adjustFontFallback: 'Times New Roman',
});

/** Home's one slanted word (home-room.tsx): loaded there only, letters only, 9 KB. */
export const displayItalic = localFont({
  src: './fonts/cormorant-garamond-italic-500.woff2',
  weight: '500',
  style: 'italic',
  variable: '--font-display-italic',
  display: 'swap',
  declarations: [{ prop: 'size-adjust', value: '112%' }],
  adjustFontFallback: 'Times New Roman',
});

export const textFont = localFont({
  src: './fonts/karla-latin-variable.woff2',
  weight: '400 700',
  variable: '--font-text',
  display: 'swap',
});

export const georgiaFallback = localFont({
  src: './fonts/gelasio-latin-400.woff2',
  weight: '400',
  variable: '--font-gelasio',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});

export const fontVariables = [displayFont, textFont, georgiaFallback].map((font) => font.variable).join(' ');
