import { productPath } from '@repo/shared/domain';

import { CardLink } from '@/features/catalog/card-link';
import { ProductCard } from '@/features/catalog/product-card';

import { ShelfLink } from './shelf-link';
import styles from './state-page.module.css';

import type { StorySection, StoryPhoto } from './stories/types';
import type { StateShelf } from '@repo/db/store';

type Pick_ = StateShelf['picks'][number];

export function StoryPicture({ photo, className, priority = false, focus }: { photo: StoryPhoto; className?: string; priority?: boolean; focus?: string }): React.JSX.Element {
  const at = `/images/states/${photo.name}`;
  return (
    <picture className={className}>
      <source srcSet={`${at}.avif`} type="image/avif" />
      {/* eslint-disable-next-line @next/next/no-img-element -- static photo, already at its size (D-140) */}
      <img
        src={`${at}.webp`}
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        style={focus ? { objectPosition: focus } : undefined}
      />
    </picture>
  );
}

const Tiles = ({ items }: { items: Pick_[] }): React.JSX.Element => (
  <>
    {items.map((p) => (
      <li key={p.id}>
        <ProductCard product={p} reveal={false} />
      </li>
    ))}
  </>
);

/**
 * The parts of a state's page above its shelf (D-247), in the order its story gives. Each stands only on pieces that are on the
 * shelf now: a comparison needs both its sides, the closer look and a row at least two pieces.
 */
export function StateStorySections({ region, sections, picks }: { region: string; sections: StorySection[]; picks: Pick_[] }): React.JSX.Element {
  const bySlug = new Map(picks.map((p) => [p.slug, p]));
  const found = (slugs: string[]): Pick_[] => slugs.flatMap((s) => bySlug.get(s) ?? []);
  return (
    <>
      {sections.map((s) => {
        const h = `${s.id}-h`;
        const way = s.way ? (
          <ShelfLink region={region} way={s.way} className={`soft-button ${styles.way}`}>
            {s.way.label}
          </ShelfLink>
        ) : null;
        if (s.kind === 'compare') {
          const sides = s.sides.map((x) => ({ ...x, items: found(x.picks) }));
          if (sides.some((x) => x.items.length === 0)) return null;
          return (
            <section key={s.id} id={s.id} aria-labelledby={h} className={styles.part}>
              <h2 id={h} className="section-title">
                {s.title}
              </h2>
              <div className={styles.compare}>
                {sides.map((x) => (
                  <div key={x.name}>
                    <h3>{x.name}</h3>
                    <p>{x.note}</p>
                    <ul>
                      <Tiles items={x.items} />
                    </ul>
                  </div>
                ))}
              </div>
              {way}
            </section>
          );
        }
        const items = found(s.picks);
        if (items.length < 2) return null;
        if (s.kind === 'detail')
          return (
            <section key={s.id} id={s.id} aria-labelledby={h} className={styles.detail}>
              {bySlug.has(s.photo.of ?? '') ? (
                <CardLink href={productPath(region, s.photo.of!)} className={styles.closer}>
                  <StoryPicture photo={s.photo} />
                </CardLink>
              ) : (
                <StoryPicture photo={s.photo} className={styles.closer} />
              )}
              <div className={styles.beside}>
                <h2 id={h} className="section-title">
                  {s.title}
                </h2>
                {s.text ? <p>{s.text}</p> : null}
                <ul>
                  <Tiles items={items} />
                </ul>
                {way}
              </div>
            </section>
          );
        return (
          <section key={s.id} id={s.id} aria-labelledby={h} className={styles.part}>
            <div className={styles.head}>
              <h2 id={h} className="section-title">
                {s.title}
              </h2>
              {s.text ? <p>{s.text}</p> : null}
            </div>
            <ul className={styles.row}>
              <Tiles items={items} />
            </ul>
            {way}
          </section>
        );
      })}
    </>
  );
}
