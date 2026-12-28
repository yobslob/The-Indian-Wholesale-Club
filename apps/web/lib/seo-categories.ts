import { DELIVERY_AREA, type ProductType } from '@repo/shared/domain';

/**
 * D-223: what each type's and category's See all page is called in a search result. Claude's drafts (D-019). One list
 * for the pages' titles, robots.txt (which opens exactly these addresses, not every filter: D-189) and the sitemap.
 * Never a price, a day or a promise here: those move in Settings. No country either: IWC
 * delivers to almost all of them (D-224), which DELIVERED says for every page.
 */
interface Words {
  title: string;
  description: string;
}

/** Where, at the end of a search result's line: the countries most of our shoppers search from, then the rest. */
export const DELIVERED = `Delivered to ${DELIVERY_AREA}.`;

export const TYPE_WORDS: Record<ProductType, Words> = {
  clothing: {
    title: 'Indian clothing online',
    description: 'Sarees, kurtas, suits, lehengas, dupattas, juttis and jewellery from India, state by state.',
  },
  food: {
    title: 'Indian food online',
    description: 'Namkeen, sweets, masalas, pickles, papad, atta, tea and biscuits from back home.',
  },
  home: {
    title: 'Indian home decor, pooja items and gifts',
    description: 'Diyas, pooja thalis, brass, kitchen things and handicrafts from India.',
  },
};

export const CATEGORY_WORDS: Record<ProductType, Record<string, Words>> = {
  clothing: {
    'traditional-wear': { title: 'Indian traditional wear online', description: 'Sarees, lehengas, suits, kurtas, dupattas, shawls, dhotis and turbans from India.' },
    sarees: { title: 'Sarees online', description: 'Silk, cotton and everyday sarees from India, with the state each one comes from when it has one.' },
    kurtas: { title: 'Kurtas and kurtis online', description: 'Kurtas for men and kurtis for women, from plain cotton for the week to the one you keep for Diwali.' },
    'suits-and-sets': { title: 'Salwar suits and kurta sets online', description: 'Salwar suits, Anarkalis and kurta sets that come complete: top, bottom and usually the dupatta.' },
    lehengas: { title: 'Lehengas online', description: 'Lehenga cholis for weddings, sangeet and garba nights.' },
    'dupattas-and-stoles': { title: 'Dupattas and stoles online', description: 'Phulkari, Bandhani, Banarasi and plain dupattas to finish a suit you already own.' },
    shawls: { title: 'Indian shawls online', description: 'Wool and woven shawls from India for a cold winter.' },
    'dhotis-and-mundus': { title: 'Dhotis and mundus online', description: 'Dhotis, veshtis and mundus for poojas, Onam, Pongal and weddings.' },
    'jeans-and-trousers': { title: 'Churidars, palazzos and trousers from India', description: 'Bottoms from India: churidars, leggings, palazzos, jeans and trousers.' },
    'shirts-and-tops': { title: 'Indian shirts, tees and tops', description: 'Printed shirts, tees and tops from India for women and men.' },
    'co-ords-and-dresses': { title: 'Indian co-ords and dresses', description: 'Block prints, Indian cottons and easy dresses and co-ord sets.' },
    'jackets-and-knitwear': { title: 'Nehru jackets, Indian jackets and knitwear', description: 'Nehru jackets, waistcoats and knitwear to go over a kurta or a shirt.' },
    headwear: { title: 'Turbans, safas and pagris online', description: 'Turbans, safas, pagris and topis for weddings, poojas and everyday wear.' },
    footwear: { title: 'Juttis, mojaris and Kolhapuris online', description: 'Juttis, mojaris, Kolhapuri chappals and other footwear from India.' },
    accessories: { title: 'Indian jewellery and accessories online', description: 'Jhumkas, bangles, bindis, potlis and the small things that finish an outfit.' },
    fabrics: { title: 'Indian fabric and dress material online', description: 'Unstitched suits and fabric by the piece, for your own tailor.' },
  },
  food: {
    'whole-spices': { title: 'Whole Indian spices online', description: 'Jeera, elaichi, laung, dalchini, rai and the rest of the masala dabba, whole.' },
    'ground-spices': { title: 'Ground Indian spices online', description: 'Haldi, red chilli, dhania and other ground spices from India.' },
    'masala-blends': { title: 'Indian masala blends online', description: 'Garam, sambar, chaat, pav bhaji, biryani and other masalas, the ones you grew up with.' },
    'pickles-and-chutneys': { title: 'Indian pickles and chutneys online', description: 'Mango, lime, chilli, garlic and mixed achar, and dry chutneys, from all over India.' },
    'papad-and-wadi': { title: 'Papad, wadi and fryums online', description: 'Urad, moong, rice and sabudana papad, wadis and fryums to roast or fry.' },
    'snacks-and-namkeen': { title: 'Indian snacks and namkeen online', description: 'Bhujia, sev, chivda, murukku, chips, khakhra and mixtures for four o’clock.' },
    sweets: { title: 'Indian sweets online', description: 'Soan papdi, ladoo, barfi, chikki and other mithai that travel well.' },
    'rice-flours-and-staples': { title: 'Atta, dal, rice, noodles and Indian staples online', description: 'Atta, besan, sooji, dals, rice, noodles and ready mixes for an Indian kitchen anywhere.' },
    'tea-and-drinks': { title: 'Indian tea, coffee and drink mixes online', description: 'Assam and masala chai, filter coffee, thandai, sherbet and drink mixes.' },
    'bakery-and-biscuits': { title: 'Indian biscuits, rusk and bakery online', description: 'Glucose biscuits, cream biscuits, rusk, khari, nankhatai and cakes for dipping in chai.' },
  },
  home: {
    'pooja-and-spiritual': { title: 'Pooja items and spiritual gifts online', description: 'Diyas, thalis, idols, incense and prayer things for every faith in India: Hindu, Muslim, Sikh, Christian, Buddhist, Jain and more.' },
    'thaali-and-serveware': { title: 'Indian cookware, thalis and kitchen tools', description: 'Kadhais, tawas, belan and chakla, masala dabbas, steel thalis, tiffins and serveware.' },
    'handicrafts-and-decor': { title: 'Indian handicrafts and home decor', description: 'Torans, wall art, brass, wooden and painted pieces made by hand in India.' },
  },
};

/** What a list is called with its filters on: its own words for one category or type, else "Sarees from Kerala", "Kurtas for women". */
export function listWords(type: ProductType, { category, who, from }: { category?: string; who?: string; from?: string }): Words {
  const words = (category ? CATEGORY_WORDS[type][category] : undefined) ?? TYPE_WORDS[type];
  const rest = `${who ? ` for ${who}` : ''}${from ? ` from ${from}` : ''}`;
  return { title: rest ? `${words.title.replace(/ online$/, '')}${rest}` : words.title, description: `${words.description} ${DELIVERED}` };
}
