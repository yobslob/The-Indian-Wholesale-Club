import Link from 'next/link';

import { ProductCard } from './product-card';
import { RowScroller } from './row-scroller';

import type { ProductCard as ProductCardData, RegionProductCard } from '@repo/db/store';

type CardData = ProductCardData & Partial<Pick<RegionProductCard, 'available' | 'quick_add'>>;

export const sectionHeading = 'section-title';
/** The quiet button that opens a whole list (D-251; globals.css .soft-button). */
export const seeAllPill = 'soft-button';

/** Cards a row shows before it is scrolled sideways on a wide screen: only these get the scroll reveal. */
const REVEALED = 5;

/** The cards of a row, each a fixed width so the row scrolls sideways (D-062). */
export function ProductStrip<T extends CardData>({
  products,
  label,
  size = 'md',
  badge,
  headed = false,
}: {
  products: T[];
  label: string;
  size?: 'md' | 'sm';
  badge?: (p: T) => React.ReactNode;
  /** Inside a section named by its own heading (ProductRow): the list needs no name of its own. */
  headed?: boolean;
}): React.JSX.Element {
  // phones: a smaller card, so more than two show at once (founder, 2026-10-24)
  const width = size === 'sm' ? 'w-[clamp(148px,15vw,208px)]' : 'w-[158px] sm:w-[clamp(176px,19.5vw,290px)]';
  return (
    <RowScroller label={label} headed={headed}>
      {products.map((p, i) => (
        <li key={p.id} className={`${width} shrink-0 snap-start`}>
          <ProductCard product={p} size={size} layout="row" badge={badge?.(p)} reveal={i < REVEALED} />
        </li>
      ))}
    </RowScroller>
  );
}

/**
 * A titled row of product cards (D-062). `href` adds "See all", the page with every card of that list; rows that
 * already show their whole list (Most wanted, Leaving soon) leave it out.
 */
export function ProductRow<T extends CardData>({
  id,
  title,
  sub,
  products,
  href,
  size,
  badge,
}: {
  id: string;
  title: string;
  sub?: string;
  products: T[];
  href?: string;
  size?: 'md' | 'sm';
  badge?: (p: T) => React.ReactNode;
}): React.JSX.Element | null {
  if (products.length === 0) return null;
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="home-section">
      <div className="section-head">
        <div className="min-w-0">
          <h2 id={`${id}-h`} className={sectionHeading} data-reveal="">
            {title}
          </h2>
          {sub ? <p>{sub}</p> : null}
        </div>
        {href ? (
          <Link href={href} prefetch={false} className={seeAllPill}>
            See all<span className="sr-only"> {title}</span>
          </Link>
        ) : null}
      </div>
      <ProductStrip products={products} label={title} size={size} badge={badge} headed />
    </section>
  );
}
