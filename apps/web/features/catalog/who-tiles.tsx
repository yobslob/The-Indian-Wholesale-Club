'use client';

import { browseHref, WHO, WHO_LABEL, withFilter, type BrowseQuery, type Who } from './browse-query';

/**
 * /clothing's switch (D-140, plan F2): Women and Men; the chosen one in
 * ink, a second tap shows everyone again. Unisex pieces count under both; no Kids at launch (founder). Real links
 * (new tabs, no JavaScript); a plain click filters in place.
 */
export function WhoTiles({
  query,
  counts,
  onChange,
}: {
  query: BrowseQuery;
  counts: Record<Who, number>;
  onChange: (next: BrowseQuery) => void;
}): React.JSX.Element | null {
  const shown = WHO.filter((w) => counts[w] > 0 || query.who === w);
  // one door alone chooses nothing
  if (shown.length < 2 && !query.who) return null;
  return (
    <nav aria-label="Clothing for" className="doors font-ui">
      {shown.map((w) => {
        const on = query.who === w;
        const next = withFilter(query, { who: on ? undefined : w });
        return (
          <a
            key={w}
            href={browseHref('clothing', next)}
            aria-current={on ? 'true' : undefined}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              onChange(next);
            }}
          >
            <b>{WHO_LABEL[w]}</b>
          </a>
        );
      })}
    </nav>
  );
}
