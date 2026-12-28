'use client';

import { browseHref, withFilter, type BrowseQuery } from './browse-query';
import { SPIRITUAL } from './traditions';

import type { BrowseMeta } from './use-browse';

/** D-218: the two sections, by their categories' slugs (kept from Thaali & Serveware and Pooja & Essentials). */
const SECTIONS = [
  { slug: 'thaali-and-serveware', label: 'Cookware' },
  { slug: SPIRITUAL, label: 'Spiritual' },
] as const;

/**
 * D-218 (founder 2026-12-02: "as you have listed men and women in clothing I want cookware and spiritual like that"):
 * /home-and-gifts's two tiles, drawn like /clothing's Women and Men (who-tiles.tsx); the chosen one in ink, a second tap shows everything again. Real links; a plain click filters in place.
 */
export function SectionTiles({
  query,
  meta,
  onChange,
}: {
  query: BrowseQuery;
  meta: BrowseMeta;
  onChange: (next: BrowseQuery) => void;
}): React.JSX.Element | null {
  const tiles = SECTIONS.map((s) => ({
    ...s,
    count: meta.categories.find((c) => c.slug === s.slug)?.count ?? 0,
  })).filter((s) => s.count > 0 || query.category === s.slug);
  if (tiles.length < 2 && !tiles.some((t) => t.slug === query.category)) return null;
  return (
    <nav aria-label="Sections" className="doors font-ui">
      {tiles.map((s) => {
        const on = query.category === s.slug;
        const next = withFilter(query, { category: on ? undefined : s.slug, sub: undefined });
        return (
          <a
            key={s.slug}
            href={browseHref('home', next)}
            aria-current={on ? 'true' : undefined}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              onChange(next);
            }}
          >
            <b>{s.label}</b>
          </a>
        );
      })}
    </nav>
  );
}
