import {
  displayTitle,
  hasCopies,
  optionPriceLabel,
  photoJpegUrl,
  priceRange,
  PRODUCT_TYPE_LABEL,
  PRODUCT_TYPE_PATH,
  productPath,
  usableSummary,
} from '@repo/shared/domain';

import { siteUrl } from '@/lib/env';
import { jsonLdText, returnPolicy, type Json } from '@/lib/json-ld';
import { mediaUrl, SITE_NAME } from '@/lib/site';

import type { ProductPage } from '@repo/db/store';
import type { InfoPolicy } from '@repo/shared/info';
import type { Metadata } from 'next';

/**
 * E-2a/E-2b: a product page's metadata and JSON-LD, from what the page itself shows: its title (displayTitle), summary,
 * main photo, option prices and stock, its state or type. Nothing about where a piece is sourced, no shop and no brand
 * (D-003); the origin only as the page says it, "Made in India" unless the piece is marked imported (D-004, D-171).
 */

/** The main photo as the page's JPEG copy (link previews can't read AVIF), on the site's own address. */
export function sharePhoto(storagePath: string | null | undefined): string | null {
  if (!storagePath) return null;
  const url = mediaUrl(storagePath);
  return hasCopies(url) ? photoJpegUrl(url, 1200) : url;
}

/** Integer cents as a decimal string, without floating point (CLAUDE.md rule 5). */
export const centsToDecimal = (cents: number): string =>
  `${Math.floor(cents / 100)}.${String(Math.abs(cents) % 100).padStart(2, '0')}`;

export function productMetadata(page: ProductPage): Metadata {
  const { product, variants, media } = page;
  const title = displayTitle(product.name);
  const summary = usableSummary(product.summary, product.description) ?? undefined;
  const path = productPath(product.region_slug, product.slug);
  const photo = sharePhoto(product.primary_image_path ?? media[0]?.storage_path);
  const price = optionPriceLabel(variants);
  const shareText = [price, summary].filter(Boolean).join(' · ') || undefined;
  const images = photo ? [{ url: photo, alt: title }] : undefined;
  return {
    title,
    description: summary,
    alternates: { canonical: path },
    openGraph: { type: 'website', siteName: SITE_NAME, locale: 'en_US', url: path, title, description: shareText, images },
    twitter: { card: photo ? 'summary_large_image' : 'summary', title, description: shareText, images: photo ? [photo] : undefined },
  };
}

/**
 * One offer at the price the page opens with: the lowest in stock, "From $x" when the options differ (D-223). Google's
 * shopping listings take no AggregateOffer for one shop's own options, and the Merchant file says this same price.
 */
function offer(page: ProductPage, url: string, policy: InfoPolicy | null): Json {
  const price = priceRange(page.variants);
  if (!price) return undefined;
  return {
    '@type': 'Offer',
    url,
    priceCurrency: 'USD',
    price: centsToDecimal(price.fromCents),
    availability: page.variants.some((v) => v.available > 0) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    itemCondition: 'https://schema.org/NewCondition',
    seller: { '@type': 'Organization', name: SITE_NAME },
    hasMerchantReturnPolicy: policy ? returnPolicy(page.product.product_type, policy) : undefined,
  };
}

/** Approved reviews, as the page shows them; nothing while there are none or in the demo round (D-078). */
function reviews({ reviews: r }: ProductPage): { [key: string]: Json } {
  const real = r.items.filter((i) => !i.is_demo);
  if (r.count === 0 || r.average === null || real.length !== r.items.length) return {};
  return {
    aggregateRating: { '@type': 'AggregateRating', ratingValue: r.average, reviewCount: r.count },
    review: real.slice(0, 3).map((i) => ({
      '@type': 'Review',
      reviewRating: { '@type': 'Rating', ratingValue: i.rating },
      author: { '@type': 'Person', name: i.display_name },
      datePublished: i.created_at.slice(0, 10),
      reviewBody: i.body,
    })),
  };
}

/** schema.org Product (with its offers) and BreadcrumbList, as absolute URLs on the domain. */
export function productJsonLd(page: ProductPage, base: string = siteUrl(), policy: InfoPolicy | null = null): Json {
  const { product, media } = page;
  const url = `${base}${productPath(product.region_slug, product.slug)}`;
  const title = displayTitle(product.name);
  // the main photo alone: each JPEG is made on our server the first time a crawler asks for it
  const photo = sharePhoto(product.primary_image_path ?? media[0]?.storage_path);
  const parent = product.region_slug
    ? { name: product.region_name ?? product.region_slug, item: `${base}/states/${product.region_slug}` }
    : { name: PRODUCT_TYPE_LABEL[product.product_type], item: `${base}${PRODUCT_TYPE_PATH[product.product_type]}` };
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        '@id': `${url}#product`,
        name: title,
        url,
        description: usableSummary(product.summary, product.description) ?? undefined,
        image: photo ? [`${base}${photo}`] : undefined,
        sku: product.id,
        category: product.category_name,
        countryOfOrigin: product.made_in_india === false ? undefined : { '@type': 'Country', name: 'India' },
        offers: offer(page, url, policy),
        ...reviews(page),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${base}/` },
          { '@type': 'ListItem', position: 2, ...parent },
          { '@type': 'ListItem', position: 3, name: title, item: url },
        ],
      },
    ],
  };
}

/** The JSON-LD element's text; `<` is escaped so no product text can close the script. */
export const productJsonLdText = (page: ProductPage, base?: string, policy?: InfoPolicy): string =>
  jsonLdText(productJsonLd(page, base, policy ?? null));
