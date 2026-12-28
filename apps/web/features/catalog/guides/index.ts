import type { CategoryGuide } from './types';

/**
 * Every guide by its category's slug, a sub-category's by its own. One line each: its words are fetched only for the list that
 * shows them, so a hundred guides weigh no more than two. A slug that is not here has no guide and its page shows no trace of one.
 */
const GUIDES: Record<string, () => Promise<{ default: CategoryGuide }>> = {
  'pickles-and-chutneys': () => import('./pickles-and-chutneys'),
  'mango-pickles': () => import('./mango-pickles'),
};

/** The slug whose guide a list shows: its sub-category's own, never its parent's in its place. */
export const guideKey = (q: { category?: string; sub?: string }): string | null => {
  const slug = q.sub ?? q.category;
  return slug && slug in GUIDES ? slug : null;
};

export const loadGuide = async (key: string | null): Promise<CategoryGuide | null> => (key ? (await GUIDES[key]!()).default : null);
