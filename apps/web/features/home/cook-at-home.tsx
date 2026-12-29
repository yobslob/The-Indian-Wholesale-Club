import Link from 'next/link';

import { RECIPE_KINDS } from '@repo/db/store';

import { KIND_LABEL, RecipeCard } from '@/features/recipes/recipe-card';

import { HomeHeading } from './home-heading';

import type { RecipeCard as Recipe } from '@repo/db/store';

/**
 * Cook at home on Home (D-204, founder 2026-11-23: "let's remove the windows and put something else, just for recipes on
 * home page"): right under the hero, a row of recipe cards (the pinned one first, then the shelf's order; 12 from
 * store_home), each with its kit price, and the way to every recipe. Server-drawn like the shelf; a phone slides the
 * row, a wide screen shows six. Hidden while no recipe is live.
 * D-214 (founder 2026-11-27: "on the home page make the categories for recipe"): the kinds as links above the cards,
 * each opening the shelf on that kind (`/recipes?kind=snacks`, which the shelf's chips read).
 * D-216: the line under the heading is the founder's "The recipe's on us" alone.
 */
export function CookAtHome({ recipes }: { recipes: Recipe[] }): React.JSX.Element | null {
  if (recipes.length === 0) return null;
  return (
    <section id="cook" aria-labelledby="cook-h" className="home-section">
      <HomeHeading id="cook-h" title="Cook at home" sub="The recipe’s on us." href="/recipes" link="See all" />
      <nav aria-label="Recipes by kind" className="recipe-kinds">
        <ul className="no-scrollbar font-ui">
          {/* the row below is every kind; the shelf behind each link shows the same tabs with that kind marked (shelf-filter.tsx) */}
          <li>
            <span aria-current="true">All</span>
          </li>
          {RECIPE_KINDS.map((k) => (
            <li key={k}>
              <Link href={`/recipes?kind=${k}`} prefetch={false}>
                {KIND_LABEL[k]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <ul className="-mx-[var(--gut)] flex snap-x scroll-px-[var(--gut)] gap-[var(--gap)] overflow-x-auto px-[var(--gut)] pb-2 md:mx-0 md:grid md:grid-cols-6 md:overflow-visible md:px-0">
        {recipes.map((r, i) => (
          <li
            key={r.slug}
            className={`w-[160px] flex-none snap-start md:w-auto ${i >= 6 ? 'md:hidden' : ''}`}
          >
            <RecipeCard recipe={r} size="sm" />
          </li>
        ))}
      </ul>
    </section>
  );
}
