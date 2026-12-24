import { HowItWorksText } from '@/features/info/how-it-works';
import { InfoPage } from '@/features/info/info-page';

import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'How it works',
  // Claude's draft (D-019), as every page's own words in a search result (D-233)
  description: 'Pick your state, choose its clothing, food and gifts, see your delivery dates before you pay, and follow your order to your door.',
  alternates: { canonical: '/how-it-works' },
};

/** The page itself (a direct visit or a search engine); from any store page the same text opens in the glass panel (D-092). */
export default function Page(): React.JSX.Element {
  return (
    <InfoPage title="How it works">
      <HowItWorksText />
    </InfoPage>
  );
}
