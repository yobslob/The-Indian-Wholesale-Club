import Link from 'next/link';

import { TRADITIONAL_WEAR } from '@/features/catalog/browse-query';
import { StorePhoto } from '@/features/catalog/store-photo';
import { mediaUrl } from '@/lib/site';

import { HomeHeading } from './home-heading';
import styles from './wear-album.module.css';
import { WEAR_PHOTOS } from './wear-photos';

import type { HomeData } from '@repo/db/store';

/**
 * Traditional Wear on Home (D-247): the store's first photo album, its mosaic, sizes and crops as they were (album-tiles.ts), but
 * standing still and each photograph a way in. Wide screens show the first four blocks of the pattern in one band; a phone stacks
 * the same blocks two by two, at the same cell. Server-drawn, no script.
 */
export function WearAlbum({ album, categories }: { album: HomeData['album']; categories: HomeData['categories'] }): React.JSX.Element | null {
  if (!categories.some((c) => c.product_type === 'clothing')) return null;
  const has = new Set(album.map((p) => p.storage_path));
  return (
    <section id="traditional-wear" aria-labelledby="traditional-wear-h" className="home-section">
      <HomeHeading id="traditional-wear-h" title={TRADITIONAL_WEAR.name} href={TRADITIONAL_WEAR.href} link="See all" />
      <div className={styles.frame}>
        <ul className={`${styles.album} font-ui`}>
          {WEAR_PHOTOS.map((p) => {
            const src = has.has(p.path) ? p.path : (categories.find((c) => c.slug === p.category)?.image_path ?? null);
            return (
              <li key={p.path}>
                <Link href={p.href} prefetch={false} style={p.focus ? ({ '--focus': p.focus } as React.CSSProperties) : undefined}>
                  {src ? <StorePhoto src={mediaUrl(src)} alt="" sizes="(min-width: 700px) 32vw, 64vw" className={styles.photo} /> : null}
                  <span>{p.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
