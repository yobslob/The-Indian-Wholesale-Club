'use client';

import { useSyncExternalStore } from 'react';

import { countryWords } from '@repo/shared/domain';

import { useMoney } from './market';

const never = (): (() => void) => () => undefined;

/** The shopper's country in a sentence ("Canada", "the United States"); null in the page as it is cached, the same for everyone. */
export function useCountryWords(): string | null {
  const { market } = useMoney();
  const here = useSyncExternalStore(never, () => true, () => false);
  return here ? countryWords(market) : null;
}

/**
 * D-224 (founder: the line "should say the country from where the user is asking because we deliver all over"): the
 * country the store is set to, inside a sentence. The cached page, a crawler and a browser without scripts read `otherwise`.
 */
export function YourCountry({ otherwise }: { otherwise: string }): React.JSX.Element {
  return <>{useCountryWords() ?? otherwise}</>;
}
