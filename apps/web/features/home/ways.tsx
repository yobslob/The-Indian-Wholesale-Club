import Link from 'next/link';

import { PRODUCT_TYPE_PATH, type ProductType } from '@repo/shared/domain';

import { WAYS } from './home-words';

/** The ways into the store, each a photograph with its name (D-224): all four on Home, the three kinds of goods on a state still to open. */
export function Ways({ only }: { only?: readonly ProductType[] }): React.JSX.Element {
  const ways = WAYS.filter(({ picture }) => !only || (picture !== 'state' && only.includes(picture)));
  return (
    <nav aria-label="Shop">
      <ul className="ways font-ui" data-count={ways.length}>
        {ways.map(({ picture, words }) => (
          <li key={picture}>
            <Link href={picture === 'state' ? '/states' : PRODUCT_TYPE_PATH[picture]} prefetch={false}>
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
  );
}
