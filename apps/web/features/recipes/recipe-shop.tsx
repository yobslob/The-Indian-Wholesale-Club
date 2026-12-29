'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { Money, useMoney } from '@/features/shell/market';

import { PickShelf } from './pick-shelf';
import styles from './recipe.module.css';
import { usePicks, type PicksApi, type Shelf } from './use-picks';

const things = (n: number): string => `${n} ${n === 1 ? 'product' : 'products'}`;

/**
 * The shop on a recipe (D-254): a shelf of products for each ingredient, what is left to the shop near you in one sentence, the
 * tools, and what it all comes to. One of each ingredient is chosen to begin with; the tools and the dried stand-ins for
 * fresh things are not. On a wide screen the sum stays beside the shelves; on a phone a bar carries it while the shelves pass.
 */
export function RecipeShop({
  name,
  ingredients,
  tools,
  fresh,
  days,
  toolDays,
  freeMinCents,
}: {
  name: string;
  ingredients: Shelf[];
  tools: Shelf | null;
  /** "Onions, yogurt and ghee". */
  fresh: string;
  /** Food's delivery days; the tools come with everything else, later (D-008, both from Settings). */
  days: string | null;
  toolDays: string | null;
  freeMinCents: number | null;
}): React.JSX.Element {
  const [shelves] = useState(() => [...ingredients, ...(tools ? [tools] : [])]);
  const picks = usePicks(shelves, name);
  const shop = useRef<HTMLDivElement>(null);
  const sum = useRef<HTMLElement>(null);
  const bar = useBar(shop, sum) && picks.total.toAdd.length > 0;

  useEffect(() => {
    if (!bar) return;
    document.documentElement.dataset.recipeBar = '';
    return () => {
      delete document.documentElement.dataset.recipeBar;
    };
  }, [bar]);

  return (
    <div ref={shop} className={`${styles.shop} font-ui`}>
      <div className={styles.shelves}>
        {ingredients.length > 0 ? (
          <section aria-labelledby="ingredients-h">
            <div className={styles.head}>
              <h2 id="ingredients-h" className="section-title">
                Ingredients
              </h2>
              <a href="#method" className="soft-button">
                Method
              </a>
            </div>
            <div className={styles.group}>
              {ingredients.map((s) => (
                <PickShelf key={s.key} shelf={s} picks={picks} />
              ))}
            </div>
          </section>
        ) : null}
        {fresh ? (
          <p className={styles.fresh}>
            <b>From a shop near you:</b> {fresh}.
          </p>
        ) : null}
        {tools ? (
          <section aria-labelledby="tools-h">
            <h2 id="tools-h" className="section-title">
              Tools you&rsquo;ll need
            </h2>
            <PickShelf shelf={tools} picks={picks} bare />
          </section>
        ) : null}
      </div>
      <Sum ref={sum} picks={picks} days={days} toolDays={toolDays} freeMinCents={freeMinCents} />
      <div className={styles.bar} data-shown={bar ? '' : undefined} inert={!bar}>
        <span>
          <b>
            <Total picks={picks} />
          </b>
          <small>{things(picks.total.products)}</small>
        </span>
        <AddButton picks={picks} />
      </div>
    </div>
  );
}

function Total({ picks }: { picks: PicksApi }): React.JSX.Element {
  const { market } = useMoney();
  // abroad the sum waits for every product's own price; `cents` is already that sum
  return <Money cents={picks.total.cents} of={market === 'us' || picks.list.length === 0 ? undefined : { variants: picks.list.map((x) => x.option.variant_id) }} />;
}

function AddButton({ picks }: { picks: PicksApi }): React.JSX.Element {
  const n = picks.total.toAdd.reduce((sum, x) => sum + x.quantity, 0);
  if (n === 0 && picks.total.inBag > 0)
    return (
      <Link href="/cart" className={styles.add} data-done="">
        View bag
      </Link>
    );
  return (
    <button type="button" disabled={n === 0} onClick={(e) => picks.add(e.currentTarget)} className={styles.add}>
      {n === 0 ? 'Add to bag' : `Add ${n} to bag`}
    </button>
  );
}

/** What is chosen, one line each, and what it comes to. A phone leaves the lines out: the shelves above have just said them. */
function Sum({ ref, picks, days, toolDays, freeMinCents }: { ref: React.Ref<HTMLElement>; picks: PicksApi; days: string | null; toolDays: string | null; freeMinCents: number | null }): React.JSX.Element {
  const money = useMoney();
  const { products, inBag, toAdd } = picks.total;
  const gap = freeMinCents === null || products === 0 ? null : freeMinCents - picks.bagCents;
  const food = picks.list.some((x) => x.option.product_type === 'food');
  const tools = picks.list.some((x) => x.option.product_type !== 'food');
  const when = food && tools && days && toolDays ? `Food in ${days}, tools in ${toolDays}` : tools ? toolDays : days;
  return (
    <aside ref={ref} aria-label="What you’ve chosen" className={styles.sum}>
      <ul>
        {picks.list.map(({ option: o, quantity }) => (
          <li key={o.variant_id}>
            <span>
              {o.is}
              {quantity > 1 ? ` × ${quantity}` : ''} <small>{o.short}</small>
            </span>
            <Money cents={(money.cents(o.price_cents, { variant: o.variant_id }) ?? o.price_cents) * quantity} of={money.market === 'us' ? undefined : { variants: [o.variant_id] }} />
          </li>
        ))}
      </ul>
      <p className={styles.total}>
        <span role="status">{products === 0 ? 'Nothing chosen' : inBag > 0 && toAdd.length === 0 ? `${things(products)}, in your bag` : inBag > 0 ? `${things(products)}, ${inBag} in your bag` : things(products)}</span>
        <b data-testid="recipe-total">
          <Total picks={picks} />
        </b>
      </p>
      <AddButton picks={picks} />
      <p className={styles.terms}>
        <span>{[when ? `${when[0]!.toUpperCase()}${when.slice(1)}` : null, gap === null ? null : gap > 0 ? `${money.format(gap)} more and delivery is free` : 'Delivery is free'].filter(Boolean).join('. ')}</span>
        {toAdd.length > 0 || picks.cleared ? (
          <button type="button" onClick={picks.clear}>
            {picks.cleared ? 'Put them back' : 'Clear all'}
          </button>
        ) : null}
      </p>
    </aside>
  );
}

/** Whether the shelves are passing and the sum is still below the screen: the phone's bar stands in for it then. */
function useBar(shop: React.RefObject<HTMLElement | null>, sum: React.RefObject<HTMLElement | null>): boolean {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const a = shop.current;
    const b = sum.current;
    if (!a || !b) return;
    const check = (): void => setShown(a.getBoundingClientRect().top < window.innerHeight * 0.72 && b.getBoundingClientRect().top > window.innerHeight - 40);
    const io = new IntersectionObserver(check, { threshold: [0, 0.01, 0.5], rootMargin: '0px 0px -28% 0px' });
    const io2 = new IntersectionObserver(check);
    io.observe(a);
    io2.observe(b);
    return () => {
      io.disconnect();
      io2.disconnect();
    };
  }, [shop, sum]);
  return shown;
}
