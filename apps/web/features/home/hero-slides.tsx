'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * The slides' strip (D-250): a finger, a trackpad or the arrow keys move it; from 768 px two buttons do too. It never moves by
 * itself. It also tells the header what is behind it: a dark slide, or no slide any more once Home has scrolled past them.
 */
export function HeroSlides({ children, count }: { children: React.ReactNode; count: number }): React.JSX.Element {
  const strip = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);

  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const page = document.documentElement.dataset;
    const slides = [...el.children] as HTMLElement[];
    const onScroll = (): void => setAt(Math.min(count - 1, Math.round(el.scrollLeft / Math.max(1, el.clientWidth))));
    onScroll();
    el.addEventListener('scroll', onScroll, { passive: true });
    const seen = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) delete page.heroPast;
        else page.heroPast = '';
      },
      { rootMargin: '-60px 0px 0px 0px' },
    );
    if (slides[0]) seen.observe(el);
    return () => {
      el.removeEventListener('scroll', onScroll);
      seen.disconnect();
      delete page.heroPast;
      delete page.heroDark;
    };
  }, [count]);

  useEffect(() => {
    const page = document.documentElement.dataset;
    if (strip.current?.children[at]?.hasAttribute('data-dark')) page.heroDark = '';
    else delete page.heroDark;
  }, [at]);

  const go = (to: number): void => {
    const el = strip.current;
    if (!el) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: to * el.clientWidth, behavior: still ? 'auto' : 'smooth' });
  };

  return (
    <div className="hero-frame">
      <div ref={strip} className="hero-strip no-scrollbar" role="region" aria-label="Featured" tabIndex={0}>
        {children}
      </div>
      <div className="hero-arrows">
        <button type="button" className="round" aria-label="Previous slide" disabled={at === 0} onClick={() => go(at - 1)}>
          <span aria-hidden="true">←</span>
        </button>
        <button type="button" className="round" aria-label="Next slide" disabled={at === count - 1} onClick={() => go(at + 1)}>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}
