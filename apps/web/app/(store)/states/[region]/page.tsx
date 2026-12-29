import { notFound } from 'next/navigation';

import { PRODUCT_TYPES } from '@repo/shared/domain';

import { inStatePage, PAGE, parseBrowseQuery, toBrowseFilter } from '@/features/catalog/browse-query';
import { browseStateCached, getHomeCached, getLaunchCached, getRegionHeadCached, getStateOwnCached, getStateShelfCached } from '@/features/catalog/data';
import { CLOSED, LAUNCH, openingTime } from '@/features/launch/words';
import { StatePage } from '@/features/regions/state-page';
import { biggestType, crossSection } from '@/features/regions/state-shelves';
import { storyOf } from '@/features/regions/stories';
import { Happened } from '@/features/shell/happened';
import { DELIVERED } from '@/lib/seo-categories';
import { SITE_NAME } from '@/lib/site';

import { sharePhoto } from './[product]/product-seo';

import type { Metadata } from 'next';

type Params = Promise<{ region: string }>;

/** A state page's reads, all cached: its head and its first type's first 24 cards (D-157). */
async function regionReads(slug: string) {
  const story = storyOf(slug);
  const [page, { closed, launch }, own] = await Promise.all([getRegionHeadCached(slug), getLaunchCached(), getStateOwnCached(slug)]);
  if (!page) return null;
  // the cards of the row its page starts with: its story's, and one of each kind where nobody chose
  const shelf = await getStateShelfCached(slug, [...new Set([...(story?.start?.picks ?? []), ...crossSection(own)])]);
  // D-240: closed by an admin: its own pieces wait, the ones from all of India stay
  const isClosed = closed.includes(slug);
  const opensAt = launch?.slug === slug && !launch.open ? launch.opens_at : null;
  const counts = page.type_counts;
  // what its story leads with, else what the state itself has most of, else the first type there is anything of
  const wanted = story?.first ?? biggestType(shelf.kinds);
  const firstType = (wanted && counts[wanted] > 0 ? wanted : PRODUCT_TYPES.find((t) => counts[t] > 0)) ?? 'clothing';
  const query = inStatePage(parseBrowseQuery({}), slug, firstType);
  const initial =
    page.region.is_live && !isClosed && counts[firstType] > 0
      ? await browseStateCached({ ...toBrowseFilter(firstType, query, 0, PAGE), regionSlug: slug })
      : null;
  return { page, shelf, own, story, firstType, query, initial, isClosed, opensAt };
}

/** The 36 region pages are built ahead of time and refreshed from the cache (PR-1). */
export async function generateStaticParams(): Promise<{ region: string }[]> {
  // A page that fails to build fails the whole deploy, with no way to skip it: a busy database did so twice on
  // 2026-10-31 (statement timeouts while the sourcing runner was adding listings). So each page's reads are made here
  // first, two states at a time, which fills the cache its build then reads; a state whose reads fail is left out and
  // built on its first visit instead. A failed read has already waited a minute for the database
  // (data.ts), so the states after it are left out unread: this list has 240 s, not a minute for each of 36 states.
  try {
    const { regions } = await getHomeCached();
    const built: { region: string }[] = [];
    for (let i = 0; i < regions.length; i += 2) {
      const group = regions.slice(i, i + 2);
      const read = await Promise.all(group.map((r) => regionReads(r.slug).then(() => true, () => false)));
      built.push(...group.filter((_, j) => read[j]).map((r) => ({ region: r.slug })));
      if (read.includes(false)) break;
    }
    return built;
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const [page, { closed, launch }] = await Promise.all([getRegionHeadCached((await params).region), getLaunchCached()]);
  if (!page) return {};
  // E-2a/E-2b: canonical on the domain, the state's line as its description, its main photo for link previews
  const { name, slug, tagline, hero_image_path } = page.region;
  // D-223: what a search result says; the state's own line when it has one, else Claude's draft (D-019)
  const isClosed = closed.includes(slug);
  const opens = launch?.slug === slug && !launch.open ? LAUNCH.opens(openingTime(launch.opens_at)) : null;
  const title = isClosed ? `${name}: coming soon` : `${name}: clothing, food and gifts`;
  const description = isClosed
    ? [CLOSED.head(name), opens ? `${opens}.` : null, tagline].filter(Boolean).join(' ')
    : (tagline ?? `Clothing, food and gifts from ${name}. ${DELIVERED}`);
  // D-240: the link a state's opening is shared by has a picture of its own; any other state its main photo
  const photo = launch?.slug === slug ? `/share/states/${slug}?v=${launch.open ? 'open' : 'soon'}` : sharePhoto(hero_image_path);
  const images = photo ? [{ url: photo, alt: name }] : undefined;
  return {
    title,
    description,
    alternates: { canonical: `/states/${slug}` },
    openGraph: { type: 'website', siteName: SITE_NAME, locale: 'en_US', url: `/states/${slug}`, title, description, images },
    twitter: { card: photo ? 'summary_large_image' : 'summary', title, description, images: photo ? [photo] : undefined },
  };
}

export default async function RegionPage({ params }: { params: Params }): Promise<React.JSX.Element> {
  const reads = await regionReads((await params).region);
  if (!reads) notFound();
  const { page, shelf, own, story, firstType, query, initial, isClosed, opensAt } = reads;
  const { region } = page;
  // the same cached answer Home reads: no query of this page's own
  const home = region.is_live ? null : await getHomeCached();
  const meanwhile = home ? { states: home.regions.filter((r) => r.is_live).slice(0, 4), arrivals: home.just_listed_types.clothing ?? [] } : undefined;
  return (
    <>
      <Happened key={region.slug} name="view_state" params={{ state: region.slug, open: region.is_live }} />
      <StatePage head={page} shelf={shelf} own={own} story={story} firstType={firstType} query={query} initial={initial} isClosed={isClosed} opensAt={opensAt} meanwhile={meanwhile} />
    </>
  );
}
