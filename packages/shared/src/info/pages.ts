import { DUTIES_PAID } from '../domain/homesick';

import { h, p, ul, type Block, type InfoSlug } from './blocks';
import { cancelSentence, dayRange, DELIVERY_DAY, deliveryDays, pct, replacement, standardShipping, taxSentence, type InfoBusiness, type InfoPolicy } from './policy';

/**
 * The seven info pages' wording, moved unchanged from the website's components (B6, D-095). Every line keeps its
 * status: How it works, FAQ, Shipping & replacements, Privacy and Terms are Claude drafts awaiting the founder (D-019),
 * Privacy and Terms also a lawyer; so is About until the founder writes theirs in Settings. Nothing about shops or sourcing (D-003).
 * Numbers come from store_policy() (D-008), and so does the support email (D-233), else the site's own (D-215). Customers are told that and
 * "New Jersey, USA", nothing else about who runs IWC (D-234). A page never says it is unfinished: what is still to fill in is told to the admin (Today), not the customer.
 */
export interface InfoInputs {
  /** Needed by FAQ and Shipping & replacements, which state the numbers; the other five state none. */
  policy?: InfoPolicy;
  /** How many countries IWC sells in (store_countries), for the same two pages; without it they say it without a number. */
  countries?: number | null;
  /** The support address of the site's settings (D-215); the business details' own comes first. */
  email?: string | null;
  /** D-233: the business details customers see, those filled in. */
  business?: InfoBusiness;
  /** Privacy: what counts visits here (D-228, D-223: the website only, each once it is switched on; the app has neither). */
  metrics?: { google: boolean; vercel: boolean };
}

/** D-234: where IWC is, as much as customers are told. */
const PLACE = 'New Jersey, USA';

/**
 * The founder's story (D-234: "how I started helping my brothers and sisters and now we are helping all our brothers and
 * sisters"), in Claude's words (a draft, D-019) and with no one named; Settings → Customers see this has room for their own,
 * a paragraph per empty line.
 */
const about = (business: InfoBusiness, countries: number | null): Block[] =>
  business.about_text
    ? business.about_text.split(/\n\s*\n/).map((part) => p(part.trim()))
    : [
        p('It started at home, with our own brothers and sisters.'),
        p('They had moved to America, and they missed the small things: the namkeen from the shop down the road, the masala that makes a kitchen smell right, the kurta that fits the way it should. Getting it to them was the hard part. A parcel from India came with a courier’s bill, then a customs bill, then a fee nobody had mentioned.'),
        p(`So we began to send it ourselves, and kept one rule: what you see before you pay is what you pay. ${DUTIES_PAID ? 'We take care of customs and duties, so nobody asks for money at your door.' : ''}`),
        p('Then their friends asked. Then the friends of their friends.'),
        p(`Today we do it for all our brothers and sisters: anyone, in ${countries ? `any of ${countries} countries` : 'almost any country'}, who misses home, and anyone who has come to love it. Pick one of India's 28 states or 8 union territories and shop its clothing, food and gifts. Each product page says where the piece was made, and the state when it has one.`),
        p(`We are in ${PLACE}, and we are the seller of everything on this site. “Wholesale Club” is only our name: anyone can buy, and there is no membership.`),
        p('Questions? See the ', { link: 'FAQ', to: '/faq' }, ' or ', { link: 'write to us', to: '/contact' }, '.'),
      ];

// TODO(founder): approve this copy (draft, D-019). It speaks as the seller and never about operations (D-003).
const howItWorks = (): Block[] => [
  {
    kind: 'ol',
    items: [
      ['Pick your state, or any state you miss.'],
      ['Choose its clothing, food and gifts.'],
      ['Before you pay, you see the estimated delivery window for your order.'],
      ['We deliver to your door in ', { here: 'your country' }, ' and keep you updated until it arrives.'],
    ],
  },
];

/** D-187: the days from store_policy(), said in delivery days ("What is a delivery day?" is the next question). */
function arrivalAnswer(policy: InfoPolicy): string {
  const fromTo = (from: number | null, to: number | null): string | null =>
    deliveryDays(from, to)?.replace(' delivery days', '') ?? null;
  const food = fromTo(policy.food_delivery_days_min, policy.food_delivery_days_max);
  const rest = fromTo(policy.delivery_days_min, policy.delivery_days_max);
  const when =
    food && rest
      ? `Food arrives in ${food} delivery days, clothing and home & gifts in ${rest}, counted from your order. A bag with both comes in two parcels. `
      : '';
  return `${when}Before you pay, you see the dates for your order.`;
}

