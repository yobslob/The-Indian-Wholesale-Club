'use client';

import { useMoney } from '@/features/shell/market';

import { UNDER_5_CENTS } from './home-words';

/**
 * A place in Under $5. Abroad a pack carries that country's freight (D-208) and may cost more there: once its price is known it
 * leaves the row, so the name stays true in every country.
 */
export function UnderFive({ id, cents, children }: { id: string; cents: number; children: React.ReactNode }): React.JSX.Element {
  const here = useMoney().cents(cents, { product: id });
  return (
    <li className="under-card shrink-0 snap-start" hidden={here !== null && here >= UNDER_5_CENTS}>
      {children}
    </li>
  );
}
