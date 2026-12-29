import { notFound } from 'next/navigation';

import { getRecipeCached, getRecipesCached, getRecipeToolsCached, getStorePolicyCached } from '@/features/catalog/data';
import { deliveryDaysLabel } from '@/features/catalog/delivery-days';
import { RowScroller } from '@/features/catalog/row-scroller';
import { RecipeCard } from '@/features/recipes/recipe-card';
import { RecipeMethod } from '@/features/recipes/recipe-method';
import { RecipeOpening } from '@/features/recipes/recipe-opening';
import { recipeJsonLdText, recipeMetadata } from '@/features/recipes/recipe-seo';
import { freshThings, ingredientShelves, toolShelf } from '@/features/recipes/recipe-shelves';
import { RecipeShop } from '@/features/recipes/recipe-shop';
import styles from '@/features/recipes/recipe.module.css';
import { siteUrl } from '@/lib/env';

import type { Metadata } from 'next';

type Params = Promise<{ slug: string }>;

/** The live recipes are built with the site; a new one on its first visit (PR-1). Unknown slugs 404. */
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  try {
    return (await getRecipesCached()).map((r) => ({ slug: r.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const recipe = await getRecipeCached((await params).slug);
  return recipe ? recipeMetadata(recipe) : {};
}

/**
 * A recipe (D-203, D-254), in the order one needs it: the dish; its ingredients, every product in sight; the tools; the method with its
 * quantities; more to cook. The same page for all of them, whatever the recipe has. Two cached reads of its own
 * (store_recipe and the tools, which all recipes share) and the shelf's for More to cook.
 */
export default async function RecipePage({ params }: { params: Params }): Promise<React.JSX.Element> {
  const { slug } = await params;
  const [recipe, all, tools, policy] = await Promise.all([getRecipeCached(slug), getRecipesCached(), getRecipeToolsCached(), getStorePolicyCached()]);
  if (!recipe) notFound();
  const more = all
    .filter((r) => r.slug !== recipe.slug)
    .sort((a, b) => Number(b.kind === recipe.kind) - Number(a.kind === recipe.kind) || Number(b.region_slug === recipe.region_slug) - Number(a.region_slug === recipe.region_slug))
    .slice(0, 8);

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: recipeJsonLdText(recipe, siteUrl()) }} />
      <RecipeOpening recipe={recipe} />
      <RecipeShop
        name={recipe.name}
        ingredients={ingredientShelves(recipe.lines)}
        tools={toolShelf(recipe, tools)}
        fresh={freshThings(recipe.lines)}
        days={deliveryDaysLabel(policy.food_delivery_days_min, policy.food_delivery_days_max)}
        toolDays={deliveryDaysLabel(policy.delivery_days_min, policy.delivery_days_max)}
        freeMinCents={policy.free_shipping_min_cents}
      />
      <RecipeMethod name={recipe.name} steps={recipe.steps} lines={recipe.lines.filter((l) => l.source === 'local' || !l.instead_of).map(({ label, amount }) => ({ label, amount }))} />
      {more.length > 0 ? (
        <section aria-labelledby="more-title" className={styles.more}>
          <div className="section-head">
            <h2 id="more-title" className="section-title">
              More to cook
            </h2>
          </div>
          <RowScroller label="More to cook" headed>
            {more.map((r) => (
              <li key={r.slug} className="w-[160px] flex-none snap-start md:w-[clamp(176px,15vw,220px)]">
                <RecipeCard recipe={r} size="sm" />
              </li>
            ))}
          </RowScroller>
        </section>
      ) : null}
    </article>
  );
}
