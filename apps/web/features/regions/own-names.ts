/**
 * Each state's name as its own signboards write it: [script, name]. The rule is a railway board's: the state's own language,
 * or Hindi where that language is written in Latin letters or in a script Anek does not draw (Jammu and Kashmir, Ladakh,
 * Manipur, Goa's Konkani in Devanagari).
 * TODO(founder): drafts (D-019): have a reader of each script check its line before this goes live.
 */
export const OWN_NAMES: Record<string, readonly [script: string, name: string]> = {
  'andaman-and-nicobar-islands': ['Deva', 'अंडमान और निकोबार'],
  'andhra-pradesh': ['Telu', 'ఆంధ్ర ప్రదేశ్'],
  assam: ['Beng', 'অসম'],
  bihar: ['Deva', 'बिहार'],
  chandigarh: ['Guru', 'ਚੰਡੀਗੜ੍ਹ'],
  chhattisgarh: ['Deva', 'छत्तीसगढ़'],
  'dadra-and-nagar-haveli-and-daman-and-diu': ['Gujr', 'દાદરા, નગર હવેલી, દમણ અને દીવ'],
  delhi: ['Deva', 'दिल्ली'],
  goa: ['Deva', 'गोंय'],
  gujarat: ['Gujr', 'ગુજરાત'],
  haryana: ['Deva', 'हरियाणा'],
  'himachal-pradesh': ['Deva', 'हिमाचल प्रदेश'],
  'jammu-and-kashmir': ['Deva', 'जम्मू और कश्मीर'],
  jharkhand: ['Deva', 'झारखंड'],
  karnataka: ['Knda', 'ಕರ್ನಾಟಕ'],
  kerala: ['Mlym', 'കേരളം'],
  ladakh: ['Deva', 'लद्दाख'],
  lakshadweep: ['Mlym', 'ലക്ഷദ്വീപ്'],
  'madhya-pradesh': ['Deva', 'मध्य प्रदेश'],
  maharashtra: ['Deva', 'महाराष्ट्र'],
  odisha: ['Orya', 'ଓଡ଼ିଶା'],
  puducherry: ['Taml', 'புதுச்சேரி'],
  punjab: ['Guru', 'ਪੰਜਾਬ'],
  rajasthan: ['Deva', 'राजस्थान'],
  sikkim: ['Deva', 'सिक्किम'],
  'tamil-nadu': ['Taml', 'தமிழ்நாடு'],
  telangana: ['Telu', 'తెలంగాణ'],
  tripura: ['Beng', 'ত্রিপুরা'],
  'uttar-pradesh': ['Deva', 'उत्तर प्रदेश'],
  uttarakhand: ['Deva', 'उत्तराखंड'],
  'west-bengal': ['Beng', 'পশ্চিমবঙ্গ'],
};

/** BCP 47 language for a script, so a screen reader picks the right voice. */
const LANG: Record<string, string> = { Beng: 'bn', Deva: 'hi', Gujr: 'gu', Guru: 'pa', Knda: 'kn', Mlym: 'ml', Orya: 'or', Taml: 'ta', Telu: 'te' };
const OWN_LANG: Record<string, string> = { assam: 'as', maharashtra: 'mr', goa: 'kok' };
export const langOf = (slug: string, script: string): string | undefined => OWN_LANG[slug] ?? LANG[script];
