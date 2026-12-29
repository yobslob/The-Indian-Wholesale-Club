/**
 * D-254, "Tools you'll need": the cookware a recipe asks for, read from its own steps, so all of them have it and nobody keeps a
 * list. The names are store_recipe_tools()'s (supabase/migrations/20261229090000). Pure.
 */
export const RECIPE_TOOLS = ['pot', 'pressure-cooker', 'kadai', 'tawa', 'frying-pan', 'rolling-pin', 'mixing-bowl', 'ladle', 'board'] as const;
export type RecipeTool = (typeof RECIPE_TOOLS)[number];

/** How a step says it. The order above is the order they show in: what the dish is cooked in, then what one works with. */
const ASKS: Record<RecipeTool, RegExp> = {
  pot: /\bbiryani\b|\bpulao\b|layer the rice|add the drained rice/,
  'pressure-cooker': /pressure cook|boil(ed)?( and \w+)?( the)? potatoes|mashed potato/,
  kadai: /\bhot oil\b|fry in oil|stir-fry|batches|medium-hot ghee|roast[^.]*\bghee\b|\bfry\b[^.]*\b(crisp|golden|puff|blistered|brown|dark)\b|\b(cook|fry)\b[^.]*\b(onions?|tomato(es)?|masala|cumin)\b/,
  tawa: /\btawa\b|\brotis?\b|parathas?|hot (iron|oiled) pan|\btoast(ed)? (until|buns)|and toast\b/,
  'frying-pan': /shallow-fry|pan-(fry|roast)|\bsear\b|dry pan|in a pan\b|cr[eê]pes/,
  'rolling-pin': /\broll(ed)? (ovals|out|into ovals|small discs|thick rounds|thin between|very thin)|\brotis\b|parathas|shape (small )?(samosas|cones)|shape, fill/,
  'mixing-bowl': /batter|whisk|marinat|knead|\bmix\b|\bcoat\b|\btoss\b|\bmash\b/,
  ladle: /\bstir|simmer|cook down|temper|roast[^.]*\bghee\b|\bfry\b[^.]*\b(onions?|cumin|garlic|cardamom|mustard|spices)\b/,
  board: /\bchop|\bslice|\bcut\b|\bhalve\b|\bshred/,
};
/** More than this is a shopping list, not a hint. */
const MOST = 5;

export function toolsFor(name: string, steps: readonly { text: string }[]): RecipeTool[] {
  const text = [name, ...steps.map((s) => s.text)].join('. ').toLowerCase();
  // shallow and pan frying say "fry" too: not to the kadai
  const deep = text.replace(/(shallow|pan)-fr(y|ied)/g, '$1');
  return RECIPE_TOOLS.filter((t) => ASKS[t].test(t === 'kadai' ? deep : text)).slice(0, MOST);
}

/** The listings to show: one for each tool, in order, then a second for each while there is room. */
export function toolListings<T extends { tool: string }>(tools: readonly RecipeTool[], listings: readonly T[], most = 8): T[] {
  const of = tools.map((t) => listings.filter((l) => l.tool === t));
  const rounds = Math.max(0, ...of.map((l) => l.length));
  return Array.from({ length: Math.min(rounds, 2) }, (_, n) => of.flatMap((l) => l[n] ?? [])).flat().slice(0, most);
}
