import Link from 'next/link';

import { PRODUCT_TYPE_PATH } from '@repo/shared/domain';

import { isInfoPath, SITE_NAME, SOCIAL_LINKS } from '@/lib/site';

import { IntentLink } from './intent-link';
import { LogoMark } from './logo';
import { MarketSwitch } from './market';

/** The founder's sign-off at every page's end (D-251). The one place it is written. */
const SIGN_OFF = { first: 'India’s last', last: 'minute app' } as const;

const COLUMNS = [
  {
    title: 'Shop',
    links: [
      { href: PRODUCT_TYPE_PATH.clothing, label: 'Clothing' },
      { href: PRODUCT_TYPE_PATH.food, label: 'Food' },
      { href: PRODUCT_TYPE_PATH.home, label: 'Home & gifts' },
      { href: '/recipes', label: 'Recipes' },
      { href: '/states', label: 'States' },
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
    links: [
      { href: '/about', label: 'About us' },
      { href: '/guides', label: 'Guides' },
      { href: '/privacy', label: 'Privacy' },
      { href: '/terms', label: 'Terms' },
    ],
  },
] as const;

/** On a touch screen every footer link is at least 44 px tall (launch QA C-7, globals.css); this one stands in a sentence. */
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
function FooterLink({ href, children }: { href: string; children: React.ReactNode }): React.JSX.Element {
  return isInfoPath(href) ? (
    <Link href={href} prefetch={false}>
      {children}
    </Link>
  ) : (
    <IntentLink href={href}>{children}</IntentLink>
  );
}

/** IWC's profiles: the mark alone on a phone, its name beside it from a tablet up. The marks are one small file, kept out of every page. */
function Follow(): React.JSX.Element {
  return (
    <ul className="foot-follow" aria-label="Follow us">
      {SOCIAL_LINKS.map((s) => (
        <li key={s.id}>
          <a href={s.href} target="_blank" rel="me noopener">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <use href={`/images/social.svg#${s.id}`} />
            </svg>
            <span>{s.name}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/**
 * Store footer (D-251, D-258): the founder's sign-off with the logo at its end and one line; under it the store's name, what it
 * sells and its profiles on the left, and the links in three groups, the same on every screen. Carries the map's licence credit (D-052).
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
        <div>
          <p className="foot-name">{SITE_NAME}</p>
          <p className="foot-what">Clothing, food and home &amp; gifts from every state of India.</p>
          <Follow />
        </div>
        <nav aria-label="Footer" className="foot-columns">
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h2>{col.title}</h2>
              <ul>
                {col.links.map((link) => (
                  <li key={link.href}>
                    <FooterLink href={link.href}>{link.label}</FooterLink>
                  </li>
                ))}
              </ul>
            </div>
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
