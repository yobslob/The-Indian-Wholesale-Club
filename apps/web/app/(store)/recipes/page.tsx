import { notFound } from 'next/navigation';

import { RECIPE_KINDS } from '@repo/db/store';

import { getRecipesCached } from '@/features/catalog/data';
import { KIND_LABEL, RecipeCard } from '@/features/recipes/recipe-card';
import { ShelfFilter } from '@/features/recipes/shelf-filter';

import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cook at home',
  description: 'What you’d order out, made in your kitchen. The recipe is free; the masalas and dals come from India in one tap.',
  alternates: { canonical: '/recipes' },
};

/**
 * The recipe shelf (D-203, D-254): the name, the search (D-216) and the kinds on two short lines, then the dishes. The search and the kinds
 * filter the cards in the browser. One cached read (store_recipes), refreshed only when a recipe or a piece in a kit
 * changes. A dish with a photograph comes before one still waiting for its own. No live recipe yet: no shelf (ship dark).
 */
export default async function RecipesPage(): Promise<React.JSX.Element> {
  const recipes = await getRecipesCached();
  if (recipes.length === 0) notFound();
  const kinds = RECIPE_KINDS.filter((k) => recipes.some((r) => r.kind === k));
  const shown = [...recipes].sort((a, b) => Number(!a.photo_path) - Number(!b.photo_path));

  return (
    <>
      <ShelfFilter kinds={kinds} labels={KIND_LABEL} />
      <ul data-shelf className="grid grid-cols-2 gap-x-[var(--gap)] gap-y-7 md:grid-cols-3 lg:grid-cols-4">
        {shown.map((r) => (
          <li key={r.slug}>
            <RecipeCard recipe={r} />
          </li>
        ))}
      </ul>
    </>
  );
}
