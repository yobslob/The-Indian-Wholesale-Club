import { siteUrl } from '@/lib/env';

import type { MetadataRoute } from 'next';

/**
 * What nobody should find in a search: one person's own pages, and the store's own data calls. Everything else is open to
 * every crawler (D-224, the founder: "we should be giving access to everything on our website to crawlers for maximum
 * discoverability"): the lists with their filters, the search, and AI companies' and SEO tools' crawlers too, which
 * D-189 and D-223 kept out. Pages draw their further cards from the four calls under ALLOWED_DATA.
 */
const PRIVATE = ['/account', '/checkout', '/cart', '/orders', '/api/'];
const ALLOWED_DATA = ['/api/browse', '/api/card-options', '/api/goes-well', '/api/country'];

/**
 * They read the same pages, at most one every few seconds, so a walk of the whole catalogue never falls on the database in
 * one burst (monitoring.md §1). Google ignores the line and paces itself; the search and assistants' crawlers have none.
 */
const PACED = ['GPTBot', 'CCBot', 'ClaudeBot', 'Bytespider', 'Amazonbot', 'meta-externalagent', 'AhrefsBot', 'SemrushBot', 'MJ12bot', 'DotBot', 'DataForSeoBot', 'PetalBot'];
const SECONDS = 5;

/**
 * Admin is deliberately NOT listed here: naming it would advertise it (D-006).
 * Admin pages send noindex (header + meta) instead.
 */
export default function robots(): MetadataRoute.Robots {
  const open = { allow: ['/', ...ALLOWED_DATA], disallow: PRIVATE };
  return {
    rules: [
      { userAgent: '*', ...open },
      { userAgent: PACED, ...open, crawlDelay: SECONDS },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
