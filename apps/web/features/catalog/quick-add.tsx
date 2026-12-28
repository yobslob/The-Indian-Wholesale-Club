'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { displayOption } from '@repo/shared/domain';

import { flyToBag } from '@/features/cart/fly-to-bag';
import { MAX_QTY_PER_LINE } from '@/features/cart/limits';
import { useCart } from '@/features/cart/store';
import { useCountryVariants } from '@/features/shell/country-variants';
import { mediaUrl } from '@/lib/site';


import { bagLine, chipLabel, coloursOf, loadCardOptions, optionPhoto, preloadCardOptions, ribbonWidth } from './card-options';

import type { CardOption, ProductCard, QuickAdd as QuickAddData } from '@repo/db/store';

// The ribbon and the sheet come with the first touch of a +, as its options do (warm below), not with every page:
// they kept the state pages' first-load JS over its 150 KB budget (D-011, check.mjs http).
const loadPicker = () => import('./option-picker');
const OptionRibbon = dynamic(() => loadPicker().then((m) => m.OptionRibbon), { ssr: false });
const OptionSheet = dynamic(() => loadPicker().then((m) => m.OptionSheet), { ssr: false });

/** The plus and the minus, drawn: a font's own signs sit off centre. */
function Sign({ minus = false }: { minus?: boolean }): React.JSX.Element {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
      <path d={minus ? 'M4 10h12' : 'M4 10h12M10 4v12'} />
    </svg>
  );
}

function heldName(type: string | undefined, options: CardOption[], line: { variantId: string; variantLabel: string }): string {
  const o = options.find((x) => x.id === line.variantId);
  if (!o) return displayOption(line.variantLabel);
  const name = chipLabel(o, type as ProductCard['product_type'], false);
  const said = type === 'clothing' && /^\d/.test(name) ? `Size ${name}` : name;
  const colour = coloursOf(options).length > 0 ? o.options?.colour : undefined;
  return colour && colour !== name ? `${displayOption(colour)} ${said}` : said;
}

const noop = (): (() => void) => () => undefined;

// One observer for every card: a several-option card coming near the screen reads its options (2026-10-30)
let near: IntersectionObserver | null = null;
const onNear = new WeakMap<Element, () => void>();
function whenNear(el: Element, run: () => void): () => void {
  near ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        near?.unobserve(e.target);
        onNear.get(e.target)?.();
        onNear.delete(e.target);
      }
    },
    { rootMargin: '300px 0px' },
  );
  onNear.set(el, run);
  near.observe(el);
  return () => {
    near?.unobserve(el);
    onNear.delete(el);
  };
}
/** True once the page is hydrated: the bag lives on the device, so the server draws every card empty. */
const useHydrated = (): boolean => useSyncExternalStore(noop, () => true, () => false);

/**
 * The tile's plus (docs/brand.md §The plus; D-080, D-140), lower right on the photo. A piece with one choice: one press adds one,
 * it flies to the bag, and the plus opens in place into − n +, the plus still under the finger; − at 1 takes it out. A piece
 * one must choose for has the same plus (D-247), and nothing is ever chosen for the shopper: a ribbon on the photo (a
 * sheet for many options or a narrow card) asks. Once in the bag it names what is held ("M × 1", or "3 in bag" for several) and
 * a press opens the sheet, where each option has its own − n +, so it is always clear which one changes. All instant: the bag is
 * on the device (rule 0.1). Prices are for display only: checkout re-prices and re-checks stock on the server.
 * D-145: a piece with several options comes with only their number (`choices`); they are read when the + is pressed
 * (the read starts as the finger or mouse goes down), and a failed read opens the product page instead.
 */
