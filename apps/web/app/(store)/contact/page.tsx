import { ContactText } from '@/features/info/contact';
import { InfoPage } from '@/features/info/info-page';

import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact',
  // Claude's draft (D-019), as every page's own words in a search result (D-233)
  description: 'How to reach The Indian Wholesale Club about an order, a delivery, a replacement or a question.',
  alternates: { canonical: '/contact' },
};

/** The page itself (a direct visit or a search engine); from any store page the same text opens in the glass panel (D-092). */
export default function Page(): React.JSX.Element {
  return (
    <InfoPage title="Contact">
      <ContactText />
    </InfoPage>
  );
}
