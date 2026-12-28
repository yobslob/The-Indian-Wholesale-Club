'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { type ProductType } from '@repo/shared/domain';

import { track } from '@/features/shell/track';

import { browseHref, browseSearch, hasExtraFilters, inStatePage, PAGE, parseBrowseQuery, sameQuery, stateType, type BrowseQuery } from './browse-query';

import type { BrowsePage } from '@repo/db/store';

export type BrowseMeta = Omit<BrowsePage, 'products'>;
type Cards = BrowsePage['products'];
interface Snapshot {
  href: string;
  /** D-157: a state's page draws three types at one address; a snapshot is only its own type's. */
  type?: ProductType;
  query: BrowseQuery;
  meta: BrowseMeta;
  products: Cards;
  scrollY: number;
}

function metaOf(page: BrowsePage): BrowseMeta {
  const meta: Partial<BrowsePage> = { ...page };
  delete meta.products;
  return meta as BrowseMeta;
}
/** One set of cards, asked for once more a moment later when refused (a busy database, a shared connection's limit). */
async function readCards(url: string, signal: AbortSignal): Promise<BrowsePage | null> {
  for (const again of [true, false]) {
    try {
      const res = await fetch(url, { signal });
      if (res.ok) return (await res.json()) as BrowsePage;
    } catch {
      // offline, or a newer filter stopped this read
    }
    if (again && !signal.aborted) await new Promise((done) => setTimeout(done, AGAIN_MS));
    if (signal.aborted) return null;
  }
  return null;
}
const AGAIN_MS = 1_000;

const here = (): string => window.location.pathname + window.location.search;
const KEY = 'iwc-browse';
const store = (id: string): string => `${KEY}:${id}`;

function readSnapshot(type: ProductType): Snapshot | null {
  try {
    const id = (window.history.state as Record<string, unknown> | null)?.[KEY];
    if (typeof id !== 'string') return null;
    const snap = JSON.parse(sessionStorage.getItem(store(id)) ?? 'null') as Snapshot | null;
    return snap && snap.href === here() && (snap.type ?? type) === type ? snap : null;
  } catch {
    return null;
  }
}

/**
 * The address's filters, within the state when the page is the state's (D-157: the state is the page's, never the
 * address's).
 */
function addressQuery(initial: BrowseQuery): BrowseQuery {
  const q = parseBrowseQuery(new URLSearchParams(window.location.search));
  return initial.inState ? inStatePage(q, initial.inState, initial.first) : q;
}

/** D-157: on a state's page, whether the address is this type's. */
function addressIsType(initial: BrowseQuery, productType: ProductType): boolean {
  if (!initial.inState) return true;
  return stateType(window.location.search, initial.first ?? 'clothing') === productType;
}

interface Entry {
  id: string;
  href: string;
}

/** Marks a history entry with a fresh id, for its snapshot (Next keeps its own state beside ours). */
function tagEntry(href: string | null, push: boolean): Entry {
  const id = Math.random().toString(36).slice(2, 10);
  const state = { ...((window.history.state as object | null) ?? {}), [KEY]: id };
  if (push && href) window.history.pushState(state, '', href);
  else window.history.replaceState(state, '', href ?? undefined);
  return { id, href: here() };
}
const entryOf = (snap: Snapshot): Entry => ({ id: (window.history.state as Record<string, string>)[KEY] ?? '', href: snap.href });

/**
 * See all's results without page loads (D-136): a filter fetches only the cards and counts (/api/browse) and puts
 * the filters in the address (pushState, so Back steps through them); Show more appends the next 24 where they are.
 * Each history entry keeps a snapshot in sessionStorage (cards, counts, scroll), so coming back from a product puts
 * the reader exactly where they were, cards and all. A read that fails twice opens the address as an ordinary page when
 * the server has it built, else says so (`failed`) with Try again; the last filter's cards never stand under a new one.
 */
