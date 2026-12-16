import { DUTIES_PAID } from '@repo/shared/domain';
import { cancelSentence, DELIVERY_DAY, deliveryDays, h, p, standardShipping, taxSentence, ul } from '@repo/shared/info';

import { b, qa, to, type Guide } from './types';

const UPDATED = '2026-12-16';

export const HOME_GUIDES: Guide[] = [
  {
    slug: 'what-goes-in-a-pooja-thali',
    title: 'What goes in a pooja thali',
    description: 'The items in a Hindu pooja thali, what each is for, and how to set up a small mandir in an American apartment.',
    updated: UPDATED,
    blocks: () => [
      p('Your mother never wrote it down because she never had to. Families differ, so if yours does it another way, yours is right.'),
      h('On the thali'),
      ul(
        b('Diya', 'the lamp, with ghee or oil and a cotton wick. It is what makes it aarti.'),
        b('Kumkum and haldi', 'red and yellow powder in two small bowls, for the tilak.'),
        b('Akshat', 'whole, unbroken rice, usually mixed with a little kumkum or haldi.'),
        b('Agarbatti or dhoop', 'incense, with a stand so the ash has somewhere to go.'),
        b('Flowers', 'whatever is fresh. Marigold if you can find it.'),
        b('Ghanti', 'a small bell, rung with the left hand while the right holds the lamp.'),
        b('Kalash', 'a small pot of water.'),
        b('Prasad', 'fruit, mishri or a sweet, offered first and shared afterwards.'),
        b('Kapoor', 'camphor, for the end of the aarti.'),
      ),
      h('A mandir in an apartment'),
      p('A clean shelf is enough. Many families face it east or north-east. Keep cloth, curtains and paper away from the flame, never leave a lamp burning alone, and if the smoke alarm is fussy use a battery diya and say the prayer anyway.'),
      p('Thalis, diyas, bells and idols are under ', to('Spiritual', '/home-and-gifts?category=pooja-and-spiritual'), ', where every faith of India has its own box.'),
      qa(
        ['What metal should a pooja thali be?', 'Brass and copper are traditional, silver is for special days, and steel is what most homes really use. Many families avoid iron and plastic for worship.'],
        ['What can I use if I do not have ghee?', 'Sesame, mustard or coconut oil all burn well in a diya. Use a cotton wick soaked in the oil first.'],
        ['How do I clean a brass thali?', 'Tamarind or lemon with salt, rubbed on, rinsed off and dried at once. Water spots are what dull it.'],
      ),
    ],
  },
  {
    slug: 'diwali-at-home-in-america',
    title: 'Diwali at home in America: the five days and what each needs',
    description: 'Dhanteras to Bhai Dooj, what happens on each day, and how to keep it going when Diwali falls on a working Tuesday.',
    updated: UPDATED,
    blocks: () => [
      p('Diwali moves with the moon and lands in October or November, nearly always on a school night. It is five days, and you are allowed to do only the ones you grew up with.'),
      {
        kind: 'ol',
        items: [
          [{ strong: 'Dhanteras' }, ': buy something metal, even a spoon. Clean the house before it, not after.'],
          [{ strong: 'Choti Diwali' }, ', also called Naraka Chaturdashi: an early oil bath in the south, where for many families this is the main day.'],
          [{ strong: 'Diwali' }, ': Lakshmi pooja after sunset, a rangoli at the door, diyas in every window, and more sweets than people.'],
          [{ strong: 'Govardhan pooja' }, ': Annakut, a mountain of food. For many Gujaratis the new year is this day or the next.'],
          [{ strong: 'Bhai Dooj' }, ': sisters put a tilak on their brothers. Over video is allowed.'],
        ],
      },
      p('It is not only a Hindu day. Sikhs keep Bandi Chhor Divas, when Guru Hargobind came home from Gwalior, and Jains mark the nirvana of Mahavira. Bengal and parts of Assam and Odisha worship Kali that night.'),
      h('A short list for the house'),
      ul(
        ['Clay diyas, wicks and oil. Soak new clay diyas in water for an hour first, so they do not drink the oil.'],
        ['Rangoli colours, or rice flour if you have pets.'],
        ['A toran for the door.'],
        ['A box of mithai for each neighbour, with a note saying what is in it and whether it has nuts.'],
        ['New clothes, even if it is only a kurta over jeans.'],
      ),
      p('Fireworks are limited or banned in many American states and cities. Check your town’s rules first, or join the temple’s show.'),
      p('Begin at ', to('Home & gifts', '/home-and-gifts'), ' and ', to('Sweets', '/food?category=sweets'), '. Festivals are when everybody orders, so look at the delivery days early.'),
      qa(
        ['What do you say on Diwali?', '“Happy Diwali” is fine everywhere. “Shubh Deepavali” is the more formal one, and “Saal Mubarak” is for the Gujarati new year after it.'],
        ['What is a good Diwali gift for an Indian family abroad?', 'Mithai or dry fruit, a diya or something brass, or anything from their own state. Avoid leather, and do not bring wine unless you know they drink.'],
        ['How many days is Diwali?', 'Five, from Dhanteras to Bhai Dooj. The third is the one on the calendar.'],
      ),
    ],
  },
  {
    slug: 'indian-crafts-and-gifts-by-state',
    title: 'Indian crafts and gifts by state',
    description: 'Channapatna toys, Madhubani, Dhokra, blue pottery, Bidri, Phulkari: what each craft is, where it is from, and who it suits.',
    updated: UPDATED,
    blocks: () => [
      p('The best Indian gift is a piece of somewhere. Find out which state the person is from, then pick from the list.'),
      ul(
        b('Karnataka', 'Channapatna toys, turned in soft wood and coloured with lacquer, and Bidri from Bidar, silver laid into blackened metal.'),
        b('Rajasthan', 'Jaipur’s blue pottery, which is made mostly of quartz and not clay, block-printed cotton, and puppets called kathputli.'),
        b('Bihar', 'Madhubani painting. No empty space anywhere: fish, peacocks and weddings, outlined in black.'),
        b('Maharashtra', 'Warli, white stick figures dancing in a spiral on a brown ground.'),
        b('Odisha', 'Pattachitra, scrolls about Jagannath with fine borders, and silver filigree from Cuttack.'),
        b('Chhattisgarh and West Bengal', 'Dhokra, metal figures cast with lost wax, a method over four thousand years old.'),
        b('Jammu and Kashmir', 'papier-mâché boxes, walnut wood, and pashmina.'),
        b('Tamil Nadu', 'Thanjavur paintings with gold foil, and dolls that nod.'),
        b('Andhra Pradesh', 'Kondapalli toys in light wood, and Kalamkari, cloth drawn with a pen.'),
        b('Punjab', 'Phulkari, flowers embroidered on a dupatta with silk thread.'),
        b('Assam and Tripura', 'cane and bamboo: baskets, trays, lamps.'),
        b('Gujarat', 'mirror work and embroidery from Kutch.'),
      ),
      p('As with sarees, a craft’s name is sometimes a style. Where a piece comes from a state, its page names it. Look under ', to('Handicrafts & Decor', '/home-and-gifts?category=handicrafts-and-decor'), ' or ', to('pick a state', '/states'), '.'),
      qa(
        ['What is a good housewarming gift for an Indian home?', 'Something for the door or the mandir: a toran, a brass diya, a Ganesha. With a box of sweets on top it is complete.'],
        ['What should I not give?', 'Leather to a Hindu or Jain family, alcohol unless you know, and knives, which some people think cut the friendship. If you must give a knife, they pay you a dollar for it.'],
        ['Is Dhokra the same as brass?', 'Dhokra is a way of making, not a metal. The pieces are usually brass or bronze, cast one at a time in a clay mould that is broken to take them out, so no two match.'],
      ),
    ],
  },
  {
    slug: 'ordering-from-india',
    title: 'Ordering from India: countries, days, shipping, duties and returns',
    description: 'Where we deliver, how long an order from India takes, what shipping costs, whether you pay customs duties, and what you can send back.',
    updated: UPDATED,
    blocks: (policy) => {
      const food = deliveryDays(policy.food_delivery_days_min, policy.food_delivery_days_max);
      const rest = deliveryDays(policy.delivery_days_min, policy.delivery_days_max);
      const days = [food ? `food takes ${food}` : null, rest ? `clothing and home & gifts take ${rest}` : null].filter(Boolean).join(', and ');
      const lastReturn = policy.return_tiers.at(-1)?.days;
      return [
        p('The other ways are a courier who charges by the kilo, or an uncle with a spare suitcase and a long memory. Here is how it works when you order from The Indian Wholesale Club.'),
        h('Where we deliver'),
        p('To the US, Canada, the UK, Australia, New Zealand, Singapore, the Emirates, most of Europe and almost everywhere else. Checkout lists every country, and the delivery days are the same in all of them.'),
        h('How long it takes'),
        ...(days ? [p(`From the day you order, ${days}. ${DELIVERY_DAY}`)] : []),
        p('The dates for your own order show before you pay. A bag with food and something else comes as two parcels, so the namkeen does not wait for the kurta.'),
        h('What shipping costs'),
        p(`Shipping is ${standardShipping(policy)}.`),
        h('Duties and tax'),
        p(`${DUTIES_PAID ? 'Duties are paid by us. There is nothing to pay at your door. ' : ''}${taxSentence(policy.tax)}`),
        h('If you change your mind'),
        p(cancelSentence(policy)),
        ...(lastReturn ? [p(`Unworn, unaltered clothing can come back within ${lastReturn} days of delivery, less a part of the price for bringing it back. Food is final sale unless it arrives damaged or is not what you ordered.`)] : []),
        p('All of it, with the numbers, is in ', to('Shipping & returns', '/shipping-returns'), ' and the ', to('FAQ', '/faq'), '.'),
        h('Good to know'),
        ul(
          ['Order for a festival early. The delivery days are working days, so a long weekend adds to them.'],
          ['Give a phone number that works. The courier may call.'],
          ['Every product page says where the piece is made, and its state when it has one.'],
        ),
        qa(
          ['How long does an order from India take?', days ? `With us, ${days}, counted from the day you order. A delivery day is a working day, Monday to Friday.` : 'The dates for your order show before you pay.'],
          ...(DUTIES_PAID ? ([['Do I pay customs duty on an order from India?', 'Not with us. Duties are paid by us and nothing is due at your door.']] as [string, string][]) : []),
          ['Which currency will I pay in?', 'Your card is charged in US dollars in every country. In Canada, Australia and New Zealand the store also shows prices in your own dollars.'],
        ),
      ];
    },
  },
];
