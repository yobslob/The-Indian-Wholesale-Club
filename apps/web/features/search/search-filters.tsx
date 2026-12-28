import Link from 'next/link';

import { PRODUCT_TYPE_LABEL, PRODUCT_TYPES, type ProductType } from '@repo/shared/domain';

import type { SearchPage, SearchSort } from '@repo/db/store';

/** The search page's own address with some of its filters changed (null removes one); Show more starts again. */
export type SearchHref = (over: Record<string, string | null>) => string;

const SORTS: { value: SearchSort | null; label: string }[] = [
  { value: null, label: 'Best match' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'new', label: 'Newest' },
];

/**
 * Search's filters (D-160): the store's parts in one row, then Filter (the kinds found, a state the words name) and the order, each folded
 * behind its own button with what is on said on it, so the products come early. Plain links so they work without JavaScript and each is its own address: the types,
 * the categories of what was found, a state the words name ("kerala saree": only Kerala's), and the
 * order. How many there are is not shown (D-247).
 */
export function SearchFilters({
  page,
  type,
  category,
  state,
  sort,
  stateName,
  href,
}: {
  page: SearchPage;
  type: ProductType | null;
  category: string | null;
  state: string | null;
  sort: SearchSort | null;
  stateName: (slug: string) => string;
  href: SearchHref;
}): React.JSX.Element | null {
  const types = PRODUCT_TYPES.filter((t) => (page.types[t] ?? 0) > 0);
  // a state the words name, offered only when it narrows what was found
  const named = page.regions
    .filter((r) => page.named_regions.includes(r.slug) && r.slug !== state && (page.capped || r.count < page.total))
    .slice(0, 2);
  const narrowed = [category, state].filter(Boolean).length;
  const foldable = page.categories.length > 1 || narrowed > 0 || named.length > 0;
  // a choice made is a new address: the menus start closed on it
  const at = `${type ?? ''}|${category ?? ''}|${state ?? ''}|${sort ?? ''}`;
  if (page.all_total === 0) return null;
  return (
    <nav aria-label="Filter the results" className="font-ui flex flex-wrap items-center gap-2.5">
      {types.length > 1 || type ? (
        <div className="type-switch max-md:w-full">
          <Link href={href({ type: null, category: null })} aria-current={type ? undefined : 'true'}>
            All
          </Link>
          {types.map((t) => (
            <Link key={t} href={href({ type: t, category: null })} aria-current={type === t ? 'true' : undefined}>
              {PRODUCT_TYPE_LABEL[t]}
            </Link>
          ))}
        </div>
      ) : null}
      {foldable ? (
        <details key={`f${at}`} className="fold-menu">
          <summary>
            Filter {narrowed > 0 ? <b>{narrowed}</b> : null}
          </summary>
          <div>
            {narrowed > 0 ? (
              <Link href={href({ category: null, state: null })}>
                Everything <small>clear</small>
              </Link>
            ) : null}
            {page.categories.slice(0, 8).map((c) => (
              <Link
                key={c.slug}
                href={href({ category: category === c.slug ? null : c.slug, type: c.type })}
                aria-current={category === c.slug ? 'true' : undefined}
              >
                {c.name}
              </Link>
            ))}
            {state ? (
              <Link href={href({ state: null })} aria-current="true" aria-label={`From ${stateName(state)}: remove`}>
                From {stateName(state)} <small>remove</small>
              </Link>
            ) : null}
            {named.map((r) => (
              <Link key={r.slug} href={href({ state: r.slug })}>
                Only from {r.name}
              </Link>
            ))}
          </div>
        </details>
      ) : null}
      <details key={`s${at}`} className="fold-menu ml-auto" data-end="">
        <summary>
          Sort: {SORTS.find((s) => s.value === sort)?.label ?? 'Best match'}
        </summary>
        <div>
          {SORTS.map((s) => (
            <Link key={s.label} href={href({ sort: s.value })} aria-current={s.value === sort ? 'true' : undefined}>
              {s.label}
            </Link>
          ))}
        </div>
      </details>
    </nav>
  );
}
