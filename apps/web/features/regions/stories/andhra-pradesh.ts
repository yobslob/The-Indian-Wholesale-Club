import type { StateStory } from './types';

/** A lunch, in order: rice and pickle, something sweet, coffee; then the front room's showcase, and a cotton saree. */
export const ANDHRA_PRADESH: StateStory = {
  line: 'Start with the pickle.',
  first: 'food',
  opening: {
    as: 'plate',
    wide: { name: 'andhra-pradesh-wide', width: 1760, height: 990, alt: 'A steel plate halfway through lunch: rice mixed red with mango pickle, one piece of the mango, and plain rice still to go' },
    tall: { name: 'andhra-pradesh-tall', width: 1080, height: 873, alt: '' },
    focus: { tall: '0% 78%' },
    credit: {
      title: 'Rice with Avakka Mango Pickle',
      author: 'Ananth Pattabiraman',
      source_url: 'https://commons.wikimedia.org/w/index.php?curid=40983196',
      licence: 'CC BY-SA 4.0',
      licence_url: 'https://creativecommons.org/licenses/by-sa/4.0/',
    },
  },
  kinds: ['pickles-and-chutneys', 'sweets', 'snacks-and-namkeen', 'tea-and-drinks', 'handicrafts-and-decor', 'sarees'],
  sections: [
    {
      kind: 'compare',
      id: 'pickles',
      title: 'Mango pickle, cut two ways',
      sides: [
        {
          name: 'Avakaya',
          note: 'Usually cut in big pieces, with the shell left on.',
          picks: ['homemade-love-avakai-mango-pickle-8216', 'farmdidi-avakaya-mango-pickle-with-garlic-homemade-spicy-andhra-style-ad2c'],
        },
        {
          name: 'Magaya',
          note: 'Usually peeled, sliced and dried before it is pickled.',
          picks: ['gramaahar-authentic-mango-magaya-pickle-7426', 'brahmana-kitchen-magaya-pickle-250g-authentic-homemade-style-indian-ac-0c28'],
        },
      ],
      way: { label: 'Gongura, red chilli and every other pickle', type: 'food', category: 'pickles-and-chutneys' },
    },
    {
      kind: 'row',
      id: 'after-lunch',
      title: 'After lunch',
      text: 'Putharekulu, thin as paper. Sunnundalu. Filter coffee from Araku.',
      picks: [
        'pmw-atreyapuram-jaggery-dry-fruits-putharekulu-papersweet-delicious-so-88a6',
        'farm-bites-traditional-indian-sweet-sunnundalu-9b1f',
        'araku-filter-coffee-70-30-blend-c5a1',
        'home-made-crunchy-pappu-chegodilu-6192',
      ],
      way: { label: 'Every sweet from Andhra Pradesh', type: 'food', category: 'sweets' },
    },
    {
      kind: 'detail',
      id: 'showcase',
      title: 'You know her from the showcase',
      text: 'She holds the kumkum. With her, a bride and groom and a weaver at his loom. Painted wood, sold as Kondapalli and Etikoppaka work.',
      photo: { name: 'andhra-pradesh-doll', of: 'kondapalli-bommalu-traditional-butta-bomma-figurine-kumkum-box-etikopp-c3fe', width: 854, height: 770, alt: 'A painted wooden doll up close: black hair parted with white dots, wide eyes and a nose ring' },
      picks: [
        'handmade-wooden-bride-and-groom-traditional-kondapalli-bommalu-indian-b3ac',
        'andhra-hand-crafts-kondapalli-traditional-handmade-etikoppaka-men-weav-678c',
        'kondapalli-bommalu-traditional-butta-bomma-figurine-kumkum-box-etikopp-c3fe',
      ],
      way: { label: 'Every doll, top and hut', type: 'home', category: 'handicrafts-and-decor' },
    },
    {
      kind: 'row',
      id: 'sarees',
      title: 'Venkatagiri cotton',
      text: 'Checked, striped and plain, each with a woven border.',
      picks: [
        'venkatagiri-cotton-saree-for-women-e4b0',
        'pure-venkatagiri-handloom-cotton-saree-for-women-2de7',
        'venkatagiri-pure-cotton-saree-in-teal-green-checkered-pattern-with-gol-42a6',
        'womens-venkatagiri-pure-cotton-saree-with-golden-zari-border-e1ab',
      ],
      way: { label: 'Uppada, Dharmavaram and the rest of the sarees', type: 'clothing', category: 'sarees' },
    },
  ],
};
