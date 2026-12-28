import Link from 'next/link';

import { langOf, OWN_NAMES } from './own-names';
import { scriptFontClass } from './script-fonts';

import type { RegionCard } from '@repo/db/store';

export type StateLink = Pick<RegionCard, 'slug' | 'name' | 'is_live'>;

/**
 * TODO(founder): true once a reader of each script has checked own-names.ts. Until then the names in local scripts are drafts
 * and show on local and preview builds only, never on the live site.
 */
const NAMES_CHECKED = false;
const SHOW_NAMES = NAMES_CHECKED || process.env.VERCEL_ENV !== 'production';

/** A state's name in its own letters; nothing for a slug own-names.ts does not know, or while the names wait to be checked. */
export function OwnName({ slug, className = '' }: { slug: string; className?: string }): React.JSX.Element | null {
  const own = OWN_NAMES[slug];
  if (!own || !SHOW_NAMES) return null;
  return (
    <span lang={langOf(slug, own[0])} className={`own-name ${scriptFontClass(own[0])} ${className}`}>
      {own[1]}
    </span>
  );
}

/** Open states, and the next to open, as cards. `data-slug` and `data-name` are what Pick your home's hover and search look for. */
export function StateCards({ regions, note }: { regions: StateLink[]; note?: string }): React.JSX.Element {
  return (
    <ul className="state-cards font-ui">
      {regions.map((r) => (
        <li key={r.slug} data-name={r.name}>
          <Link href={`/states/${r.slug}`} prefetch={false} className="state-card" data-open={r.is_live || undefined} data-slug={r.slug} data-name={r.name}>
            <OwnName slug={r.slug} />
            <b>{r.name}</b>
            <small>{note ?? (r.is_live ? 'Open now' : 'Coming soon')}</small>
          </Link>
        </li>
      ))}
    </ul>
  );
}
