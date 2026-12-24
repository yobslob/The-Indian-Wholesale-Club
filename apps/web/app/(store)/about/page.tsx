import { AboutText } from '@/features/info/about';
import { InfoPage } from '@/features/info/info-page';

import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About us',
  // Claude's draft (D-019), as every page's own words in a search result (D-233)
  description: 'Who we are: an online store for clothing, food and gifts from all 28 states and 8 union territories of India.',
  alternates: { canonical: '/about' },
};

/** The page itself (a direct visit or a search engine); from any store page the same text opens in the glass panel (D-092). */
export default function Page(): React.JSX.Element {
  return (
    <InfoPage title="About us">
      <AboutText />
    </InfoPage>
  );
}
