import { infoBlocks } from '@repo/shared/info';

import { getCountriesCached, getStorePolicyCached } from '@/features/catalog/data';
import { FaqText } from '@/features/info/faq';
import { InfoPage } from '@/features/info/info-page';
import { faqJsonLd, jsonLdText } from '@/lib/json-ld';

import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Questions and answers',
  description: 'Delivery days, shipping, duties, replacements and refunds when you order clothing, food and gifts from India, wherever you live.',
  alternates: { canonical: '/faq' },
};

/** The page itself (a direct visit or a search engine); from any store page the same text opens in the glass panel (D-092). */
export default async function Page(): Promise<React.JSX.Element> {
  const [policy, countries] = await Promise.all([getStorePolicyCached(), getCountriesCached()]);
  const faq = faqJsonLd(infoBlocks('faq', { policy, countries: countries.length }));
  return (
    <InfoPage title="FAQ">
      {/* D-223: the same questions and answers, for search engines and AI assistants */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText({ '@context': 'https://schema.org', ...(faq as object) }) }} />
      <FaqText />
    </InfoPage>
  );
}
