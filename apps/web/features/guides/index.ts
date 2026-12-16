import { FOOD_GUIDES } from './food';
import { HOME_GUIDES } from './home';
import { WEAR_GUIDES } from './wear';

import type { Guide } from './types';

export type { Guide } from './types';

/** The guides in groups, as the index and llms.txt list them. */
export const GUIDE_GROUPS: { title: string; guides: Guide[] }[] = [
  { title: 'Food', guides: FOOD_GUIDES },
  { title: 'Clothes', guides: WEAR_GUIDES },
  { title: 'Home, festivals and ordering', guides: HOME_GUIDES },
];

export const GUIDES: Guide[] = GUIDE_GROUPS.flatMap((g) => g.guides);
export const guideBySlug = (slug: string): Guide | undefined => GUIDES.find((g) => g.slug === slug);
