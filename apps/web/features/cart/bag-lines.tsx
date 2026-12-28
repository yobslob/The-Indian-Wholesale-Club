'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { create } from 'zustand';

import { bagGroups, bagShipmentState, displayOption, displayTitle, productPath } from '@repo/shared/domain';

import { deliveryDaysLabel } from '@/features/catalog/delivery-days';
import { packLabel } from '@/features/catalog/pack';
import { markdownFrom } from '@/features/catalog/previous-price';
import { SalePrice } from '@/features/catalog/sale-price';
import { StorePhoto } from '@/features/catalog/store-photo';
import { useDays } from '@/features/shell/days';
import { useMoney } from '@/features/shell/market';
import { mediaUrl } from '@/lib/site';

import { useBagCharges } from './charges';
import { MAX_QTY_PER_LINE } from './limits';
import { useCart, type CartLine } from './store';

const stepButton = 'grid size-11 place-items-center text-lg font-medium disabled:cursor-default disabled:opacity-35';
/** D-192: each shipment is its own card, lifted off the page. */
const card = 'bg-paper border-line rounded-lg border px-4 sm:px-5';

/** The line last taken out, until it is put back or another goes: Remove asks nothing, so it can be undone. */
const useRemoved = create<{ line: CartLine | null }>(() => ({ line: null }));

export function UndoRemove(): React.JSX.Element {
  const line = useRemoved((s) => s.line);
  const lines = useCart((s) => s.lines);
  const add = useCart((s) => s.add);
  const gone = line !== null && !lines.some((l) => l.variantId === line.variantId);
  return (
    <div role="status">
      {gone ? (
        <p className="bg-surface m-0 mb-3 flex items-center justify-between gap-4 rounded-md px-4 py-2 text-[15px]">
          <span className="min-w-0 truncate">Removed {displayTitle(line.productName)}</span>
          <button
            type="button"
            data-undo=""
            className="min-h-11 flex-none font-bold underline underline-offset-[3px]"
            onClick={() => {
              const { quantity, ...rest } = line;
              add(rest, quantity);
              useRemoved.setState({ line: null });
            }}
          >
            Undo
          </button>
        </p>
      ) : null}
    </div>
  );
}

/** "One size" on a jar says nothing: only a real choice is repeated here. */
export const optionWords = (label: string): string | null => (/^one size$/i.test(label.trim()) ? null : displayOption(packLabel(label)));

/** − / number / + within 1 – 10 (D-086); Remove takes a line out. */
function Stepper({ line }: { line: CartLine }): React.JSX.Element {
  const setQuantity = useCart((s) => s.setQuantity);
  return (
    <div className="border-edge bg-paper font-ui inline-flex h-11 items-center rounded-full border" role="group" aria-label={`Quantity of ${displayTitle(line.productName)}`}>
      <button type="button" className={stepButton} aria-label="One fewer" disabled={line.quantity <= 1} onClick={() => setQuantity(line.variantId, line.quantity - 1)}>
        −
      </button>
      <output className="min-w-[22px] text-center text-[15px] font-semibold" aria-live="polite">
        {line.quantity}
      </output>
      <button type="button" className={stepButton} aria-label="One more" disabled={line.quantity >= MAX_QTY_PER_LINE} onClick={() => setQuantity(line.variantId, line.quantity + 1)}>
        +
      </button>
    </div>
  );
}

export function LinePhoto({ path, href, className }: { path: string | null; href?: string; className: string }): React.JSX.Element {
  const box = `bg-land relative block aspect-[3/4] flex-none overflow-hidden rounded-[10px] ${className}`;
  const img = path ? <StorePhoto src={mediaUrl(path)} alt="" sizes="88px" className="object-cover" /> : null;
  return href ? (
    <Link href={href} className={box} tabIndex={-1} aria-hidden="true">
      {img}
    </Link>
  ) : (
    <span className={box} aria-hidden="true">
      {img}
    </span>
  );
}

/**
 * The bag's lines (D-086): a small photo (it and the name open the product), the option and state, the stepper, the
 * line's price and Remove. `compact` is the panel's and phones' two-row layout. Prices are for display only:
 * checkout re-prices every line on the server (D-038). D-187: the lines sit under their shipment and delivery days,
 * never a date: "Shipment 1 · Food · 7 – 12 delivery days", "Shipment 2 · Clothing and home & gifts · 12 – 16 delivery days".
 */
