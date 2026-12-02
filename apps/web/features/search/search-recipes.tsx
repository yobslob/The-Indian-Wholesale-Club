import { searchRecipes } from '@repo/shared/domain';

import { getRecipesCached } from '@/features/catalog/data';
import { KIND_LABEL, RecipeCard } from '@/features/recipes/recipe-card';
import { SeeAllLink } from '@/features/recipes/see-all-link';
import { errorMessage, logger } from '@/lib/logger';

import type { RecipeCard as Recipe } from '@repo/db/store';

const SHOWN = 6;

/**
 * D-216 (founder 2026-12-02: "show recipes when someone searches an item related to it"): the recipes a search's words
 * find (a dish's name, state or ingredients: "paneer", "kasuri methi"), as a row of the shelf's cards, with the way to
 * all of them on the shelf. From the shelf's own cached read (no database round trip); a failure shows nothing.
 */
export async function SearchRecipes({
  q,
  heading,
}: {
  q: string;
  heading: string;
}): Promise<React.JSX.Element | null> {
  let found: { card: Recipe }[];
  try {
    const shelf = await getRecipesCached();
    found = searchRecipes(
      shelf.map((card) => ({ ...card, kind: KIND_LABEL[card.kind], card })),
      q,
    );
  } catch (error) {
    // the products below still show (2026-12-02: a stale cache entry took the whole page down)
    logger.warn('search.recipes_failed', { error: errorMessage(error) });
    return null;
  }
  if (found.length === 0) return null;
  const all = `/recipes?q=${encodeURIComponent(q)}`;
  return (
    <section aria-labelledby="recipes-h" className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 id="recipes-h" className={heading}>
            Recipes
          </h2>
          <p className="text-ink-muted mt-1 text-sm">
            The recipe&rsquo;s on us.
          </p>
        </div>
        <SeeAllLink
          href={all}
          text={found.length > SHOWN ? `All ${found.length}` : 'See all'}
          label={`recipes for ${q}`}
        />
      </div>
      <ul className="-mx-[var(--gut)] flex snap-x gap-[var(--gap)] overflow-x-auto px-[var(--gut)] pb-2 md:mx-0 md:grid md:grid-cols-6 md:overflow-visible md:px-0">
        {found.slice(0, SHOWN).map(({ card }) => (
          <li key={card.slug} className="w-[160px] flex-none snap-start md:w-auto">
            <RecipeCard recipe={card} size="sm" />
          </li>
        ))}
      </ul>
    </section>
  );
}
