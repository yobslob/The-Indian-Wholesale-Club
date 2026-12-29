import type { StateStory } from './types';

/** The doll from the front-room showcase, then lunch in order: pickle, something sweet, coffee; and a cotton saree. */
export const ANDHRA_PRADESH: StateStory = {
  line: 'Avakaya, putharekulu, Araku coffee and Venkatagiri cotton.',
  first: 'food',
  opening: {
    as: 'object',
    name: 'andhra-pradesh-doll',
    of: 'kondapalli-bommalu-traditional-butta-bomma-figurine-kumkum-box-etikopp-c3fe',
    width: 854,
    height: 770,
    alt: 'A painted wooden doll: black hair parted with white dots, wide eyes and a nose ring',
  },
  kinds: ['pickles-and-chutneys', 'sweets', 'snacks-and-namkeen', 'sarees', 'handicrafts-and-decor', 'tea-and-drinks'],
  start: {
    title: 'Start with the pickle',
    picks: [
      'homemade-love-avakai-mango-pickle-8216',
      'pmw-atreyapuram-jaggery-dry-fruits-putharekulu-papersweet-delicious-so-88a6',
      'araku-filter-coffee-70-30-blend-c5a1',
      'venkatagiri-cotton-saree-for-women-e4b0',
      'gramaahar-authentic-mango-magaya-pickle-7426',
      'farm-bites-traditional-indian-sweet-sunnundalu-9b1f',
      'handmade-wooden-bride-and-groom-traditional-kondapalli-bommalu-indian-b3ac',
      'home-made-crunchy-pappu-chegodilu-6192',
      'venkatagiri-pure-cotton-saree-in-teal-green-checkered-pattern-with-gol-42a6',
      'andhra-hand-crafts-kondapalli-traditional-handmade-etikoppaka-men-weav-678c',
    ],
  },
};
