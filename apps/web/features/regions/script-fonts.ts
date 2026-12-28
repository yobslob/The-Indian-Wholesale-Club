import localFont from 'next/font/local';

/**
 * A state's name and greeting in its own script: Anek (app/fonts.ts), one small file per script holding only the letters
 * that own-names.ts and the greetings use (project/fonts/make.py lists them; a new name needs its letters added). None is
 * preloaded: a page downloads only the scripts it shows. Keys are ISO 15924 codes, as in regions.greeting_script.
 */
// next/font needs literal options in every call (no shared object or spread).
const bengali = localFont({ src: '../../app/fonts/anek-bangla-names.woff2', weight: '500', display: 'swap', preload: false, adjustFontFallback: false });
const devanagari = localFont({ src: '../../app/fonts/anek-devanagari-names.woff2', weight: '500', display: 'swap', preload: false, adjustFontFallback: false });
const gujarati = localFont({ src: '../../app/fonts/anek-gujarati-names.woff2', weight: '500', display: 'swap', preload: false, adjustFontFallback: false });
const gurmukhi = localFont({ src: '../../app/fonts/anek-gurmukhi-names.woff2', weight: '500', display: 'swap', preload: false, adjustFontFallback: false });
const kannada = localFont({ src: '../../app/fonts/anek-kannada-names.woff2', weight: '500', display: 'swap', preload: false, adjustFontFallback: false });
const malayalam = localFont({ src: '../../app/fonts/anek-malayalam-names.woff2', weight: '500', display: 'swap', preload: false, adjustFontFallback: false });
const odia = localFont({ src: '../../app/fonts/anek-odia-names.woff2', weight: '500', display: 'swap', preload: false, adjustFontFallback: false });
const tamil = localFont({ src: '../../app/fonts/anek-tamil-names.woff2', weight: '500', display: 'swap', preload: false, adjustFontFallback: false });
const telugu = localFont({ src: '../../app/fonts/anek-telugu-names.woff2', weight: '500', display: 'swap', preload: false, adjustFontFallback: false });

const BY_SCRIPT: Record<string, string> = {
  Beng: bengali.className,
  Deva: devanagari.className,
  Gujr: gujarati.className,
  Guru: gurmukhi.className,
  Knda: kannada.className,
  Mlym: malayalam.className,
  Orya: odia.className,
  Taml: tamil.className,
  Telu: telugu.className,
};

/** The class that sets a greeting in its script's font, or '' (Latin, unknown). */
export function scriptFontClass(script: string | null): string {
  return (script && BY_SCRIPT[script]) || '';
}
