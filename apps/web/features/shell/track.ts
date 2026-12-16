import type { Item } from '@/lib/analytics';

/**
 * D-223: how a page says something happened ("a filter was used", "a piece was saved"). A few lines and no network of
 * its own: the engine (analytics-run.tsx) loads after the page and takes what was said meanwhile; where the metrics are
 * off nothing listens and the list is dropped with the page. Never pass a name, email, phone, address or order number.
 */
export interface Tracked {
  name: string;
  params: Record<string, string | number | boolean | Item[] | undefined>;
  /** The address it happened on. */
  href: string;
}

const MOST_WAITING = 40;
const waiting: Tracked[] = [];
let listener: ((event: Tracked) => void) | null = null;

export function track(name: string, params: Tracked['params'] = {}): void {
  if (typeof window === 'undefined') return;
  const event = { name, params, href: window.location.href };
  if (listener) listener(event);
  else if (waiting.length < MOST_WAITING) waiting.push(event);
}

export function listen(to: (event: Tracked) => void): () => void {
  listener = to;
  for (const event of waiting.splice(0)) to(event);
  return () => {
    if (listener === to) listener = null;
  };
}
