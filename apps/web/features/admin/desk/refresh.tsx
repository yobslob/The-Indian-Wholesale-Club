'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/** The store's list reads itself again each minute while its tab is on screen: food is bought within 2 hours. */
export function RefreshEachMinute(): null {
  const router = useRouter();
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!document.hidden) router.refresh();
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [router]);
  return null;
}
