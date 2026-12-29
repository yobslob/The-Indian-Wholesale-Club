import { cookTime, stepIngredients } from '@repo/shared/domain';

import { CookMode, type CookStep } from './cook-mode';
import styles from './recipe.module.css';

import type { RecipeStep } from '@repo/db/store';

/**
 * The cooking (D-254): every quantity in one list, then the steps, each with its number and its minutes in the margin where
 * the eye runs down them. Cook mode is the same steps, one at a time.
 */
export function RecipeMethod({ name, lines, steps }: { name: string; lines: { label: string; amount: string }[]; steps: RecipeStep[] }): React.JSX.Element {
  const uses = stepIngredients(steps, lines);
  const cook: CookStep[] = steps.map((s, i) => ({ text: s.text, minutes: s.minutes ?? null, uses: uses[i] ?? [] }));
  return (
    <section id="method" aria-labelledby="method-h" className={`${styles.method} font-ui`}>
      <div className={styles.head}>
        <h2 id="method-h" className="section-title">
          Method
        </h2>
        <CookMode name={name} steps={cook} all={lines} />
      </div>
      <ul aria-label="Quantities" className={styles.amounts}>
        {lines.map((l, i) => (
          <li key={`${l.label}-${i}`}>
            <b>{l.amount}</b> {l.label}
          </li>
        ))}
      </ul>
      <ol className={styles.steps}>
        {steps.map((s, i) => (
          <li key={i}>
            <span aria-hidden="true">{i + 1}</span>
            {s.minutes ? <time dateTime={`PT${s.minutes}M`}>{cookTime(s.minutes)}</time> : null}
            <p>{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
