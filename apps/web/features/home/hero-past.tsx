'use client';

import { useEffect } from 'react';

/** Tells the header when Home has scrolled past the opening's picture (html[data-hero-past]), so it takes its own ground (D-250). */
export function HeroPast(): null {
  useEffect(() => {
    const scene = document.querySelector('.hero-scene');
    if (!scene) return;
    const page = document.documentElement.dataset;
    const seen = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) delete page.heroPast;
        else page.heroPast = '';
      },
      { rootMargin: '-60px 0px 0px 0px' },
    );
    seen.observe(scene);
    return () => {
      seen.disconnect();
      delete page.heroPast;
    };
  }, []);
  return null;
}
