import Link from 'next/link';
import { notFound } from 'next/navigation';

import { getStorePolicyCached } from '@/features/catalog/data';
import { guideBySlug, GUIDES } from '@/features/guides';
import { InfoBlocks } from '@/features/info/info-blocks';
import { InfoPage } from '@/features/info/info-page';
import { siteUrl } from '@/lib/env';
import { faqJsonLd, jsonLdText } from '@/lib/json-ld';
import { SITE_NAME } from '@/lib/site';

import type { Metadata } from 'next';

type Params = Promise<{ slug: string }>;

/** Built with the site, and no other address is ever made: an unknown slug is a 404 without a page-cache write. */
export const dynamicParams = false;
export const generateStaticParams = (): { slug: string }[] => GUIDES.map((g) => ({ slug: g.slug }));

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const guide = guideBySlug((await params).slug);
  if (!guide) return {};
  const { title, description, slug } = guide;
  const path = `/guides/${slug}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: 'article', siteName: SITE_NAME, locale: 'en_US', url: path, title, description },
  };
}

/** D-223: one guide, drawn like the info pages; its questions and answers also as data for search engines. */
export default async function GuidePage({ params }: { params: Params }): Promise<React.JSX.Element> {
  const guide = guideBySlug((await params).slug);
  if (!guide) notFound();
  const blocks = guide.blocks(await getStorePolicyCached());
  const base = siteUrl();
  const url = `${base}/guides/${guide.slug}`;
  const store = { '@type': 'Organization', name: SITE_NAME, url: `${base}/` };
  return (
    <InfoPage title={guide.title}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdText({
            '@context': 'https://schema.org',
            '@graph': [
              { '@type': 'Article', headline: guide.title, description: guide.description, url, dateModified: guide.updated, author: store, publisher: store },
              faqJsonLd(blocks),
            ],
          }),
        }}
      />
      <InfoBlocks blocks={blocks} />
      <p className="pt-4">
        <Link href="/guides" prefetch={false} className="underline underline-offset-[3px]">
          All guides
        </Link>
      </p>
    </InfoPage>
  );
}
