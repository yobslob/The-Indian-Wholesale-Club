'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Shop by category's sliding row, and a state's own kinds (D-253), and the small circles under it, one for each screenful (founder, 2026-12-29): they say there is more to
 * the side and follow the row. Hidden where every category fits (globals.css). A picture of the scroll only: the links and the row
 * itself are what one uses, so a screen reader hears nothing of them.
 */
export function KindsScroller({ children, className = '' }: { children: React.ReactNode; className?: string }): React.JSX.Element {
  const row = useRef<HTMLUListElement>(null);
  const [{ count, at }, setDots] = useState({ count: 0, at: 0 });

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const update = (): void => {
      const room = el.scrollWidth - el.clientWidth;
      const n = room > 8 ? Math.max(2, Math.round(el.scrollWidth / el.clientWidth)) : 0;
      const i = n ? Math.min(n - 1, Math.max(0, Math.round((el.scrollLeft / room) * (n - 1)))) : 0;
      setDots((was) => (was.count === n && was.at === i ? was : { count: n, at: i }));
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    const resize = new ResizeObserver(update);
    resize.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      resize.disconnect();
    };
  }, []);

  return (
    <>
      <ul ref={row} className={`kinds no-scrollbar font-ui ${className}`}>
        {children}
      </ul>
      <p className="kinds-dots" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <i key={i} data-on={i === at ? '' : undefined} />
        ))}
      </p>
    </>
  );
}
