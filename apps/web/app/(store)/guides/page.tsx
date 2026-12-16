import Link from 'next/link';

import { GUIDE_GROUPS } from '@/features/guides';
import { InfoPage } from '@/features/info/info-page';

import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Guides to Indian food, clothes and gifts',
  description: 'Plain answers about Indian snacks, masalas, sarees, weddings, festivals and crafts, for homes far from India.',
  alternates: { canonical: '/guides' },
};

/** D-223: the guides' list, reached from the footer. */
export default function GuidesPage(): React.JSX.Element {
  return (
    <InfoPage title="Guides">
      {GUIDE_GROUPS.map((group) => (
        <section key={group.title} className="space-y-3 pt-3">
          <h2 className="font-heading text-[22px] font-medium">{group.title}</h2>
          <ul className="space-y-3">
            {group.guides.map((g) => (
              <li key={g.slug}>
                <Link href={`/guides/${g.slug}`} prefetch={false} className="font-medium underline underline-offset-[3px]">
                  {g.title}
                </Link>
                <p className="text-ink-muted text-sm">{g.description}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </InfoPage>
  );
}
