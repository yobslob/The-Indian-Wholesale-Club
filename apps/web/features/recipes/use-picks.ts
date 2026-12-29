'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { chosenOf, picksTotal, startPicks, type PicksTotal } from '@repo/shared/domain';

import { flyToBag } from '@/features/cart/fly-to-bag';
import { MAX_QTY_PER_LINE } from '@/features/cart/limits';
import { cartSubtotalCents, useCart } from '@/features/cart/store';
import { useMoney } from '@/features/shell/market';
import { track } from '@/features/shell/track';
import { mediaUrl } from '@/lib/site';

import type { RecipeChoice } from '@repo/db/store';

export interface Shelf {
  key: string;
  /** The ingredient ("Basmati rice"), or the row's own name. */
  title: string;
  /** "2 cups". */
  amount?: string;
  suggest: boolean;
  /** Its products are different things, so each says what it is before whose. */
  named?: boolean;
  options: PickOption[];
}
/** A listing with what its tile says over it: its name without the ingredient's, or the thing it stands for. */
export interface PickOption extends RecipeChoice {
  short: string;
  /** What it is, for the list of what is chosen: "Basmati rice", "Kadai". */
  is: string;
}

const noop = (): (() => void) => () => undefined;

export interface PicksApi {
  chosen: (id: string) => number;
  held: (id: string) => boolean;
  set: (option: PickOption, quantity: number) => void;
  /** Every chosen product, in the page's order. */
  list: { option: PickOption; quantity: number }[];
  total: PicksTotal;
  /** What the bag comes to with these in it. */
  bagCents: number;
  add: (from: Element) => void;
  /** Leaves out everything chosen here and not yet in the bag; again puts it back. */
  clear: () => void;
  cleared: boolean;
}

/**
 * What is chosen on a recipe (D-254; the rule is recipe-picks.ts): a product in the bag is as many as the bag holds, so a change to
 * it here is a change to the bag; any other waits for Add. Prices are the visitor's country's and for display:
 * checkout prices every line on the server (D-038).
 */
export function usePicks(shelves: readonly Shelf[], recipe: string): PicksApi {
  const money = useMoney();
  const lines = useCart(useShallow((s) => s.lines));
  const add = useCart((s) => s.add);
  const setQuantity = useCart((s) => s.setQuantity);
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const bag = useMemo(() => Object.fromEntries(hydrated ? lines.map((l) => [l.variantId, l.quantity]) : []), [hydrated, lines]);
  const [picks, setPicks] = useState(() => startPicks(shelves, {}));
  const before = useRef<Record<string, number> | null>(null);
  const [cleared, setCleared] = useState(false);

  // the bag lives on the device: once it is read, an ingredient it already has needs no suggestion
  const read = useRef(false);
  useEffect(() => {
    if (!hydrated || read.current) return;
    read.current = true;
    if (Object.keys(bag).length > 0) setPicks(startPicks(shelves, bag));
  }, [hydrated, bag, shelves]);

  const options = useMemo(() => new Map(shelves.flatMap((s) => s.options.map((o) => [o.variant_id, o] as const))), [shelves]);
  const priceOf = (id: string): number | null => {
    const o = options.get(id);
    return o ? (money.cents(o.price_cents, { variant: id }) ?? o.price_cents) : null;
  };
  const total = picksTotal(options.keys(), picks, bag, priceOf);
  const toAdd = total.toAdd.map(({ id, quantity }) => ({ option: options.get(id)!, quantity }));

  return {
    chosen: (id) => chosenOf(id, picks, bag),
    held: (id) => Boolean(bag[id]),
    set: (option, quantity) => {
      const id = option.variant_id;
      const n = Math.max(0, Math.min(quantity, MAX_QTY_PER_LINE));
      setCleared(false);
      // out of the bag is out of the choice too, not back to waiting for Add
      setPicks((p) => ({ ...p, [id]: bag[id] ? 0 : n }));
      if (bag[id]) setQuantity(id, n);
    },
    list: [...options.values()].map((option) => ({ option, quantity: chosenOf(option.variant_id, picks, bag) })).filter((x) => x.quantity > 0),
    total,
    bagCents: cartSubtotalCents(hydrated ? lines : []) + toAdd.reduce((n, x) => n + (priceOf(x.option.variant_id) ?? 0) * x.quantity, 0),
    add: (from) => {
      if (toAdd.length === 0) return;
      for (const { option: o, quantity } of toAdd)
        add(
          {
            variantId: o.variant_id,
            productId: o.product_id,
            productName: o.product_name,
            productSlug: o.product_slug,
            regionSlug: o.region_slug,
            regionName: o.region_name,
            variantLabel: o.variant_label ?? '',
            unitPriceCents: priceOf(o.variant_id) ?? o.price_cents,
            imagePath: o.image_path,
            productType: o.product_type ?? 'food',
          },
          quantity,
        );
      setPicks({});
      setCleared(false);
      const photo = toAdd.find((x) => x.option.image_path)?.option.image_path;
      flyToBag(from, photo ? mediaUrl(photo) : null);
      track('kit_added', { recipe, pieces: toAdd.length, value: toAdd.reduce((n, x) => n + (priceOf(x.option.variant_id) ?? 0) * x.quantity, 0) / 100 });
    },
    clear: () => {
      if (cleared) {
        setPicks(before.current ?? startPicks(shelves, bag));
        setCleared(false);
        return;
      }
      before.current = { ...picks };
      setPicks({});
      setCleared(true);
    },
    cleared,
  };
}
