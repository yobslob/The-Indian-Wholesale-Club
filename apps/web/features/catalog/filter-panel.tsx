'use client';

import { useState } from 'react';

import { sizeLabel } from '@repo/shared/domain';

import { useMoney } from '@/features/shell/market';

import { browseHref, priceRanges, sizeGroups, WHO, WHO_LABEL, withFilter, type BrowseQuery } from './browse-query';
import styles from './filters.module.css';
import { samePacks } from './pack';
import { PriceSlider } from './price-slider';

import type { BrowseMeta } from './use-browse';
import type { ProductType } from '@repo/shared/domain';

/** States shown before "Show all": the chosen one always among them. */
const FIRST_STATES = 8;

/** XXL and 2XL are one size: one box turns every spelling on or off, in the order given. */
function sameSizes(sizes: { value: string; count: number }[]): { label: string; values: string[]; count: number }[] {
  const boxes = new Map<string, { label: string; values: string[]; count: number }>();
  for (const s of sizes) {
    const label = sizeLabel(s.value).replace(/^X{2,}(?=L$)/, (x) => `${x.length}X`);
    const box = boxes.get(label) ?? { label, values: [], count: 0 };
    box.values.push(s.value);
    box.count += s.count;
    boxes.set(label, box);
  }
  return [...boxes.values()];
}

/**
 * See all's filter groups (D-136): Category, State, Price (a slider and four ready-made ranges), then Size as boxes that
 * combine, grouped by kind (D-140), or the packs folded behind their heading. Who a piece is for is above the list (who-tiles.tsx). Every choice is a real link to its address (new tabs, no JavaScript, crawlers); a
 * plain click applies it in place through `onChange`, without loading the page.
 */
