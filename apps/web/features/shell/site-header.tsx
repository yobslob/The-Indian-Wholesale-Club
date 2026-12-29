import Link from 'next/link';

import { CartLink } from '@/features/cart/cart-link';
import { isInfoPath } from '@/lib/site';

import { HeaderIcon } from './header-icons';
import { IntentLink } from './intent-link';
import { Logo } from './logo';
import { MenuMarket } from './market';
import { NavLink } from './nav-link';
import { PhoneSearch } from './phone-search';
import { SearchPill } from './search-pill';
import { SiteMenu } from './site-menu';

const MORE = [
  { href: '/orders/lookup', label: 'Track an order' },
  { href: '/how-it-works', label: 'How it works' },
  { href: '/shipping', label: 'Shipping & replacements' },
  { href: '/faq', label: 'FAQ' },
  { href: '/contact', label: 'Contact' },
] as const;

/**
 * Store header (docs/brand.md): below 1024 px the menu button first (D-250) · logo · a search field that is always open · Clothing (Women · Men on hover or
 * focus) · Food · Home & gifts · States · Saved, Bag, Profile. Below 1024 px the types move into the menu; on phones the name stands in the
 * middle, Profile is the menu's first line and Search is an icon that opens over the bar. On Home it lies on the picture. Server-rendered with no session reads, so pages stay static (PR-1);
 * the bag count, the search field, the menu and the current-section mark are the only client islands. Its links read their
 * page ahead on intent, never on sight (intent-link.tsx, launch QA C-6). No admin link anywhere (D-006).
 */
export function SiteHeader(): React.JSX.Element {
  return (
    <header className="site-header">
      <a
        href="#main"
        className="font-ui bg-ink text-paper sr-only rounded-pill px-5 text-sm focus:not-sr-only focus:absolute focus:left-[var(--gut)] focus:top-2 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center"
      >
        Skip to content
      </a>
      <div className="site-bar font-ui">
        <SiteMenu>
          {/* D-250: Profile first, with its own round picture */}
          <IntentLink href="/account" className="site-panel-profile">
            <span aria-hidden="true">
              <HeaderIcon name="person" />
            </span>
            Profile
          </IntentLink>
          <MenuMarket />
          <form action="/search" role="search" className="site-panel-search">
            <HeaderIcon name="search" />
            <input type="search" name="q" placeholder="Search" aria-label="Search" />
          </form>
          <ul className="site-panel-big">
            <li>
              <IntentLink href="/clothing">Clothing</IntentLink>
              <span className="site-panel-sub">
                <IntentLink href="/clothing?for=women">Women</IntentLink>
                <IntentLink href="/clothing?for=men">Men</IntentLink>
              </span>
            </li>
            <li>
              <IntentLink href="/food">Food</IntentLink>
            </li>
            <li>
              <IntentLink href="/home-and-gifts">Home &amp; gifts</IntentLink>
            </li>
            <li>
              <IntentLink href="/states">States</IntentLink>
            </li>
            <li>
              <Link href="/about" prefetch={false}>
                About us
              </Link>
            </li>
            <li>
              <IntentLink href="/account/saved">Saved</IntentLink>
            </li>
          </ul>
          <ul className="site-panel-small">
            {MORE.map((l) => (
              <li key={l.href}>
                {isInfoPath(l.href) ? (
                  <Link href={l.href} prefetch={false}>
                    {l.label}
                  </Link>
                ) : (
                  <IntentLink href={l.href}>{l.label}</IntentLink>
                )}
              </li>
            ))}
          </ul>
        </SiteMenu>
        <IntentLink href="/" aria-label="Indian Wholesale Club, home" className="site-logo">
          <Logo />
        </IntentLink>
        <SearchPill />
        <nav aria-label="Main" className="site-links">
          {/* D-140 (S1): shopping by type from every page; no Kids at launch */}
          <div className="site-drop site-type">
            <NavLink href="/clothing">Clothing</NavLink>
            <div className="site-drop-menu">
              <IntentLink href="/clothing?for=women">Women</IntentLink>
              <IntentLink href="/clothing?for=men">Men</IntentLink>
            </div>
          </div>
          <span className="site-type">
            <NavLink href="/food">Food</NavLink>
          </span>
          {/* one line, as Clothing and Food: it broke onto two at tablet widths */}
          <span className="site-type whitespace-nowrap">
            <NavLink href="/home-and-gifts">Home &amp; gifts</NavLink>
          </span>
          <NavLink href="/states">States</NavLink>
        </nav>
        <div className="site-icons">
          {/* Phones: Search takes Saved's place (Saved is in the menu there, D-116). */}
          <IntentLink href="/account/saved" className="site-icon hidden md:grid" aria-label="Saved">
            <HeaderIcon name="heart" />
          </IntentLink>
          <PhoneSearch />
          <CartLink />
          <IntentLink href="/account" className="site-icon site-profile" aria-label="Profile">
            <HeaderIcon name="person" />
            {/* D-199: the visitor's flag abroad (CSS from html[data-market]); the menu's first line says it in words */}
            <span className="site-flag" aria-hidden="true" />
          </IntentLink>
        </div>
      </div>
    </header>
  );
}
