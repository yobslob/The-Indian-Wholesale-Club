import { ANDHRA_PRADESH } from './andhra-pradesh';
import { PUNJAB } from './punjab';

import type { StateStory } from './types';

/** The states with a page of their own making. Any other is composed from what it sells (state-shelves.ts). */
const STORIES: Record<string, StateStory> = {
  'andhra-pradesh': ANDHRA_PRADESH,
  punjab: PUNJAB,
};

export const storyOf = (slug: string): StateStory | undefined => STORIES[slug];

/** Every piece a story names, once: what the page asks the database for. */
export function storyPicks(story: StateStory | undefined): string[] {
  const all = (story?.sections ?? []).flatMap((s) => (s.kind === 'compare' ? s.sides.flatMap((x) => x.picks) : s.picks));
  return [...new Set(all)];
}
