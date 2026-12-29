import Link from 'next/link';

import { formatUsd } from '@repo/shared/domain';

import { Dollars } from '@/features/shell/market';

import { HeroCountry } from './hero-country';
import { HERO_COUNTRY_SCRIPT } from './hero-country-script';
import { HeroPast } from './hero-past';
import { HOME_WAYS, OPENING } from './home-words';

/** Wide: the scene with its wall run on to the left (the founder's photo, D-251). The same line in globals.css. */
const WIDE = '(min-width: 768px)';

/**
 * The opening of Home as the founder drew it (D-250 to D-252, docs/brand.md §Home): the header on the picture, the shopper's own
 * country, one question, one button and where delivery turns free; under it the four ways into the store. Server-drawn; the
 * country and the header's ground are its only client parts, and neither is needed to read or use it.
 */
export function HomeHero({ freeMinCents }: { freeMinCents: number | null }): React.JSX.Element {
  return (
    <section aria-labelledby="home-h" data-home-hero="">
      <div className="hero-scene">
        <picture>
          <source media={WIDE} srcSet="/images/home-festive-wide.avif" type="image/avif" />
          <source media={WIDE} srcSet="/images/home-festive-wide.webp" type="image/webp" />
          <source srcSet="/images/home-festive-tall.avif" type="image/avif" />
          {/* eslint-disable-next-line @next/next/no-img-element -- static photo, already at its size (D-140) */}
          <img src="/images/home-festive-tall.webp" alt="" width={1203} height={1533} fetchPriority="high" decoding="sync" />
        </picture>
        <div className="hero-words">
          <HeroCountry />
          <h1 id="home-h">
            {OPENING.first} <span>{OPENING.second}</span> <span>{OPENING.last}</span>
          </h1>
          <Link href={OPENING.href} prefetch={false} className="hero-go font-ui">
            {OPENING.go}
          </Link>
          {freeMinCents ? (
            <p className="hero-line font-ui">
              <span>Free delivery from</span>{' '}
              <b>
                <Dollars text={formatUsd(freeMinCents)} />
              </b>
            </p>
          ) : null}
        </div>
        <script dangerouslySetInnerHTML={{ __html: HERO_COUNTRY_SCRIPT }} />
      </div>
      <HeroPast />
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
