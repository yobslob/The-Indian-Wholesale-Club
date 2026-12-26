import Link from 'next/link';

import { dayDate, formatUsd, PRODUCT_TYPE_PATH } from '@repo/shared/domain';

import { LaunchPoster } from '@/features/launch/launch-hero';
import { Dollars } from '@/features/shell/market';


import { heroSans, heroSerif } from './hero-font';
import { HeroGlints } from './hero-glints';
import { HeroScroll } from './hero-scroll';
import { DOORS, HERO } from './hero-words';
import styles from './home-hero.module.css';
import { SEASON } from './homecoming-hooks';

import type { Launch } from '@repo/db/store';

/** "7", or "12 – 16" when the days are a window. */
const span = (min: number | null, max: number | null): string | null =>
  max === null ? null : min === null || min === max ? `${max}` : `${min} – ${max}`;

const ARROW = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="M2 8h11M9 4l4 4-4 4" />
  </svg>
);

/** The wide landscape screens that show the 16:9 poster (D-219): the same string in the CSS (home-hero.module.css). */
const WIDE_MEDIA = '(min-aspect-ratio: 3/2) and (min-width: 900px)';

/**
 * Home hero (D-183 – D-185, D-187; before it D-182, D-052 – D-055, D-079, D-161, D-180): one screen that opens the store.
 * The poster's words live on the picture's light wall (the picture carries none since D-183) in the poster's own type
 * (Cormorant Garamond and Montserrat, hero-font.ts): the season's date (Christmas, D-219), the headline with its bow-red
 * italic, the delivery days, and a small pine button that is the free line; the whole poster is one link to Food. Under it
 * on phones, beside it on narrow landscape screens, and on the wall under the words on wide ones: Indian Wholesale Club
 * and its four doors, a picture each (D-224; public/images/door-*, 51 KB for the four). Delivery days and the free line come from Settings (non-negotiable 4). Server component; the only
 * script is HeroScroll, for the header's colour. The wreath's bulbs and the candles breathe (hero-glints.tsx), paused off
 * screen (`data-album`). The pictures are static files with no resizer in between (D-140): the
 * founder's Christmas posters (D-219), 16:9 on wide screens (AVIF 80 KB, WebP 127 KB) and 4:5 elsewhere (73 / 131 KB);
 * each device downloads one. D-240: while an admin shows a state's opening, LaunchPoster stands in the picture's place and the
 * panel under it stays as it is.
 */
export function HomeHero({
  foodDays,
  storeDays,
  freeCents,
  launch = null,
}: {
  /** Food's delivery days (Settings). */
  foodDays: { min: number | null; max: number | null };
  /** Clothing and home & gifts' delivery days (Settings): said only if food's are not set. */
  storeDays: { min: number | null; max: number | null };
  /** The free line (Settings); null when there is none. */
  freeCents: number | null;
  /** The state's opening the site shows (D-240); null: the season's poster. */
  launch?: Launch | null;
}): React.JSX.Element {
  const food = span(foodDays.min, foodDays.max);
  const days = food ?? span(storeDays.min, storeDays.max);
  const free = freeCents ? formatUsd(freeCents) : null;
  return (
    <section
      className={`${styles.hero} ${launch ? styles.launch : ''} ${heroSerif.variable} ${heroSans.variable}`}
      data-home-hero
      data-album=""
    >
      {launch ? (
        <LaunchPoster launch={launch} />
      ) : (
        <Link href="/food" prefetch={false} className={styles.poster}>
          {/* the stage covers the poster as the photo does, so the words sit in the photo's own coordinates */}
          <span className={styles.stage}>
            <picture>
              <source
                media={WIDE_MEDIA}
                srcSet="/images/home-hero-christmas-desktop.avif"
                type="image/avif"
              />
              <source
                media={WIDE_MEDIA}
                srcSet="/images/home-hero-christmas-desktop.webp"
                type="image/webp"
              />
              <source srcSet="/images/home-hero-christmas-mobile.avif" type="image/avif" />
              {/* eslint-disable-next-line @next/next/no-img-element -- static photo, already at its size (D-140) */}
              <img
                src="/images/home-hero-christmas-mobile.webp"
                alt=""
                width={1122}
                height={1402}
                fetchPriority="high"
                decoding="sync"
                className={styles.photo}
              />
            </picture>
            <HeroGlints />
            <span className={styles.offer}>
              {/* the date names the season; screen readers hear the store's own words first */}
              {SEASON.day ? <span className="sr-only">{HERO.storeClosed}. </span> : null}
              <span className={styles.kicker}>
                {SEASON.day ? `${SEASON.name} · ${dayDate(SEASON.day)}` : HERO.storeClosed}
              </span>
              <span className={styles.headline}>
                {HERO.lines.map((line) => (
                  <span key={line}>{line}</span>
                ))}
                <em>{HERO.accent}</em>
              </span>
              {days ? (
                <span className={styles.when}>
                  {HERO.when} <b>{days}&nbsp;delivery days</b>
                  {food ? <small> {HERO.onFood}</small> : null}.
                </span>
              ) : null}
              {/* D-185: the button is the free line, two short lines; with no free line it just opens the store */}
              <span className={styles.cta}>
                {free ? (
                  <span>
                    <small>{HERO.free}</small>{' '}
                    <span>
                      from <Dollars text={free} />
                    </span>
                  </span>
                ) : (
                  <span>{HERO.shop}</span>
                )}
                <i>{ARROW}</i>
              </span>
            </span>
          </span>
        </Link>
      )}
      <div className={styles.panel}>
        <h1 className={styles.brand}>Indian Wholesale Club</h1>
        <nav aria-label="Shop the Indian Wholesale Club" className={styles.kinds}>
          {DOORS.map(({ picture, words }) => (
            <Link
              key={picture}
              href={picture === 'state' ? '/states' : PRODUCT_TYPE_PATH[picture]}
              prefetch={false}
              className={styles.kind}
            >
              <picture>
                <source srcSet={`/images/door-${picture}.avif`} type="image/avif" />
                {/* eslint-disable-next-line @next/next/no-img-element -- static photo, already at its size (D-140) */}
                <img
                  src={`/images/door-${picture}.webp`}
                  alt=""
                  width={320}
                  height={400}
                  decoding="async"
                />
              </picture>
              <span>{words}</span>
            </Link>
          ))}
        </nav>
      </div>
      <HeroScroll />
    </section>
  );
}
