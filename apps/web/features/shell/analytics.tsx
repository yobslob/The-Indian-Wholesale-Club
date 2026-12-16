'use client';

import { useEffect, useState, type ComponentType } from 'react';

export interface Metrics {
  /** Google Analytics' measurement ID, or null: no Google at all. */
  google: string | null;
  /** Vercel's Web Analytics and Speed Insights. */
  vercel: boolean;
}

/**
 * The store's metrics (D-222, D-223), drawn by the store and checkout layouts only, never the admin. Nothing of it is
 * in a page's first script: the engine is fetched once the page is interactive, Google's tag later still. A plain
 * import, not next/dynamic: that adds 2 KB to every page, and a failed fetch would reach the page's error screen.
 */
export function Analytics({ google, vercel }: Metrics): React.JSX.Element | null {
  const [Run, setRun] = useState<ComponentType<Metrics> | null>(null);
  const on = google !== null || vercel;
  useEffect(() => {
    if (!on) return;
    import('./analytics-run').then(
      (m) => setRun(() => m.default),
      () => undefined, // blocked or offline: this visit is not counted, and the page never knows
    );
  }, [on]);
  return Run ? <Run google={google} vercel={vercel} /> : null;
}
