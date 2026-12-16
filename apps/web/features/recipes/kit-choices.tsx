'use client';

import { StorePhoto } from '@/features/catalog/store-photo';
import { Money } from '@/features/shell/market';
import { mediaUrl } from '@/lib/site';

import type { RecipeChoice } from '@repo/db/store';

/**
 * D-229 (founder: "show all the listings of an item instead of picking one ourselves, so the user can choose"): one
 * ingredient's listings as a sideways row of small cards, IWC's pick first and the rest cheapest first; the one in the
 * kit is ringed. Tapping a card puts it in the kit in place of the other (the kit's total follows). Phones scroll the
 * row with a thumb; nothing else on the page moves.
 */
export function KitChoices({
  label,
  options,
  chosen,
  inBag,
  onChoose,
}: {
  label: string;
  options: RecipeChoice[];
  chosen: string | null;
  /** Listings already in the bag say so: choosing another doesn't take them out. */
  inBag: ReadonlySet<string>;
  onChoose: (variantId: string) => void;
}): React.JSX.Element {
  return (
    <ul
      aria-label={`Choose your ${label.toLowerCase()}`}
      className="-mx-1 mt-1 flex snap-x scroll-px-1 gap-2 overflow-x-auto px-1 pb-2.5 pt-1 [scrollbar-width:thin]"
    >
      {options.map((o) => {
        const on = o.variant_id === chosen;
        return (
          <li key={o.variant_id} className="w-[124px] flex-none snap-start">
            <button
              type="button"
              aria-pressed={on}
              onClick={() => onChoose(o.variant_id)}
              className={`bg-canvas flex h-full w-full flex-col rounded-md border p-2 text-left transition-colors ${
                on ? 'border-brand ring-brand ring-1' : 'border-line hover:border-ink-muted'
              }`}
            >
              <span className="bg-land relative block aspect-square w-full overflow-hidden rounded">
                {o.image_path ? (
                  <StorePhoto src={mediaUrl(o.image_path)} alt="" sizes="108px" className="object-cover" />
                ) : null}
                {on ? (
                  <span
                    aria-hidden="true"
                    className="bg-brand text-on-brand absolute right-1 top-1 grid size-5 place-items-center rounded-full text-[11px] font-bold"
                  >
                    ✓
                  </span>
                ) : null}
              </span>
              <span className="mt-1.5 line-clamp-2 text-[13px] font-medium leading-snug">{o.product_name}</span>
              <span className="text-ink-muted mt-auto block pt-0.5 text-[12px]">{[o.net_qty ?? o.variant_label, inBag.has(o.variant_id) ? 'in your bag' : null].filter(Boolean).join(' · ')}</span>
              <span className="font-ui text-[13px] font-semibold">
                <Money cents={o.price_cents} of={{ variant: o.variant_id }} />
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
