# Self-hosted font files

Self-hosted so `next dev` and `next build` never fetch from Google. All under the SIL Open Font License 1.1. Loaded by `app/fonts.ts`.
- `cormorant-garamond-latin-variable.woff2` (Christian Thalmann): weight 400 – 700, Google's Latin file. `cormorant-garamond-italic-500.woff2`: its
  italic, letters and `. , ! ? ’` only, weight 500, for Home's one slanted word.
- `karla-latin-variable.woff2` (Jonathan Pinhorn): weight 400 – 700, Google's Latin file.
- `gelasio-latin-400.woff2` (Eben Sorkin): stands in for Georgia in the logo where a device has none; not preloaded.
- `anek-<script>-names.woff2` (Ek Type, `OFL-Anek.txt`): weight 500, only the letters in the state names (`features/regions/own-names.ts`) and the
  greetings. Loaded by `features/regions/script-fonts.ts`, never preloaded. **A new name or greeting may need new letters:** add its text and
  rebuild, or it falls back to the device's own font.
- `cinzel-latin-variable.woff2` (Natanael Gama), `syne-latin-variable.woff2` (Bonjour Monde): the States directory only
  (`features/regions/directory-fonts.ts`, D-247); not preloaded.
