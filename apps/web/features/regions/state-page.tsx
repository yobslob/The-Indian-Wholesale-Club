import Link from 'next/link';

import { PRODUCT_TYPE_LABEL, PRODUCT_TYPE_PATH, PRODUCT_TYPES, type ProductType } from '@repo/shared/domain';

import { PAGE, type BrowseQuery } from '@/features/catalog/browse-query';
import { BrowseView } from '@/features/catalog/browse-view';
import { ProductRow } from '@/features/catalog/product-row';
import { Ways } from '@/features/home/ways';
import { StateSignUp } from '@/features/launch/sign-up';
import { CLOSED, LAUNCH, openingTime } from '@/features/launch/words';

import { ComingSoon, RegionTypeTabs } from './region-type-tabs';
import { PictureCredit, StateArrival } from './state-arrival';
import { StateKinds } from './state-kinds';
import styles from './state-page.module.css';
import { faces, FULL_SHELF, kindPhotos, kindsShown, startWith } from './state-shelves';

import type { StateStory } from './stories/types';
import type { BrowsePage, ProductCard, RegionHead, StateOwn, StateShelf } from '@repo/db/store';

const slugOf = (type: ProductType): string => PRODUCT_TYPE_PATH[type].slice(1);

export interface StatePageProps {
  head: RegionHead;
  shelf: StateShelf;
  own: StateOwn[];
  story?: StateStory;
  firstType: ProductType;
  query: BrowseQuery;
  /** The first type's first cards; null when the state's shelf is not drawn. */
  initial: BrowsePage | null;
  /** Closed by an admin until its opening (D-240): people can ask to be told. */
  isClosed: boolean;
  opensAt: string | null;
  /** While the state is not open: the open ones, and what is new in the store. */
  meanwhile?: { states: { slug: string; name: string }[]; arrivals: ProductCard[] };
}

/**
 * One state's page (D-253), in Home's order and with Home's parts: its name and one picture, the kinds it has, one row to start with, then
 * everything. The same page for all 36: a state with a short shelf goes from its name straight to the shelf, and one still to
 * open to what can be bought today.
 */
export function StatePage({ head, shelf, own, story, firstType, query, initial, isClosed, opensAt, meanwhile }: StatePageProps): React.JSX.Element {
  const { region, most_wanted: wanted, curated, type_counts: counts } = head;
  const { name, slug } = region;
  const open = region.is_live && !isClosed;
  // the state's own only: an all-India piece is on the shelf, under its own heading
  const mine = <T extends { region_slug: string | null }>(list: T[]): T[] => list.filter((p) => p.region_slug === slug);
  const chosen = new Set(story?.start?.picks);
  const all = startWith(shelf.picks.filter((p) => chosen.has(p.slug)), mine(curated), mine(wanted), shelf.picks);
  // a picture of its own, or its own pieces in the picture's place
  const { top, row: start } = story?.opening || region.hero_image_path ? { top: [], row: all.slice(0, 10) } : faces(all);
  const kinds = kindsShown(shelf.kinds, story?.kinds);
  const ownCount = shelf.kinds.reduce((n, k) => n + k.count, 0);
  const full = ownCount >= FULL_SHELF;
  const tabs = PRODUCT_TYPES.map((t) => ({ slug: slugOf(t), label: PRODUCT_TYPE_LABEL[t], count: counts[t] }));
  const firstView =
    initial && initial.total > 0 ? (
      <BrowseView productType={firstType} title={PRODUCT_TYPE_LABEL[firstType]} initialQuery={query} initial={{ ...initial, products: initial.products.slice(0, PAGE) }} />
    ) : (
      <ComingSoon type={firstType} regionName={name} />
    );
  const inventory = <RegionTypeTabs tabs={tabs} first={slugOf(firstType)} region={slug} regionName={name} firstView={firstView} />;
  return (
    <div className={styles.page}>
      <StateArrival
        slug={slug}
        name={name}
        line={story?.line ?? region.tagline}
        opening={story?.opening}
        photoPath={region.hero_image_path}
        pieces={open ? top : []}
        status={open ? undefined : [isClosed ? CLOSED.head(name) : 'Coming soon.', opensAt ? `${LAUNCH.opens(openingTime(opensAt))}.` : null].filter(Boolean).join(' ')}
      >
        {isClosed ? <StateSignUp state={slug} name={name} /> : null}
      </StateArrival>
      {open ? (
        <>
          {full && kinds.length > 2 ? <StateKinds region={slug} name={name} kinds={kinds} photos={kindPhotos(own, all.map((p) => p.slug))} /> : null}
          {full && start.length > 3 ? <ProductRow id="start" title={story?.start?.title ?? 'A few to start with'} products={start} /> : null}
          <section id="shop" tabIndex={-1} aria-labelledby="shop-h" className={styles.shop}>
            <h2 id="shop-h" className="section-title">
              {ownCount > 0 ? `Everything from ${name}` : `Nothing from ${name} yet`}
            </h2>
            {inventory}
          </section>
        </>
      ) : (
        <>
          <section aria-labelledby="meanwhile-h" className={`${styles.meanwhile} font-ui`}>
            <h2 id="meanwhile-h" className="section-title">
              Shop all of India
            </h2>
            <Ways only={PRODUCT_TYPES} />
            {meanwhile?.states.length ? (
              <p className={styles.note}>
                Open now:{' '}
                {meanwhile.states.map((s, i) => (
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
          <ProductRow id="arrivals" title="New arrivals" products={meanwhile?.arrivals ?? []} href="/clothing?sort=new" />
        </>
      )}
      <PictureCredit opening={story?.opening} />
    </div>
  );
}
