import Link from 'next/link';

import { PRODUCT_TYPE_PATH } from '@repo/shared/domain';

import { ANY_STATE, TRADITIONAL_WEAR } from '@/features/catalog/browse-query';
import { sectionHeading } from '@/features/catalog/product-row';
import { StorePhoto } from '@/features/catalog/store-photo';
import { mediaUrl } from '@/lib/site';

import { TILE_PHOTOS } from './tile-photos';

import type { HomeData } from '@repo/db/store';

/** Every square: the photos' own grey behind them, a hairline of wine round it. */
const tile = 'border-brand relative block aspect-square overflow-hidden rounded-lg border bg-[#e0dada]';

/**
 * D-218: the two sections announced on 2026-12-02 (Spiritual, Cookware & Kitchen) come first after Traditional wear, each
 * with a "New" tag. Empty this list when the founder says the announcement is over.
 */
const NEW_TILES = ['pooja-and-spiritual', 'thaali-and-serveware'];

/**
 * D-187: Home's category tiles, biggest first, each with its photo and its count: the founder's own (tile-photos.ts),
 * else the photo of its newest piece. A tile opens that category's See all page (/food?category=sweets); Shirts and
 * Tops share a category and open it for men or women (D-190). From store_home(), so no read of its own. Server-drawn.
 * D-195: Traditional wear comes first when there is clothing: Clothing with only the pieces from a state.
 * Founder 2026-11-26: the new photos show whole (no zoom, no crop, no zoom on hover) on their own grey, and every square
 * has a very thin wine border.
 */
export function CategoryTiles({ categories }: { categories: HomeData['categories'] }): React.JSX.Element | null {
  if (categories.length < 2) return null;
  return (
    <section id="categories" aria-labelledby="categories-h" className="scroll-mt-20 py-[clamp(24px,3vw,48px)]">
      <h2 id="categories-h" className={`${sectionHeading} mb-[clamp(16px,1.8vw,24px)]`} data-reveal="">
        Shop by category
      </h2>
      <ul className="m-0 grid list-none grid-cols-3 gap-[var(--gap)] p-0 sm:grid-cols-4 lg:grid-cols-6">
        {categories.some((c) => c.product_type === 'clothing') ? (
          <li>
            <Link href={`/clothing?state=${ANY_STATE}`} prefetch={false} className="group block">
              <span className={tile}>
                {TILE_PHOTOS['traditional-wear'] ? (
                  <StorePhoto
                    src={TILE_PHOTOS['traditional-wear']}
                    alt=""
                    sizes="(min-width: 1024px) 16vw, (min-width: 640px) 25vw, 33vw"
                    className="object-cover"
                  />
                ) : null}
              </span>
              <span className="font-ui text-ink mt-2 block text-sm font-semibold leading-tight">{TRADITIONAL_WEAR}</span>
              <span className="text-ink-muted font-ui block text-xs">From every state</span>
            </Link>
          </li>
        ) : null}
        {[...categories].sort((a, b) => Number(NEW_TILES.includes(b.slug)) - Number(NEW_TILES.includes(a.slug))).map((c) => {
          const key = c.for ? `${c.slug}:${c.for}` : c.slug;
          const own = TILE_PHOTOS[key];
          const photo = own ?? (c.image_path ? mediaUrl(c.image_path) : null);
          const path = PRODUCT_TYPE_PATH[c.product_type];
          return (
            <li key={key}>
              <Link
                href={`${path}?category=${c.slug}${c.for ? `&for=${c.for}` : ''}`}
                prefetch={false}
                className="group block"
              >
                {/* founder 2026-10-31: no shelf under the tiles */}
                <span className={tile}>
                  {photo ? (
                    <StorePhoto
                      src={photo}
                      alt=""
                      sizes="(min-width: 1024px) 16vw, (min-width: 640px) 25vw, 33vw"
                      // the founder's photo whole; a newest piece's photo still fills the square
                      className={own ? 'object-contain' : 'object-cover'}
                    />
                  ) : null}
                  {NEW_TILES.includes(c.slug) ? (
                    <span className="bg-brand text-on-brand font-ui absolute left-1.5 top-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em]">
                      New
                    </span>
                  ) : null}
                </span>
                <span className="font-ui text-ink mt-2 block text-sm font-semibold leading-tight">{c.name}</span>
                <span className="text-ink-muted font-ui block text-xs">
                  {c.count} {c.count === 1 ? 'piece' : 'pieces'}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
