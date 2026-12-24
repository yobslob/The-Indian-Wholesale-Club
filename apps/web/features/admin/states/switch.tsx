'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import {
  closeStateAction,
  openStateAction,
  refreshStoreAction,
  type BatchResult,
} from '../actions/states';
import { Modal } from '../modal';
import { button, secondaryButton } from '../styles';

interface StateRef {
  id: string;
  name: string;
}
const many = (n: number, what: string): string =>
  `${n.toLocaleString('en-US')} ${what}${n === 1 ? '' : 's'}`;
/** Far more than any state needs: only a stop for a batch that never gets done. */
const MOST_CALLS = 600;

/**
 * D-240: Close or Open, for one state or many, a batch at a time with the count on screen; the store is refreshed once at the
 * end. A run cut short (a closed tab, a lost connection) is finished by pressing the same button again.
 */
export function StateSwitch({
  states,
  to,
  label,
  title,
  children,
  main = false,
}: {
  states: StateRef[];
  to: 'closed' | 'open';
  label: string;
  title: string;
  children: React.ReactNode;
  main?: boolean;
}): React.JSX.Element {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ text: string; bad: boolean } | null>(null);

  // names what it does: the box's own way out is called Close too
  const act = `${to === 'closed' ? 'Close' : 'Open'} ${states.length === 1 ? states[0]!.name : `${states.length} states`}`;

  async function run(): Promise<void> {
    setBusy(true);
    const sum = { pieces: 0, recipes: 0, keptBack: 0 };
    const counted = (): string => `${many(sum.pieces, 'piece')}, ${many(sum.recipes, 'recipe')}`;
    let stopped: string | null = null;
    for (const [n, state] of states.entries()) {
      let batch: string | null = null;
      for (let i = 0; i < MOST_CALLS; i++) {
        const r: BatchResult =
          to === 'closed'
            ? await closeStateAction(state.id)
            : await openStateAction(state.id, batch);
        if (r.error) {
          stopped = `${state.name}: ${r.error}`;
          break;
        }
        batch = r.run;
        sum.pieces += r.pieces;
        sum.recipes += r.recipes;
        sum.keptBack += r.keptBack;
        setSaid({
          text: `${state.name}${states.length > 1 ? ` (${n + 1} of ${states.length})` : ''}: ${counted()} so far, ${r.left.toLocaleString('en-US')} left`,
          bad: false,
        });
        if (r.left === 0) break;
      }
      if (stopped) break;
    }
    if (sum.pieces || sum.recipes || !stopped) await refreshStoreAction();
    const kept = sum.keptBack ? ` ${sum.keptBack} stayed put away: the state's page says why.` : '';
    setSaid(
      stopped
        ? { text: `Stopped at ${stopped}. ${counted()} done; press it again to finish.`, bad: true }
        : { text: `${to === 'closed' ? 'Closed' : 'Open'}: ${counted()}.${kept}`, bad: false },
    );
    setBusy(false);
    setAsking(false);
    router.refresh();
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        className={main ? button : secondaryButton}
        disabled={busy}
        onClick={() => setAsking(true)}
      >
        {label}
      </button>
      {asking ? (
        <Modal title={title} onClose={() => (busy ? undefined : setAsking(false))}>
          <div className="mb-3 space-y-2 text-[14px] leading-[1.5]">{children}</div>
          {busy && said ? (
            <p role="status" className="mb-3 text-[14px] font-medium">
              {said.text}
            </p>
          ) : null}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAsking(false)}
              disabled={busy}
              className={secondaryButton}
            >
              Not now
            </button>
            <button
              type="button"
              data-autofocus
              disabled={busy}
              onClick={() => void run()}
              className={button}
            >
              {busy ? 'Working, keep this open…' : act}
            </button>
          </div>
        </Modal>
      ) : null}
      {!asking && said ? (
        <p role="status" className={`text-[13px] ${said.bad ? 'text-danger' : ''}`}>
          {said.text}
        </p>
      ) : null}
    </div>
  );
}
