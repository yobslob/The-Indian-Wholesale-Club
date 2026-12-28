import Link from 'next/link';
import { notFound } from 'next/navigation';

import { displayTitle, formatUsd, priceRange, PRODUCT_TYPE_LABEL, PRODUCT_TYPE_PATH, usableSummary } from '@repo/shared/domain';

import { SaveButton } from '@/features/account/save-button';
import { AddToCart } from '@/features/catalog/add-to-cart';
import { CuratedCard } from '@/features/catalog/curated-card';
import { getProductPageCached, getStorePolicyCached, getWaitingPieceCached } from '@/features/catalog/data';
import { deliveryDaysLabel } from '@/features/catalog/delivery-days';
import { DeliveryNote } from '@/features/catalog/delivery-note';
import { Disclosure } from '@/features/catalog/disclosure';
import { photoNote, ProductDetails, sizeChart } from '@/features/catalog/product-details';
import { ProductGallery } from '@/features/catalog/product-gallery';
import { ProductRow } from '@/features/catalog/product-row';
import { WaitingPieceView } from '@/features/launch/waiting-piece';
import { ReviewsSection } from '@/features/reviews/reviews-section';
import { Happened } from '@/features/shell/happened';
import { worth } from '@/lib/analytics';

import { productJsonLdText, productMetadata } from './product-seo';

import type { Metadata } from 'next';

type Params = Promise<{ region: string; product: string }>;

/** Built on first visit, then served from the cache (PR-1). Unknown slugs 404. */
export async function generateStaticParams(): Promise<{ region: string; product: string }[]> {
  return [];
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { region, product } = await params;
  const page = await getProductPageCached(region, product);
  // E-2a/E-2b: title, summary, canonical, share card (product-seo.tsx)
  if (page) return productMetadata(page);
  // D-240: put away with its state: the page stays for whoever has the link, not for search engines
  const waiting = await getWaitingPieceCached(region, product);
  return waiting ? { title: displayTitle(waiting.name), robots: { index: false } } : {};
}

/**
 * storefront.md §The product page, storefront.md §Direction (D-051): the photos | the buying panel (two even columns on
 * tablets, D-082), then Ratings (once there are any, D-239), Similar items in smaller cards and Curated for you (D-051, D-056). One cached store_product_page() call;
 * its stock is as the page was built, nothing live (§10 Y-3): checkout checks it. A coming-soon piece has no page (Y-9).
 */
export default async function ProductPage({
  params,
}: {
  params: Params;
}): Promise<React.JSX.Element> {
  const { region, product: productSlug } = await params;
  // the policy (STORE_TAG only) carries the delivery days
  const [page, policy] = await Promise.all([getProductPageCached(region, productSlug), getStorePolicyCached()]);
  if (!page) {
    const waiting = await getWaitingPieceCached(region, productSlug);
    if (!waiting) notFound();
    return <WaitingPieceView piece={waiting} />;
  }
  const { product, variants, media, similar, curated, reviews, ships_from_us } = page;
  const chart = sizeChart(product, variants);
  // launch QA B-9: an all lower-case shop title reads in title case (display only; the row is unchanged)
  const name = displayTitle(product.name);
  const food = product.product_type === 'food';
  const days = food
    ? deliveryDaysLabel(policy.food_delivery_days_min, policy.food_delivery_days_max)
    : deliveryDaysLabel(policy.delivery_days_min, policy.delivery_days_max);
  // D-072: from the warehouse, so calendar days, as Shipping & returns says them
  const usDays = deliveryDaysLabel(policy.us_delivery_days_min, policy.us_delivery_days_max)?.replace(' delivery', '') ?? null;

  return (
    <>
      <Happened
        key={product.id}
        name="view_item"
        params={worth([{
          variantId: '',
          productId: product.id,
          productName: name,
          regionName: product.region_name,
          variantLabel: '',
          unitPriceCents: priceRange(variants)?.fromCents ?? product.price_cents,
          quantity: 1,
          productType: product.product_type,
        }])}
      />
      {/* E-2b: schema.org Product + offers and BreadcrumbList (product-seo.ts) */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: productJsonLdText(page) }} />
      <div className="grid items-start gap-[var(--gap)] md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] min-[1100px]:grid-cols-[auto_minmax(0,1fr)]">
        <ProductGallery productId={product.id} media={media} variants={variants} name={name} />
        <aside
          aria-label="Buy"
          className="bg-surface rounded-lg p-[clamp(18px,2.4vw,40px)] md:sticky md:top-[calc(var(--top-h)+20px)]"
        >
          <p className="text-ink-muted flex flex-wrap items-center gap-x-2 text-[15px]">
            {product.region_slug ? (
              <>
                <Link
                  href={`/states/${product.region_slug}`}
                  className="hover:text-ink underline underline-offset-[3px]"
                >
                  {product.region_name}
                </Link>
                <span aria-hidden="true">·</span>
              </>
            ) : null}
            <Link href={PRODUCT_TYPE_PATH[product.product_type]} className="hover:text-ink underline underline-offset-[3px]">
              {PRODUCT_TYPE_LABEL[product.product_type]}
            </Link>
            {product.category_name ? (
              <>
                <span aria-hidden="true">·</span>
                <Link href={`${PRODUCT_TYPE_PATH[product.product_type]}?category=${product.category_slug}`} className="hover:text-ink underline underline-offset-[3px]">
                  {product.category_name}
                </Link>
              </>
            ) : null}
          </p>
          <div className="my-3 flex items-start justify-between gap-4">
            {/* D-140 (L5): 32 – 36 px, two lines at most, so the price and the sizes stay above the fold */}
            <h1 className="product-title line-clamp-3">
              {name}
            </h1>
            <SaveButton productId={product.id} />
          </div>
          {/* D-140 (L4): one plain line; a shop's specs or the description again are not a summary */}
          {usableSummary(product.summary, product.description) ? (
            <p className="text-ink-muted mb-5">{usableSummary(product.summary, product.description)}</p>
          ) : null}
          {variants.length > 0 ? (
            <AddToCart
              product={product}
              variants={variants}
              media={media}
              delivery={<DeliveryNote days={days} fromUs={ships_from_us ? usDays : null} free={policy.free_shipping_min_cents ? formatUsd(policy.free_shipping_min_cents) : null} />}
            />
          ) : (
            <p className="text-ink-muted text-sm">Not available right now.</p>
          )}
          <div className="mt-6">
            <Disclosure title="Details" defaultOpen>
              <ProductDetails product={product} photos={photoNote(media)} variants={variants} />
            </Disclosure>
            {chart ? <Disclosure title="Size chart">{chart}</Disclosure> : null}
          </div>
          <p className="border-line m-0 border-t pt-4 text-[15.5px] font-semibold">
            {/* D-171: a piece made elsewhere (Savana's) says only that it is imported, never "Made in India";
                an India-made piece no longer adds "Imported", so the two lines read differently (D-179) */}
            {product.made_in_india === false
              ? 'Imported'
              : `Made in India${product.region_name ? ` · from ${product.region_name}` : ''}`}
          </p>
        </aside>
      </div>

      <ReviewsSection reviews={reviews} />

      {similar.length > 0 ? (
        <ProductRow
          id="similar"
          title="Similar items"
          products={similar}
          href={`${PRODUCT_TYPE_PATH[product.product_type]}?category=${product.category_slug}`}
          size="sm"
        />
      ) : null}
      <CuratedCard id="curated" products={curated} regionName={product.region_name} />
    </>
  );
}
