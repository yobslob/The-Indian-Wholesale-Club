'use client';

import { PRODUCT_TYPE_PATH, type ProductType } from '@repo/shared/domain';

/** A kind of goods on the state's own shelf. */
export interface ShelfWay {
  type: ProductType;
  category?: string;
}

/** Said on the window when a link higher on a state's page opens a kind on its shelf (region-type-tabs.tsx listens). */
export const SHELF_EVENT = 'iwc:shelf';

export function shelfHref(region: string, way: ShelfWay): string {
  const q = new URLSearchParams();
  q.set('type', PRODUCT_TYPE_PATH[way.type].slice(1));
  if (way.category) q.set('category', way.category);
  const s = q.toString();
  return `/states/${region}${s ? `?${s}` : ''}#shop`;
}

/**
 * From a part of a state's page to its whole shelf, opened at one kind (D-247). A real address, so it can be shared, opened in a
 * new tab and used without JavaScript; a plain press opens it in place, and Back returns to where the reader was.
 */
export function ShelfLink({ region, way, className, children }: { region: string; way: ShelfWay; className?: string; children: React.ReactNode }): React.JSX.Element {
  const href = shelfHref(region, way);
  return (
    <a
      href={href}
      className={className}
      onClick={(e) => {
        const shelf = document.getElementById('shop');
        if (!shelf || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        // a fresh entry: none of the snapshot marks of the one being left (use-browse.ts)
        const state = { ...((window.history.state as Record<string, unknown> | null) ?? {}) };
        delete state['iwc-browse'];
        window.history.pushState(state, '', href);
        window.dispatchEvent(new CustomEvent(SHELF_EVENT));
        shelf.scrollIntoView();
        shelf.focus({ preventScroll: true });
      }}
    >
      {children}
    </a>
  );
}
