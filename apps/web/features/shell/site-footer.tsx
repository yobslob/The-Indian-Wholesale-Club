import Link from 'next/link';

import { INFO_LINKS, isInfoPath, SITE_NAME } from '@/lib/site';

import { IntentLink } from './intent-link';
import { LogoMark } from './logo';
import { MarketSwitch } from './market';

/** The founder's sign-off at every page's end (D-251). The one place it is written. */
const SIGN_OFF = { first: 'India’s last', last: 'minute app' } as const;

const COLUMNS = [
  {
    title: 'Shop',
    links: [
      { href: '/states', label: 'States' },
      { href: '/search', label: 'Search' },
      { href: '/guides', label: 'Guides' },
    ],
  },
  {
    title: 'Help',
    links: [
      { href: '/how-it-works', label: 'How it works' },
      { href: '/orders/lookup', label: 'Track an order' },
      { href: '/shipping', label: 'Shipping & replacements' },
      { href: '/faq', label: 'FAQ' },
      { href: '/contact', label: 'Contact' },
    ],
  },
  {
    title: 'About',
    links: INFO_LINKS.filter((l) => ['/about', '/privacy', '/terms'].includes(l.href)),
  },
] as const;

/** On phones the footer's links are one small block (D-079). */
const MINI = [
  { href: '/how-it-works', label: 'How it works' },
  { href: '/orders/lookup', label: 'Track an order' },
  { href: '/shipping', label: 'Shipping & replacements' },
  { href: '/faq', label: 'FAQ' },
  { href: '/contact', label: 'Contact' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' },
] as const;

/** On a touch screen every footer link is at least 44 x 44 px (launch QA C-7); a mouse keeps the compact look. */
const TOUCH = '[@media(pointer:coarse)]:inline-flex [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:items-center';

const MAP_CREDIT = (
  <>
    <a href="https://github.com/datameet/maps" className={`text-[#D8D0C4] underline ${TOUCH}`}>
      DataMeet India
    </a>
    , CC BY 4.0
  </>
);

/** A footer link: an info page is never read ahead (D-116), the rest on intent, not on sight (launch QA C-6). */
function FooterLink({ href, className, children }: { href: string; className: string; children: React.ReactNode }): React.JSX.Element {
  return isInfoPath(href) ? (
    <Link href={href} prefetch={false} className={className}>
      {children}
    </Link>
  ) : (
    <IntentLink href={href} className={className}>
      {children}
    </IntentLink>
  );
}

/**
 * Store footer (D-079, D-251): the founder's sign-off, large and quiet, with the logo at its end; one line; under it the store's
 * name on the left, and the links. Carries the map's licence credit (D-052).
 */
export function SiteFooter(): React.JSX.Element {
  return (
    <footer className="site-footer bg-ink font-foot">
      <p className="sign-off">
        {SIGN_OFF.first} <span>
          {SIGN_OFF.last} <LogoMark again />
        </span>
      </p>
      <div className="foot-under">
        <p className="foot-name">{SITE_NAME}</p>
        <div className="foot-columns">
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h2>{col.title}</h2>
              <ul>
                {col.links.map((link) => (
                  <li key={link.href}>
                    <FooterLink href={link.href} className={`text-canvas hover:underline ${TOUCH}`}>
                      {link.label}
                    </FooterLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {/* 44 x 44 px targets (launch QA C-7): the padding keeps the words 16 px apart, as the gap did */}
        <nav aria-label="Footer" className="-mx-2 flex flex-wrap md:hidden">
          {MINI.map((link) => (
            <FooterLink key={link.href} href={link.href} className="text-canvas inline-flex min-h-11 min-w-11 items-center justify-center px-2">
              {link.label}
            </FooterLink>
          ))}
        </nav>
      </div>
      <div className="foot-last">
        <MarketSwitch />
        <span>Map: {MAP_CREDIT}</span>
      </div>
    </footer>
  );
}
