import type { Block, InfoPolicy, Inline } from '@repo/shared/info';

/**
 * D-223: the guides, pages that answer what people ask a search engine or an assistant about Indian food, clothes and
 * gifts. Linked from the footer, the sitemap and llms.txt, nowhere else (the founder: pages for search, out of the
 * shopper's way), and the same for a person and a crawler: words shown only to crawlers get a site dropped by Google.
 * Claude's drafts (D-019, Q-78). Rules: true and checkable; no brand or shop names (D-061, D-003); never a price, a day
 * or a fee typed in, they come from store_policy() (D-008); never "we stock it", since listings come and go.
 */
export interface Guide {
  slug: string;
  title: string;
  description: string;
  /** The day its words last changed (the sitemap's lastmod). */
  updated: string;
  blocks: (policy: InfoPolicy) => Block[];
}

/** A link inside a guide. */
export const to = (link: string, path: string): Inline => ({ link, to: path });
export const qa = (...items: [q: string, a: string][]): Block => ({
  kind: 'qa',
  items: items.map(([q, a]) => ({ q, a: [{ kind: 'p', parts: [a] }] })),
});
export const b = (strong: string, rest: string): Inline[] => [{ strong }, `: ${rest}`];
