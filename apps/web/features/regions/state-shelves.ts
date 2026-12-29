import { PRODUCT_TYPES, type ProductType } from '@repo/shared/domain';

import type { StateOwn, StateShelf } from '@repo/db/store';

type Kinds = StateShelf['kinds'];

/** Under this many pieces of its own, a state's shelf is short enough to be the whole page: nothing is said twice above it (D-253). */
export const FULL_SHELF = 8;
/** What the row above the shelf holds at most, and up to three more that stand at the top of the page. */
const START = 10;
const FACES = 3;

/** Kinds a page leads to: those its story names, then the rest, biggest first; eight fill one line of a wide screen. */
export function kindsShown(kinds: Kinds, order: string[] = []): Kinds {
  const first = order.flatMap((slug) => kinds.find((k) => k.slug === slug) ?? []);
  return [...first, ...kinds.filter((k) => !first.includes(k))].slice(0, 8);
}

/** What a shelf opens on when no story says: the type the state itself has most of; null when it has nothing of its own. */
export function biggestType(kinds: Kinds): ProductType | null {
  const count = (t: ProductType): number => kinds.filter((k) => k.product_type === t).reduce((n, k) => n + k.count, 0);
  const best = [...PRODUCT_TYPES].sort((a, b) => count(b) - count(a))[0]!;
  return count(best) > 0 ? best : null;
}

/**
 * The pieces a state starts with when nobody has chosen them: one of each kind, the kind with most first, then a second of
 * each, so a few pieces show what the state sells and not ten of one thing.
 */
export function crossSection(own: StateOwn[], limit = START + FACES): string[] {
  const kinds = new Map<string, StateOwn[]>();
  for (const p of own) {
    const list = kinds.get(p.category_slug);
    if (list) list.push(p);
    else kinds.set(p.category_slug, [p]);
  }
  const lists = [...kinds.values()].sort((a, b) => b.length - a.length);
  const out: string[] = [];
  for (let i = 0; out.length < limit && lists.some((l) => l.length > i); i++) for (const l of lists) if (l[i] && out.length < limit) out.push(l[i]!.slug);
  return out;
}

/** A photo for each kind: a piece of the state's own, not one the row under the kinds shows too while there is another. */
export function kindPhotos(own: StateOwn[], shown: string[]): Map<string, string> {
  const photos = new Map<string, string>();
  for (const list of [own.filter((p) => !shown.includes(p.slug)), own])
    for (const p of list) if (p.primary_image_path && !photos.has(p.category_slug)) photos.set(p.category_slug, p.primary_image_path);
  return photos;
}

/** The row's pieces: chosen ones first (a story's, an admin's), then what people ordered, then the cross-section; each once. */
export function startWith<T extends { id: string }>(...lists: T[][]): T[] {
  const seen = new Set<string>();
  return lists.flat().filter((p) => !seen.has(p.id) && seen.add(p.id)).slice(0, START + FACES);
}

/**
 * The pieces that stand at the top for a state with no picture of its own: one it sells to wear, one for the home, one to eat. They leave
 * the row under them, while enough is left there to be a row.
 */
export function faces<T extends { id: string; product_type: ProductType; primary_image_path: string | null }>(start: T[]): { top: T[]; row: T[] } {
  const top = (['clothing', 'home', 'food'] as const).flatMap((t) => start.find((p) => p.product_type === t && p.primary_image_path) ?? []);
  const rest = start.filter((p) => !top.includes(p));
  return { top, row: (rest.length > 3 ? rest : start).slice(0, START) };
}
