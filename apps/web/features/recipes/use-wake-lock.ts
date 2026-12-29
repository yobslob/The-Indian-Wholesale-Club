'use client';

import { useEffect } from 'react';

/** Keeps the screen on while `on` (the Screen Wake Lock API), where the browser can. Let go when the page is hidden, taken again when it is back. */
export function useWakeLock(on: boolean): void {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return;
    let alive = true;
    let lock: WakeLockSentinel | null = null;
    const take = async (): Promise<void> => {
      try {
        const l = await navigator.wakeLock.request('screen');
        if (alive) lock = l;
        else void l.release();
      } catch {
        // refused (low battery): the steps still work
      }
    };
    const back = (): void => {
      if (document.visibilityState === 'visible') void take();
    };
    void take();
    document.addEventListener('visibilitychange', back);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', back);
      void lock?.release();
    };
  }, [on]);
}
