'use client';

import { countryLabel } from '@repo/shared/domain';

import { useSureCountry } from '@/features/shell/your-country';

/**
 * D-251: a house and the country the store is set to for this visitor ("USA", "Singapore"), over the opening's question. Nothing
 * in the cached page, and nothing while the country is not known (its place stays, so nothing moves), so it never names a
 * guess. HERO_COUNTRY_SCRIPT writes the same name before the first paint.
 */
export function HeroCountry(): React.JSX.Element {
  const country = useSureCountry();
  return (
    <p className="hero-home font-ui">
      <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path d="M8 1.6 1.4 7.3h1.9v6.9h3.4V10h2.6v4.2h3.4V7.3h1.9z" />
      </svg>
      <span className="sr-only">Delivering to </span>
      <b data-hero-where="" suppressHydrationWarning>
        {country ? countryLabel(country) : ''}
      </b>
    </p>
  );
}
