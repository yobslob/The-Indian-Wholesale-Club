'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

import { isInfoPath } from '@/lib/site';

import { IntentLink } from './intent-link';

/**
 * A header link that marks itself as the current section (underlined, D-079) on its own page and the pages below it.
 * Read ahead on intent, not on sight (intent-link.tsx, launch QA C-6); an info page never (D-116).
 */
export function NavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}): React.JSX.Element {
  // a See all page is built at an address of its own (next.config.js rewrites it): the browser's is known once it is drawn
  const [here, setHere] = useState('');
  const path = usePathname();
  useEffect(() => setHere(window.location.pathname), [path]);
  // a piece's page (/states/<state>/<piece>) is not the States section: nothing is marked there
  const current = here === href || (here.startsWith(`${href}/`) && !/^\/states\/[^/]+\/[^/]+/.test(here));
  const mark = current ? 'page' : undefined;
  return isInfoPath(href) ? (
    <Link href={href} prefetch={false} aria-current={mark}>
      {children}
    </Link>
  ) : (
    <IntentLink href={href} aria-current={mark}>
      {children}
    </IntentLink>
  );
}
