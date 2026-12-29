'use client';

import { countryWords } from '@repo/shared/domain';

import { useSureCountry } from '@/features/shell/your-country';

/**
 * D-250: " in Singapore", the end of the opening's line: the country the store is set to for this visitor. Nothing in the
 * cached page, and nothing while the country is not known, so the line never names a guess. HERO_COUNTRY_SCRIPT writes the same
 * words before the first paint.
 */
export function HeroCountry(): React.JSX.Element {
  const country = useSureCountry();
  return (
    <b data-hero-where="" suppressHydrationWarning>
      {country ? ` in ${countryWords(country)}` : ''}
    </b>
  );
}
