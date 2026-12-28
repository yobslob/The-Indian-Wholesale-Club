'use client';

import { useEffect, useState } from 'react';

import { loadGuide } from '.';

import type { CategoryGuide } from './types';

/** The chosen list's guide: the page's own at once, another's when it has come. Never the last list's under a new name. */
export function useGuide(key: string | null, firstKey: string | null, first: CategoryGuide | null): CategoryGuide | null {
  const [loaded, setLoaded] = useState<{ key: string; guide: CategoryGuide | null }>();
  const own = key !== null && key === firstKey && first !== null;
  useEffect(() => {
    if (!key || own) return;
    let gone = false;
    loadGuide(key).then(
      (guide) => !gone && setLoaded({ key, guide }),
      () => undefined, // no words to show: the list is whole without them
    );
    return () => {
      gone = true;
    };
  }, [key, own]);
  return own ? first : loaded?.key === key ? loaded.guide : null;
}
