import { h, p, ul } from '@repo/shared/info';

import { b, qa, to, type Guide } from './types';

const UPDATED = '2026-12-16';

export const WEAR_GUIDES: Guide[] = [
  {
    slug: 'sarees-by-state',
    title: 'Sarees by state: which weave comes from where',
    description: 'Kanjeevaram, Banarasi, Paithani, Patola, Kasavu, Sambalpuri and more: where each saree is from and how to recognise it.',
    updated: UPDATED,
    blocks: () => [
      p('A saree is one length of cloth, usually between five and six yards, and almost every state has its own idea of what to do with it. This is how to tell them apart across a wedding hall.'),
      h('The south'),
      ul(
        b('Kanjeevaram, Tamil Nadu', 'heavy silk from Kanchipuram with a border in another colour. In the traditional weave the border is made separately and locked into the body.'),
        b('Kasavu, Kerala', 'off-white cotton with a gold border. Onam, weddings, and every Malayali’s first festival photo.'),
        b('Mysore silk, Karnataka', 'plain, soft crepe silk with a thin gold border. The quiet one.'),
        b('Pochampally, Telangana', 'ikat: the yarn is tied and dyed before it is woven, so the edges of the pattern look slightly blurred.'),
      ),
      h('The west'),
      ul(
        b('Paithani, Maharashtra', 'silk with a tapestry-woven pallu, very often with peacocks or lotuses.'),
        b('Patola, Gujarat', 'double ikat from Patan, dyed on both the warp and the weft so both sides look alike. Months of work for one real piece, and priced like it.'),
        b('Bandhani, Gujarat and Rajasthan', 'tie-dye. Thousands of tiny knots, each one a dot.'),
      ),
      h('The north and the middle'),
      ul(
        b('Banarasi, Uttar Pradesh', 'silk brocade from Varanasi with gold or silver zari, flowers and vines. The bride’s red one is usually this.'),
        b('Chanderi and Maheshwari, Madhya Pradesh', 'light, a little see-through, silk and cotton together. For a warm day.'),
      ),
      h('The east and the north-east'),
      ul(
        b('Tant and Jamdani, West Bengal', 'crisp cotton for every day, and fine cotton with motifs that seem to float.'),
        b('Baluchari, West Bengal', 'silk whose pallu tells stories, scenes from the epics included.'),
        b('Sambalpuri, Odisha', 'ikat with shells, wheels and flowers.'),
        b('Mekhela chador, Assam', 'two pieces, not one, and at its best in golden muga silk, which is made only in Assam’s part of the world.'),
      ),
      p('A name in a title is often a style and not a promise. Where a piece on this site has a state, its page says which. Look under ', to('Sarees & Drapes', '/clothing?category=sarees'), ' or open ', to('a state', '/states'), '.'),
      qa(
        ['How long is a saree?', 'Most are between five and six yards, about five to five and a half metres, and many come with extra cloth for a blouse. The nine-yard kind is worn in Maharashtra and by some families in the south.'],
        ['What is the easiest saree to wear for the first time?', 'Cotton or a cotton and silk mix such as Chanderi. It stays where you pin it. Slippery silk and georgette are for your third wedding.'],
        ['What else do I need with a saree?', 'A fitted blouse, a petticoat with a drawstring in a matching colour, and four or five safety pins. Wear your shoes while you drape, so the length comes out right.'],
        ['How should I wash a silk saree?', 'Dry clean it, at least the first time. Store it folded in cotton or muslin, never in plastic, and refold it along new lines every few months.'],
      ),
    ],
  },
  {
    slug: 'what-to-wear-to-an-indian-wedding',
    title: 'What to wear to an Indian wedding',
    description: 'A guest’s guide for each function, haldi to reception: what women and men wear, which colours to skip, and what to do with your shoes.',
    updated: UPDATED,
    blocks: () => [
      p('You have been invited, the card lists four functions, and the group chat is no help. Wear Indian clothes if you would like to. The family will be pleased, not offended. And nobody has ever been overdressed at one of these.'),
      h('Function by function'),
      ul(
        b('Haldi', 'turmeric paste gets on everything. Yellow, cotton, and nothing you love.'),
        b('Mehendi', 'henna on the hands and a lot of sitting on the floor. Green is traditional. Loose sleeves that push up help.'),
        b('Sangeet', 'singing and dancing, so something that moves: a lehenga, a sharara, or a kurta with a Nehru jacket.'),
        b('The wedding', 'the dressiest one. A saree, a lehenga or a heavy suit. For men a sherwani, or a silk kurta with a jacket.'),
        b('Reception', 'evening clothes, Indian or Western. A suit or a gown is fine here.'),
      ),
      h('Colours'),
      p('Leave red to the bride at a Hindu or Sikh wedding, and skip all white and all black for the ceremony unless the family says otherwise. White is worn in mourning in much of India. Christian weddings in Kerala and Goa are another story: the bride is often in white or cream, so that is the one to avoid there. Everything else is open, and bright is right.'),
      h('Useful things nobody tells you'),
      ul(
        ['Shoes come off near the mandap and at a gurdwara. Wear ones you can slip off, and good socks.'],
        ['At a Sikh wedding everyone covers their head, men too. Carry a dupatta or a scarf. The gurdwara usually has spare cloths.'],
        ['Shoulders and knees covered is a safe rule for anything religious.'],
        ['The ceremony can run for hours and the food comes when it comes. Eat something first.'],
      ),
      p('Start with ', to('Lehengas', '/clothing?category=lehengas'), ', ', to('Suits & Sets', '/clothing?category=suits-and-sets'), ', ', to('Sarees', '/clothing?category=sarees'), ' or ', to('Kurtas', '/clothing?category=kurtas'), ', and finish with ', to('jewellery', '/clothing?category=accessories'), ' and ', to('juttis', '/clothing?category=footwear'), '. Check the delivery days before you order for a date: they are on every page, and your own dates show before you pay.'),
      qa(
        ['Is it rude for a guest who is not Indian to wear a saree or a kurta?', 'No. At a wedding you are invited to, it is taken as a compliment. Wear it properly and ask an aunty to fix the pleats. She has been waiting for this.'],
        ['What do men wear to an Indian wedding?', 'A kurta with churidar or straight trousers for the daytime functions, and a sherwani or a kurta with a Nehru jacket for the wedding. A dark suit is always accepted at the reception.'],
        ['Can I wear black to an Indian wedding?', 'To the sangeet or the reception, usually yes. For the ceremony, choose a colour. Some families still think black is unlucky there.'],
        ['What is a good gift?', 'Cash in an envelope with one dollar added, so $51 or $101. The extra one is for luck and means the giving goes on.'],
      ),
    ],
  },
  {
    slug: 'kurta-kurti-anarkali-sherwani',
    title: 'Kurta, kurti, Anarkali, sherwani: Indian clothes by name',
    description: 'A plain dictionary of Indian clothing for women and men: what each word means and what it is worn with.',
    updated: UPDATED,
    blocks: () => [
      p('Shops use these words as if everyone was born knowing them. Here they are in one line each.'),
      h('Tops and long pieces'),
      ul(
        b('Kurta', 'a loose, collarless or band-collared long shirt, for everyone.'),
        b('Kurti', 'the shorter, more fitted one for women. Jeans are fine with it.'),
        b('Anarkali', 'a long kurta that is fitted above and flares like a frock below. Named after a dancer in a Mughal legend.'),
        b('Sherwani', 'a long, stiff, buttoned coat for men. Grooms, mostly.'),
        b('Bandhgala', 'a short jacket closed at the neck, from Jodhpur. The smart one that also works with trousers at an office party.'),
        b('Nehru jacket', 'the sleeveless version, worn over a kurta.'),
      ),
      h('Bottoms'),
      ul(
        b('Churidar', 'tight and cut too long on purpose, so it gathers at the ankle like bangles (churis).'),
        b('Salwar', 'loose at the thigh, narrow at the ankle.'),
        b('Patiala', 'a salwar with many more pleats, from Punjab.'),
        b('Palazzo and sharara', 'wide legs. A sharara flares from the knee, a palazzo from the waist.'),
        b('Dhoti, veshti, mundu', 'one unstitched cloth wrapped at the waist. The name changes as you travel south.'),
      ),
      h('Sets'),
      ul(
        b('Salwar suit', 'a kurta, a salwar and a dupatta sold together.'),
        b('Lehenga choli', 'a long flared skirt, a short blouse and a dupatta.'),
        b('Unstitched suit', 'the cloth for all three, for your own tailor.'),
        b('Dupatta', 'the long scarf that ties it together. Phulkari is Punjab’s embroidered one, Bandhani is tie-dyed in Gujarat and Rajasthan.'),
      ),
      p('Browse ', to('Women', '/clothing?for=women'), ', ', to('Men', '/clothing?for=men'), ' or everything in ', to('Clothing', '/clothing'), '. Each piece lists its own sizes. Compare them with something you own that fits.'),
      qa(
        ['What is the difference between a kurta and a kurti?', 'Length and cut. A kurta is longer and looser and worn by everyone. A kurti is a shorter, closer-fitting one made for women.'],
        ['What is the difference between a kurta and a sherwani?', 'A kurta is a shirt: light, and worn for anything from a Sunday to a festival. A sherwani is a structured coat worn over a kurta, for weddings.'],
        ['What do you wear under a kurta?', 'Churidar, straight trousers or jeans for men. Leggings, churidar, palazzos or jeans for women. A white kurta wants a plain vest or a slip under it.'],
      ),
    ],
  },
];
