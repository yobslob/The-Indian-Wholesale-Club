'use client';

import { useState } from 'react';

import { checkRatesAction } from './actions/countries';

/**
 * D-255, Admin → Countries: reads every currency's rate now. The page is then loaded again (`?rates=` says how many were
 * written; what was held or is old the page says itself): an in-page refresh of this long table does not always show.
 */
export function CheckRates({ updated }: { updated: number | null }): React.JSX.Element {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const check = async (): Promise<void> => {
    setPending(true);
    setFailed(false);
    const result = await checkRatesAction().catch(() => null);
    if (result) return window.location.replace(`/admin/countries?rates=${result.set}`);
    setFailed(true);
    setPending(false);
  };
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3">
      <button type="button" onClick={() => void check()} disabled={pending} className="font-ui font-semibold underline disabled:opacity-60">
        {pending ? 'Checking…' : 'Check rates now'}
      </button>
      <span role="status">
        {failed ? 'The rates did not load. The last ones stay; try again in a few minutes.' : updated !== null && !pending ? `${updated} rates updated.` : null}
      </span>
    </span>
  );
}
