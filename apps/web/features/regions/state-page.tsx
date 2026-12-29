import Link from 'next/link';

import { PRODUCT_TYPE_LABEL, PRODUCT_TYPE_PATH, PRODUCT_TYPES, type ProductType } from '@repo/shared/domain';

import { PAGE, type BrowseQuery } from '@/features/catalog/browse-query';
import { BrowseView } from '@/features/catalog/browse-view';
import { CuratedCard } from '@/features/catalog/curated-card';
import { ProductRow } from '@/features/catalog/product-row';
import { Ways } from '@/features/home/ways';
import { StateSignUp } from '@/features/launch/sign-up';
import { CLOSED, LAUNCH, openingTime } from '@/features/launch/words';

import { RegionAlbum } from './region-album';
import { ComingSoon, RegionTypeTabs } from './region-type-tabs';
import { ShelfLink } from './shelf-link';
import { StateArrival } from './state-arrival';
import styles from './state-page.module.css';
import { kindsShown } from './state-shelves';
import { StateStorySections } from './state-story';

import type { StateStory } from './stories/types';
import type { BrowsePage, RegionHead, StateShelf } from '@repo/db/store';

const slugOf = (type: ProductType): string => PRODUCT_TYPE_PATH[type].slice(1);

export interface StatePageProps {
  head: RegionHead;
  shelf: StateShelf;
  story?: StateStory;
  firstType: ProductType;
  query: BrowseQuery;
  /** The first type's first cards; null when the state's shelf is not drawn. */
  initial: BrowsePage | null;
  /** Closed by an admin until its opening (D-240): people can ask to be told. */
  isClosed: boolean;
  opensAt: string | null;
  /** Another open state to shop meanwhile. */
  openStates?: { slug: string; name: string }[];
}

/**
 * One state's page (D-247): its arrival, the parts its story gives, then its whole shelf. The same page for a state that is open,
 * one still to come and one with three things on it: each part is drawn only when there is something true to put in it.
 */
export function StatePage({ head, shelf, story, firstType, query, initial, isClosed, opensAt, openStates = [] }: StatePageProps): React.JSX.Element {
  const { region, album, most_wanted: wanted, curated, type_counts: counts } = head;
  const open = region.is_live && !isClosed;
  // the state's own only: an all-India piece is on the shelf, under its own heading
  const own = <T extends { region_slug: string | null }>(list: T[]): T[] => list.filter((p) => p.region_slug === region.slug);
  const kinds = kindsShown(shelf.kinds, story?.kinds);
  const tabs = PRODUCT_TYPES.map((t) => ({ slug: slugOf(t), label: PRODUCT_TYPE_LABEL[t], count: counts[t] }));
  const firstView =
    initial && initial.total > 0 ? (
      <BrowseView productType={firstType} title={PRODUCT_TYPE_LABEL[firstType]} initialQuery={query} initial={{ ...initial, products: initial.products.slice(0, PAGE) }} />
    ) : (
      <ComingSoon type={firstType} regionName={region.name} />
    );
  const inventory = <RegionTypeTabs tabs={tabs} first={slugOf(firstType)} region={region.slug} regionName={region.name} firstView={firstView} />;
  const ownCount = shelf.kinds.reduce((n, k) => n + k.count, 0);
  return (
    <div className={styles.page} data-state={open ? 'open' : 'soon'}>
      <StateArrival
        slug={region.slug}
        name={region.name}
        line={story?.line ?? region.tagline}
        opening={story?.opening}
        photoPath={region.hero_image_path}
        status={open ? undefined : [isClosed ? CLOSED.head(region.name) : 'Coming soon.', opensAt ? `${LAUNCH.opens(openingTime(opensAt))}.` : null].filter(Boolean).join(' ')}
      >
        {isClosed ? (
          <div className={styles.ask}>
            <p>{CLOSED.body}</p>
            <StateSignUp state={region.slug} name={region.name} />
          </div>
        ) : null}
      </StateArrival>
      {open ? (
        <>
          {kinds.length > 2 ? (
            <nav aria-label={`Kinds of goods from ${region.name}`} className={`${styles.kinds} font-ui`}>
              {kinds.map((k) => (
                <ShelfLink key={k.slug} region={region.slug} way={{ type: k.product_type, category: k.slug }}>
                  {k.name}
                </ShelfLink>
              ))}
            </nav>
          ) : null}
          <StateStorySections region={region.slug} sections={story?.sections ?? []} picks={shelf.picks} />
          <ProductRow id="most-wanted" title="Most wanted" sub={`Most ordered from ${region.name} in the last 30 days.`} products={own(wanted)} />
          <CuratedCard id="curated" products={own(curated)} regionName={region.name} />
          <RegionAlbum photos={album} regionName={region.name} />
          <section id="shop" tabIndex={-1} aria-labelledby="shop-h" className={styles.shop}>
            <h2 id="shop-h" className="section-title">
              Shop {region.name}
            </h2>
            {ownCount === 0 ? <p className={`${styles.rule} font-ui`}>Nothing from {region.name} itself is on the shelf today. These come from across India.</p> : null}
            {inventory}
          </section>
        </>
      ) : (
        <>
          <RegionAlbum photos={album} regionName={region.name} />
          <section aria-labelledby="meanwhile-h" className={`${styles.part} font-ui`}>
            <h2 id="meanwhile-h" className="section-title">
              Meanwhile, from the rest of India
            </h2>
            <Ways only={PRODUCT_TYPES} />
            {openStates.length > 0 ? (
              <p className={styles.elsewhere}>
                Open now:{' '}
                {openStates.map((s, i) => (
                  <span key={s.slug}>
                    {i > 0 ? ', ' : null}
                    <Link href={`/states/${s.slug}`} className="text-ink underline underline-offset-[3px]">
                      {s.name}
                    </Link>
                  </span>
                ))}
              </p>
            ) : null}
          </section>
          {isClosed && initial && initial.total > 0 ? (
            <section aria-label={CLOSED.meanwhile} className={styles.shop}>
              {inventory}
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
