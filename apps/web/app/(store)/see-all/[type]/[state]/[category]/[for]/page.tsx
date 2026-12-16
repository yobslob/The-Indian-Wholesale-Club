import { notFound } from 'next/navigation';

import { PRODUCT_TYPE_LABEL, PRODUCT_TYPE_PATH, PRODUCT_TYPES, type ProductType } from '@repo/shared/domain';

import { BrowseByType } from '@/features/catalog/browse-by-type';
import { ANY_STATE, browseHref, parseBrowseQuery, TRADITIONAL_WEAR } from '@/features/catalog/browse-query';
import { getHomeCached } from '@/features/catalog/data';
import { TYPE_EMPTY } from '@/features/catalog/type-toggle';
import { listWords } from '@/lib/seo-categories';

import type { Metadata } from 'next';

type Params = Promise<{ type: string; state: string; category: string; for: string }>;

/**
 * The See all pages, /clothing, /food and /home-and-gifts (D-062, D-106), with their filters (?state=, ?category=,
 * and ?for= women or men on clothing, D-140). next.config.js rewrites each address here (it never shows in the browser), so a page is built once and
 * served from the cache like the state pages (PR-1, D-011) instead of rendered on every request; "all" = no filter.
 * The other filters (price, size, sort, D-136) are read by the page itself in the browser (browse-view.tsx).
 */
export async function generateStaticParams(): Promise<{ type: string; state: string; category: string; for: string }[]> {
  return [
    ...PRODUCT_TYPES.map((t) => ({ type: PRODUCT_TYPE_PATH[t].slice(1), state: 'all', category: 'all', for: 'all' })),
    // D-140: the header's and the tiles' Women and Men
    ...(['women', 'men'] as const).map((w) => ({ type: 'clothing', state: 'all', category: 'all', for: w })),
  ];
}

const typeOf = (slug: string): ProductType | undefined => PRODUCT_TYPES.find((t) => PRODUCT_TYPE_PATH[t] === `/${slug}`);

async function read(params: Params) {
  const p = await params;
  const productType = typeOf(p.type);
  if (!productType) notFound();
  const query = parseBrowseQuery({
    state: p.state === 'all' ? undefined : p.state,
    category: p.category === 'all' ? undefined : p.category,
    for: p.for === 'all' ? undefined : p.for,
  });
  return { productType, query };
}

/** D-195: Clothing from every state is Traditional wear. */
const titleOf = (productType: ProductType, state: string | undefined): string =>
  productType === 'clothing' && state === ANY_STATE ? TRADITIONAL_WEAR : PRODUCT_TYPE_LABEL[productType];

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { productType, query } = await read(params);
  // D-223, D-224: every list has its own title and line for search results: "Sarees from Kerala", "Clothing for women"
  const every = query.state === ANY_STATE;
  const state = query.state && !every ? (await getHomeCached()).regions.find((r) => r.slug === query.state)?.name : undefined;
  const words = listWords(productType, { category: query.category, who: query.who, from: every ? 'every state of India' : state });
  return {
    title: words.title,
    description: words.description,
    // the address customers use, never this route's
    alternates: { canonical: browseHref(productType, query) },
  };
}

export default async function SeeAllPage({ params }: { params: Params }): Promise<React.JSX.Element> {
  const { productType, query } = await read(params);
  return (
    <BrowseByType
      productType={productType}
      title={titleOf(productType, query.state)}
      emptyText={TYPE_EMPTY[productType]}
      query={query}
    />
  );
}
