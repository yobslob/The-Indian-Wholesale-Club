'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef } from 'react';

import { InfoBlocks } from '@/features/info/info-blocks';

import styles from './category-guide.module.css';

import type { CategoryGuide as Guide } from './types';

/** Opens the guide and puts the reader at its heading: what the link beside the page's name does. */
export function goToGuide(): void {
  const box = document.getElementById('guide');
  if (!box) return;
  box.querySelector<HTMLDetailsElement>('details[data-more]')?.setAttribute('open', '');
  const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  box.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
  box.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
}

const KEY = 'iwc-guide-open';

/**
 * A category's guide in its fixed place among the products (D-247; card-grid.tsx puts it after the first full rows, and whatever
 * loads later goes under it). In the page from the server, whole, folded with the browser's own <details>, so it reads without
 * JavaScript and search engines have all of it. Left open, it is open again on the way Back from a product, or the page would be
 * shorter than the place one comes back to.
 */
export function CategoryGuide({ id, guide }: { id: string; guide: Guide }): React.JSX.Element {
  const more = useRef<HTMLDetailsElement>(null);
  useLayoutEffect(() => {
    try {
      if (sessionStorage.getItem(KEY) === id && more.current) more.current.open = true;
    } catch {
      // storage blocked: it starts folded
    }
  }, [id]);
  useEffect(() => {
    // a link to #guide, or a shared one, opens it
    if (window.location.hash === '#guide' && more.current) more.current.open = true;
  }, []);
  return (
    <section id="guide" aria-labelledby="guide-h" className={`${styles.guide} font-ui`} data-guide={id}>
      <div>
        <h2 id="guide-h" tabIndex={-1} className="section-title">
          {guide.title}
        </h2>
        <p>{guide.intro}</p>
      </div>
      <details
        ref={more}
        data-more=""
        onToggle={(e) => {
          // the questions inside fold too, and say so to this one
          if (e.target !== e.currentTarget) return;
          try {
            if (e.currentTarget.open) sessionStorage.setItem(KEY, id);
            else if (sessionStorage.getItem(KEY) === id) sessionStorage.removeItem(KEY);
          } catch {
            // storage blocked: nothing kept
          }
        }}
      >
        <summary>
          <span>Read the guide</span>
          <span>Close the guide</span>
        </summary>
        <div className={styles.text}>
          <InfoBlocks blocks={guide.blocks} />
          <ul className={styles.related} aria-label="Related">
            {guide.related.map((r) => (
              <li key={r.href}>
                <Link href={r.href} prefetch={false}>
                  {r.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </details>
      <a href="#results" className={styles.back}>
        Back to the products
      </a>
    </section>
  );
}
