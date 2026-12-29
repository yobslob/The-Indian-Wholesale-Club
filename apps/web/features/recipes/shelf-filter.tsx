'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

import { searchRecipes, type RecipeSearchable } from '@repo/shared/domain';

import { HeaderIcon } from '@/features/shell/header-icons';

type Row = [slug: string, name: string, place: string, words: string | null];

/**
 * The top of the recipe shelf (D-216, D-254): its name, the search and the kinds. Both filter the server-drawn cards without a reload (D-136), kept
 * in `?q=` and `?kind=` so a shared link (and the store's search, "See all n recipes") opens the same shelf. The words a
 * dish is found by (its ingredients too) are read once, when the box is first used (/api/search/recipes, from the CDN),
 * so the page carries none of them. Matches come best first (the grid's `order`), the rest hide.
 */
export function ShelfFilter({
  kinds,
  labels,
}: {
  kinds: string[];
  labels: Record<string, string>;
}): React.JSX.Element {
  const [kind, setKind] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [index, setIndex] = useState<RecipeSearchable[] | null>(null);
  const [shown, setShown] = useState<number | null>(null);
  const asked = useRef(false);
  const tabs = useRef<HTMLDivElement>(null);

  // a kind chosen on Home can stand past the strip's edge on a phone: slide the strip, never the page
  useEffect(() => {
    const strip = tabs.current;
    const on = strip?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (strip && on) strip.scrollLeft = on.offsetLeft - (strip.clientWidth - on.offsetWidth) / 2;
  }, [kind]);

  const load = useCallback((): void => {
    if (asked.current) return;
    asked.current = true;
    fetch('/api/search/recipes')
      .then((r) =>
        r.ok ? (r.json() as Promise<Row[]>) : Promise.reject(new Error(String(r.status))),
      )
      .then((rows) =>
        setIndex(
          rows.map(([slug, name, place, words]) => ({
            slug,
            name,
            region_name: place,
            kind: '',
            words,
          })),
        ),
      )
      .catch(() => {
        asked.current = false; // the next keystroke tries again
      });
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const k = params.get('kind');
    if (k && kinds.includes(k)) setKind(k);
    const typed = params.get('q');
    if (typed) {
      setQ(typed.slice(0, 100));
      load();
    }
  }, [kinds, load]);

  useEffect(() => {
    const words = q.trim();
    const ranked =
      words && index ? new Map(searchRecipes(index, words).map((r, i) => [r.slug, i])) : null;
    let n = 0;
    document.querySelectorAll<HTMLLIElement>('[data-shelf] > li').forEach((li) => {
      const card = li.querySelector<HTMLAnchorElement>('a[data-kind]');
      if (!card) return;
      const at = ranked?.get(card.pathname.split('/').pop() ?? '');
      const ok = (kind === null || card.dataset.kind === kind) && (!ranked || at !== undefined);
      li.hidden = !ok;
      li.style.order = at === undefined ? '' : String(at);
      if (ok) n++;
    });
    setShown(ranked ? n : null);
    const url = new URL(window.location.href);
    for (const [key, value] of [
      ['kind', kind],
      ['q', words || null],
    ] as const) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    window.history.replaceState(window.history.state, '', url);
  }, [kind, q, index]);

  const chip = (k: string | null, label: string): React.JSX.Element => (
    <button
      key={k ?? 'all'}
      type="button"
      aria-pressed={kind === k}
      onClick={() => setKind(k)}
    >
      {label}
    </button>
  );

  return (
    <header className="recipe-top font-ui">
      <h1 className="page-title">Recipes</h1>
      <div role="search">
        <HeaderIcon name="search" />
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            load();
          }}
          onFocus={load}
          maxLength={100}
          enterKeyHint="search"
          aria-label="Search recipes"
          placeholder="Dish or ingredient"
        />
      </div>
      {kinds.length > 1 ? (
        <div role="group" aria-label="Kind of dish" className="recipe-kinds">
          <div ref={tabs} className="no-scrollbar">
            {chip(null, 'All')}
            {kinds.map((k) => chip(k, labels[k] ?? k))}
          </div>
        </div>
      ) : null}
      <p role="status">
        {shown === null ? null : shown > 0 ? (
          `${shown} ${shown === 1 ? 'recipe' : 'recipes'} for “${q.trim()}”`
        ) : (
          <>
            No recipe for &ldquo;{q.trim()}&rdquo; yet.{' '}
            <Link href={`/search?q=${encodeURIComponent(q.trim().toLowerCase())}`} className="text-ink underline underline-offset-[3px]">
              Search the store for it
            </Link>
          </>
        )}
      </p>
    </header>
  );
}
