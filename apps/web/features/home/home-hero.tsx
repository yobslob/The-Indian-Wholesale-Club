import Link from 'next/link';

import { displayItalic } from '@/app/fonts';

import { HeroCountry } from './hero-country';
import { HERO_COUNTRY_SCRIPT } from './hero-country-script';
import { HeroSlides } from './hero-slides';
import { HOME_WAYS, MORE_SLIDES, ROOM } from './home-words';

/** Wide: the scene with its wall run on to the left. Else the founder's drawing itself. The same line in globals.css. */
const WIDE = '(min-width: 768px)';
const COUNT = 1 + MORE_SLIDES.length;
const two = (n: number): string => String(n).padStart(2, '0');

function Picture({ tall, wide, first = false }: { tall: string; wide: string; first?: boolean }): React.JSX.Element {
  return (
    <picture>
      <source media={WIDE} srcSet={`/images/${wide}.avif`} type="image/avif" />
      <source media={WIDE} srcSet={`/images/${wide}.webp`} type="image/webp" />
      <source srcSet={`/images/${tall}.avif`} type="image/avif" />
      {/* eslint-disable-next-line @next/next/no-img-element -- static photo, already at its size (D-140) */}
      <img src={`/images/${tall}.webp`} alt="" width={1107} height={1410} {...(first ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })} decoding={first ? 'sync' : 'async'} />
    </picture>
  );
}

function Words({ n, kicker, line, go, href, children }: { n: number; kicker: string; line: React.ReactNode; go: string; href: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="hero-words">
      <p className="hero-kicker font-ui">{kicker}</p>
      {children}
      <p className="hero-line font-ui">{line}</p>
      <Link href={href} prefetch={false} className="hero-go font-ui">
        {go}
        <svg viewBox="0 0 18 12" aria-hidden="true" focusable="false">
          <path d="M1 6h15M11.5 1.5 16 6l-4.5 4.5" />
        </svg>
      </Link>
      <p className="hero-count font-ui">
        <span className="sr-only">
          Slide {n} of {COUNT}
        </span>
        <span aria-hidden="true">{two(n)}</span>
        <i aria-hidden="true" />
        <span aria-hidden="true">{two(COUNT)}</span>
        <i aria-hidden="true" />
      </p>
    </div>
  );
}

/**
 * The opening of Home as the founder drew it (D-250, docs/brand.md §Home): the header on the picture, a line that ends with the
 * shopper's own country, and under it the four ways into the store. Server-drawn; the strip and the country are its only
 * client parts, and neither is needed to read or use it.
 */
export function HomeHero(): React.JSX.Element {
  return (
    <section aria-labelledby="home-h" data-home-hero="" className={displayItalic.variable}>
      <HeroSlides count={COUNT}>
        <div className="hero-slide">
          <Picture tall="home-festive-tall" wide="home-festive-wide" first />
          <Words
            n={1}
            kicker={ROOM.kicker}
            line={
              <>
                {ROOM.line}
                <HeroCountry />.
              </>
            }
            go={ROOM.go}
            href={ROOM.href}
          >
            <h1 id="home-h">
              {ROOM.first} <em>{ROOM.last}</em>
            </h1>
          </Words>
          <script dangerouslySetInnerHTML={{ __html: HERO_COUNTRY_SCRIPT }} />
        </div>
        {MORE_SLIDES.map((s, i) => (
          <div key={s.picture} className="hero-slide" data-dark={s.dark ? '' : undefined}>
            <Picture tall={`home-${s.picture}-tall`} wide={s.picture === 'green' ? 'home-room-wide' : `home-${s.picture}-tall`} />
            <Words n={i + 2} kicker={s.kicker} line={s.line} go={s.go} href={s.href}>
              <h2>
                {s.first} <em>{s.last}</em>
              </h2>
            </Words>
          </div>
        ))}
      </HeroSlides>
      <nav aria-label="Shop">
        <ul className="hero-ways font-ui">
          {HOME_WAYS.map(({ picture, words, href }) => (
            <li key={picture}>
              <Link href={href} prefetch={false}>
                <picture>
                  <source srcSet={`/images/door-${picture}.avif`} type="image/avif" />
                  {/* eslint-disable-next-line @next/next/no-img-element -- static photo, already at its size (D-140) */}
                  <img src={`/images/door-${picture}.webp`} alt="" width={320} height={400} decoding="async" />
                </picture>
                <span>{words}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}
