/**
 * The ground a state's name stands on (D-253). Coloured as the political map in an Indian school atlas is: five pale tints, and no two
 * neighbours alike (tests/state-pages.test.ts holds both). It says "another state", nothing about the state itself. The colours are
 * in state-page.module.css.
 */
export type Tint = 'sand' | 'clay' | 'leaf' | 'sky' | 'rose';

export const STATE_TINT: Record<string, Tint> = {
  'andaman-and-nicobar-islands': 'sand',
  'andhra-pradesh': 'sky',
  'arunachal-pradesh': 'clay',
  assam: 'sand',
  bihar: 'rose',
  chandigarh: 'rose',
  chhattisgarh: 'rose',
  'dadra-and-nagar-haveli-and-daman-and-diu': 'rose',
  delhi: 'leaf',
  goa: 'clay',
  gujarat: 'clay',
  haryana: 'clay',
  'himachal-pradesh': 'leaf',
  'jammu-and-kashmir': 'clay',
  jharkhand: 'leaf',
  karnataka: 'sand',
  kerala: 'leaf',
  ladakh: 'sky',
  lakshadweep: 'rose',
  'madhya-pradesh': 'leaf',
  maharashtra: 'sky',
  manipur: 'sky',
  meghalaya: 'sky',
  mizoram: 'rose',
  nagaland: 'leaf',
  odisha: 'sand',
  puducherry: 'sand',
  punjab: 'sand',
  rajasthan: 'rose',
  sikkim: 'sand',
  'tamil-nadu': 'clay',
  telangana: 'clay',
  tripura: 'leaf',
  'uttar-pradesh': 'sand',
  uttarakhand: 'sky',
  'west-bengal': 'sky',
};

export const tintOf = (slug: string): Tint => STATE_TINT[slug] ?? 'sand';
