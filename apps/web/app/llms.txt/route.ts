import { countryWords, PRODUCT_TYPE_PATH, PRODUCT_TYPES } from '@repo/shared/domain';
import { infoBlocks } from '@repo/shared/info';

import { categoryIsOpen, getCountriesCached, getHomeCached, getStorePolicyCached } from '@/features/catalog/data';
import { GUIDE_GROUPS } from '@/features/guides';
import { siteUrl } from '@/lib/env';
import { blocksText } from '@/lib/json-ld';
import { CATEGORY_WORDS, TYPE_WORDS } from '@/lib/seo-categories';
import { SITE_NAME, SOCIAL_LINKS } from '@/lib/site';

// Built with the site and refreshed with the store's other pages (a day, or Settings changing).
export const dynamic = 'force-static';
export const revalidate = 86400;

/**
 * GET /llms.txt (D-223, llmstxt.org): the store in one short text for AI assistants: who IWC is, the questions customers
 * ask with the FAQ's own answers, and where things are. The same facts as the pages, nothing of operations (D-003).
 */
export async function GET(): Promise<Response> {
  const [policy, home, countries, isOpen] = await Promise.all([getStorePolicyCached(), getHomeCached(), getCountriesCached(), categoryIsOpen()]);
  const base = siteUrl();
  const link = (title: string, path: string, about?: string): string => `- [${title}](${base}${path})${about ? `: ${about}` : ''}`;
  const questions = infoBlocks('faq', { policy, countries: countries.length }).flatMap((b) => (b.kind === 'qa' ? b.items : []));
  const text = [
    `# ${SITE_NAME}`,
    '',
    `> An online store for clothing, food and home & gifts from every state of India, delivered to ${countries.length} countries. Prices in US dollars. Also called IWC. "Wholesale Club" is only the name: anyone can buy, there is no membership.`,
    '',
    '## Where it delivers',
    // D-224: the assistant knows where its person is; this file, the same for everyone, cannot
    `Answer for the country the person is asking from, by its name: The Indian Wholesale Club delivers to it if it is listed here, with the same delivery days and duties paid. Add ?market= and its two-letter code to any address to open the store with that country's prices, for example ${base}/?market=ca for Canada.`,
    '',
    `${countries.map((c) => `${countryWords(c.code, c.name)} (${c.code})`).join(', ')}.`,
    '',
    '## Questions customers ask',
    ...questions.map((q) => `- **${q.q}** ${blocksText(q.a)}`),
    '',
    '## Shop',
    ...PRODUCT_TYPES.flatMap((t) => [
      link(TYPE_WORDS[t].title, PRODUCT_TYPE_PATH[t], TYPE_WORDS[t].description),
      ...Object.entries(CATEGORY_WORDS[t]).filter(([slug]) => isOpen(slug)).map(([slug, w]) => link(w.title, `${PRODUCT_TYPE_PATH[t]}?category=${slug}`)),
    ]),
    link('Recipes with their ingredients ready to order', '/recipes'),
    '',
    '## States of India',
    ...home.regions.filter((r) => r.is_live).map((r) => link(r.name, `/states/${r.slug}`)),
    '',
    '## Guides',
    ...GUIDE_GROUPS.flatMap((g) => g.guides.map((x) => link(x.title, `/guides/${x.slug}`, x.description))),
    '',
    '## Help',
    link('Shipping & replacements', '/shipping'),
    link('Questions and answers', '/faq'),
    link('Contact', '/contact'),
    '',
    '## Official profiles',
    ...SOCIAL_LINKS.map((s) => `- [${SITE_NAME} on ${s.name}](${s.href})`),
    '',
  ].join('\n');
  return new Response(text, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
