'use client';

import { useSyncExternalStore } from 'react';

import { countryWords, isMarket } from '@repo/shared/domain';

import { subscribeMarket, useMoney } from './market';

const never = (): (() => void) => () => undefined;

/** The shopper's country in a sentence ("Canada", "the United States"); null in the page as it is cached, the same for everyone. */
export function useCountryWords(): string | null {
  const { market } = useMoney();
  const here = useSyncExternalStore(never, () => true, () => false);
  return here ? countryWords(market) : null;
}

/** Where the visitor is, once that is known (D-250); null while it is a stand-in, or somewhere IWC does not sell. */
function sureCountry(): string | null {
  const { market, marketSure } = document.documentElement.dataset;
  return marketSure !== undefined && isMarket(market) ? market : null;
}
export const useSureCountry = (): string | null => useSyncExternalStore(subscribeMarket, sureCountry, () => null);

/**
 * D-224 (founder: the line "should say the country from where the user is asking because we deliver all over"): the
 * country the store is set to, inside a sentence. The cached page, a crawler and a browser without scripts read `otherwise`.
 */
export function YourCountry({ otherwise }: { otherwise: string }): React.JSX.Element {
  return <>{useCountryWords() ?? otherwise}</>;
}
