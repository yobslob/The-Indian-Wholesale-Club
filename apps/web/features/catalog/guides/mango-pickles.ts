import { h, p, ul } from '@repo/shared/info';

import { b, qa, to } from '@/features/guides/types';

import type { CategoryGuide } from './types';

const guide: CategoryGuide = {
  about: 'About mango pickles',
  title: 'One green mango, five pickles',
  intro: 'They all start with a hard, sour, unripe mango. What changes is how it is cut, whether it is dried first, and what goes in with it.',
  blocks: [
    h('How it is cut'),
    ul(
      b('Avakaya', 'Andhra and Telangana. Big pieces with the hard shell still on, in ground mustard, chilli and oil. The shell keeps them firm.'),
      b('Magaya', 'also Telugu. Peeled, sliced and dried in the sun before pickling, so it is softer and darker.'),
      b('Thokku', 'grated and cooked until it spreads.'),
      b('Aam ka achar', 'the north’s everyday one: pieces with fennel, fenugreek and nigella in mustard oil.'),
      b('Chhundo', 'Gujarat’s sweet one: grated mango in sugar syrup with a little chilli.'),
    ),
    h('What to eat it with'),
    p('Avakaya and magaya want hot rice and a spoon of ghee. Aam ka achar goes with paratha, dal and rice. Chhundo goes with thepla. Any of them mends a plain khichdi.'),
    h('Questions'),
    qa(
      ['Do I eat the shell in avakaya?', 'No. Chew the flesh off it and leave it on the side of the plate, like a bone.'],
      ['Which is the mildest?', 'Chhundo. Of the hot ones, look for a pack that says mild; the colour of the oil tells you little.'],
      ['Is it the same as mango chutney?', 'No. The mango chutney in most American shops is a sweet jam. A mango pickle is salty, sour and usually hot.'],
    ),
    p('Seen on a plate: ', to('lunch in Andhra Pradesh', '/states/andhra-pradesh'), '.'),
  ],
  related: [
    { label: 'All pickles & chutneys', href: '/food?category=pickles-and-chutneys' },
    { label: 'Lime & lemon', href: '/food?category=pickles-and-chutneys&sub=lime-and-lemon' },
  ],
};
export default guide;