export function QuickAdd({
  product,
  quickAdd,
  options: given,
  choices,
  soldOut: allSoldOut,
  available,
  href,
}: {
  product: Pick<ProductCard, 'id' | 'name' | 'slug' | 'region_slug' | 'region_name' | 'primary_image_path' | 'product_type' | 'pack'>;
  quickAdd: QuickAddData | null | undefined;
  options?: CardOption[] | null;
  /** How many options there are when the page left them out (D-145). */
  choices?: number;
  soldOut?: boolean;
  available: number | undefined;
  href: string;
}): React.JSX.Element {
  const hydrated = useHydrated();
  // only this piece's lines: a card re-draws when its own count changes, not on every add anywhere (2026-10-30)
  const mine = useCart(useShallow((s) => s.lines.filter((l) => l.productId === product.id)));
  const add = useCart((s) => s.add);
  const setQuantity = useCart((s) => s.setQuantity);
  const [open, setOpen] = useState<false | 'ribbon' | 'sheet'>(false);
  const [refused, setRefused] = useState(false);
  const [loaded, setLoaded] = useState<CardOption[] | null>(null);
  const self = useRef<HTMLDivElement>(null);
  // where the keyboard goes once the bar has changed under it: the same place on the card, never the top of the page
  const [focus, setFocus] = useState<'more' | 'add' | null>(null);
  const close = useCallback((back?: boolean) => {
    setOpen(false);
    if (back) setFocus('add');
  }, []);
  // the + becomes − n + (another element) once the bag on this device has the piece
  const held = hydrated && mine.length > 0;
  // 2026-10-30: a several-option card's options (and the picker's code) are read as it comes on screen, so + opens at once
  useEffect(() => {
    const el = self.current;
    if (!choices || loaded || !el) return;
    return whenNear(el, () => {
      preloadCardOptions(product.id);
      void loadPicker();
    });
  }, [choices, loaded, product.id, held]);

  // older cached cards carry only quick_add (one choice)
  const pageOptions: CardOption[] =
    loaded ??
    given ??
    (quickAdd ? [{ id: quickAdd.variant_id, label: quickAdd.label, options: {}, price_cents: quickAdd.price_cents, available: available ?? 1 }] : []);
  // D-208: priced in the visitor's country (the bag line takes that price; the bag reprices any line still on another)
  const { variants: options } = useCountryVariants(pageOptions);
  const many = loaded ? loaded.length : (choices ?? options.length);
  // the options, read first when the page left them out
  const need = async (): Promise<CardOption[] | null> => {
    if (loaded || !choices) return options;
    try {
      const list = await loadCardOptions(product.id);
      setLoaded(list);
      return list;
    } catch {
      window.location.assign(href);
      return null;
    }
  };
  const warm = (): void => {
    if (choices && !loaded) loadCardOptions(product.id).catch(() => undefined);
    if (choices) void loadPicker();
  };
  useEffect(() => {
    if (!focus) return;
    const buttons = self.current?.querySelectorAll<HTMLButtonElement>('[data-card-plus] button, button[data-card-plus]');
    buttons?.[buttons.length - 1]?.focus({ preventScroll: true });
    setFocus(null);
  }, [focus, held]);
  const inBag = hydrated ? mine : [];
  const count = inBag.reduce((n, l) => n + l.quantity, 0);
  const counts = new Map(inBag.map((l) => [l.variantId, l.quantity]));
  const image = product.primary_image_path ? mediaUrl(product.primary_image_path) : null;

  const put = (o: CardOption, next: number, from: HTMLElement | null): void => {
    const now = counts.get(o.id) ?? 0;
    if (next > now) {
      if (next > Math.min(o.available, MAX_QTY_PER_LINE)) {
        // L9: say why + did nothing, once
        setRefused(true);
        setTimeout(() => setRefused(false), 1600);
        return;
      }
      add(bagLine(product, o), next - now);
      const photo = optionPhoto(o);
      flyToBag(from, photo ? mediaUrl(photo) : image);
    } else setQuantity(o.id, next);
  };
  const narrow = (): boolean => (self.current?.closest('article')?.clientWidth ?? 999) < 160;
  const choose = (list: CardOption[]): void => setOpen(ribbonWidth(list) > 8 || narrow() ? 'sheet' : 'ribbon');

  const picker =
    open === 'ribbon' ? (
      <OptionRibbon
        product={product}
        options={options}
        onClose={close}
        onPick={(o: CardOption, from: HTMLElement) => {
          put(o, (counts.get(o.id) ?? 0) + 1, from);
          setOpen(false);
          setFocus('more');
        }}
      />
    ) : open === 'sheet' ? (
      <OptionSheet product={product} options={options} counts={counts} onChange={(o: CardOption, n: number, from: HTMLElement) => put(o, n, from)} onClose={close} />
    ) : null;

  const soldOut =
    available === 0 || (loaded || !choices ? options.length > 0 && options.every((o) => o.available <= 0) : allSoldOut === true);
  if (soldOut && count === 0) {
    return (
      <span className="tile-spot tile-plus cue font-ui" data-out="">
        Sold out
      </span>
    );
  }
  // said to a screen reader: "size" unless the choice is a colour, a pack or a flavour
  const sized = product.product_type === 'clothing' && !(loaded && loaded.every((o) => !o.options?.size));
  if (many === 0) {
    // no options known (an old cached card): choose on the product page
    return (
      <Link href={href} className="tile-spot tile-plus round" aria-label={`Choose an option for ${product.name}`}>
        <Sign />
      </Link>
    );
  }

  if (many > 1) {
    const one = inBag.length === 1 ? inBag[0]! : undefined;
    // "M × 1", "Size 4 × 1", "Red M × 1": the colour only when there are several to tell apart
    const words = one ? `${heldName(product.product_type, options, one)} × ${one.quantity}` : `${count} in bag`;
    const ask = sized ? 'Choose size for' : 'Choose an option for';
    return (
      <div ref={self}>
        <div className="tile-spot tile-plus">
          <button
            type="button"
            data-card-plus=""
            data-held={count > 0 || undefined}
            className={count > 0 ? 'cue font-ui' : 'round'}
            aria-haspopup="dialog"
            aria-expanded={open ? true : false}
            aria-label={count > 0 ? `${words}: change ${product.name} in your bag` : `${ask} ${product.name}`}
            onPointerDown={warm}
            onFocus={warm}
            onClick={async () => {
              if (open) return setOpen(false);
              const list = await need();
              if (!list) return;
              if (count > 0) setOpen('sheet');
              else choose(list);
            }}
          >
            {count > 0 ? <span>{words}</span> : <Sign />}
          </button>
        </div>
        {picker}
      </div>
    );
  }

  if (count > 0) {
    const held = inBag[0]!;
    const only = options.find((o) => o.id === held.variantId) ?? options[0];
    return (
      <div ref={self}>
        <div
          data-card-plus=""
          data-fresh=""
          className={`tile-spot tile-plus stepper font-ui ${refused ? 'card-refused' : ''}`}
          role="group"
          aria-label={`${product.name}: ${count} in your bag`}
        >
          <button
            type="button"
            aria-label={`One less ${product.name}`}
            onClick={() => {
              setQuantity(held.variantId, held.quantity - 1);
              if (held.quantity === 1) setFocus('add');
            }}
          >
            <Sign minus />
          </button>
          <output aria-live="polite">{count}</output>
          <button type="button" aria-label={`One more ${product.name}`} onClick={(e) => only && put(only, held.quantity + 1, e.currentTarget)}>
            <Sign />
          </button>
        </div>
        {refused ? (
          <span role="status" className="tile-only font-ui">
            {(only?.available ?? 0) > MAX_QTY_PER_LINE ? `${MAX_QTY_PER_LINE} at most` : `Only ${only?.available ?? held.quantity} left`}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div ref={self}>
      <div className="tile-spot tile-plus">
        <button
          type="button"
          data-card-plus=""
          className="round"
          aria-label={`Add ${product.name} to your bag`}
          onClick={async (e) => {
            const from = e.currentTarget;
            const list = await need();
            if (!list) return;
            // the page's count was old: it has become a piece one chooses for
            if (list.length > 1) return choose(list);
            put(list[0]!, 1, from);
            setFocus('more');
          }}
        >
          <Sign />
        </button>
      </div>
      {picker}
    </div>
  );
}
