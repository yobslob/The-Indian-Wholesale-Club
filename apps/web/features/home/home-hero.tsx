import Link from 'next/link';

import { formatUsd } from '@repo/shared/domain';

import { Dollars } from '@/features/shell/market';

import { HeroCountry } from './hero-country';
import { HERO_COUNTRY_SCRIPT } from './hero-country-script';
import { HeroSlides } from './hero-slides';
import { HOME_WAYS, MORE_SLIDES, OPENING } from './home-words';

/** Wide: the scene with its wall run on to the left (the founder's photo, D-251). The same line in globals.css. */
const WIDE = '(min-width: 768px)';
const COUNT = 1 + MORE_SLIDES.length;

function Picture({ tall, wide, first = false }: { tall: string; wide: string; first?: boolean }): React.JSX.Element {
  return (
    <picture>
      <source media={WIDE} srcSet={`/images/${wide}.avif`} type="image/avif" />
      <source media={WIDE} srcSet={`/images/${wide}.webp`} type="image/webp" />
      <source srcSet={`/images/${tall}.avif`} type="image/avif" />
      {/* eslint-disable-next-line @next/next/no-img-element -- static photo, already at its size (D-140) */}
      <img src={`/images/${tall}.webp`} alt="" width={1203} height={1533} {...(first ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })} decoding={first ? 'sync' : 'async'} />
    </picture>
  );
}

function Words({ n, go, href, under, children }: { n: number; go: string; href: string; under?: React.ReactNode; children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="hero-words">
      {children}
      <Link href={href} prefetch={false} className="hero-go font-ui">
        {go}
      </Link>
      {under}
      <p className="hero-dots">
        <span className="sr-only">
          Slide {n} of {COUNT}
        </span>
        {Array.from({ length: COUNT }, (_, i) => (
          <i key={i} aria-hidden="true" data-on={i + 1 === n ? '' : undefined} />
        ))}
      </p>
    </div>
  );
}

/**
 * The opening of Home as the founder drew it (D-250, D-251, docs/brand.md §Home): the header on the picture, the shopper's own country, one
 * question and one button, and under it the four ways into the store. Server-drawn; the strip and the country are its only
 * client parts, and neither is needed to read or use it.
 */
export function HomeHero({ freeMinCents }: { freeMinCents: number | null }): React.JSX.Element {
  return (
    <section aria-labelledby="home-h" data-home-hero="">
      <HeroSlides count={COUNT}>
        <div className="hero-slide">
          <Picture tall="home-festive-tall" wide="home-festive-wide" first />
          <Words
            n={1}
            go={OPENING.go}
            href={OPENING.href}
            under={
              freeMinCents ? (
                <p className="hero-line font-ui">
                  <Dollars text={`Free delivery from ${formatUsd(freeMinCents)}`} />
                </p>
              ) : null
            }
          >
            <HeroCountry />
            <h1 id="home-h">
              {OPENING.first} <span>{OPENING.second}</span> <span>{OPENING.last}</span>
            </h1>
          </Words>
          <script dangerouslySetInnerHTML={{ __html: HERO_COUNTRY_SCRIPT }} />
        </div>
        {MORE_SLIDES.map((s, i) => (
          <div key={s.picture} className="hero-slide" data-dark={s.dark ? '' : undefined}>
            <Picture tall={`home-${s.picture}-tall`} wide={s.picture === 'green' ? 'home-room-wide' : `home-${s.picture}-tall`} />
            <Words n={i + 2} go={s.go} href={s.href} under={<p className="hero-line font-ui">{s.line}</p>}>
              <p className="hero-home font-ui">{s.kicker}</p>
              <h2>
                {s.first} <span>{s.last}</span>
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
