import { siteUrl, supportEmail } from './env';
import { SITE_NAME, SITE_SHORT_NAME } from './site';

import type { Block, InfoPolicy, Inline } from '@repo/shared/info';

/**
 * schema.org data for search engines and AI assistants (D-223), only of what the page itself says; the numbers from
 * store_policy() (D-008).
 */
export type Json = string | number | boolean | null | undefined | Json[] | { [key: string]: Json };

/** The JSON-LD element's text; `<` is escaped so no text can close the script. */
export const jsonLdText = (data: Json): string => JSON.stringify(data).replace(/</g, '\\u003c');

const words = (parts: readonly Inline[]): string =>
  parts.map((part) => (typeof part === 'string' ? part : 'strong' in part ? part.strong : 'here' in part ? part.here : part.link)).join('');

/** Blocks as plain text, for an answer's `text`. */
export const blocksText = (blocks: readonly Block[]): string =>
  blocks
    .flatMap((b) => {
      if (b.kind === 'h') return [b.text];
      if (b.kind === 'p') return [words(b.parts)];
      if (b.kind === 'qa') return b.items.flatMap((i) => [i.q, blocksText(i.a)]);
      return b.items.map(words);
    })
    .join(' ');

/** A page's questions and answers as a FAQPage, or undefined when it has none. */
export function faqJsonLd(blocks: readonly Block[]): Json {
  const items = blocks.flatMap((b) => (b.kind === 'qa' ? b.items : []));
  if (items.length === 0) return undefined;
  return {
    '@type': 'FAQPage',
    mainEntity: items.map((i) => ({ '@type': 'Question', name: i.q, acceptedAnswer: { '@type': 'Answer', text: blocksText(i.a) } })),
  };
}

/**
 * D-225: returns are collected in every country. Google takes at most 50 here, so the ones most shoppers are in; the words on
 * Shipping & returns speak for the rest. Only open countries (South Korea closed, D-232).
 */
const RETURN_COUNTRIES = 'US CA GB AU NZ IE SG AE QA KW OM BH SA DE FR NL BE AT CH IT ES PT SE NO DK FI PL CZ JP HK MY TH MU ZA KE FJ TT GY LK NP'.split(' ');

/** Clothing can come back for a change of mind within the last return window; food can't (Shipping & returns says so). */
export function returnPolicy(type: string, policy: InfoPolicy): Json {
  const days = policy.return_tiers.at(-1)?.days;
  const base = { '@type': 'MerchantReturnPolicy', applicableCountry: RETURN_COUNTRIES };
  if (type === 'food') return { ...base, returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted' };
  if (type !== 'clothing' || !days) return undefined;
  return { ...base, returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow', merchantReturnDays: days };
}

/** Home's: who IWC is, for the knowledge panel and for an assistant asked "what is the Indian Wholesale Club". */
export function storeJsonLd(countries: readonly string[] = []): Json {
  const base = siteUrl();
  const email = supportEmail();
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'OnlineStore',
        '@id': `${base}/#store`,
        name: SITE_NAME,
        alternateName: [SITE_SHORT_NAME, 'Indian Wholesale Club'],
        url: `${base}/`,
        logo: `${base}/images/logo.png`,
        description: 'An online store for clothing, food and home & gifts from every state of India, delivered to the US and most of the world.',
        // ISO codes: the whole list in about 1 KB (D-224)
        ...(countries.length ? { areaServed: countries.map((c) => c.toUpperCase()) } : {}),
        ...(email ? { email, contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email } } : {}),
      },
      { '@type': 'WebSite', '@id': `${base}/#site`, name: SITE_NAME, url: `${base}/`, inLanguage: 'en-US', publisher: { '@id': `${base}/#store` } },
    ],
  };
}
