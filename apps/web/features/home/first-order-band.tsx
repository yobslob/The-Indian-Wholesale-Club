import Link from 'next/link';

import { FIRST_ORDER_WORDS } from '@repo/shared/domain';

import { Dollars } from '@/features/shell/market';

import { FIRST_ORDER } from './first-order';
import { Bauble, Burst } from './homecoming-art';
import { SEASON } from './homecoming-hooks';
import { Garland } from './homecoming-windows';

/**
 * The first-order band (D-193; D-212's "Aapka Order, Gharwalo ka profit" until D-222), between the album and Shop by category: a voucher, green
 * to a gold line, white inside, green words, under the season's pine garland with two baubles hanging from it (D-219; autumn leaves for Thanksgiving, D-196;
 * Diwali's lights and fireworks before). New Year swaps the gold bauble for a small firework (SEASON.fireworks). A shagun envelope, the money envelope
 * given at every family occasion, with 10% where its one-rupee coin goes. Server-drawn, no image and no request; the garland and baubles pause off screen
 * (`data-album`, motion.tsx) and stop with reduced motion.
 */
export function FirstOrderBand(): React.JSX.Element {
  return (
    <section aria-label={FIRST_ORDER.label} className="hc fo" data-album="">
      <Link href={FIRST_ORDER.href} prefetch={false} className="fo-band">
        <span className="fo-inner">
          <Garland />
          <Bauble className="hc-bauble--red" />
          {SEASON.fireworks ? <Burst className="hc-burst--band" /> : <Bauble className="hc-bauble--gold" />}
          <span className="fo-env" aria-hidden="true">
            <svg viewBox="0 0 96 68">
              <rect width="96" height="68" rx="6" fill="#7a2e23" />
              <path d="M0 5 48 38 96 5" fill="none" stroke="#c9962f" strokeWidth="1.5" />
            </svg>
            <b className="fo-coin font-heading">{FIRST_ORDER_WORDS.pct}</b>
          </span>
          <span className="fo-words">
            <span className="fo-kick font-ui">{FIRST_ORDER.kicker}</span>
            <span className="fo-head font-heading"><Dollars text={FIRST_ORDER.headline} /></span>
          </span>
          <span className="fo-go font-ui">{FIRST_ORDER.cta}</span>
        </span>
      </Link>
    </section>
  );
}
