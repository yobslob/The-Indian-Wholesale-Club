'use client';

import { useEffect, useRef, useState } from 'react';

import { HeaderIcon } from '@/features/shell/header-icons';

import styles from './browse.module.css';

function FilterIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </svg>
  );
}

/**
 * Phones and tablets (D-084): Filter and the sort on one bar that stays under the header while the list scrolls. The
 * button opens the menu's side panel (D-079 motion) with the filter groups (D-136); each choice applies at once behind the
 * panel, which stays open until "Show the pieces".
 */
export function PhoneFilter({
  chosen,
  active,
  beside,
  onClear,
  children,
}: {
  chosen: string;
  /** How many filters are on: said on the button. */
  active: number;
  /** The sort, on the bar's right. */
  beside: React.ReactNode;
  /** Shown only when something is chosen. */
  onClear: (() => void) | null;
  children: React.ReactNode;
}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    close.current?.focus();
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="contents lg:hidden">
      <div className={`${styles.bar} font-ui`}>
        <button
          ref={button}
          type="button"
          className={styles.button}
          aria-label={`Filter${active > 0 ? ` ${active}` : ''}: ${chosen}`}
          aria-expanded={open}
          aria-controls="filter-panel"
          onClick={() => setOpen(true)}
        >
          <FilterIcon />
          <span aria-hidden="true">Filter</span>{' '}
          {active > 0 ? (
            <b className={styles.active} aria-hidden="true">
              {active}
            </b>
          ) : null}
        </button>
        {beside}
      </div>
      <div className="site-scrim" data-open={open || undefined} aria-hidden="true" onClick={() => setOpen(false)} />
      <aside id="filter-panel" className="site-panel font-ui" data-open={open || undefined} aria-label="Filter">
        <div className={styles.head}>
          <h2 className="font-heading">Filter</h2>
          {onClear ? (
            <button type="button" className={styles.clearAll} onClick={onClear}>
              Clear
            </button>
          ) : null}
          <button
            ref={close}
            type="button"
            className="site-icon"
            aria-label="Close filter"
            onClick={() => {
              setOpen(false);
              button.current?.focus();
            }}
          >
            <HeaderIcon name="close" />
          </button>
        </div>
        <div className="pt-4">{children}</div>
        <div className={styles.done}>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              button.current?.focus();
            }}
          >
            Show the pieces
          </button>
        </div>
      </aside>
    </div>
  );
}
