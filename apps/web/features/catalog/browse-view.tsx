'use client';

import { useRef } from 'react';

import { sizeLabel } from '@repo/shared/domain';

import { useMoney } from '@/features/shell/market';

import { ANY_STATE,
  browseHref,
  priceLabel,
  SORT_CHOICES,
  WHO_LABEL,
  withFilter,
  type BrowseQuery,
} from './browse-query';
import { FaithTiles, SPIRITUAL } from './faith-tiles';
import { FilterPanel } from './filter-panel';
import styles from './filters.module.css';
import { DRAWER_EVERY, DRAWER_SIZE, FinishingDrawer } from './finishing-drawer';
import { GroupRail } from './group-rail';
import railStyles from './group-rail.module.css';
import { MoreOnScroll } from './more-on-scroll';
import { PhoneFilter } from './phone-filter';
import { ProductCard } from './product-card';
import { SectionTiles } from './section-tiles';
import { useBrowse } from './use-browse';
import { WhoTiles } from './who-tiles';

import type { BrowsePage, BrowseSort } from '@repo/db/store';
import type { ProductType } from '@repo/shared/domain';

const pieces = (n: number): string => `${n} ${n === 1 ? 'piece' : 'pieces'}`;
/** The count, with Clothing's finishing touches when they are in a drawer (D-144): "652 pieces · 40 finishing touches". */
const counted = (meta: { total: number; drawer_total: number }): string =>
  meta.drawer_total > 0
    ? `${pieces(meta.total)} · ${meta.drawer_total} finishing ${meta.drawer_total === 1 ? 'touch' : 'touches'}`
    : pieces(meta.total);

/**
 * A See all page's heading, sub-categories' rail (D-191), filters and cards (D-136): the filter panel on the left from 1024 px (the Filter bar and
 * side panel below that), what is chosen as chips with ×, the sort, the grid and its endless scroll. Choosing anything swaps
 * only the cards (use-browse.ts); the page around them stays as it is. D-191: Popular by default. D-144: on Clothing
 * the finishing touches in a drawer after the second row of every 24 cards. D-218: Spiritual's faiths as boxes.
 */
