import { DELIVERY_AREA } from '@repo/shared/domain';

import { siteUrl, supportEmail } from './env';
import { SITE_NAME, SITE_SHORT_NAME, SOCIAL_LINKS } from './site';

import type { Block, Inline } from '@repo/shared/info';

/**
 * schema.org data for search engines and AI assistants (D-223), only of what the page itself says; the numbers from
 * store_policy() (D-008).
 */
export type Json = string | number | boolean | null | undefined | Json[] | { [key: string]: Json };

/** The JSON-LD element's text; `<` is escaped so no text can close the script. */
export const jsonLdText = (data: Json): string => JSON.stringify(data).replace(/</g, '\\u003c');

const words = (parts: readonly Inline[]): string =>
  parts.map((part) => (typeof part === 'string' ? part : 'strong' in part ? part.strong : 'here' in part ? part.here : 'money' in part ? part.money : part.link)).join('');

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
        description: `An online store for clothing, food and home & gifts from every state of India, delivered to ${DELIVERY_AREA}.`,
        // D-258: these profiles and this store are one brand; the footer links to the same four
        sameAs: SOCIAL_LINKS.map((s) => s.href),
        // ISO codes: the whole list in about 1 KB (D-224)
        ...(countries.length ? { areaServed: countries.map((c) => c.toUpperCase()) } : {}),
        ...(email ? { email, contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email } } : {}),
      },
      { '@type': 'WebSite', '@id': `${base}/#site`, name: SITE_NAME, url: `${base}/`, inLanguage: 'en-US', publisher: { '@id': `${base}/#store` } },
    ],
  };
}
