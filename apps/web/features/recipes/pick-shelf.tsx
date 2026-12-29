'use client';

import Link from 'next/link';
import { useRef } from 'react';

import { productPath } from '@repo/shared/domain';

import { MAX_QTY_PER_LINE } from '@/features/cart/limits';
import { tilePack } from '@/features/catalog/pack';
import { RowScroller } from '@/features/catalog/row-scroller';
import { StorePhoto } from '@/features/catalog/store-photo';
import { Money } from '@/features/shell/market';
import { mediaUrl } from '@/lib/site';

import styles from './recipe.module.css';

import type { PickOption, PicksApi, Shelf } from './use-picks';

const Mark = ({ d }: { d: string }): React.JSX.Element => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d={d} />
  </svg>
);

/** What a pack holds, when it says something: "500 g", "24 cm". */
const packOf = (o: PickOption): string | null => {
  const pack = o.net_qty ?? o.variant_label;
  // a pan's "2 kg" is what it weighs, not a size to choose by
  if (!pack || /^one size$/i.test(pack) || (o.product_type !== 'food' && /\bk?g\b/i.test(pack))) return null;
  return tilePack(pack, o.product_name);
};

/**
 * One ingredient's products, all in sight (D-254, founder: "Users shouldn't have to open '10 to choose from'"): the packs stand on
 * a shelf that slides sideways. A press on a pack takes it or leaves it; a taken one has its − n + on it. Any number may be
 * taken. The words under a pack lead to its page.
 */
export function PickShelf({ shelf, picks, bare = false }: { shelf: Shelf; picks: PicksApi; /** Under a heading of its own that says it. */ bare?: boolean }): React.JSX.Element {
  return (
    <div className={styles.shelf}>
      {bare ? null : (
        <h3>
          {shelf.title}
          {shelf.amount ? <span> {shelf.amount}</span> : null}
        </h3>
      )}
      <RowScroller label={shelf.title}>
        {shelf.options.map((o) => (
          <Pack key={o.variant_id} option={o} named={shelf.named} picks={picks} />
        ))}
      </RowScroller>
    </div>
  );
}

function Pack({ option: o, named, picks }: { option: PickOption; named?: boolean; picks: PicksApi }): React.JSX.Element {
  const n = picks.chosen(o.variant_id);
  const pack = packOf(o);
  const take = useRef<HTMLButtonElement>(null);
  return (
    <li className={styles.pack} data-on={n > 0 ? '' : undefined}>
      <div>
        <button ref={take} type="button" aria-pressed={n > 0} aria-label={[o.product_name, pack].filter(Boolean).join(', ')} onClick={() => picks.set(o, n > 0 ? 0 : 1)}>
          {o.image_path ? <StorePhoto src={mediaUrl(o.image_path)} alt="" sizes="136px" className="object-cover" /> : null}
          <span className={styles.tick}>{n > 0 ? <Mark d="M3.5 8.4l3 3 6-6.6" /> : null}</span>
        </button>
        {n > 0 ? (
          <span role="group" aria-label={`How many: ${o.short}`} className={styles.count}>
            <button
              type="button"
              aria-label={`One less ${o.short}`}
              onClick={() => {
                picks.set(o, n - 1);
                if (n === 1) take.current?.focus({ preventScroll: true });
              }}
            >
              <Mark d="M3.5 8h9" />
            </button>
            <output aria-live="polite">{n}</output>
            <button type="button" aria-label={`One more ${o.short}`} disabled={n >= MAX_QTY_PER_LINE} onClick={() => picks.set(o, n + 1)}>
              <Mark d="M3.5 8h9M8 3.5v9" />
            </button>
          </span>
        ) : null}
      </div>
      <Link href={productPath(o.region_slug, o.product_slug)} prefetch={false}>
        {named ? <span>{o.is}</span> : null}
        {named ? <small>{o.short.toLowerCase() === o.is.toLowerCase() ? '\u00a0' : o.short}</small> : <span>{o.short}</span>}
        <b>
          <Money cents={o.price_cents} of={{ variant: o.variant_id }} />
        </b>{' '}
        <small>{picks.held(o.variant_id) ? 'in bag' : pack}</small>
      </Link>
    </li>
  );
}
