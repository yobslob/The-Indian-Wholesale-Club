import { displayTitle, formatUsd, priceRange, productPath } from '@repo/shared/domain';

import { SaveButton } from '@/features/account/save-button';
import { Money } from '@/features/shell/market';
import { mediaUrl } from '@/lib/site';

import { CardLink } from './card-link';
import { per100, tilePack } from './pack';
import { markdownFrom, type PreviousPrice } from './previous-price';
import { QuickAdd } from './quick-add';
import { SalePrice } from './sale-price';
import { StorePhoto } from './store-photo';

import type { ProductCard as ProductCardData, RegionProductCard } from '@repo/db/store';

// price_varies: set by the website's cache when a card's options differ in price (slim-cards.ts, launch QA B-1)
type CardData = ProductCardData & Partial<Pick<RegionProductCard, 'available' | 'quick_add'>> & { price_varies?: boolean; previous?: PreviousPrice };

/**
 * The photo's `sizes`: the width the card really has at each screen width, so the browser downloads exactly the
 * pixels it shows (sharp, never upscaled, nothing wasted; PR-6). Rows: the fixed widths of product-row.tsx. Grids:
 * ProductGrid's columns. `side`: a list beside its picture rail, two columns on a phone, three from 768, four from 1536.
 */
const SIZES = {
  row: {
    md: '(min-width: 1487px) 290px, (min-width: 903px) 19.5vw, (min-width: 640px) 176px, 158px',
    sm: '(min-width: 1387px) 208px, (min-width: 987px) 15vw, 148px',
  },
  grid: {
    md: '(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw',
    sm: '(min-width: 1280px) 20vw, (min-width: 768px) 34vw, 50vw',
  },
  side: {
    md: '(min-width: 1536px) 18vw, (min-width: 1024px) 23vw, (min-width: 768px) 29vw, 38vw',
    sm: '(min-width: 1536px) 18vw, (min-width: 1024px) 23vw, (min-width: 768px) 29vw, 38vw',
  },
} as const;

/**
 * The tile (docs/brand.md §The tile; D-050, D-080, D-122): the photograph in 3 : 4 with soft corners, the heart at its top
 * right, the pack at its lower left and the round plus at its lower right; under it, in no box, the name and then the price.
 * The price sits at the foot of the words, so a row's prices stand on one line. The price per 100 g beside it only when the
 * pack states its amount plainly and the name agrees (pack.ts; US prices only: abroad each piece carries its own freight,
 * D-208). Delivery days are said once over a list, not here. A struck price only where one was really charged (sale-price.tsx).
 * A food's `primary_image_path` is its tile picture: cut out, in the same place of every tile, on the tile's colour (D-259).
 * Server component; the plus and the heart (D-140) are its client islands.
 */
