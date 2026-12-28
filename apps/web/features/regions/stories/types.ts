import type { PhotoCredit, ProductType } from '@repo/shared/domain';

/**
 * What makes one state's page its own (D-247; docs/state-pages.md is the short guide to writing one). Everything here is
 * optional: a page draws the parts it has and closes up around the rest. Words are drafts until the founder reads them (D-019).
 * Products are named by their address (slug); one that is not on this state's shelf today is left out.
 */
export interface StoryPhoto {
  /** The piece it is a photo of, when it is one of ours: the picture opens it. */
  of?: string;
  /** Files in public/images/states: <name>.avif and <name>.webp. */
  name: string;
  width: number;
  height: number;
  alt: string;
}

/** A way on into the state's own shelf: a kind of goods, opened in place. */
export interface ShelfWay {
  label: string;
  type: ProductType;
  category?: string;
}

export interface Opening {
  /** The desktop and the phone picture are composed apart, not one squeezed. */
  wide: StoryPhoto;
  tall: StoryPhoto;
  /** `plate`: an object standing on the page's own ground, running off its edge. `photo`: a photograph with its own room. */
  as: 'plate' | 'photo';
  /** object-position, where the subject sits. */
  focus?: { wide?: string; tall?: string };
  credit?: PhotoCredit;
}

export type StorySection =
  | {
      /** One familiar thing in two kinds, side by side. */
      kind: 'compare';
      id: string;
      title: string;
      sides: { name: string; note: string; picks: string[] }[];
      way?: ShelfWay;
    }
  | {
      /** The one closer look: a detail as large as the screen allows, and the pieces it belongs to. */
      kind: 'detail';
      id: string;
      title: string;
      text?: string;
      photo: StoryPhoto;
      picks: string[];
      way?: ShelfWay;
    }
  | { kind: 'row'; id: string; title: string; text?: string; picks: string[]; way?: ShelfWay };

export interface StateStory {
  /** One line under the name. */
  line?: string;
  opening?: Opening;
  /** What its shelf opens on; without it, clothing. */
  first?: ProductType;
  /** The state's own kinds it leads to by name, in this order; without it, the biggest first. */
  kinds?: string[];
  /** In the order this state is best met. */
  sections: StorySection[];
}
