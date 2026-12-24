import { InfoPage } from '@/features/info/info-page';
import { TermsText } from '@/features/info/terms';

import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms',
  // Claude's draft (D-019), as every page's own words in a search result (D-233)
  description: 'The terms when you buy from The Indian Wholesale Club: prices, payment, delivery, cancelling, replacements, ratings and accounts.',
  alternates: { canonical: '/terms' },
};

/** The page itself (a direct visit or a search engine); from any store page the same text opens in the glass panel (D-092). */
export default function Page(): React.JSX.Element {
  return (
    <InfoPage title="Terms">
      <TermsText />
    </InfoPage>
  );
}