export function useBrowse(productType: ProductType, initialQuery: BrowseQuery, initial: BrowsePage, start = 0) {
  const [query, setQuery] = useState(initialQuery);
  const [meta, setMeta] = useState(() => metaOf(initial));
  const [products, setProducts] = useState(initial.products);
  const [loading, setLoading] = useState<false | 'replace' | 'append'>(false);
  const abort = useRef<AbortController | null>(null);
  const entry = useRef<Entry | null>(null);
  const scrollY = useRef(0);
  // A snapshot being drawn: its cards and where to scroll once they are on screen. Nothing is saved meanwhile (the
  // first render's 24 cards would overwrite it; React's development double mount does exactly that).
  // ?page=2 opened as a page of its own (no JavaScript, a search engine's link): its cards start this far into the list
  const [skipped, setSkipped] = useState(start);
  const restoreTo = useRef<{ y: number; products: Cards } | null>(null);
  const settled = useRef(false);
  // whether the cards drawn are the query's own: not from a filter's tap until its cards land, and nothing is saved then
  const matched = useRef(true);
  const saveRef = useRef<(y: number) => void>(() => undefined);
  // the endless scroll's state (showMore, below)
  const queryRef = useRef(query);
  queryRef.current = query;
  const ahead = useRef<{ key: string; offset: number; page: Promise<BrowsePage | null> } | null>(
    null,
  );
  const appending = useRef(false);
  const [stuck, setStuck] = useState(false);
  const [failed, setFailed] = useState(false);

  const replace = useCallback(
    async (q: BrowseQuery): Promise<void> => {
      abort.current?.abort();
      const ctrl = new AbortController();
      abort.current = ctrl;
      ahead.current = null;
      matched.current = false;
      setQuery(q);
      setFailed(false);
      setStuck(false);
      setLoading('replace');
      const search = browseSearch(q);
      const page = await readCards(`/api/browse?type=${productType}&offset=0&limit=${PAGE}${search ? `&${search}` : ''}`, ctrl.signal);
      if (ctrl.signal.aborted) return;
      // The server has this address built with its cards, so opening it needs no answer. Any other filter's page would
      // only ask here again, and load itself over and over while refused.
      if (!page && !q.inState && !hasExtraFilters(q)) return window.location.assign(browseHref(productType, q));
      setLoading(false);
      if (!page) return setFailed(true);
      matched.current = true;
      setMeta(metaOf(page));
      setProducts(page.products);
      setSkipped(0);
    },
    [productType],
  );
  const retry = useCallback((): void => void replace(queryRef.current), [replace]);

  /** A filter chosen: the address first (instant), then the cards. */
  const apply = useCallback(
    (q: BrowseQuery): void => {
      entry.current = tagEntry(browseHref(productType, q), true);
      track('filter_results', { product_type: productType, filters: browseSearch(q) || 'none' });
      void replace(q);
    },
    [productType, replace],
  );

  // The endless scroll (2026-10-30): one page read at a time, and the next one read ahead as soon as a page lands, so it
  // is usually here before the shopper reaches the end. The address never changes with it.

  const nextPage = useCallback(
    (q: BrowseQuery, offset: number): Promise<BrowsePage | null> => {
      const search = browseSearch(q);
      const a = ahead.current;
      if (a && a.key === search && a.offset === offset) return a.page;
      const page = fetch(
        `/api/browse?type=${productType}&offset=${offset}&limit=${PAGE}${search ? `&${search}` : ''}`,
      )
        .then((r) => (r.ok ? (r.json() as Promise<BrowsePage>) : null))
        .catch(() => null);
      ahead.current = { key: search, offset, page };
      return page;
    },
    [productType],
  );

  const showMore = useCallback(async (): Promise<void> => {
    if (appending.current || loading === 'replace' || failed || skipped + products.length >= meta.total) return;
    appending.current = true;
    track('load_more', { product_type: productType, shown: products.length });
    const q = query;
    const from = skipped + products.length;
    setStuck(false);
    setLoading('append');
    const page = await nextPage(q, from);
    appending.current = false;
    // a filter chosen meanwhile: its own cards are coming, these belong to the old ones
    if (queryRef.current !== q) return;
    setLoading(false);
    if (!page) {
      ahead.current = null;
      setStuck(true);
      return;
    }
    // D-144: each page brings the next drawer of finishing touches, after the ones already drawn
    setMeta((prev) => {
      const seen = new Set(prev.drawer.map((p) => p.id));
      return { ...metaOf(page), drawer: [...prev.drawer, ...page.drawer.filter((p) => !seen.has(p.id))] };
    });
    setProducts((prev) => {
      const seen = new Set(prev.map((p) => p.id));
      return [...prev, ...page.products.filter((p) => !seen.has(p.id))];
    });
    const next = from + page.products.length;
    if (page.products.length > 0 && next < page.total) void nextPage(q, next);
  }, [failed, loading, meta.total, nextPage, productType, products.length, query, skipped]);

  // On arrival: a snapshot of this entry (Back from a product) wins; else filters only the address has (the cached
  // page knows the state and category only) are read now.
  useLayoutEffect(() => {
    // D-157: a state's page draws its first type before it reads the address's: that view leaves the entry alone
    if (!addressIsType(initialQuery, productType)) return;
    const snap = readSnapshot(productType);
    if (snap) {
      entry.current = entryOf(snap);
      setQuery(snap.query);
      setMeta(snap.meta);
      setProducts(snap.products);
      restoreTo.current = { y: snap.scrollY, products: snap.products };
      return;
    }
    settled.current = true;
    entry.current = tagEntry(null, false);
    const fromUrl = addressQuery(initialQuery);
    if (!sameQuery(fromUrl, initialQuery)) void replace(fromUrl);
    // once, on arrival
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Back / Forward between filter sets on this page: Next keeps the page mounted, so read the entry here.
  useEffect(() => {
    const onPop = (): void => {
      // D-157: Back to another type's entry on a state's page: the page's switch shows that type instead
      if (!addressIsType(initialQuery, productType)) return;
      saveRef.current(scrollY.current); // the entry being left
      const snap = readSnapshot(productType);
      if (snap) {
        abort.current?.abort(); // a filter's cards still on their way belong to the entry left
        matched.current = true;
        entry.current = entryOf(snap);
        setLoading(false);
        setFailed(false);
        setQuery(snap.query);
        setMeta(snap.meta);
        setProducts(snap.products);
        settled.current = false;
        restoreTo.current = { y: snap.scrollY, products: snap.products };
      } else {
        entry.current = tagEntry(null, false);
        void replace(addressQuery(initialQuery));
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [replace, initialQuery, productType]);

  // The scroll position, kept in a ref while reading (cheap) and written with the snapshot on the way out.
  useEffect(() => {
    const onScroll = (): void => {
      scrollY.current = window.scrollY;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const save = useCallback(
    (y: number): void => {
      if (!entry.current || !settled.current || !matched.current) return;
      try {
        const snap: Snapshot = { href: entry.current.href, type: productType, query, meta, products, scrollY: y };
        sessionStorage.setItem(store(entry.current.id), JSON.stringify(snap));
      } catch {
        // storage full or blocked: Back simply reloads the first page
      }
    },
    [meta, products, query, productType],
  );

  useEffect(() => {
    if (!loading) save(scrollY.current);
  }, [loading, save]);

  // Leaving the page (a product, another page): a layout cleanup runs before the next page scrolls to its top.
  saveRef.current = save;
  useLayoutEffect(() => () => saveRef.current(scrollY.current), []);

  // Once a snapshot's cards are drawn, back to where the reader was.
  useEffect(() => {
    const target = restoreTo.current;
    if (!target || target.products !== products) return;
    restoreTo.current = null;
    requestAnimationFrame(() => {
      window.scrollTo(0, target.y);
      scrollY.current = target.y;
      settled.current = true;
    });
  }, [products]);

  return { query, meta, products, skipped, loading, stuck, failed, apply, showMore, retry };
}
