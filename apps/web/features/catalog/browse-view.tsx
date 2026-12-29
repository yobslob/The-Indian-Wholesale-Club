'use client';

import { useRef, useState } from 'react';

import { sizeLabel } from '@repo/shared/domain';

import { useMoney } from '@/features/shell/market';

import { ANY_STATE,
  browseHref,
  PAGE,
  priceLabel,
  SORT_CHOICES,
  WHO_LABEL,
  withFilter,
  type BrowseQuery,
} from './browse-query';
import { CardGrid } from './card-grid';
import { FilterPanel } from './filter-panel';
import styles from './filters.module.css';
import { GroupRail } from './group-rail';
import railStyles from './group-rail.module.css';
import { guideKey } from './guides';
import { CategoryGuide, goToGuide } from './guides/category-guide';
import { useGuide } from './guides/use-guide';
import { MoreOnScroll } from './more-on-scroll';
import { PhoneFilter } from './phone-filter';
import { SectionTiles } from './section-tiles';
import { inTraditionOrder, SPIRITUAL } from './traditions';
import { useBrowse } from './use-browse';
import { WhoTiles } from './who-tiles';

import type { CategoryGuide as CategoryGuideData } from './guides/types';
import type { BrowsePage, BrowseSort } from '@repo/db/store';
import type { ProductType } from '@repo/shared/domain';

/**
 * A See all page (docs/brand.md §Lists): its heading, the kinds' picture rail (D-191), the filters and the cards (D-136). From
 * 1024 px the filter panel stands beside the rail; below that Filter, the count and the sort are one row, what is chosen as chips with ×, the sort, the grid and its endless scroll. Choosing anything swaps
 * only the cards (use-browse.ts); the page around them stays as it is. D-191: Popular by default. D-144: on Clothing
 * the finishing touches in a drawer after the second row of every 24 cards. D-247: Spiritual's rail is its traditions. How many pieces there are is
 * never shown: it changes daily and helps nobody choose.
 */
