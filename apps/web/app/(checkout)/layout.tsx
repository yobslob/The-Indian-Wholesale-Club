import Link from 'next/link';

import { NO_RATES } from '@repo/shared/domain';

import { getStorePolicyCached, isDemoStoreCached } from '@/features/catalog/data';
import { Analytics } from '@/features/shell/analytics';
import { DemoBanner } from '@/features/shell/demo-banner';
import { Logo } from '@/features/shell/logo';
import { MarketProvider } from '@/features/shell/market';
import { Motion } from '@/features/shell/motion';
import { TopHeight } from '@/features/shell/top-height';
import { metrics } from '@/lib/env';
import { SITE_NAME } from '@/lib/site';

/**
 * Checkout's quiet frame (D-087): the logo and "Back to bag" over the page, a one-line footer; nothing else to wander
 * off to while paying. The demo banner still rides above the header (D-078, D-079). The thank-you page
 * (/checkout/success) stays in the store layout with the full header.
 */
export default async function CheckoutLayout({ children }: { children: React.ReactNode }): Promise<React.JSX.Element> {
  const [demo, policy] = await Promise.all([isDemoStoreCached().catch(() => false), getStorePolicyCached().catch(() => null)]);
  return (
    <>
      {/* D-244: the bill in the shopper's own dollars, as the bag showed it */}
      <MarketProvider value={policy?.fx ?? NO_RATES} />
      <div className="site-top">
        {demo ? <DemoBanner /> : null}
        <header className="site-header">
          <div className="site-bar font-ui justify-between">
            <Link href="/" prefetch={false} aria-label="Indian Wholesale Club, home" className="site-logo font-logo">
              <Logo />
            </Link>
            <Link href="/cart" prefetch={false} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 18 9 12l6-6" />
              </svg>
              Back to bag
            </Link>
          </div>
        </header>
      </div>
      <main id="main" className="store-main">
        {children}
      </main>
      <footer className="border-line font-foot text-ink-muted flex flex-wrap gap-x-4 gap-y-1 border-t px-[var(--gut)] py-[18px] text-xs">
        <span>© {SITE_NAME}</span>
        <Link href="/privacy" prefetch={false}>Privacy</Link>
        <Link href="/terms" prefetch={false}>Terms</Link>
        <Link href="/contact" prefetch={false}>Contact</Link>
      </footer>
      <Motion />
      <TopHeight />
      <Analytics {...metrics()} />
    </>
  );
}
