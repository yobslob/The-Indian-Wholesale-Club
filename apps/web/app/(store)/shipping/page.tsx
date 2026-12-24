import { InfoPage } from '@/features/info/info-page';
import { ShippingText } from '@/features/info/shipping';

import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Shipping & replacements',
  // Claude's draft (D-019), as every page's own words in a search result (D-233)
  description: 'Delivery days, shipping prices, sales tax, cancelling and replacements when you order from India with The Indian Wholesale Club.',
  alternates: { canonical: '/shipping' },
};

/** The page itself (a direct visit or a search engine); from any store page the same text opens in the glass panel (D-092). */
export default function Page(): React.JSX.Element {
  return (
    <InfoPage title="Shipping & replacements">
      <ShippingText />
    </InfoPage>
  );
}
