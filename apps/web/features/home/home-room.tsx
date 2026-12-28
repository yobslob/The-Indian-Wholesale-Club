import Link from 'next/link';

import { formatUsd } from '@repo/shared/domain';

import { displayItalic } from '@/app/fonts';
import { deliveryDaysLabel } from '@/features/catalog/delivery-days';
import { Dollars } from '@/features/shell/market';

import { ROOM } from './home-words';
import { Ways } from './ways';

import type { StorePolicy } from '@repo/db/store';

/** Wide and landscape: the whole room. Else the closer crop, its wall left for the words. The same line in globals.css. */
const WIDE = '(min-width: 768px)';

/**
 * The opening of Home (docs/brand.md §Home): a few words on the wall of a real room, and under it the four ways into the
 * store as pictures (D-224). The room is IWC's own poster with the season taken off (project/tools/everyday-room.js), one
 * file per device (43 or 70 KB). The delivery days and the free line come from Settings (D-008). Server component, no script.
 */
export function HomeRoom({ policy }: { policy: StorePolicy }): React.JSX.Element {
  const days = deliveryDaysLabel(policy.food_delivery_days_min, policy.food_delivery_days_max);
  const free = policy.free_shipping_min_cents ? formatUsd(policy.free_shipping_min_cents) : null;
  return (
    <section aria-labelledby="home-h" data-home-room="" className={displayItalic.variable}>
      <div className="room">
        <picture>
          <source media={WIDE} srcSet="/images/home-room-wide.avif" type="image/avif" />
          <source media={WIDE} srcSet="/images/home-room-wide.webp" type="image/webp" />
          <source srcSet="/images/home-room-tall.avif" type="image/avif" />
          {/* eslint-disable-next-line @next/next/no-img-element -- static photo, already at its size (D-140) */}
          <img src="/images/home-room-tall.webp" alt="" width={1242} height={1130} fetchPriority="high" decoding="sync" className="room-photo" />
        </picture>
        <div className="room-words">
          <h1 id="home-h">
            {ROOM.first} <em>{ROOM.last}</em>
          </h1>
          <p className="font-ui">
            {ROOM.line}
            <span className="max-md:hidden">{ROOM.more}</span>
            {days ? <span className="max-md:hidden"> Food in {days}.</span> : null}
          </p>
          <Link href="/food" prefetch={false} className="main-button font-ui">
            {ROOM.go}
          </Link>
          {free ? (
            <p className="room-free font-ui">
              Free delivery <span className="whitespace-nowrap">
                from <Dollars text={free} />
              </span>
            </p>
          ) : null}
        </div>
      </div>
      <Ways />
    </section>
  );
}
