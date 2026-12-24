'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { REPLACE_FREE, REPLACE_REASONS, REPLACE_STATUS, type ReplaceReason } from '@repo/shared/domain';

import type { OrderDetail, OrderReplacement } from '@repo/db/store';

/**
 * Asking for a delivered piece to be replaced (D-235; before it, D-071's returns). The customer says what is wrong or which
 * size or colour they need; a person answers by email. Damaged or wrong costs them nothing; another size or colour has an
 * overseas handling fee, charged only once they say yes, so this asks for no money. Which pieces and reasons are open comes from the database.
 */
export function ReplacePiece({
  replacements,
  items,
  orderNumber,
  email,
  fee,
}: {
  replacements: OrderReplacement[];
  items: OrderDetail['items'];
  orderNumber: string;
  email: string;
  /** The fee's sentence (packages/shared/src/info), the same as on Shipping & replacements. */
  fee: string;
}): React.JSX.Element | null {
  const router = useRouter();
  const [picked, setPicked] = useState<{ itemId: string; reason: ReplaceReason } | null>(null);
  const [wish, setWish] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  /** Asked for just now: a guest's order page comes from the lookup form, which a refresh does not read again. */
  const [asked, setAsked] = useState<string[]>([]);
  const open = replacements.filter((r) => r.can_ask || r.status !== null);
  if (open.length === 0) return null;

  async function ask(): Promise<void> {
    if (!picked) return;
    setBusy(true);
    setProblem(null);
    try {
      const res = await fetch('/api/orders/replace', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ orderNumber, email, ...picked, wish }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) return setProblem(data.error ?? 'Something went wrong. Please try again.');
      setAsked((was) => [...was, picked.itemId]);
      setPicked(null);
      setWish('');
      router.refresh();
    } catch {
      setProblem('No connection. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="border-line space-y-3 rounded-lg border p-4" aria-live="polite">
      <h2 className="text-ink font-medium">Need a replacement?</h2>
      <ul className="space-y-4">
        {open.map((r) => {
          const item = items.find((i) => i.id === r.item_id);
          const status = r.status ?? (asked.includes(r.item_id) ? 'requested' : null);
          return (
            <li key={r.item_id} className="space-y-2">
              <p className="text-ink text-sm">{item ? `${item.product_name} (${item.variant_label})` : 'A piece'}</p>
              {status !== null ? (
                <p className="text-ink-muted text-sm" role="status">
                  {REPLACE_STATUS[status]}
                </p>
              ) : picked?.itemId === r.item_id ? (
                <div className="space-y-3">
                  <label className="font-ui block text-[13px] font-medium">
                    {picked.reason === 'other_option' ? 'Which size or colour do you need?' : 'What is wrong with it?'}
                    <textarea
                      value={wish}
                      onChange={(e) => setWish(e.target.value)}
                      maxLength={500}
                      rows={3}
                      className="border-line bg-paper focus:border-ink mt-1.5 block w-full rounded-md border p-3 text-[15px] font-normal outline-none"
                    />
                  </label>
                  <p className="text-ink-muted text-[13px]">{picked.reason === 'other_option' ? fee : REPLACE_FREE}</p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={busy || wish.trim().length < 2}
                      onClick={() => void ask()}
                      className="border-ink text-ink font-ui min-h-12 rounded-pill border px-6 text-[15px] disabled:opacity-50"
                    >
                      {busy ? 'Sending…' : 'Ask for a replacement'}
                    </button>
                    <button type="button" disabled={busy} onClick={() => setPicked(null)} className="text-ink font-ui min-h-12 px-2 text-[15px] underline">
                      Not now
                    </button>
                  </div>
                  {problem ? (
                    <p role="alert" className="text-danger text-sm">
                      {problem}
                    </p>
                  ) : null}
                </div>
              ) : (
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  {REPLACE_REASONS.filter((x) => x.reason !== 'other_option' || r.other_option).map((x) => (
                    <button
                      key={x.reason}
                      type="button"
                      onClick={() => {
                        setProblem(null);
                        setPicked({ itemId: r.item_id, reason: x.reason });
                      }}
                      className="text-ink font-ui min-h-11 text-left text-[15px] underline"
                    >
                      {x.label}
                    </button>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