/** D-208, D-209: every open country, the same delivery days, duties paid by us (D-224 put it on the pages). */
const SAME_EVERYWHERE = `, with the same delivery days everywhere${DUTIES_PAID ? ' and duties paid by us' : ''}.`;
/** After the reader's own country: "… the United States and 214 other countries, with …". */
const andElsewhere = (countries: number | null): string => ` and ${countries && countries > 1 ? `${countries - 1} other countries` : 'almost every other country'}${SAME_EVERYWHERE}`;

/**
 * FAQ: answers restate the decisions (D-001, D-002, D-004, D-008, D-036, D-066, D-070 – D-073, D-076) with the numbers
 * from store_policy(). TODO(founder): approve this draft (written by Claude; storefront.md voice).
 */
function faq(policy: InfoPolicy, countries: number | null): Block[] {
  const swap = replacement(policy);
  return [
    {
      kind: 'qa',
      items: [
        { q: 'What do you sell?', a: [p("Clothing, food and gifts from India's 28 states and 8 union territories. Pick the state you miss, or any state you love, and shop what it is known for.")] },
        { q: 'Where do the pieces come from?', a: [p('Most pieces are made in India: their page says so and shows the state they come from. A piece made elsewhere says only "Imported". Every piece is imported for your order.')] },
        {
          q: 'Do you deliver to my country?',
          a: [p('Yes, we deliver to ', { here: 'your country' }, `${andElsewhere(countries)} Pick yours on your Profile page and every price shows for it.`)],
        },
        { q: 'When will my order arrive?', a: [p(arrivalAnswer(policy))] },
        { q: 'What is a delivery day?', a: [p(DELIVERY_DAY)] },
        { q: 'How much is shipping?', a: [p('Shipping is ', { money: standardShipping(policy) }, '.')] },
        { q: 'Do you charge sales tax?', a: [p(taxSentence(policy.tax))] },
        { q: 'What currency do you charge in?', a: [p('US dollars. In Canada, Australia, New Zealand and Singapore the store shows prices in your own dollars: those are estimates, and your card is charged in US dollars. Shipping and any sales tax are shown at checkout, before you pay.')] },
        {
          q: 'How do I follow my order?',
          a: [p('Your order email links to your order page, or find it with your order number and email on ', { link: 'Track your order', to: '/orders/lookup' }, '. We email you at every step, with a tracking link once it ships.')],
        },
        { q: 'My delivery date moved. What can I do?', a: [p('Keep your order with the new date, or cancel it and get everything back, from your order page.')] },
        { q: 'Can I cancel?', a: [p(cancelSentence(policy))] },
        {
          q: 'Something is damaged, or not what I ordered. Can you replace it?',
          a: [p(`Yes: ${swap.broken}`)],
        },
        { q: 'Can I swap it for another size or colour?', a: [p('Yes, ', { money: swap.option })] },
        { q: 'When do I get my refund?', a: [p('We refund your card as soon as a cancel goes through. Banks usually take 5 to 10 days to show it.')] },
      ],
    },
    { kind: 'p', parts: ['More on ', { link: 'shipping and replacements', to: '/shipping' }, '.'], muted: true, small: true },
  ];
}

/**
 * Shipping & replacements: every number from store_policy(), so a change in the admin changes this page too (D-008).
 * TODO(founder): approve this draft (written by Claude from D-070 – D-073, D-076 and D-008; storefront.md voice).
 */
