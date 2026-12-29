import { ANDHRA_PRADESH } from './andhra-pradesh';
import { PUNJAB } from './punjab';

import type { StateStory } from './types';

/** The states with a page of their own making. Any other is made from what it sells (state-shelves.ts). */
const STORIES: Record<string, StateStory> = {
  'andhra-pradesh': ANDHRA_PRADESH,
  punjab: PUNJAB,
};

export const storyOf = (slug: string): StateStory | undefined => STORIES[slug];
