import { StorePhoto } from '@/features/catalog/store-photo';
import { KindsScroller } from '@/features/home/kinds-scroller';
import { TILE_PHOTOS } from '@/features/home/tile-photos';
import { mediaUrl } from '@/lib/site';

import { ShelfLink } from './shelf-link';
import styles from './state-page.module.css';

import type { StateShelf } from '@repo/db/store';

/** What the state has, as Home shows the store by category: a photograph and a name each, opening the shelf below at that kind (D-253). */
export function StateKinds({ region, name, kinds, photos }: { region: string; name: string; kinds: StateShelf['kinds']; photos: Map<string, string> }): React.JSX.Element {
  return (
    <nav aria-label={`Kinds of goods from ${name}`}>
      <KindsScroller className={styles.kinds}>
        {kinds.map((k) => {
          const own = photos.get(k.slug);
          const src = own ? mediaUrl(own) : TILE_PHOTOS[k.slug];
          return (
            <li key={`${k.product_type}/${k.slug}`}>
              <ShelfLink region={region} way={{ type: k.product_type, category: k.slug }}>
                <span className="kind-photo">
                  {src ? <StorePhoto src={src} alt="" sizes="(min-width: 1024px) 12vw, 112px" className={own ? 'object-cover' : 'object-contain'} /> : null}
                </span>
                <span className="kind-name">{k.name}</span>
              </ShelfLink>
            </li>
          );
        })}
      </KindsScroller>
    </nav>
  );
}
