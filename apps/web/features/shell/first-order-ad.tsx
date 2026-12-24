'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

import { isInfoPath } from '@/lib/site';

import type { Launch } from '@repo/db/store';
import type { ComponentType } from 'react';

/**
 * Pages where it would only get in the way: the bag has the coupons itself, the rest are forms or a customer's own pages.
 * A product page (/states/<state>/<piece>) has its photo where the ad would hang.
 */
const NOT_ON = /^\/((cart|checkout|login|signup|account|orders)(\/|$)|states\/[^/]+\/[^/]+)/;

const WAIT_MS = 3000;

/** D-240: where a state's opening hangs in the first-order ad's place: the states and the recipes; Home's hero says it already. */
const LAUNCH_ON = /^\/(states|recipes)(\/|$)/;

/**
 * The first-order ad (founder 2026-11-07, D-193): three seconds after a page opens, wherever it is scrolled to, it comes down
 * from the navbar at the right edge, a different one by page; a tap or a swipe on it sends it back up. Only this much is in
 * every page: the drawings load the first time one is due (first-order-art.tsx), a static file, no database read and
 * nothing in the page cache.
 */
export function FirstOrderAd({ launch }: { launch: Launch | null }): React.JSX.Element | null {
  const path = usePathname();
  const [due, setDue] = useState<{ path: string; Ad: ComponentType<{ path: string }> } | null>(null);

  useEffect(() => {
    if (NOT_ON.test(path) || isInfoPath(path)) return;
    let live = true;
    const opening = launch && LAUNCH_ON.test(path) && path !== `/states/${launch.slug}` ? launch : null;
    const timer = window.setTimeout(() => {
      (opening
        ? import('@/features/launch/launch-ad').then((m) =>
            function Opening(): React.JSX.Element {
              return <m.LaunchAd slug={opening.slug} name={opening.name} opensAt={opening.opens_at} open={opening.open} />;
            })
        : import('./first-order-art').then((m) => m.FirstOrderArt)
      )
        .then((Ad) => {
          if (live) setDue({ path, Ad });
        })
        .catch(() => {
          // no ad this time: nothing on the page depends on it
        });
    }, WAIT_MS);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [path, launch]);

  if (!due || due.path !== path) return null;
  return <due.Ad key={path} path={path} />;
}
