import localFont from 'next/font/local';

/**
 * The two faces the States directory was first set in (D-247: the founder asked for it back exactly): Cinzel for a stamp's state,
 * Syne for the page's and the section's name. Pick your home and /states only; everything else is app/fonts.ts. Not preloaded, so no
 * other page fetches them.
 */
export const stampFont = localFont({ src: '../../app/fonts/cinzel-latin-variable.woff2', weight: '400 500', display: 'swap', preload: false });
export const boardFont = localFont({ src: '../../app/fonts/syne-latin-variable.woff2', weight: '500 600', display: 'swap', preload: false });
