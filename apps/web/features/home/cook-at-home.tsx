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
 * D-216: "See all" as Home's rows had it (SeeAllLink) in place of the underlined "All recipes"; the line under the
 * heading is the founder's "The recipe's on us" alone.
 */
export function CookAtHome({ recipes }: { recipes: Recipe[] }): React.JSX.Element | null {
  if (recipes.length === 0) return null;
  return (
    <section id="cook" aria-labelledby="cook-h" className="home-section">
      <HomeHeading id="cook-h" title="Cook at home" sub="The recipe’s on us." href="/recipes" link="All recipes" />
      <nav aria-label="Recipes by kind" className="mb-[clamp(14px,1.6vw,20px)]">
        <ul className="no-scrollbar -mx-[var(--gut)] flex gap-6 overflow-x-auto px-[var(--gut)] md:mx-0 md:flex-wrap md:px-0">
          {RECIPE_KINDS.map((k) => (
            <li key={k} className="flex-none">
              <Link
                href={`/recipes?kind=${k}`}
                prefetch={false}
                className="text-link inline-flex min-h-11 items-center whitespace-nowrap"
              >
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
