import { getCountriesCached, getHomeCached, getLaunchCached, getPickedCached, getStorePolicyCached } from '@/features/catalog/data';
import { ProductRow } from '@/features/catalog/product-row';
import { CategoryTiles } from '@/features/home/category-tiles';
import { CookAtHome } from '@/features/home/cook-at-home';
import { DeliveryBand } from '@/features/home/delivery-band';
import { FirstOrderBand } from '@/features/home/first-order-band';
import { HomeHero } from '@/features/home/home-hero';
import { UNDER_5 } from '@/features/home/home-words';
import { LazyPickHome } from '@/features/home/lazy-sections';
import { UnderFiveRow } from '@/features/home/under-five';
import { WearAlbum } from '@/features/home/wear-album';
import { LaunchPoster } from '@/features/launch/launch-hero';
import { boardFont } from '@/features/regions/directory-fonts';
import { jsonLdText, storeJsonLd } from '@/lib/json-ld';
import { SITE_NAME } from '@/lib/site';

import type { Metadata } from 'next';

// E-2a: the domain's address for Home (metadataBase in app/layout.tsx), so the old vercel.app copy never competes
// D-223: the title a search result shows; Claude's draft (D-019)
export const metadata: Metadata = {
  // D-233: "most of the world", as every page says: not every country is open (D-232)
  title: { absolute: `${SITE_NAME}: Indian clothing, food and gifts, delivered to most of the world` },
  alternates: { canonical: '/' },
};

/**
 * Home (docs/brand.md §Home): the slides and the four ways in, Under $5 (D-250), the store by
 * category, Cook at home, Traditional Wear, what is just in to wear, Pick your home, the first order's offer, and how buying works. A state's opening
 * stands above it all while an admin shows it (D-240). One cached store_home() call (PR-1, PR-2), all server-rendered: no part
 * of Home waits for a script.
 */
export default async function HomePage(): Promise<React.JSX.Element> {
  const [home, policy, countries, launch, picked] = await Promise.all([
    getHomeCached(),
    getStorePolicyCached(),
    getCountriesCached(),
    getLaunchCached(),
    getPickedCached(UNDER_5).catch(() => []), // then the cheapest stand in
  ]);

  return (
    <div data-bleed="" data-home="">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(storeJsonLd(countries.map((c) => c.code))) }} />
      {launch.launch ? <LaunchPoster launch={launch.launch} /> : null}
      <HomeHero />
      <div className="px-[var(--gut)]">
        <UnderFiveRow picked={picked} cheapest={home.under_5} />
        {/* a ranking of real orders: hidden until there are enough to be one */}
        {home.most_ordered.length >= 4 ? <ProductRow id="most-ordered" title="On its way to someone this week" products={home.most_ordered} /> : null}
        <CategoryTiles categories={home.categories} />
        <CookAtHome recipes={home.recipes} />
        <WearAlbum album={home.album} categories={home.categories} />
        <ProductRow id="new-clothing" title="Just in, to wear" products={home.just_listed_types.clothing ?? []} href="/clothing?sort=new" />
      </div>

      {/* as it first stood, straight after the clothes (D-247) */}
      <section id="pick" aria-labelledby="pick-home" className="px-[var(--gut)] py-[clamp(28px,3.4vw,56px)]">
        <div className="mb-[clamp(18px,2vw,28px)]">
          <h2 id="pick-home" className={`${boardFont.className} text-[clamp(26px,2.2vw,38px)] font-medium leading-tight tracking-[-0.025em]`} data-reveal="">
            Pick your home
          </h2>
          <p className="text-ink-muted mt-1.5 text-sm">All 28 states and 8 union territories. Find yours on the map or by name.</p>
        </div>
        <LazyPickHome
          launch={launch}
          // only what the map and stamps read: the greetings and taglines stay out of the page
          regions={home.regions.map(({ slug, name, is_live, accent_color, hero_image_path }) => ({ slug, name, is_live, accent_color, hero_image_path }))}
        />
      </section>

      <div className="px-[var(--gut)]">
        <FirstOrderBand />
        <DeliveryBand band={home.band} policy={policy} />
      </div>
    </div>
  );
}