function shipping(policy: InfoPolicy, countries: number | null): Block[] {
  const food = deliveryDays(policy.food_delivery_days_min, policy.food_delivery_days_max);
  const rest = deliveryDays(policy.delivery_days_min, policy.delivery_days_max);
  const usDays = dayRange(policy.us_delivery_days_min, policy.us_delivery_days_max);
  const swap = replacement(policy);
  const delivery = [];
  if (food) delivery.push([{ strong: 'Food' }, `: ${food}, counted from your order. To US addresses outside the 48 mainland states and DC it travels with the rest.`]);
  if (rest) delivery.push([{ strong: 'Clothing and home & gifts' }, `: ${rest}, counted from your order.`]);
  if (usDays) delivery.push([{ strong: 'Already in the US' }, `: some pieces are marked so on their page. On their own they arrive in about ${usDays}.`]);
  return [
    h('Delivery'),
    p('Before you pay, you see the dates for your order, and we tell you if they change. A bag with food and other pieces comes in two parcels.'),
    ul(...delivery),
    p(DELIVERY_DAY),
    p('We deliver to ', { here: 'your country' }, andElsewhere(countries)),
    p('Shipping is ', { money: standardShipping(policy) }, `. ${taxSentence(policy.tax)}`),
    h('If your delivery date moves'),
    p('We email you the new window. You can keep your order with the new date, or cancel it and get everything back, from your order page.'),
    h('Cancelling'),
    p(cancelSentence(policy)),
    h('Replacements'),
    ul(
      [{ strong: 'Damaged or not what you ordered' }, `: ${swap.broken}`],
      [{ strong: 'Another size or colour' }, `: ${swap.option}`],
    ),
    p('We answer by email with the next steps.'),
  ];
}

/** Contact: the ways that always work, then where we are (D-215, D-233, D-234). */
const contact = (email: string | null): Block[] => [
  ...(email ? [p('Write to us at ', { link: email, to: `mailto:${email}` }, '. Include your order number if you have one.')] : []),
  p('About an order? Open it from ', { link: 'Track your order', to: '/orders/lookup' }, ' to cancel it or ask for a replacement, or reply to any email we sent you about it.'),
  p(`The Indian Wholesale Club, ${PLACE}`),
];

/**
 * Privacy. A DRAFT written by Claude from what the code actually does (checked 2026-10-06; the ZIP lookup and the
 * required phone added 2026-10-08, D-087, D-098). Keep it true when any of that changes.
 * The Google Analytics and Vercel words (D-228, D-223) show only where each is on and say what apps/web/lib/analytics.ts does.
 * TODO(founder): approve with a lawyer; how long records are kept (B-23) and the company contact details.
 */
const privacy = (email: string | null, { google, vercel }: { google: boolean; vercel: boolean }): Block[] => [
  p('The Indian Wholesale Club is a business in New Jersey, USA. This page says what we collect when you shop with us, why, and who else sees it.'),
  h('What we collect'),
  ul(
    [{ strong: 'Your order' }, ': your email, name, delivery address and what you bought. If you make an account, also your saved addresses, saved items and, if you add one, your phone number.'],
    [{ strong: 'Payment' }, ': handled by Stripe. We never see or store your full card number.'],
    [{ strong: 'Ratings' }, ': the stars you give a piece you received. They are shown without your name.'],
    // D-240: Claude's words (D-019)
    [{ strong: 'A state you wait for' }, ': if you ask us to tell you when a state opens, your email and that state, for that one email. We delete them two months after it, or as soon as you use the link in it.'],
    [{ strong: 'Searches' }, ': the words searched on the site and how many results they found, without who searched, so we know what to stock.'],
    [{ strong: 'Protection against abuse' }, ': a scrambled form of your internet address (never the address itself), counted for a minute to stop too many requests in a row and cleared out after about an hour.'],
  ),
  h('In your browser'),
  p(`Your bag is kept in your own browser until you check out. If you sign in, a cookie keeps you signed in. We use no advertising ${google || vercel ? 'trackers' : 'or analytics trackers'}.`),
  ...(google
    ? [
        p('To see how the site is used, we count visits with Google Analytics. It keeps cookies in your browser and tells Google which pages you open, what you tap, search for, save and put in your bag, how you came to us, your kind of device and roughly where you are. Its code does not run on the sign-in, account, bag, checkout and order pages. There, our own server tells Google only which step you reached and, once you have paid, the order number, the pieces and the amounts. We never give it your name, email, phone number, address or payment details.'),
        p('Google Analytics does not load if your device is on European time or your browser sends the Global Privacy Control signal.'),
      ]
    : []),
  ...(vercel
    ? [p('Vercel, which runs the website, also counts visits and how fast pages load. It uses no cookies and does not keep who you are.')]
    : []),
  h('Why we use it'),
  // D-241: past customers hear of a state's opening; Claude's words (D-019)
  p('To take your payment, deliver your order, email you about it, tell you when a new state opens in the shop (every such email has a link that stops them), handle cancels, replacements and refunds, answer you when you write to us, and keep the site safe. We do not sell your information.'),
  h('Who else sees it'),
  p(`Only the companies that help us run the shop, for that job: Stripe (payments), Supabase (our database), Vercel (the website), Resend (our emails)${google ? ', Google (counting visits)' : ''} and the couriers who deliver your order, who get your name, address and phone number.`),
  p('When you type your ZIP code at checkout, we fill in the city and state from our own copy of the ', { link: 'GeoNames', to: 'https://www.geonames.org/' }, ' postal code list (CC BY 4.0), so your ZIP code goes to no one else.'),
  h('Your choices'),
  p(
    'You can ask us what we hold about you, to correct it, or to delete it, except what the law requires us to keep about orders and payments.',
    ...(email ? [' Write to ', { link: email, to: `mailto:${email}` }, '.'] : []),
  ),
];

