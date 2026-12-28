import type { BrowseMeta } from './use-browse';

/** D-218: Spiritual's category (its slug kept from Pooja & Essentials). */
export const SPIRITUAL = 'pooja-and-spiritual';

/**
 * The traditions in the one order the store shows them, whichever has more on the shelf. A piece's tradition is set by a person
 * (catalogue/traditions.csv, product_traditions; D-247), so one with nothing checked yet is simply not here.
 */
const ORDER = ['hindu', 'muslim', 'christian', 'sikh', 'jain', 'buddhist', 'parsi', 'jewish'].map((t) => `faith-${t}`);

export const inTraditionOrder = (subs: BrowseMeta['subcategories']): BrowseMeta['subcategories'] =>
  subs.filter((s) => ORDER.includes(s.slug)).sort((a, b) => ORDER.indexOf(a.slug) - ORDER.indexOf(b.slug));