export function BrowseView({
  productType,
  title,
  initialQuery,
  initial,
  guide: firstGuide = null,
  start = 0,
}: {
  productType: ProductType;
  title: string;
  initialQuery: BrowseQuery;
  initial: BrowsePage;
  /** The guide of the category the page was built for (guides/index.ts); another's is fetched when it is chosen. */
  guide?: CategoryGuideData | null;
  /** The first card's place in the list, on ?page=2 and on. */
  start?: number;
}): React.JSX.Element {
  const { query, meta, products, skipped, loading, stuck, failed, apply, showMore, retry } = useBrowse(
    productType,
    initialQuery,
    initial,
    start,
  );
  const key = productType === 'food' ? guideKey(query) : null;
  const guide = useGuide(key, guideKey(initialQuery), firstGuide);
  const results = useRef<HTMLDivElement>(null);

  // D-157: on a state's own page the state is the page's: no State filter, chip or name in the heading
  const inState = Boolean(query.inState);
  // D-195: every state's pieces (Traditional wear) has its own chip
  const stateName = inState
    ? undefined
    : query.state === ANY_STATE
      ? 'From every state'
      : meta.regions.find((s) => s.slug === query.state)?.name;
  const categoryName = [...meta.groups, ...meta.categories].find((c) => c.slug === query.category)?.name;
  const subName = meta.subcategories.find((s) => s.slug === query.sub)?.name;
  const { say } = useMoney();
  // the filter reads the US prices, so its figures stay US dollars, written US$ abroad (D-244)
  const figures = priceLabel(query);
  const price = figures && say(figures, { usd: true });
  const whoName = query.who ? WHO_LABEL[query.who] : undefined;
  const chosen = Boolean((query.state && !inState) || query.category || query.sub || price || query.sizes.length || query.who);

  // the kind is marked in the rail, Women or Men above the list, and from 1024 px the category in the panel: only the rest
  // needs a chip
  const narrowed = Boolean((query.state && !inState) || price || query.sizes.length);
  const active = [query.state && !inState, inState && query.who, query.category, price, query.sizes.length > 0].filter(Boolean).length;

  /** A filter applied: the cards swap in place; if the reader is far down, back to the top of the cards. */
  const [changed, setChanged] = useState(false);
  const change = (next: BrowseQuery): void => {
    setChanged(true);
    apply(next);
    const top = results.current?.getBoundingClientRect().top ?? 0;
    const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top-h')) || 56;
    if (top < header) window.scrollTo({ top: window.scrollY + top - header - 16, behavior: 'smooth' });
  };
  // the state page has its own h1 (the state's name)
  const Heading = inState ? 'h3' : 'h1';
  const chip = (label: string, change_: Partial<BrowseQuery>) => {
    const next = withFilter(query, change_);
    return (
      <a
        key={label}
        href={browseHref(productType, next)}
        className={styles.chip}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
          e.preventDefault();
          change(next);
        }}
      >
        {label}
        <b aria-hidden="true">×</b>
        <span className="sr-only">(remove)</span>
      </a>
    );
  };
  const clearAll = withFilter(query, { state: query.inState, category: undefined, sub: undefined, who: undefined, min: undefined, max: undefined, sizes: [] });
  // D-247: Spiritual's rail is its traditions, those with a piece, always in one order; Everything's rail leaves them out
  const spiritual = productType === 'home' && query.category === SPIRITUAL;
  // On a state's page the kinds to jump between are the state's own (D-247); the rest of India's stay in the departments. A state
  // with none of this type keeps them all: its list is the rest of India's.
  const ownOnly = <T extends { slug: string; own?: boolean }>(list: T[], on?: string): T[] => (inState && list.some((x) => x.own) ? list.filter((x) => x.own || x.slug === on) : list);
  const kinds = ownOnly(meta.subcategories, query.sub);
  const railMeta = { ...meta, subcategories: productType !== 'home' ? kinds : spiritual ? inTraditionOrder(kinds) : kinds.filter((s) => s.category_slug !== SPIRITUAL) };
  const panelMeta = inState ? { ...meta, groups: [], categories: ownOnly(meta.categories, query.category) } : meta;
  // D-191: only where there are kinds to jump between
  // D-253: a state's page has its kinds in pictures above the shelf, so no rail, and no doors: who a piece is for is in the filters
  const railed = !inState && (railMeta.subcategories.length > 1 || Boolean(query.sub));
  // three jars and no choices to make between them: no empty column beside them
  const choices = Boolean(chosen || meta.categories.length > 1 || meta.sizes.length > 0 || (!inState && meta.regions.length > 1) || (meta.prices && meta.prices.max - meta.prices.min >= 500));
  const panel = (
    <FilterPanel productType={productType} query={query} meta={panelMeta} onChange={change} states={!inState} wears={inState && productType === 'clothing' ? meta.wears : null} />
  );

  // beside Filter on a phone, above the cards from 1024 px
  const sorting = (
    <label className="font-ui inline-flex min-w-0 items-center gap-2 text-[15px]">
      <span className="text-ink-muted max-lg:sr-only">Sort by</span>
      <select
        value={query.sort}
        onChange={(e) => change(withFilter(query, { sort: e.target.value as BrowseSort }))}
        className="border-line bg-paper hover:border-ink min-h-11 min-w-0 max-w-[62vw] rounded-pill border px-3.5 font-medium lg:w-auto"
      >
        {SORT_CHOICES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="list-page">
      <div className="list-head">
        <Heading className={inState ? (categoryName || subName ? 'section-title' : 'sr-only') : 'page-title'}>
          {subName ?? categoryName ?? title}
          {whoName ? <span className="text-ink-muted"> · {whoName}</span> : null}
          {stateName ? <span className="text-ink-muted"> · {stateName}</span> : null}
        </Heading>
        {guide ? (
          <a
            href="#guide"
            className={styles.about}
            onClick={(e) => {
              e.preventDefault();
              goToGuide();
            }}
          >
            {guide.about}
          </a>
        ) : null}
        {/* said once here instead of on every card; the words are the store layout's CSS variables, so a list carries none */}
        <p className="list-days lg:hidden" data-days={productType === 'food' ? 'food' : 'standard'} />
      </div>
      {!inState && productType === 'clothing' && meta.wears ? <WhoTiles query={query} counts={meta.wears} onChange={change} /> : null}
      {!inState && productType === 'home' ? <SectionTiles query={query} meta={meta} onChange={change} /> : null}
      <PhoneFilter
        chosen={`${whoName ? `${whoName} · ` : ''}${inState ? '' : `${stateName ?? 'All states'} · `}${subName ?? categoryName ?? 'Everything'}${price ? ` · ${price}` : ''}`}
        active={active}
        beside={sorting}
        onClear={chosen ? () => change(clearAll) : null}
      >
        {panel}
      </PhoneFilter>
      <div data-list="" data-railed={railed ? '' : undefined} className={railed ? railStyles.withRail : undefined}>
      {railed ? <GroupRail productType={productType} query={query} meta={railMeta} onChange={change} /> : null}
      <div className={choices ? 'min-w-0 lg:grid lg:grid-cols-[216px_minmax(0,1fr)] lg:gap-[clamp(28px,3vw,48px)]' : 'min-w-0'}>
        <aside aria-label="Filters" className={choices ? 'hidden lg:block' : 'hidden'}>
          <div
            className="no-scrollbar sticky top-[calc(var(--top-h)+20px)] max-h-[calc(100dvh-var(--top-h)-40px)] overflow-y-auto pb-6 pr-1"
          >
            {panel}
          </div>
        </aside>
        <div ref={results} id="results" tabIndex={-1} className="min-w-0 scroll-mt-24 outline-none">
          <div className={`${narrowed || categoryName ? 'mb-3' : ''} flex flex-wrap items-center gap-x-4 gap-y-3 lg:mb-5`}>
            <p className="font-ui text-ink-muted m-0 hidden text-[15px] lg:block">
              <span className="list-days" data-days={productType === 'food' ? 'food' : 'standard'} />
            </p>
            {narrowed || categoryName ? (
              <div className={`${styles.chips} order-last w-full md:order-none md:w-auto ${narrowed ? '' : 'lg:hidden'}`}>
                {categoryName ? <span className="lg:hidden">{chip(categoryName, { category: undefined, sub: undefined })}</span> : null}
                {stateName ? chip(stateName, { state: undefined }) : null}
                {price ? chip(price, { min: undefined, max: undefined }) : null}
                {query.sizes.map((s) => chip(sizeLabel(s), { sizes: query.sizes.filter((x) => x !== s) }))}
                {narrowed ? <a
                  href={browseHref(productType, clearAll)}
                  className="font-ui text-ink-muted text-sm underline underline-offset-4"
                  onClick={(e) => {
                    e.preventDefault();
                    change(clearAll);
                  }}
                >
                  Clear all
                </a> : null}
              </div>
            ) : null}
            <span className="ml-auto hidden lg:block">{sorting}</span>
          </div>
          {/* the list changes without a page load: said once, without a number */}
          <p className="sr-only" role="status">
            {loading === 'replace' ? 'Finding pieces' : failed ? 'The pieces did not load' : changed ? 'The list has changed' : ''}
          </p>
          {failed ? (
            // the filter's own cards never came: the last filter's would be wrong here
            <div role="alert">
              <p className="text-ink-muted m-0 text-center">These pieces did not load.</p>
              <MoreOnScroll onNear={retry} busy={false} stuck count={0} />
            </div>
          ) : products.length === 0 && meta.drawer.length === 0 && !loading ? (
            <p className="text-ink-muted">
              Nothing matches all of these.{' '}
              {chosen ? (
                <button
                  type="button"
                  className="underline underline-offset-4"
                  onClick={() => change(clearAll)}
                >
                  Clear the filters
                </button>
              ) : null}
            </p>
          ) : (
            <CardGrid
              products={products}
              meta={meta}
              query={query}
              replacing={loading === 'replace'}
              onChange={change}
              guide={guide && key ? <CategoryGuide key={key} id={key} guide={guide} /> : undefined}
            />
          )}
          {skipped + products.length < meta.total && loading !== 'replace' && !failed ? (
            // 2026-10-30: the endless scroll; the next cards come as the last row comes into view
            <MoreOnScroll
              onNear={showMore}
              busy={loading === 'append'}
              stuck={stuck}
              count={products.length}
              href={inState ? undefined : `${browseHref(productType, query)}${browseHref(productType, query).includes('?') ? '&' : '?'}page=${Math.floor((skipped + products.length) / PAGE) + 1}`}
            />
          ) : null}
        </div>
      </div>
      </div>
    </div>
  );
}
