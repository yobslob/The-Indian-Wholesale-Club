import Link from 'next/link';

import { StorePhoto } from '@/features/catalog/store-photo';
import { mediaUrl } from '@/lib/site';

import { OwnName } from './state-card';
import styles from './state-page.module.css';
import { StoryPicture } from './state-story';

import type { Opening } from './stories/types';

/**
 * The top of a state's page (D-247): the way back, the state's name and one photograph. The words keep clear of the subject. A
 * state with neither a story nor a photo is its name on the paper, set large, and what follows moves up.
 */
export function StateArrival({
  slug,
  name,
  line,
  opening,
  photoPath,
  status,
  children,
}: {
  slug: string;
  name: string;
  line?: string | null;
  opening?: Opening;
  /** The photo an admin gave the state, when its story has none. */
  photoPath?: string | null;
  /** "Coming soon", or the day it opens. */
  status?: string;
  /** The sign-up on a state still to open. */
  children?: React.ReactNode;
}): React.JSX.Element {
  const as = opening?.as ?? (photoPath ? 'photo' : 'none');
  return (
    <header className={`${styles.arrival} font-ui`} data-as={as}>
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
        {children}
      </div>
      {opening ? (
        <div className={styles.opening}>
          <StoryPicture photo={opening.wide} className={styles.wide} priority focus={opening.focus?.wide} />
          <StoryPicture photo={opening.tall} className={styles.tall} priority focus={opening.focus?.tall} />
        </div>
      ) : photoPath ? (
        <div className={styles.opening}>
          <StorePhoto src={mediaUrl(photoPath)} alt="" priority sizes="(min-width: 900px) 58vw, 100vw" className="object-cover" />
        </div>
      ) : null}
      {opening?.credit ? (
        <p className={styles.credit}>
          <a href={opening.credit.source_url} rel="nofollow noopener" target="_blank" title={opening.credit.title ?? undefined}>
            Photo: {opening.credit.author}
          </a>
          ,{' '}
          <a href={opening.credit.licence_url ?? opening.credit.source_url} rel="license nofollow noopener" target="_blank">
            {opening.credit.licence}
          </a>
          , {opening.as === 'plate' ? 'cut out and warmed' : 'cropped'}
        </p>
      ) : null}
    </header>
  );
}
