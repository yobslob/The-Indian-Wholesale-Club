'use client';

import { useEffect, useRef } from 'react';

import { mediaUrl } from '@/lib/site';

import { browseHref, withFilter, type BrowseQuery } from './browse-query';
import styles from './group-rail.module.css';
import { StorePhoto } from './store-photo';
import { SUB_PHOTOS } from './sub-photos';

import type { BrowseMeta } from './use-browse';
import type { ProductType } from '@repo/shared/domain';

/**
 * D-191 (founder 2026-11-07): the sub-categories as a slim column of small photos with their names, down the left side, so
 * a phone can jump between them while scrolling. Each comes with the page's own read (meta.subcategories), so it costs no
 * read. Its photo is the founder's (sub-photos.ts), else its first piece's. Every one is a real link to its address; a
 * plain click swaps the cards in place, as a filter does. The chosen one is kept in sight. Where the photos would crowd the
 * cards (a very narrow screen, or large text) the rail folds into one labelled chooser with the same choices (group-rail.module.css).
 */
export function GroupRail({
  productType,
  query,
  meta,
  onChange,
}: {
  productType: ProductType;
  query: BrowseQuery;
  meta: BrowseMeta;
  onChange: (next: BrowseQuery) => void;
}): React.JSX.Element {
  const rail = useRef<HTMLElement>(null);
  useEffect(() => {
    const box = rail.current;
    const on = box?.querySelector<HTMLElement>('[aria-current]');
    if (!box || !on) return;
    const top = on.offsetTop;
    if (top < box.scrollTop || top + on.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = Math.max(0, top - box.clientHeight / 3);
  }, [query.sub]);
  const item = (slug: string | undefined, name: string, photo: string | null): React.JSX.Element => {
    const next = withFilter(query, { sub: slug });
    return (
      <li key={slug ?? 'all'}>
        <a
          href={browseHref(productType, next)}
          className={styles.group}
          aria-current={query.sub === slug ? 'true' : undefined}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; // a new tab or window
            e.preventDefault();
            onChange(next);
          }}
        >
          <span className={styles.photo} aria-hidden="true">
            {photo ? <StorePhoto src={photo} alt="" sizes="52px" className="object-cover" /> : null}
          </span>
          {name}
        </a>
      </li>
    );
  };
  const photoOf = (s: BrowseMeta['subcategories'][number]): string | null =>
    SUB_PHOTOS[s.slug] ?? (s.image_path ? mediaUrl(s.image_path) : null);
  const first = meta.subcategories[0];
  return (
    <>
      <nav ref={rail} aria-label="Kinds" className={`${styles.rail} no-scrollbar font-ui`}>
        {/* the rail can hold fifty kinds: the keyboard's way past them */}
        <a href="#results" className={styles.skip}>
          Skip to the products
        </a>
        <ul>
          {item(undefined, 'All', first ? photoOf(first) : null)}
          {meta.subcategories.map((s) => item(s.slug, s.name, photoOf(s)))}
        </ul>
      </nav>
      <label className={`${styles.chooser} font-ui`}>
        Kind
        <select value={query.sub ?? ''} onChange={(e) => onChange(withFilter(query, { sub: e.target.value || undefined }))}>
          <option value="">All</option>
          {meta.subcategories.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
