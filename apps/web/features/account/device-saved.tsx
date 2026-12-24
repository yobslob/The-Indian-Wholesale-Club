'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { ProductCard } from '@/features/catalog/product-card';

import { hasDeviceSaves, joinSaves, useSaved } from './saved-store';

import type { ProductCard as Card } from '@repo/db/store';

/** Saved, signed in some other way than the card (an emailed link): pieces still on the device join, then the list is drawn again. */
export function JoinDeviceSaves(): null {
  const router = useRouter();
  useEffect(() => {
    if (hasDeviceSaves()) void joinSaves().then(() => router.refresh(), () => undefined);
  }, [router]);
  return null;
}

/**
 * Saved, signed out (D-234): the pieces hearted on this device, above the sign-in card. Before, the page asked for a
 * sign-in and said nothing of them, so they looked lost. Each card's own heart removes it.
 */
export function DeviceSaved(): React.JSX.Element | null {
  const load = useSaved((s) => s.load);
  const ids = useSaved((s) => s.ids);
  const signedOut = useSaved((s) => s.userId === null);
  const [cards, setCards] = useState<Card[] | null>(null);
  useEffect(() => load(), [load]);
  useEffect(() => {
    if (!signedOut || cards) return;
    const list = [...ids].slice(0, 48);
    if (list.length === 0) return setCards([]);
    void fetch(`/api/saved-cards?ids=${list.join(',')}`)
      .then(async (r) => setCards(r.ok ? ((await r.json()) as { cards: Card[] }).cards : []))
      .catch(() => setCards([]));
  }, [signedOut, ids, cards]);

  const shown = (cards ?? []).filter((c) => ids.has(c.id));
  if (shown.length === 0) return null;
  return (
    <section aria-labelledby="device-saved-h" className="pt-2">
      <h2 id="device-saved-h" className="font-heading m-0 mb-1 text-[22px] font-medium leading-tight text-[#1D1A17]">
        Saved on this device
      </h2>
      <p className="text-ink-muted font-body mb-4 text-[15px]">Sign in below to keep them on every device.</p>
      <div className="grid grid-cols-2 gap-x-[var(--gap)] gap-y-7 min-[821px]:grid-cols-4">
        {shown.map((c) => (
          <ProductCard key={c.id} product={c} />
        ))}
      </div>
    </section>
  );
}
