import { ProductStrip } from './product-row';

import type { RegionProductCard } from '@repo/db/store';

/**
 * "Curated for you" in one card (D-051): an intro, then the picks as a standard row of full-size cards with the
 * row's arrows (D-062, D-081). The picks are an admin's per region (D-056); personalising them from saves and views comes later.
 */
export function CuratedCard({
  id,
  products,
  regionName,
}: {
  id: string;
  products: RegionProductCard[];
  /** Null on an all-India piece's page (D-121): no state is named. */
  regionName: string | null;
}): React.JSX.Element | null {
  if (products.length === 0) return null;
  return (
    <section aria-labelledby={id} className="home-section">
      <div>
        <h2 id={id} className="section-title">
          Picked for you
        </h2>
        <p className="text-ink-muted mb-[clamp(16px,1.8vw,24px)] mt-1 text-[15px]">{regionName ? `Chosen by us from ${regionName}.` : 'Chosen by us.'}</p>
        <ProductStrip products={products} label="Curated for you" />
      </div>
    </section>
  );
}
