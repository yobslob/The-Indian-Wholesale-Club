'use client';

import { useEffect } from 'react';

import { track, type Tracked } from './track';

/**
 * D-223: says once that a server-drawn page showed something (a product, a search's results). Draws nothing. `key` it
 * by what it is about, so the next one on the same page is said too.
 */
export function Happened({ name, params }: Pick<Tracked, 'name' | 'params'>): null {
  useEffect(() => {
    track(name, params);
    // once per mount: the parent keys it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
