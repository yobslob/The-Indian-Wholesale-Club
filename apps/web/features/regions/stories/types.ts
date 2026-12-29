import type { PhotoCredit, ProductType } from '@repo/shared/domain';

/**
 * What a person adds to a state's page (D-253; docs/state-pages.md). All of it is optional: without a file the page is made from
 * what the state sells. Words are drafts until the founder reads them (D-019). Products are named by their address (slug); one that is
 * not on this state's shelf today is left out.
 */
export interface Opening {
  /** `object`: one thing we sell from there, cut out, standing on the state's ground. `photo`: a photograph with its own room. */
  as: 'object' | 'photo';
  /** Files in public/images/states: <name>.avif and <name>.webp. */
  name: string;
  width: number;
  height: number;
  alt: string;
  /** The piece it is, when it is one of ours: the picture opens it. */
  of?: string;
  credit?: PhotoCredit;
}

export interface StateStory {
  /** One line under the name: what is here, by the names people from there use. */
  line?: string;
  opening?: Opening;
  /** What its shelf opens on; without it, what the state has most of. */
  first?: ProductType;
  /** The kinds to lead with, in this order; the rest follow, biggest first. */
  kinds?: string[];
  /** The row under the kinds: up to ten pieces that belong together on this page. */
  start?: { title?: string; picks: string[] };
}