export function BagLines({ compact = false }: { compact?: boolean }): React.JSX.Element {
  const lines = useCart((s) => s.lines);
  const charges = useBagCharges();
  const days = useDays();
  const { market } = useMoney();
  const facts = charges?.shipments ?? null;
  // a bag from India has retailer charges: pieces already in the US (D-072) have other days, and no line here
  const fromIndia = (charges?.small.retailerCents ?? 0) > 0;
  const state = bagShipmentState(facts);
  if (state === 'none' && !fromIndia) {
    return (
      <div className={card}>
        <LineList lines={lines} compact={compact} />
      </div>
    );
  }
  return (
    <div className="font-ui grid gap-3">
      {bagGroups(lines, facts).map((g) => {
        const food = g.kind === 'food';
        const d = food ? days.food : days.standard;
        return (
          <section key={g.seq ?? 0} aria-label={g.seq ? `Shipment ${g.seq}` : 'Your bag'} className={card}>
            <h3 className="m-0 pt-3.5 text-[15px] font-semibold">
              {[g.seq ? `Shipment ${g.seq}` : null, food ? 'Food' : 'Clothing and home & gifts', deliveryDaysLabel(d?.min, d?.max)]
                .filter(Boolean)
                .join(' · ')}
              {/* Alaska, Hawaii and the territories; abroad there is no exception (D-209) */}
              {food && market === 'us' ? <span className="text-ink-muted font-normal"> · for most US addresses</span> : null}
            </h3>
            <LineList lines={g.lines} compact={compact} />
          </section>
        );
      })}
    </div>
  );
}

export function LineList({ lines, compact }: { lines: CartLine[]; compact: boolean }): React.JSX.Element {
  const { format: fmt, market } = useMoney();
  const was = (l: CartLine): number | null => markdownFrom(l.previous, { variantId: l.variantId, cents: l.unitPriceCents, basis: l.previous?.basis ?? null, market });
  const remove = useCart((s) => s.remove);
  const list = useRef<HTMLUListElement>(null);
  const takeOut = (line: CartLine, i: number): void => {
    useRemoved.setState({ line });
    remove(line.variantId);
    // the next line's Remove, the one before it, or Undo: never the top of the page
    requestAnimationFrame(() => {
      const left = list.current?.querySelectorAll<HTMLButtonElement>('button[data-remove]');
      const to = left?.[Math.min(i, left.length - 1)] ?? document.querySelector<HTMLButtonElement>('[data-undo]');
      to?.focus({ preventScroll: true });
    });
  };
  const grid = compact
    ? 'grid-cols-[auto_minmax(0,1fr)_auto] [grid-template-areas:"pic_nm_pr""pic_step_rm"]'
    : 'grid-cols-[auto_minmax(0,1fr)_auto] [grid-template-areas:"pic_nm_pr""pic_step_rm"] sm:grid-cols-[auto_minmax(0,1fr)_auto_auto_auto] sm:[grid-template-areas:"pic_nm_step_pr_rm"]';
  return (
    <ul ref={list} className="m-0 list-none p-0">
      {lines.map((line, i) => {
        const href = productPath(line.regionSlug, line.productSlug);
        return (
          <li key={line.variantId} className={`border-line font-ui grid items-center gap-x-3 gap-y-3 border-b py-4 last:border-b-0 sm:gap-x-5 ${grid}`}>
            <LinePhoto path={line.imagePath} href={href} className={`[grid-area:pic] ${compact ? 'w-16' : 'w-16 sm:w-[76px]'}`} />
            <div className="min-w-0 [grid-area:nm]">
              <Link href={href} className="text-[15px] font-semibold leading-snug hover:underline">
                {displayTitle(line.productName)}
              </Link>
              <span className="text-ink-muted mt-0.5 block text-sm">
                {optionWords(line.variantLabel)}
                {line.regionName && optionWords(line.variantLabel) ? ' · ' : null}
                {line.regionName}
              </span>
            </div>
            <div className="justify-self-start [grid-area:step]">
              <Stepper line={line} />
            </div>
            <span className="min-w-[70px] text-right text-[16px] font-bold tabular-nums [grid-area:pr]">
              {was(line) !== null ? (
                <SalePrice cents={line.unitPriceCents * line.quantity} wasCents={was(line)! * line.quantity}>
                  {fmt(line.unitPriceCents * line.quantity)}
                </SalePrice>
              ) : (
                fmt(line.unitPriceCents * line.quantity)
              )}
            </span>
            <button
              type="button"
              data-remove=""
              onClick={() => takeOut(line, i)}
              className="min-h-11 justify-self-end text-sm font-medium underline underline-offset-[3px] [grid-area:rm]"
              aria-label={`Remove ${displayTitle(line.productName)}`}
            >
              Remove
            </button>
          </li>
        );
      })}
    </ul>
  );
}
