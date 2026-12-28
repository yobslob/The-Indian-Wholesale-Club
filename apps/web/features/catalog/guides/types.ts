import type { Block } from '@repo/shared/info';

/**
 * A Food category's guide (D-247), the few things worth knowing before one picks. How to write or change one:
 * docs/category-guides.md. Rules as for the guides (features/guides/types.ts): true and checkable; no shop or brand names; never a
 * price, a day or a fee typed in; never "we stock it". Drafts until the founder reads them (D-019).
 */
export interface CategoryGuide {
  /** The link beside the page's name: "About pickles & chutneys". */
  about: string;
  title: string;
  /** Two or three sentences, always in view. */
  intro: string;
  /** Headings, paragraphs, lists and questions, folded until asked for. */
  blocks: Block[];
  /** Other lists worth a look, last. */
  related: { label: string; href: string }[];
}
