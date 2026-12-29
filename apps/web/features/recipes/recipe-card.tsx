import Link from 'next/link';

import { recipeTime } from '@repo/shared/domain';

import { StorePhoto } from '@/features/catalog/store-photo';
import { Money } from '@/features/shell/market';
import { mediaUrl } from '@/lib/site';

import { KadaiArt } from './kadai-art';

import type { RecipeCard as Recipe } from '@repo/db/store';

/** "Chai & drinks" and the rest: the shelf's chips and a recipe's kind chip (plan §4.2). */
export const KIND_LABEL: Record<Recipe['kind'], string> = {
  snacks: 'Snacks',
  breakfast: 'Breakfast',
  dinner: 'Dinner',
  sweets: 'Sweets',
  drinks: 'Chai & drinks',
};

/**
 * A recipe on the shelf (D-203, plan §4.2): the dish photo with its time, the name, its state when it has one, how many it
 * serves and what its ingredients come to (one of each, IWC's picks: what its page starts with; D-254). Server-drawn; the prices are the visitor's dollars.
 */
export function RecipeCard({ recipe, size = 'md' }: { recipe: Recipe; size?: 'md' | 'sm' }): React.JSX.Element {
  return (
    <Link href={`/recipes/${recipe.slug}`} data-kind={recipe.kind} className="group block">
      <span className="bg-land relative block aspect-[4/5] overflow-hidden rounded-lg">
        <KadaiArt className="text-ink-muted/40 absolute inset-0 m-auto h-1/2 w-1/2" />
        {recipe.photo_path ? (
          <StorePhoto
            src={mediaUrl(recipe.photo_path)}
            alt={recipe.name}
            sizes={size === 'sm' ? '160px' : '(min-width: 768px) 30vw, 50vw'}
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : null}
        <span className="bg-paper/90 font-ui absolute bottom-2 left-2 rounded-full px-2.5 py-1 text-[13px] font-semibold leading-tight">
          {recipeTime(recipe.minutes, recipe.soak_hours)}
        </span>
      </span>
      <span className={`font-ui mt-2.5 block font-semibold leading-tight ${size === 'sm' ? 'text-[16px]' : 'text-[18px]'}`}>{recipe.name}</span>
      <span className="text-ink-muted mt-1 block text-[15px]">
        {recipe.region_name ? `${recipe.region_name}, serves` : 'Serves'} {recipe.serves}
      </span>
      {recipe.kit_count > 0 ? (
        <span className="font-ui mt-1 block text-[15px]">
          Ingredients{' '}
          <b className="font-semibold">
            <Money cents={recipe.kit_cents} of={{ recipe: recipe.slug }} />
          </b>
        </span>
      ) : null}
    </Link>
  );
}
