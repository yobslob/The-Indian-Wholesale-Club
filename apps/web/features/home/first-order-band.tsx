import Link from 'next/link';

import { Dollars } from '@/features/shell/market';

import { FIRST_ORDER } from './first-order';

/** The first order's offer (D-193, D-222), said once on Home on a quiet panel; the coupon itself waits in the bag. */
export function FirstOrderBand(): React.JSX.Element {
  return (
    <aside aria-label={FIRST_ORDER.label} className="first-order font-ui">
      <p>
        <b>
          <Dollars text={FIRST_ORDER.headline} />
        </b>
        <span>{FIRST_ORDER.kicker}</span>
      </p>
      <Link href={FIRST_ORDER.href} prefetch={false} className="main-button">
        {FIRST_ORDER.cta}
      </Link>
    </aside>
  );
}