export function FilterPanel({
  productType,
  query,
  meta,
  onChange,
  states = true,
  wears = null,
}: {
  productType: ProductType;
  query: BrowseQuery;
  meta: BrowseMeta;
  onChange: (next: BrowseQuery) => void;
  /** D-157: false on a state's own page, where the state is fixed. */
  states?: boolean;
  /** D-253: on a state's own page who a piece is for is a filter; a department has its doors above the list. */
  wears?: BrowseMeta['wears'];
}): React.JSX.Element {
  const [allStates, setAllStates] = useState(false);
  const { say } = useMoney();
  const link = (change: Partial<BrowseQuery>) => {
    const next = withFilter(query, change);
    return {
      href: browseHref(productType, next),
      onClick: (e: React.MouseEvent<HTMLAnchorElement>): void => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; // a new tab or window
        e.preventDefault();
        onChange(next);
      },
    };
  };

  const regions = meta.regions;
  const shownStates =
    allStates || regions.length <= FIRST_STATES + 2
      ? regions
      : regions.filter((s, i) => i < FIRST_STATES || s.slug === query.state);
  const prices = meta.prices;
  const bounds = prices ? { min: Math.floor(prices.min / 100), max: Math.ceil(prices.max / 100) } : null;
  const ranges = priceRanges(prices);
  const groups = sizeGroups(meta.sizes);
  const sizeCount = meta.sizes.length;
  // every spelling of one pack is one box (pack.ts): "200 g", "200g", "200 g (Pack of 1)"
  const packs = productType === 'clothing' ? null : samePacks(meta.sizes);
  const priced = query.min !== undefined || query.max !== undefined;

  return (
    <div className="font-ui">
      {meta.categories.length > 1 || query.category ? (
        <section className={styles.group} aria-labelledby="f-category">
          <div className={styles.head}>
            <h3 id="f-category">Category</h3>
          </div>
          <ul className={styles.list}>
            <li>
              <a {...link({ category: undefined })} className={styles.item} aria-current={!query.category}>
                <i aria-hidden="true" />
                Everything
              </a>
            </li>
            {[...meta.groups, ...meta.categories].map((c) => (
              <li key={c.slug}>
                <a {...link({ category: c.slug })} className={styles.item} aria-current={query.category === c.slug}>
                  <i aria-hidden="true" />
                  {c.name}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {wears && ((wears.women > 0 && wears.men > 0) || query.who) ? (
        <section className={styles.group} aria-labelledby="f-who">
          <div className={styles.head}>
            <h3 id="f-who">For</h3>
          </div>
          <ul className={styles.list}>
            {([undefined, ...WHO] as const).map((w) => (
              <li key={w ?? 'all'}>
                <a {...link({ who: w })} className={styles.item} aria-current={query.who === w}>
                  <i aria-hidden="true" />
                  {w ? WHO_LABEL[w] : 'Everyone'}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* one state, or a state that holds every piece in view, narrows nothing */}
      {states && (query.state || regions.length > 1) ? (
        <section className={styles.group} aria-labelledby="f-state">
          <div className={styles.head}>
            <h3 id="f-state">State</h3>
          </div>
          <ul className={styles.list}>
            <li>
              <a {...link({ state: undefined })} className={styles.item} aria-current={!query.state}>
                <i aria-hidden="true" />
                All states
              </a>
            </li>
            {shownStates.map((s) => (
              <li key={s.slug}>
                <a {...link({ state: s.slug })} className={styles.item} aria-current={query.state === s.slug}>
                  <i aria-hidden="true" />
                  {s.name}
                </a>
              </li>
            ))}
          </ul>
          {shownStates.length < regions.length || allStates ? (
            <button type="button" className={styles.more} onClick={() => setAllStates((v) => !v)}>
              {allStates ? 'Show fewer' : 'Show all states'}
            </button>
          ) : null}
        </section>
      ) : null}

      {bounds && bounds.max > bounds.min ? (
        <section className={styles.group} aria-labelledby="f-price">
          <div className={styles.head}>
            <h3 id="f-price">Price</h3>
            {priced ? (
              <a {...link({ min: undefined, max: undefined })} className={styles.clear}>
                Any price
              </a>
            ) : null}
          </div>
          <PriceSlider
            bounds={bounds}
            min={query.min}
            max={query.max}
            onCommit={(min, max) => onChange(withFilter(query, { min, max }))}
          />
          <ul className={styles.list}>
            {ranges.map((r) => (
              <li key={r.label}>
                <a
                  {...link({ min: r.min, max: r.max })}
                  className={styles.item}
                  aria-current={query.min === r.min && query.max === r.max}
                >
                  {say(r.label, { usd: true })}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {packs && packs.length > 0 ? (
        // many and seldom needed: folded, open while one is chosen
        <details key={query.sizes.length > 0 ? 'on' : 'off'} className={`${styles.group} ${styles.fold}`} open={query.sizes.length > 0 || undefined}
          // it opens at the panel's foot: bring what it holds into sight
          onToggle={(e) => e.currentTarget.open && query.sizes.length === 0 && e.currentTarget.scrollIntoView({ block: 'nearest' })}
        >
          <summary>
            <h3>
              {productType === 'food' ? 'Pack size' : 'Size'}
              {query.sizes.length > 0 ? <span> {packs.filter((p) => p.values.some((v) => query.sizes.includes(v))).length} chosen</span> : null}
            </h3>
          </summary>
          <div className={styles.boxes}>
            {packs.map((p) => {
              const on = p.values.some((v) => query.sizes.includes(v));
              const others = query.sizes.filter((x) => !p.values.includes(x));
              return (
                <a
                  key={p.label}
                  {...link({ sizes: on ? others : [...others, ...p.values] })}
                  className={styles.box}
                  role="button"
                  aria-pressed={on}
                >
                  {p.label}
                </a>
              );
            })}
          </div>
          {query.sizes.length > 0 ? (
            <a {...link({ sizes: [] })} className={styles.clear}>
              Any size
            </a>
          ) : null}
        </details>
      ) : null}

      {!packs && sizeCount > 0 ? (
        <section className={styles.group} aria-labelledby="f-size">
          <div className={styles.head}>
            <h3 id="f-size">Size</h3>
            {query.sizes.length > 0 ? (
              <a {...link({ sizes: [] })} className={styles.clear}>
                Clear
              </a>
            ) : null}
          </div>
          {groups.map((g) => (
            <div key={g.key} className={styles.sizeGroup}>
              {groups.length > 1 ? <p className={styles.sizeLabel}>{g.label}</p> : null}
              <div className={styles.boxes}>
                {sameSizes(g.sizes).map((s) => {
                  const on = s.values.some((v) => query.sizes.includes(v));
                  const others = query.sizes.filter((x) => !s.values.includes(x));
                  return (
                    <a
                      key={s.label}
                      {...link({ sizes: on ? others : [...others, ...s.values] })}
                      className={styles.box}
                      role="button"
                      aria-pressed={on}
                    >
                      {s.label}
                    </a>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      ) : null}
    </div>
  );
}
