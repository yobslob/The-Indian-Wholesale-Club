'use client';

import { mediaUrl } from '@/lib/site';

import { browseHref, withFilter, type BrowseQuery } from './browse-query';
import { StorePhoto } from './store-photo';
import { SUB_PHOTOS } from './sub-photos';

import type { BrowseMeta } from './use-browse';

/** D-218: Spiritual's category (its slug kept from Pooja & Essentials). */
export const SPIRITUAL = 'pooja-and-spiritual';

/** The faiths in the order the boxes show them (the database matches them in another order, Hindu last). */
const ORDER = [
  'faith-hindu',
  'faith-muslim',
  'faith-sikh',
  'faith-christian',
  'faith-buddhist',
  'faith-jain',
  'faith-parsi',
  'faith-jewish',
];

/**
 * D-218 (founder 2026-12-02: "spiritual ... boxes as there are on home suggesting hindu, muslim, sikh, jain, buddhist"):
 * Spiritual's page opens on a box for each faith that has pieces, each with its photo (the founder's, sub-photos.ts,
 * else its first piece's) and its count, in place of the sub-categories' rail. A tap shows that faith's pieces in place;
 * a second tap shows them all again. Real links (new tabs, no JavaScript). From the page's own read (meta).
 */
export function FaithTiles({
  query,
  meta,
  onChange,
}: {
  query: BrowseQuery;
  meta: BrowseMeta;
  onChange: (next: BrowseQuery) => void;
}): React.JSX.Element | null {
  const faiths = meta.subcategories
    .filter((s) => s.category_slug === SPIRITUAL && ORDER.includes(s.slug))
    .sort((a, b) => ORDER.indexOf(a.slug) - ORDER.indexOf(b.slug));
  if (faiths.length < 2) return null;
  return (
    <nav aria-label="Faiths">
      <ul className="m-0 grid list-none grid-cols-4 gap-[var(--gap)] p-0 lg:grid-cols-8">
        {faiths.map((f) => {
          const on = query.sub === f.slug;
          const next = withFilter(query, { sub: on ? undefined : f.slug });
          const photo = SUB_PHOTOS[f.slug] ?? (f.image_path ? mediaUrl(f.image_path) : null);
          return (
            <li key={f.slug}>
              <a
                href={browseHref('home', next)}
                aria-current={on ? 'true' : undefined}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  onChange(next);
                }}
                className="group block"
              >
                <span
                  className={`relative block aspect-square overflow-hidden rounded-lg border bg-[#e0dada] transition-colors ${
                    on ? 'border-ink border-2' : 'border-brand'
                  }`}
                >
                  {photo ? (
                    <StorePhoto
                      src={photo}
                      alt=""
                      sizes="(min-width: 1024px) 12vw, 25vw"
                      className="object-cover"
                    />
                  ) : null}
                </span>
                <span className="font-ui text-ink mt-1.5 block text-sm font-semibold leading-tight">
                  {f.name}
                </span>
                <span className="text-ink-muted font-ui block text-xs">
                  {f.count} {f.count === 1 ? 'piece' : 'pieces'}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
