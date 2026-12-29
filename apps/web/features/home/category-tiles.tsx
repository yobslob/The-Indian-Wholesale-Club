import Link from 'next/link';

import { PRODUCT_TYPE_PATH } from '@repo/shared/domain';

import { StorePhoto } from '@/features/catalog/store-photo';
import { mediaUrl } from '@/lib/site';

import { HomeHeading } from './home-heading';
import { KindsScroller } from './kinds-scroller';
import { TILE_PHOTOS } from './tile-photos';

import type { HomeData } from '@repo/db/store';

const SIZES = '(min-width: 1024px) 12vw, (min-width: 640px) 20vw, 32vw';

function Tile({ href, name, own, photo }: { href: string; name: string; own: string | null; photo: string | null }): React.JSX.Element {
  return (
    <li>
      <Link href={href} prefetch={false}>
        <span className="kind-photo">
          {/* the founder's photo whole (2026-11-26); a newest piece's photo fills the square */}
          {(own ?? photo) ? <StorePhoto src={(own ?? photo)!} alt="" sizes={SIZES} className={own ? 'object-contain' : 'object-cover'} /> : null}
        </span>
        <span className="kind-name">{name}</span>
      </Link>
    </li>
  );
}

/**
 * Shop by category (D-187): every category as a photograph with its name, the founder's own photos first (tile-photos.ts), else
 * its newest piece's. Two rows one slides on phones and tablets, with a circle for each screenful; two full rows, the sixteen biggest, on a wide screen (each list's filters
 * hold them all). From store_home(), so no read of its own. Traditional Wear has a section of its own (D-247). Server-drawn.
 */
export function CategoryTiles({ categories }: { categories: HomeData['categories'] }): React.JSX.Element | null {
  if (categories.length < 2) return null;
  return (
    <section id="categories" aria-labelledby="categories-h" className="home-section">
      <HomeHeading
        id="categories-h"
        title="Shop by category"
      />
      <KindsScroller>
        {categories.map((c) => {
          const key = c.for ? `${c.slug}:${c.for}` : c.slug;
          return (
            <Tile
              key={key}
              href={`${PRODUCT_TYPE_PATH[c.product_type]}?category=${c.slug}${c.for ? `&for=${c.for}` : ''}`}
              name={c.name}
              own={TILE_PHOTOS[key] ?? null}
              photo={c.image_path ? mediaUrl(c.image_path) : null}
            />
          );
        })}
      </KindsScroller>
    </section>
  );
}
