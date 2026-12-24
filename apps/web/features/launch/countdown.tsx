'use client';

import { useEffect, useState } from 'react';

import styles from './launch-hero.module.css';
import { LAUNCH, timeLeft } from './words';

const UNITS = ['days', 'hours', 'minutes', 'seconds'] as const;

/**
 * D-240: the days, hours, minutes and seconds left. Drawn in the browser (the page is cached for everyone), in a box that
 * holds its place until then. Screen readers hear the date beside it, not a number each second. It stops while the tab is
 * hidden and never opens anything by itself: an admin does.
 */
export function Countdown({ to }: { to: string }): React.JSX.Element {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = (): void => {
      if (!document.hidden) setNow(Date.now());
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);
  const left = now === null ? undefined : timeLeft(to, now);
  if (left === null) return <span className={styles.moment}>{LAUNCH.anyMoment}</span>;
  return (
    <span className={styles.count} aria-hidden="true" data-countdown="">
      {UNITS.map((u) => (
        <span key={u}>
          <b>{left ? String(left[u]).padStart(2, '0') : '\u2007\u2007'}</b>
          {u === 'minutes' ? 'min' : u === 'seconds' ? 'sec' : u}
        </span>
      ))}
    </span>
  );
}
