import Link from 'next/link';

import { cookTime, soakTime } from '@repo/shared/domain';

import { StorePhoto } from '@/features/catalog/store-photo';
import { mediaUrl } from '@/lib/site';

import { PhotoCreditLine } from './photo-credit';
import { KIND_LABEL } from './recipe-card';
import styles from './recipe.module.css';

import type { RecipePage } from '@repo/db/store';

const EFFORT: Record<string, string> = { easy: 'Easy', medium: 'Medium', weekend: 'Weekend' };

/**
 * The top of a recipe (D-254): the dish, its name, and the three things one asks before starting, in one glance. On a phone
 * the photograph has the whole width with the words under it; on a wide screen they stand side by side as a state's page
 * does. A dish without a photograph is its name.
 */
export function RecipeOpening({ recipe: r }: { recipe: RecipePage }): React.JSX.Element {
  const soak = soakTime(r.soak_hours);
  const facts = [
    [cookTime(r.minutes), soak ? `plus ${soak}` : 'cooking time'],
    [String(r.serves), r.serves === 1 ? 'serving' : 'servings'],
    [EFFORT[r.effort] ?? r.effort, 'effort'],
  ] as const;
  return (
    <header className={`${styles.opening} font-ui`} data-photo={r.photo_path ? '' : undefined}>
      {r.photo_path ? (
        <figure className={styles.photo}>
          <div>
            <StorePhoto src={mediaUrl(r.photo_path)} alt={r.name} sizes="(min-width: 768px) 54vw, 100vw" priority className="object-cover" />
          </div>
          {r.photo_credit ? <PhotoCreditLine credit={r.photo_credit} /> : null}
        </figure>
      ) : null}
      <div className={styles.words}>
        <p className={styles.trail}>
          <Link href="/recipes">Recipes</Link>
          <Link href={`/recipes?kind=${r.kind}`}>{KIND_LABEL[r.kind]}</Link>
          {r.region_slug ? <Link href={`/states/${r.region_slug}`}>{r.region_name}</Link> : null}
        </p>
        <h1>{r.name}</h1>
        {r.blurb ? <p className={styles.blurb}>{r.blurb}</p> : null}
        <ul className={styles.facts}>
          {facts.map(([figure, word]) => (
            <li key={word}>
              <b>{figure}</b> <span>{word}</span>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}
