'use client';

import { browseHref, withFilter, type BrowseQuery } from './browse-query';
import { SPIRITUAL } from './faith-tiles';

import type { BrowseMeta } from './use-browse';

/** D-218: the two sections, by their categories' slugs (kept from Thaali & Serveware and Pooja & Essentials). */
const SECTIONS = [
  { slug: 'thaali-and-serveware', label: 'Cookware' },
  { slug: SPIRITUAL, label: 'Spiritual' },
] as const;

/**
 * D-218 (founder 2026-12-02: "as you have listed men and women in clothing I want cookware and spiritual like that"):
 * /home-and-gifts's two large tiles, drawn like /clothing's Women and Men (who-tiles.tsx), each with how many pieces it
 * has in view; the chosen one in ink, a second tap shows everything again. Real links; a plain click filters in place.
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
  if (tiles.length === 0) return null;
  return (
    <nav aria-label="Sections" className="grid grid-cols-2 gap-[var(--gap)]">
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
            className={`press group flex min-h-[clamp(88px,9vw,132px)] flex-col items-start justify-end gap-1 sm:flex-row sm:items-end sm:justify-between sm:gap-3 rounded-lg border px-[clamp(16px,2vw,28px)] py-[clamp(14px,1.6vw,22px)] transition-colors ${
              on ? 'border-ink bg-ink text-paper' : 'border-line bg-surface text-ink hover:border-ink'
            }`}
          >
            <span className="font-display text-[clamp(24px,2.6vw,40px)] leading-none">{s.label}</span>
            <span className={`font-ui whitespace-nowrap text-sm ${on ? 'text-paper/80' : 'text-ink-muted'}`}>
              {s.count} {s.count === 1 ? 'piece' : 'pieces'}
              <span aria-hidden="true" className="ml-1.5 inline-block transition-transform duration-300 group-hover:translate-x-1">
                →
              </span>
            </span>
          </a>
        );
      })}
    </nav>
  );
}
