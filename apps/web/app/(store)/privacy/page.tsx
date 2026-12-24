import { InfoPage } from '@/features/info/info-page';
import { PrivacyText } from '@/features/info/privacy';

import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy',
  // Claude's draft (D-019), as every page's own words in a search result (D-233)
  description: 'What The Indian Wholesale Club collects when you shop with us, why, who else sees it and the choices you have.',
  alternates: { canonical: '/privacy' },
};

/** The page itself (a direct visit or a search engine); from any store page the same text opens in the glass panel (D-092). */
export default function Page(): React.JSX.Element {
  return (
    <InfoPage title="Privacy">
      <PrivacyText />
    </InfoPage>
  );
}