export function ProductCard({
  product,
  size = 'md',
  badge,
  reveal = true,
  layout = 'grid',
  corner,
  photo,
}: {
  product: CardData;
  size?: 'md' | 'sm';
  /** In a sideways row (fixed width), a grid (a column) or See all's grid beside the filters. */
  layout?: 'row' | 'grid' | 'side';
  badge?: React.ReactNode;
  /** Top right of the photo: the profile's filled heart that removes a saved piece (D-089). */
  corner?: React.ReactNode;
  /** A picture made for this place (Home's Under $5, D-250) instead of the listing's own photo. */
  photo?: string;
  /** The scroll reveal (D-049). Off for cards that start off to the side in a row: animating dozens made scrolling stutter. */
  reveal?: boolean;
}): React.JSX.Element {
  const href = productPath(product.region_slug, product.slug);
  const small = size === 'sm';
  // launch QA B-9: an all lower-case shop title reads in title case (display only)
  const name = displayTitle(product.name);
  // launch QA B-1: the price its options say, "From" the lowest in stock when they differ (as the product page says it);
  // D-197, D-208: in the visitor's country (abroad its own price, asked for by the card's id)
  const range = product.options?.length ? priceRange(product.options) : null;
  const price = (
    <Money
      cents={range?.fromCents ?? product.price_cents}
      of={{ product: product.id }}
      from={range ? range.varies : product.price_varies === true}
    />
  );
  const varies = range ? range.varies : product.price_varies === true;
  // food only: what a hundred grams of a spoon or a statue costs helps nobody choose
  const each = varies || product.product_type !== 'food' ? null : per100(range?.fromCents ?? product.price_cents, product.pack, product.name);
  // only a price this very option was sold at before (previous-price.ts): none is on record today
  const only = product.options?.length === 1 ? product.options[0]! : null;
  const was = only && !varies ? markdownFrom(product.previous, { variantId: only.id, cents: only.price_cents, basis: product.pack ?? null, market: 'us' }) : null;
  const pack = tilePack(product.pack, product.name);
  return (
    <article className="product-card relative flex h-full min-w-0 flex-col" data-small={small || undefined}>
      <div className="tile-photo">
        <CardLink href={href} className="bg-land group relative block aspect-[3/4] overflow-hidden" data-food={product.product_type === 'food' || undefined} data-reveal={reveal ? '' : undefined}>
          {photo || product.primary_image_path ? (
            <StorePhoto
              src={photo ?? mediaUrl(product.primary_image_path!)}
              alt={name}
              sizes={SIZES[layout][size]}
              className="object-cover transition-transform duration-slow group-hover:scale-[1.02]"
            />
          ) : (
            <span className="text-ink-muted absolute inset-0 grid place-items-center p-4 text-center text-[13px]">Photo coming soon</span>
          )}
        </CardLink>
        {badge ? <span className="tile-tag font-ui">{badge}</span> : null}
        {pack ? <span className="tile-pack font-ui">{pack}</span> : null}
        {/* D-140 (F6): save from any card, top right of the photo */}
        <div className="tile-spot tile-heart">{corner ?? <SaveButton productId={product.id} small />}</div>
        <QuickAdd
          // only what the plus uses: the page carries each card's props once more as data (D-145)
          product={{
            id: product.id,
            name,
            slug: product.slug,
            region_slug: product.region_slug,
            region_name: product.region_name,
            primary_image_path: product.primary_image_path,
            product_type: product.product_type,
            pack: product.pack,
          }}
          quickAdd={product.quick_add}
          options={product.options}
          choices={product.choices}
          soldOut={product.sold_out}
          available={product.available}
          href={href}
        />
      </div>
      <div className="product-card-text font-ui">
        <CardLink href={href} className="product-card-name line-clamp-3 sm:line-clamp-2">
          {name}
        </CardLink>
        {product.region_name ? <p className="product-card-state">{product.region_name}</p> : null}
        <p className="product-card-price" data-weighed={product.product_type === 'food' || undefined}>
          {only && was !== null ? <SalePrice cents={only.price_cents} wasCents={was}><b>{price}</b></SalePrice> : <b>{price}</b>}
          {each ? (
            <span className="unit-price">
              {formatUsd(each.cents)} / 100 {each.unit}
            </span>
          ) : null}
        </p>
      </div>
    </article>
  );
}

/** The grid of a page with no rail: four large columns (five for small cards), two on phones. */
export function ProductGrid({
  children,
  size = 'md',
}: {
  children: React.ReactNode;
  size?: 'md' | 'sm';
}): React.JSX.Element {
  return (
    <div
      className={
        size === 'sm'
          ? 'grid grid-cols-2 gap-x-[var(--gap)] gap-y-7 md:grid-cols-3 xl:grid-cols-5'
          : 'grid grid-cols-2 gap-x-[var(--gap)] gap-y-[clamp(28px,3vw,44px)] md:grid-cols-3 xl:grid-cols-4'
      }
    >
      {children}
    </div>
  );
}
