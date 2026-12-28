import { Fragment } from 'react';

import { DRAWER_EVERY, DRAWER_SIZE, FinishingDrawer } from './finishing-drawer';
import { ProductCard } from './product-card';

import type { BrowseQuery } from './browse-query';
import type { BrowseMeta } from './use-browse';
import type { BrowsePage } from '@repo/db/store';

/** One read's cards: whole rows at two, three and four columns, so what follows them starts on a line of its own. */
export const FIRST_BATCH = 24;

/**
 * A list's cards (docs/brand.md §Lists), and the few things that may stand between them, each in a fixed place: a category's
 * guide after the first 24 (what loads later goes under it, so it never moves; D-247), Clothing's drawers (D-144), and on a
 * state's own page the line where its pieces end and the rest of India's begin.
 */
export function CardGrid({ products, meta, query, replacing, onChange, guide }: {
  products: BrowsePage['products'];
  meta: BrowseMeta;
  query: BrowseQuery;
  replacing: boolean;
  onChange: (next: BrowseQuery) => void;
  guide?: React.ReactNode;
}): React.JSX.Element {
  const inState = Boolean(query.inState);
  const national = inState ? products.findIndex((p) => !p.region_slug) : -1;
  const guideAt = guide ? Math.min(FIRST_BATCH, products.length) - 1 : -1;
  return (
    <div data-card-grid="" aria-busy={replacing} className={`card-grid ${replacing ? 'opacity-50' : ''}`}>
      {products.map((p, i) => (
        <Fragment key={p.id}>
          {i === national ? <h3 className="card-grid-part section-title">From across India</h3> : null}
          <ProductCard product={p} layout="side" />
          {i === guideAt ? guide : null}
        </Fragment>
      ))}
      {Array.from({ length: Math.ceil(meta.drawer.length / DRAWER_SIZE) }, (_, k) => {
        const cards = products.slice(k * DRAWER_EVERY, (k + 1) * DRAWER_EVERY).length;
        return k > 0 && cards === 0 ? null : (
          <FinishingDrawer
            key={k}
            index={k}
            // two full rows at four columns; a state's list has a line of its own in it, so its drawers follow the cards
            placed={cards >= 8 && !inState}
            items={meta.drawer.slice(k * DRAWER_SIZE, (k + 1) * DRAWER_SIZE)}
            query={query}
            onChange={onChange}
          />
        );
      })}
    </div>
  );
}
