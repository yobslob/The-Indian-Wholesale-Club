'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { pickAgainAction } from '../actions/recipe-pick';
import { button } from '../styles';

/**
 * Pick again (D-216, founder 2026-12-02: "find items according to relevance and then select the cheapest one in it").
 * Runs every recipe through the relevant pick, a batch at a time (D-146), and says what moved.
 */
export function RecipesPickAgain(): React.JSX.Element {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{
    changed: number;
    picked: number;
    local: number;
    error: string | null;
  } | null>(null);

  async function run(): Promise<void> {
    setBusy(true);
    let after: string | null = null;
    const sum = { changed: 0, picked: 0, local: 0, error: null as string | null };
    for (let i = 0; i < 100; i++) {
      const r = await pickAgainAction(after);
      if (r.error) {
        sum.error = r.error;
        break;
      }
      sum.changed += r.changed;
      sum.picked += r.picked;
      sum.local += r.local;
      setDone({ ...sum });
      if (!r.next) break;
      after = r.next;
    }
    setDone(sum);
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="space-y-2">
      <button type="button" className={button} disabled={busy} onClick={() => void run()}>
        {busy ? 'Picking…' : 'Pick again'}
      </button>
      {done ? (
        <div className="text-sm" role="status">
          {done.error ? <p className="text-danger">{done.error}</p> : null}
          <p>
            {done.picked} ingredients took a better piece · {done.local} with nothing relevant moved
            to the local shop · {done.changed} live recipes changed.
          </p>
        </div>
      ) : null}
    </div>
  );
}
