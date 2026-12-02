/**
 * D-216, finding recipes by what is typed: the shelf's search box and the store's search ("show recipes when someone
 * searches an item related to it"). A recipe matches when every typed word starts one of its words: its name, its
 * state, its kind, or its ingredients ("paneer" finds palak paneer and paneer tikka; "methi" finds the dishes with
 * kasuri methi). Names count most, then ingredients. Plurals are folded both sides ("chillies" finds "chilli"). Pure.
 */

export interface RecipeSearchable {
  slug: string;
  name: string;
  region_name: string | null;
  /** The kind's words, such as "Chai & drinks". */
  kind: string;
  /** The ingredients' words, as store_recipes gives them (missing from an entry cached before D-216: none). */
  words: string | null | undefined;
}

/** Words that say nothing about a dish. */
const SKIP = new Set([
  'recipe',
  'recipes',
  'how',
  'to',
  'make',
  'the',
  'and',
  'with',
  'of',
  'for',
  'in',
  'at',
  'home',
]);

const fold = (w: string): string => (w.length > 3 ? w.replace(/(?:es|s)$/, '') : w);

const rawWords = (text: string): string[] =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1);

/** A text's words, lower case and folded, without the empty ones. */
export function recipeSearchWords(text: string): string[] {
  return rawWords(text).map(fold);
}

/** What was typed, as words to look for (nothing to look for: an empty list). */
export function recipeQueryWords(q: string): string[] {
  return [
    ...new Set(
      rawWords(q)
        .filter((w) => !SKIP.has(w))
        .map(fold),
    ),
  ];
}

const hits = (words: string[], q: string): boolean => words.some((w) => w.startsWith(q));

/**
 * The recipes matching the typed words, best first (ties keep the shelf's order). Each recipe's words are read once per
 * call: a few hundred recipes take well under a millisecond.
 */
export function searchRecipes<T extends RecipeSearchable>(
  recipes: readonly T[],
  q: string,
  limit = Infinity,
): T[] {
  const wanted = recipeQueryWords(q);
  if (wanted.length === 0) return [];
  const scored: { r: T; score: number; at: number }[] = [];
  recipes.forEach((r, at) => {
    const name = recipeSearchWords(r.name);
    const pantry = recipeSearchWords(r.words ?? '');
    const place = recipeSearchWords(`${r.region_name ?? 'All of India'} ${r.kind}`);
    let score = 0;
    for (const q of wanted) {
      if (hits(name, q)) score += 3;
      else if (hits(pantry, q)) score += 2;
      else if (hits(place, q)) score += 1;
      else return;
    }
    scored.push({ r, score, at });
  });
  return scored
    .sort((a, b) => b.score - a.score || a.at - b.at)
    .slice(0, limit)
    .map((x) => x.r);
}