/**
 * Terms of sale. A DRAFT written by Claude that restates the decisions the shop already runs on (D-001, D-004, D-008,
 * D-030, D-036, D-052, D-070 – D-073, D-076); it adds no rule of its own.
 * TODO(founder): approve with a lawyer, who adds what only they can: governing law and disputes, liability limits.
 */
const terms = (savePct: number | null): Block[] => [
  p('These terms apply when you buy from The Indian Wholesale Club, a business in New Jersey, USA. We are the seller of everything on this site.'),
  h('What we sell'),
  p('Clothing, food and gifts from India. Each product page says where the piece was made (for one made in India, the state it comes from); every piece is imported. We deliver to the countries listed at checkout.'),
  h('Prices and payment'),
  p('Prices are in US dollars. Shipping and any sales tax are shown at checkout before you pay. Payment is taken when you place the order. If a piece sells out while you are paying, we refund you in full and tell you why.'),
  h('Delivery'),
  p('Before you pay, you see an estimated delivery window. If it moves later, we email you, and you can keep your order with the new date or cancel it for a full refund. If a piece you ordered turns out to be unavailable, we refund it.'),
  h('Cancelling and replacements'),
  p('You can cancel until your order leaves India, and ask for a replacement after delivery, as set out on ', { link: 'Shipping & replacements', to: '/shipping' }, '. Your order page shows what a cancel gives back before you ask, and we tell you the overseas handling fee of another size or colour before you agree to it.'),
  // D-208: the 5% saving replaced the paid gift (and its 3%). Claude's words (D-012); the IWC lawyer reviews them.
  // Only while Settings has a saving: it stood here a month after D-222 ended it (D-233).
  ...(savePct
    ? [
        h(`Your ${pct(savePct)} saving`),
        p(`Every order saves ${pct(savePct)} of what its pieces cost, and we pay it: the price you pay does not change. You choose where it goes. We can send it in rupees to someone in India, to the UPI ID or UPI number you give us, at that day’s exchange rate, with nothing taken off. Or you keep it as Coins, which come off your next order. If we cannot send it, it goes into your Coins. If the order is cancelled, so is its saving.`),
      ]
    : []),
  h('Ratings'),
  p('Only customers who received a piece can rate it, once each. We show every rating, without names.'),
  h('Your account'),
  p('Keep your password to yourself. You can also order without an account and follow the order with its number and email.'),
];

/** One info page's blocks. FAQ and Shipping & replacements need the store policy: without it they would state wrong numbers. */
export function infoBlocks(slug: InfoSlug, { policy, countries = null, email: siteEmail = null, business = {}, metrics = { google: false, vercel: false } }: InfoInputs): Block[] {
  const email = business.support_email ?? siteEmail;
  const needPolicy = (): InfoPolicy => {
    if (!policy) throw new Error(`The ${slug} page needs the store policy (store_policy()).`);
    return policy;
  };
  switch (slug) {
    case 'about':
      return about(business, countries);
    case 'how-it-works':
      return howItWorks();
    case 'faq':
      return faq(needPolicy(), countries);
    case 'shipping':
      return shipping(needPolicy(), countries);
    case 'contact':
      return contact(email);
    case 'privacy':
      return privacy(email, metrics);
    case 'terms':
      return terms(policy?.save_pct ?? null);
  }
}
