'use client';

import { useEffect, useRef, useState } from 'react';

import { cookTime } from '@repo/shared/domain';

import styles from './cook-mode.module.css';
import { useWakeLock } from './use-wake-lock';

interface Amount {
  label: string;
  amount: string;
}
export interface CookStep {
  text: string;
  minutes: number | null;
  /** The ingredients this step is the first to use. */
  uses: Amount[];
}

const clock = (ms: number): string => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(h ? 2 : 1, '0');
  return `${h ? `${h}:` : ''}${mm}:${String(s % 60).padStart(2, '0')}`;
};

/**
 * Cook mode (plan §4.3, D-254): one step at a time in letters one reads from the counter, what goes in with its amounts, a timer
 * for the step, and the screen kept on. A timer runs on while other steps are read. Closing it goes back to the page as it was.
 */
export function CookMode({ name, steps, all }: { name: string; steps: CookStep[]; all: Amount[] }): React.JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const [list, setList] = useState(false);
  const [ends, setEnds] = useState<Record<number, number>>({});
  const [now, setNow] = useState(0);
  const rung = useRef(new Set<number>());
  useWakeLock(open);

  const running = Object.keys(ends).length > 0;
  useEffect(() => {
    if (!running) return;
    const tick = (): void => {
      const t = Date.now();
      setNow(t);
      for (const [i, end] of Object.entries(ends))
        if (t >= end && !rung.current.has(Number(i))) {
          rung.current.add(Number(i));
          navigator.vibrate?.([300, 150, 300]);
        }
    };
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [running, ends]);

  // the page behind stands still
  useEffect(() => {
    if (!open) return;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [open]);

  const go = (to: number): void => {
    setAt(to);
    setList(false);
    dialog.current?.querySelector('[data-step]')?.scrollTo(0, 0);
  };
  const start = (i: number, minutes: number): void => {
    rung.current.delete(i);
    setNow(Date.now());
    setEnds((e) => ({ ...e, [i]: Date.now() + minutes * 60_000 }));
  };
  const stop = (i: number): void =>
    setEnds((e) => {
      const rest = { ...e };
      delete rest[i];
      return rest;
    });

  const step = steps[at];
  const last = at === steps.length - 1;
  const others = Object.entries(ends).filter(([i]) => Number(i) !== at || list);
  if (!step) return <></>;
  return (
    <>
      <button
        type="button"
        className="soft-button"
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        Cook mode
      </button>
      <dialog ref={dialog} aria-label={`Cook mode: ${name}`} className={`${styles.cook} font-ui`} onClose={() => setOpen(false)}>
        <header>
          <p>
            Step <b>{at + 1}</b> of {steps.length}
          </p>
          <button type="button" className="soft-button" aria-pressed={list} onClick={() => setList((v) => !v)}>
            Quantities
          </button>
          <button type="button" className="soft-button" onClick={() => dialog.current?.close()}>
            Close
          </button>
        </header>
        <div className={styles.progress} aria-hidden="true" style={{ '--done': (at + 1) / steps.length } as React.CSSProperties} />
        {others.length > 0 ? (
          <p className={styles.running}>
            {others.map(([i, end]) => (
              <button key={i} type="button" onClick={() => go(Number(i))} data-done={now >= end ? '' : undefined}>
                Step {Number(i) + 1}: {now >= end ? 'time is up' : clock(end - now)}
              </button>
            ))}
          </p>
        ) : null}
        <div data-step="" className={styles.step} aria-live="polite">
          {list ? (
            <ul className={styles.all}>
              {all.map((l, i) => (
                <li key={`${l.label}-${i}`}>
                  <b>{l.amount}</b> {l.label}
                </li>
              ))}
            </ul>
          ) : (
            <>
              <p className={styles.text}>{step.text}</p>
              {step.uses.length > 0 ? (
                <ul className={styles.uses}>
                  {step.uses.map((l) => (
                    <li key={l.label}>
                      <b>{l.amount}</b> {l.label}
                    </li>
                  ))}
                </ul>
              ) : null}
            </>
          )}
        </div>
        {!list && step.minutes ? (
          <Timer minutes={step.minutes} left={ends[at] === undefined ? null : ends[at]! - now} onStart={() => start(at, step.minutes!)} onStop={() => stop(at)} />
        ) : null}
        <footer>
          <button type="button" disabled={at === 0} onClick={() => go(at - 1)}>
            Back
          </button>
          <button type="button" onClick={() => (last ? dialog.current?.close() : go(at + 1))}>
            {last ? 'Done' : 'Next'}
          </button>
        </footer>
      </dialog>
    </>
  );
}

function Timer({ minutes, left, onStart, onStop }: { minutes: number; left: number | null; onStart: () => void; onStop: () => void }): React.JSX.Element {
  const up = left !== null && left <= 0;
  return (
    <div className={styles.timer} data-up={up ? '' : undefined}>
      <span role={up ? 'alert' : 'timer'}>{left === null ? cookTime(minutes) : up ? 'Time is up' : clock(left)}</span>
      <button type="button" className="soft-button" onClick={left === null ? onStart : onStop}>
        {left === null ? 'Start timer' : up ? 'OK' : 'Stop'}
      </button>
    </div>
  );
}
