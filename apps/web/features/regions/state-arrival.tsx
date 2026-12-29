import Link from 'next/link';

import { productPath } from '@repo/shared/domain';

import { CardLink } from '@/features/catalog/card-link';
import { StorePhoto } from '@/features/catalog/store-photo';
import { mediaUrl } from '@/lib/site';

import { OwnName } from './state-card';
import styles from './state-page.module.css';
import { tintOf } from './state-tints';

import type { Opening } from './stories/types';

/** Two of the 36 names are lines, not names: set smaller, across the whole band. */
const LONG = 20;

/**
 * The top of a state's page (D-253): its name on its own ground, and one picture at the right, as Home opens. The picture is what the
 * state's story gives, else the photo an admin gave it, else up to three of its own pieces
 * (one on a phone); a state with none of these is its name.
 */
export function StateArrival({
  slug,
  name,
  line,
  opening,
  photoPath,
  pieces = [],
  status,
  children,
}: {
  slug: string;
  name: string;
  line?: string | null;
  opening?: Opening;
  /** The photo an admin gave the state, when its story has none. */
  photoPath?: string | null;
  /** What stands for a state with no picture of its own (state-shelves.ts, faces). */
  pieces?: { id: string; slug: string; name: string; primary_image_path: string | null }[];
  /** "Coming soon", or the day it opens. */
  status?: string;
  /** The sign-up on a state still to open. */
  children?: React.ReactNode;
}): React.JSX.Element {
  const at = opening ? `/images/states/${opening.name}` : '';
  const as = opening?.as ?? (photoPath ? 'photo' : pieces.length > 0 ? 'pieces' : 'none');
  const drawn = opening ? (
    <picture>
      <source srcSet={`${at}.avif`} type="image/avif" />
      {/* eslint-disable-next-line @next/next/no-img-element -- static photo, already at its size (D-140) */}
      <img src={`${at}.webp`} alt={opening.alt} width={opening.width} height={opening.height} fetchPriority="high" decoding="async" />
    </picture>
  ) : null;
  return (
    <header className={`${styles.arrival} font-ui`} data-as={as} data-tint={tintOf(slug)} data-long={name.length > LONG || undefined}>
      <div className={styles.words}>
        <p className={styles.back}>
          <Link href="/states">All states</Link>
        </p>
        <h1>
          <OwnName slug={slug} />
          <span>{name}</span>
        </h1>
        {status ? <h2 className={styles.status}>{status}</h2> : null}
        {line ? <p className={styles.line}>{line}</p> : null}
      </div>
      {opening ? (
        <div className={styles.picture}>{opening.of ? <CardLink href={productPath(slug, opening.of)}>{drawn}</CardLink> : drawn}</div>
      ) : photoPath ? (
        <div className={styles.picture}>
          <StorePhoto src={mediaUrl(photoPath)} alt="" priority sizes="(min-width: 768px) 44vw, 44vw" className="object-cover" />
        </div>
      ) : pieces.length > 0 ? (
        <div className={styles.picture}>
          {pieces.map((p, i) => (
            <CardLink key={p.id} href={productPath(slug, p.slug)}>
              <StorePhoto src={mediaUrl(p.primary_image_path!)} alt={p.name} priority={i === 0} sizes="(min-width: 768px) 260px, 40vw" className="object-cover" />
            </CardLink>
          ))}
        </div>
      ) : null}
      {children ? <div className={styles.ask}>{children}</div> : null}
    </header>
  );
}

/** Who took the picture, at the page's end as the map's credit is in the footer: the licence asks for it, a shopper does not. */
export function PictureCredit({ opening }: { opening?: Opening }): React.JSX.Element | null {
  const c = opening?.credit;
  if (!c) return null;
  return (
    <p className={`${styles.credit} font-ui`}>
      Picture at the top:{' '}
      <a href={c.source_url} rel="nofollow noopener" target="_blank" title={c.title ?? undefined}>
        {c.author}
      </a>
      ,{' '}
      <a href={c.licence_url ?? c.source_url} rel="license nofollow noopener" target="_blank">
        {c.licence}
      </a>
      , cropped
    </p>
  );
}