export function BrowseView({
  productType,
  title,
  initialQuery,
  initial,
}: {
  productType: ProductType;
  title: string;
  initialQuery: BrowseQuery;
  initial: BrowsePage;
}): React.JSX.Element {
  const { query, meta, products, loading, stuck, failed, apply, showMore, retry } = useBrowse(
    productType,
    initialQuery,
    initial,
  );
  const results = useRef<HTMLDivElement>(null);
  const count = failed ? 'Not loaded' : counted(meta);

  // D-157: on a state's own page the state is the page's: no State filter, chip or name in the heading
  const inState = Boolean(query.inState);
  // D-195: every state's pieces (Traditional wear) has its own chip
  const stateName = inState
    ? undefined
    : query.state === ANY_STATE
      ? 'From every state'
      : meta.regions.find((s) => s.slug === query.state)?.name;
  const categoryName = meta.categories.find((c) => c.slug === query.category)?.name;
  const subName = meta.subcategories.find((s) => s.slug === query.sub)?.name;
  const { say } = useMoney();
  // the filter reads the US prices, so its figures stay US dollars, written US$ abroad (D-244)
  const figures = priceLabel(query);
  const price = figures && say(figures, { usd: true });
  const whoName = query.who ? WHO_LABEL[query.who] : undefined;
  const chosen = Boolean((query.state && !inState) || query.category || query.sub || price || query.sizes.length || query.who);

  /** A filter applied: the cards swap in place; if the reader is far down, back to the top of the cards. */
  const change = (next: BrowseQuery): void => {
    apply(next);
    const top = results.current?.getBoundingClientRect().top ?? 0;
    const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top-h')) || 56;
    if (top < header) window.scrollTo({ top: window.scrollY + top - header - 16, behavior: 'smooth' });
  };
  // the state page has its own h1 (the state's name)
  const Heading = inState ? 'h2' : 'h1';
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
  // D-218: Spiritual shows its faiths as boxes instead of the rail, and nowhere else (not in Everything's rail)
  const faiths = productType === 'home' && query.category === SPIRITUAL;
  const railMeta =
    productType === 'home' ? { ...meta, subcategories: meta.subcategories.filter((s) => s.category_slug !== SPIRITUAL) } : meta;
  // D-191: only where there are sub-categories to jump between
  const railed = !faiths && (railMeta.subcategories.length > 1 || Boolean(query.sub));
  const panel = (
    <FilterPanel productType={productType} query={query} meta={meta} onChange={change} states={!inState} />
  );

  return (
    <>
      <Heading className="font-heading text-ink text-[clamp(32px,3vw,52px)] font-medium leading-tight tracking-[-0.03em]">
        {subName ?? categoryName ?? title}
        {whoName ? <span className="text-ink-muted"> · {whoName}</span> : null}
        {stateName ? <span className="text-ink-muted"> · {stateName}</span> : null}
      </Heading>
      {productType === 'clothing' && meta.wears ? <WhoTiles query={query} counts={meta.wears} onChange={change} /> : null}
      {productType === 'home' ? <SectionTiles query={query} meta={meta} onChange={change} /> : null}
      {faiths ? <FaithTiles query={query} meta={meta} onChange={change} /> : null}
      <PhoneFilter
        chosen={`${whoName ? `${whoName} · ` : ''}${inState ? '' : `${stateName ?? 'All states'} · `}${subName ?? categoryName ?? 'Everything'}${price ? ` · ${price}` : ''}`}
        count={count}
        onClear={chosen ? () => change(clearAll) : null}
      >
        {panel}
      </PhoneFilter>
      <div data-railed={railed ? '' : undefined} className={railed ? railStyles.withRail : undefined}>
        {railed ? <GroupRail productType={productType} query={query} meta={railMeta} onChange={change} /> : null}
      <div className="min-w-0 lg:grid lg:grid-cols-[232px_minmax(0,1fr)] lg:gap-[clamp(28px,3vw,52px)]">
        <aside aria-label="Filters" className="hidden lg:block">
          <div
            className="no-scrollbar sticky top-[calc(var(--top-h)+20px)] max-h-[calc(100dvh-var(--top-h)-40px)] overflow-y-auto pb-6 pr-1"
          >
            {panel}
          </div>
        </aside>
        <div ref={results} className="min-w-0 scroll-mt-24">
          <div className="mb-[clamp(18px,2vw,28px)] flex flex-wrap items-center gap-x-4 gap-y-3">
            <p className="font-ui text-ink-muted m-0 hidden text-sm lg:block" aria-live="polite">
              {loading === 'replace' ? 'Finding pieces…' : count}
            </p>
            {chosen ? (
              <div className={`${styles.chips} order-last w-full md:order-none md:w-auto`}>
                {whoName ? chip(whoName, { who: undefined }) : null}
                {categoryName ? chip(categoryName, { category: undefined, sub: undefined }) : null}
                {subName ? chip(subName, { sub: undefined }) : null}
                {stateName ? chip(stateName, { state: undefined }) : null}
                {price ? chip(price, { min: undefined, max: undefined }) : null}
                {query.sizes.map((s) => chip(sizeLabel(s), { sizes: query.sizes.filter((x) => x !== s) }))}
                <a
                  href={browseHref(productType, clearAll)}
                  className="font-ui text-ink-muted text-sm underline underline-offset-4"
                  onClick={(e) => {
                    e.preventDefault();
                    change(clearAll);
                  }}
                >
                  Clear all
                </a>
              </div>
            ) : null}
            <label className="font-ui ml-auto inline-flex items-center gap-2 text-sm">
              <span className="text-ink-muted">Sort by</span>
              <select
                value={query.sort}
                onChange={(e) => change(withFilter(query, { sort: e.target.value as BrowseSort }))}
                className="border-line bg-paper hover:border-ink min-h-10 rounded-pill border px-3 font-medium"
              >
                {SORT_CHOICES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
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
            <div
              data-card-grid=""
              // food and home three to a row on phones (globals.css), smaller heart, + and words below 420 px (D-179);
              // clothing keeps two, its photos need the width
              data-dense={productType === 'clothing' ? undefined : ''}
              aria-busy={loading === 'replace'}
              className={`${styles.cards} grid grid-cols-2 gap-x-[var(--gap)] gap-y-[clamp(28px,3vw,44px)] transition-opacity duration-200 lg:grid-cols-3 2xl:grid-cols-4 ${
                loading === 'replace' ? 'opacity-50' : ''
              }`}
            >
              {products.map((p) => (
                <ProductCard key={p.id} product={p} layout="side" />
              ))}
              {Array.from({ length: Math.ceil(meta.drawer.length / DRAWER_SIZE) }, (_, k) => {
                const cards = products.slice(k * DRAWER_EVERY, (k + 1) * DRAWER_EVERY).length;
                return k > 0 && cards === 0 ? null : (
                  <FinishingDrawer
                    key={k}
                    index={k}
                    // two full rows at four columns
                    placed={cards >= 8}
                    items={meta.drawer.slice(k * DRAWER_SIZE, (k + 1) * DRAWER_SIZE)}
                    query={query}
                    onChange={change}
                  />
                );
              })}
            </div>
          )}
          {products.length < meta.total && loading !== 'replace' && !failed ? (
            // 2026-10-30: the endless scroll; the next cards come as the last row comes into view
            <MoreOnScroll
              onNear={showMore}
              busy={loading === 'append'}
              stuck={stuck}
              count={products.length}
            />
          ) : null}
        </div>
      </div>
      </div>
    </>
  );
}
