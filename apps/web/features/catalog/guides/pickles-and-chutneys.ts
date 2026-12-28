import { h, p, ul } from '@repo/shared/info';

import { b, qa, to } from '@/features/guides/types';

import type { CategoryGuide } from './types';

const guide: CategoryGuide = {
  about: 'About pickles & chutneys',
  title: 'Which pickle is which',
  intro: 'Achar, pachadi, thokku, chutney: four words on the jars here, and they are not the same thing. The quick way to choose is by what holds the jar together: oil, lime or lemon juice, or dry spice.',
  blocks: [
    h('The words on the jar'),
    ul(
      b('Achar', 'the north’s word for pickle. Pieces of fruit or vegetable in salt, spice and usually mustard oil.'),
      b('Pachadi', 'in Telugu homes, the word for both a long-keeping pickle and a fresh relish. On a jar it is the long-keeping kind.'),
      b('Thokku', 'grated or mashed and cooked down, so it spreads. The one for a dosa or a slice of bread.'),
      b('Chutney', 'wet or dry. A dry one, such as garlic and coconut, is a powder to sprinkle or to wet with oil.'),
    ),
    h('How hot, how sour'),
    p('Red chilli and garlic pickles are the hottest. Lime turns softer and more bitter with age, and many people keep a jar back for that. Sweet mango pickles, such as chhundo, are where to start someone new.'),
    h('Once the jar is open'),
    ul(
      ['A dry spoon every time. Water is what spoils a pickle.'],
      ['Keep the pieces under the oil. If they stand above it, press them down.'],
      ['Follow the label on where to keep it. Many oil pickles are fine in a cupboard; one with little oil or salt belongs in the fridge.'],
    ),
    h('Questions'),
    qa(
      ['Which oil is used?', 'Mustard oil in most northern and eastern pickles, sesame or groundnut oil in many southern ones. The ingredients on the pack say which. If you are allergic to mustard, sesame or peanuts, go by the pack and not by the name.'],
      ['Is achar vegetarian?', 'Most is. Andhra, Kerala and Goa also pickle prawns, fish, chicken and mutton, and those say so in the name.'],
      ['Why is there white salt on the pieces?', 'Salt can come out of the brine as it dries, and that is harmless. Fuzzy or coloured spots are mould: throw the jar out.'],
    ),
    p('More to read: ', to('Indian snacks, explained', '/guides/indian-snacks-explained'), '.'),
  ],
  related: [
    { label: 'Mango pickles', href: '/food?category=pickles-and-chutneys&sub=mango-pickles' },
    { label: 'Chilli & garlic', href: '/food?category=pickles-and-chutneys&sub=chilli-and-garlic' },
    { label: 'Papad & wadi', href: '/food?category=papad-and-wadi' },
  ],
};
export default guide;
