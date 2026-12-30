'use client';

import { useState } from 'react';

import { categorySaleAction, refreshAfterCategoryAction, type CategoryBatchResult } from '../actions/category-sales';
import { Modal } from '../modal';
import { button, panel, secondaryButton } from '../styles';

import type { CategorySales } from '@repo/db/admin';

const many = (n: number): string => `${n.toLocaleString('en-US')} piece${n === 1 ? '' : 's'}`;
/** Far more than any category needs: only a stop for a batch that never gets done. */
const MOST_CALLS = 300;

/**
 * D-257: the categories with what each sells, and a switch: off sale puts its pieces away, back on sale brings back exactly
 * those. A run cut short (a closed tab) is finished by pressing the same button again.
 */
export function CategorySales({ categories }: { categories: CategorySales[] }): React.JSX.Element {
  const [rows, setRows] = useState(categories);
  const [asking, setAsking] = useState<CategorySales | null>(null);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<string | null>(null);

  async function run(row: CategorySales): Promise<void> {
    const to = row.on_sale ? 'off' : 'on';
    setBusy(true);
    let done = 0;
    let kept = 0;
    let batch: string | null = null;
    let left = 1;
    let error: string | null = null;
    for (let i = 0; i < MOST_CALLS && left > 0 && !error; i++) {
      const r: CategoryBatchResult = await categorySaleAction(row.id, to, batch).catch(() => ({ ok: false, error: 'It stopped. Press it again to finish.' }));
      if (!r.ok) {
        error = r.error;
        break;
      }
      batch = r.batch.run;
      done += r.batch.pieces;
      kept += r.batch.kept_back;
      left = r.batch.left;
      setSaid(`${row.name}: ${many(done)} so far, ${left.toLocaleString('en-US')} left`);
    }
    await refreshAfterCategoryAction().catch(() => undefined);
    // the counts from what was done, not from a page refresh
    const finished = !error && left === 0;
    setRows((all) =>
      all.map((c) =>
        c.id !== row.id
          ? c
          : to === 'off'
            ? { ...c, on_sale: false, live: c.live - done, waiting: c.waiting + done }
            : { ...c, on_sale: finished, live: c.live + done, waiting: c.waiting - done, kept_back: kept },
      ),
    );
    setSaid(
      error
        ? `${row.name}: ${error} (${many(done)} done)`
        : `${row.name} is ${to === 'off' ? 'off sale' : 'back on sale'}: ${many(done)}.${kept ? ` ${many(kept)} stayed put away: the publish checks refuse them.` : ''}`,
    );
    setBusy(false);
    setAsking(null);
  }

  return (
    <div className="space-y-3">
      <ul className={`${panel} divide-line divide-y !py-1`}>
        {rows.map((c) => (
          <li key={c.id} className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1 py-2">
            <span className="min-w-0 flex-1 text-[14px]">
              <span className="font-medium">{c.name}</span>
              <small className="text-ink-muted block text-[13px]">
                {c.on_sale ? `${many(c.live)} on sale` : 'Off sale'}
                {c.waiting ? ` · ${many(c.waiting)} put away` : ''}
              </small>
            </span>
            <button type="button" className={secondaryButton} disabled={busy} aria-label={`${c.on_sale ? 'Take off sale' : 'Put back on sale'}: ${c.name}`} onClick={() => setAsking(c)}>
              {c.on_sale ? 'Take off sale' : 'Put back on sale'}
            </button>
          </li>
        ))}
      </ul>
      {said && !asking ? (
        <p role="status" className="text-[13px]">
          {said}
        </p>
      ) : null}
      {asking ? (
        <Modal title={asking.on_sale ? `Take ${asking.name} off sale?` : `Put ${asking.name} back on sale?`} onClose={() => (busy ? undefined : setAsking(null))}>
          <p className="mb-3 text-[14px] leading-[1.5]">
            {asking.on_sale
              ? `Customers stop seeing its ${many(asking.live)}, and nothing new can go on sale in it. Orders already placed do not change. You can put it back.`
              : `Its ${many(asking.waiting)} go back on the store. Any the publish checks refuse now stay put away.`}
          </p>
          {busy && said ? (
            <p role="status" className="mb-3 text-[14px] font-medium">
              {said}
            </p>
          ) : null}
          <div className="flex justify-end gap-2">
            <button type="button" className={secondaryButton} disabled={busy} onClick={() => setAsking(null)}>
              Not now
            </button>
            <button type="button" data-autofocus className={button} disabled={busy} onClick={() => void run(asking)}>
              {busy ? 'Working, keep this open…' : asking.on_sale ? 'Take off sale' : 'Put back on sale'}
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
