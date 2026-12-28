import type { StateStory } from './types';

/** Still to open: the unfinished side of the cloth. No pieces are named until there are pieces. */
export const PUNJAB: StateStory = {
  line: 'This is the back of a shawl from Punjab. We are still working on the front.',
  opening: {
    as: 'photo',
    wide: { name: 'punjab-wide', width: 1500, height: 1000, alt: 'The reverse of a red Punjabi shawl: rows of small teal and violet stitches with their loose ends' },
    tall: { name: 'punjab-tall', width: 1000, height: 800, alt: '' },
    credit: {
      title: 'Embroidery on a shawl from Punjab 05',
      author: 'Kritzolina',
      source_url: 'https://commons.wikimedia.org/wiki/File:Embroidery_on_a_shawl_from_Punjab_05.jpg',
      licence: 'CC BY-SA 4.0',
      licence_url: 'https://creativecommons.org/licenses/by-sa/4.0/',
    },
  },
  sections: [],
};
