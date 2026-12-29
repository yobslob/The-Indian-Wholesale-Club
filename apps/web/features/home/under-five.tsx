import Link from 'next/link';

import { ProductCard } from '@/features/catalog/product-card';
import { RowScroller } from '@/features/catalog/row-scroller';
import { Dollars } from '@/features/shell/market';

import { UNDER_5, UNDER_5_CENTS } from './home-words';
import { UnderFive } from './under-five-price';

import type { RegionProductCard } from '@repo/db/store';

/**
 * Under $5 (D-250), in the shape the founder drew: a name, a rule, View All, and three packs across a phone. `picked` first; when
 * fewer than six of them are left, the store's cheapest (`cheapest`, store_home) fill the row with their own photos.
 */
export function UnderFiveRow({ picked, cheapest }: { picked: RegionProductCard[]; cheapest: RegionProductCard[] }): React.JSX.Element | null {
  const ours = picked.filter((p) => p.price_cents < UNDER_5_CENTS);
  const row = ours.length >= 6 ? ours : [...ours, ...cheapest.filter((p) => !ours.some((o) => o.id === p.id))].slice(0, 12);
  if (row.length === 0) return null;
  return (
    <section id="under-5" aria-labelledby="under-5-h" className="under">
      <div className="under-head">
        <h2 id="under-5-h">
          <Dollars text="Under $5" up />
        </h2>
        <i aria-hidden="true" />
        <Link href="/food?max=5&sort=price-asc" prefetch={false} className="font-ui">
          View All<span className="sr-only"> food under $5</span>
          <svg viewBox="0 0 18 12" aria-hidden="true" focusable="false">
            <path d="M1 6h15M11.5 1.5 16 6l-4.5 4.5" />
          </svg>
        </Link>
      </div>
      <RowScroller label="Under $5" headed>
        {row.map((p) => (
          <UnderFive key={p.id} id={p.id} cents={p.price_cents}>
            <ProductCard product={p} size="sm" layout="row" reveal={false} photo={UNDER_5.includes(p.slug) ? `/visuals/under-5/${p.slug}.webp` : undefined} />
          </UnderFive>
        ))}
      </RowScroller>
    </section>
  );
}
