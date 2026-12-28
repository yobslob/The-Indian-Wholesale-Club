import type { StateShelf } from '@repo/db/store';

/** Kinds a page leads to by name: the state's own, biggest first, few enough to read in one line. */
export function kindsShown(kinds: StateShelf['kinds'], order?: string[]): StateShelf['kinds'] {
  if (!order) return kinds.slice(0, 7);
  return order.flatMap((slug) => kinds.find((k) => k.slug === slug) ?? []);
}
