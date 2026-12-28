import { notFound } from 'next/navigation';

import { PRODUCT_TYPE_LABEL, PRODUCT_TYPE_PATH, PRODUCT_TYPES } from '@repo/shared/domain';

import { BrowseByType } from '@/features/catalog/browse-by-type';
import { browseHref, MOST, PAGE, parseBrowseQuery } from '@/features/catalog/browse-query';
import { TYPE_EMPTY } from '@/features/catalog/type-toggle';
import { listWords } from '@/lib/seo-categories';

import type { Metadata } from 'next';

type Props = { params: Promise<{ type: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

async function read({ params, searchParams }: Props) {
  const { type } = await params;
  const raw = await searchParams;
  const productType = PRODUCT_TYPES.find((t) => PRODUCT_TYPE_PATH[t] === `/${type}`);
  const page = Number(raw.page);
  // no deeper than the data cache goes (browse-query.ts MOST)
  if (!productType || !Number.isInteger(page) || page < 1 || (page - 1) * PAGE >= MOST) notFound();
  return { productType, page, query: parseBrowseQuery(raw) };
}

/** /food?category=sweets&page=2: the list's next 24 (D-247). What "Show more" opens where there is no JavaScript. */
export async function generateMetadata(props: Props): Promise<Metadata> {
  const { productType, page, query } = await read(props);
  const words = listWords(productType, { category: query.category, who: query.who });
  const href = browseHref(productType, query);
  return {
    title: page > 1 ? `${words.title}, page ${page}` : words.title,
    description: words.description,
    alternates: { canonical: page > 1 ? `${href}${href.includes('?') ? '&' : '?'}page=${page}` : href },
  };
}

export default async function SeeMorePage(props: Props): Promise<React.JSX.Element> {
  const { productType, page, query } = await read(props);
  return <BrowseByType productType={productType} title={PRODUCT_TYPE_LABEL[productType]} emptyText={TYPE_EMPTY[productType]} query={query} pageNumber={page} />;
}
