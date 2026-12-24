'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { LinePhoto } from '@/features/cart/bag-lines';
import { Stars } from '@/features/reviews/stars';
import { track } from '@/features/shell/track';

import type { OrderDetail, OrderRating } from '@repo/db/store';

/**
 * "How was it?" on a delivered order (D-239): one to five stars for each piece that arrived, once. No words. Choosing the
 * stars shows a Send button, so a slip of the thumb is not a rating.
 */
export function RatePieces({
  ratings,
  items,
  orderNumber,
  email,
}: {
  ratings: OrderRating[];
  items: OrderDetail['items'];
  orderNumber: string;
  email: string;
}): React.JSX.Element | null {
  const router = useRouter();
  const [picked, setPicked] = useState<Record<string, number>>({});
  /** Sent just now: a guest's order page comes from the lookup form, which a refresh does not read again. */
  const [sent, setSent] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<{ id: string; text: string } | null>(null);
  if (ratings.length === 0) return null;

  async function send(itemId: string, stars: number): Promise<void> {
    setBusy(itemId);
    setProblem(null);
    try {
      const res = await fetch('/api/orders/rate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ orderNumber, email, itemId, stars }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) return setProblem({ id: itemId, text: data.error ?? 'Something went wrong. Please try again.' });
      setSent((was) => ({ ...was, [itemId]: stars }));
      track('review_sent', { rating: String(stars) });
      router.refresh();
    } catch {
      setProblem({ id: itemId, text: 'No connection. Please try again.' });
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="border-line space-y-3 rounded-lg border p-4" aria-labelledby="rate-h">
      <h2 id="rate-h" className="text-ink font-medium">
        How was it?
      </h2>
      <ul className="m-0 list-none space-y-4 p-0">
        {ratings.map((r) => {
          const item = items.find((i) => i.id === r.item_id);
          const name = item?.product_name ?? 'A piece';
          const stars = r.stars ?? sent[r.item_id] ?? null;
          const now = picked[r.item_id] ?? 0;
          return (
            <li key={r.item_id} className="grid grid-cols-[48px_minmax(0,1fr)] items-center gap-3">
              <LinePhoto path={item?.image_path ?? null} className="w-12 rounded-[10px]" />
              <div className="min-w-0">
                <p className="text-ink m-0 text-sm">{name}</p>
                {stars !== null ? (
                  <div className="flex flex-wrap items-center gap-x-3" role="status">
                    <Stars rating={stars} label={`You gave it ${stars} out of 5`} />
                    <span className="text-ink-muted text-sm">Thank you.</span>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <div role="radiogroup" aria-label={`Stars for ${name}`} className="-ml-2 flex">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <label key={n} className={`grid size-11 cursor-pointer place-items-center text-[26px] leading-none ${n <= now ? 'text-brand' : 'text-line'} has-[:focus-visible]:outline has-[:focus-visible]:outline-2`}>
                          <input
                            type="radio"
                            name={`stars-${r.item_id}`}
                            value={n}
                            checked={now === n}
                            onChange={() => setPicked((was) => ({ ...was, [r.item_id]: n }))}
                            className="sr-only"
                            aria-label={n === 1 ? '1 star' : `${n} stars`}
                          />
                          <span aria-hidden="true">★</span>
                        </label>
                      ))}
                    </div>
                    {now > 0 ? (
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => void send(r.item_id, now)}
                        className="border-ink text-ink font-ui min-h-11 rounded-pill border px-5 text-[15px] disabled:opacity-50"
                      >
                        {busy === r.item_id ? 'Sending…' : 'Send'}
                      </button>
                    ) : null}
                  </div>
                )}
                {problem?.id === r.item_id ? (
                  <p role="alert" className="text-danger m-0 text-sm">
                    {problem.text}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
