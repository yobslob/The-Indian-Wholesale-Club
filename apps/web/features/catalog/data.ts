import 'server-only';

import { unstable_cache } from 'next/cache';
import { cache } from 'react';

import {
  browseProducts,
  getCountries,
  getOpenCategories,
  getHome,
  getLaunch,
  getProductPage,
  getRecipe,
  getRecipes,
  getRecipeTools,
  getRegionHead,
  getPickedCards,
  getStateOwn,
  getStateShelf,
  getStorePolicy,
  getWaitingPiece,
  isDemoStore,
  listProductPaths,
  NO_LAUNCH,
  searchPage,
  type BrowseFilter,
  type SearchFilter,
  type StoreLaunch,
} from '@repo/db/store';

import { storeClient } from '@/lib/supabase/store';

import { TRADITIONAL_WEAR } from './browse-query';
import { usefulSizes } from './size-facet';
import { slimCards } from './slim-cards';

/**
 * Cached storefront reads (engineering.md PR-1, PR-2): one store_* round trip per page, shared across visitors.
 * Every entry carries STORE_TAG (admin changes refresh everything) and the tag of its own page, so a sale refreshes
 * only the pages whose stock numbers moved (revalidate.ts, §Caching). Otherwise entries refresh after
 * STORE_REVALIDATE_SECONDS.
 */
export const STORE_TAG = 'store';
// D-189: a day (an hour since D-171). Every page visited after its fallback is rebuilt and written again, changed or
// not; sales, cancels and admin changes still refresh their pages at once. What waits for the fallback: a price the
// sourcing runner moved (checkout always charges and checks the current one).
export const STORE_REVALIDATE_SECONDS = 86_400;

export const homeTag = 'store:home';
export const regionTag = (regionSlug: string): string => `store:region:${regionSlug}`;
export const productTag = (regionSlug: string, productSlug: string): string =>
  `store:product:${regionSlug}/${productSlug}`;
/** Every state page, for an all-India piece that sits on all of them (D-121, D-145). */
export const regionsTag = 'store:regions';
/** The See all pages and the sitemap: whatever lists every listing (D-145). */
export const listingsTag = 'store:listings';
/** D-203: the recipe shelf (and the sitemap's recipes), and one recipe's page. */
export const recipesTag = 'store:recipes';
export const recipeTag = (slug: string): string => `store:recipe:${slug}`;

/**
 * Part of every cache key. Bump it whenever a store_* result changes shape (a migration adds a field): cached
 * entries outlive deployments (Vercel's data cache, .next/cache locally), and an old entry would reach a page
 * that expects the new field. Last change: store_browse's sizes and prices, store_home's just_listed_types (D-136).
 */
// v16: store_browse adds 'wears' and the For filter; v17: cards carry their options; v18: Home's band (D-140);
// v19: store_browse's drawer (D-144); v20: cards keep their options out of the cache and the page (D-145);
// v21: the product carries made_in_india (D-171); v22: the simple store's Home, cards and policy (D-187);
// v23: store_browse's sub-categories, the product's pack, Home's tiles (D-191); v24: store_recipes' words (D-216; v23's
// entries reached the recipe search without them and /search?q= failed on 2026-12-02), D-218's names and faiths;
// v25: store_browse's groups and hand-set traditions (D-247)
const SHAPE = 'v25';

/**
 * During a deploy's build only: a read past the database's 3 s limit waits and tries again. Next's own retries (a page
 * up to 3 times) come straight after each other, all inside one busy spell, and a page that fails them fails the whole
 * deploy (2026-11-04, three times). 5 + 15 + 30 s spread each attempt over about a minute, three minutes in all, inside
 * the build's 240 s for one attempt (next.config.js). A customer's request never waits here: it fails fast and the page asks again.
 */
const BUILDING = process.env.NEXT_PHASE === 'phase-production-build';
const BUILD_WAITS_MS = [5_000, 15_000, 30_000];
const STATEMENT_TIMEOUT = '57014';

async function patientInBuild<T>(load: () => Promise<T>): Promise<T> {
  if (!BUILDING) return load();
  for (const wait of BUILD_WAITS_MS) {
    try {
      return await load();
    } catch (error) {
      if ((error as { code?: string }).code !== STATEMENT_TIMEOUT) throw error;
      console.warn(`Database busy (statement timeout) during the build: trying again in ${wait / 1000} s`);
      await new Promise((done) => setTimeout(done, wait));
    }
  }
  return load();
}

const cached = <T>(key: string[], tags: string[], load: () => Promise<T>): Promise<T> =>
  unstable_cache(async () => slimCards(await patientInBuild(load)), [...key, SHAPE], { tags: [STORE_TAG, ...tags], revalidate: STORE_REVALIDATE_SECONDS })();

// v2: Home's album (D-113); a new key so no entry cached before it (without the album) is read back. v3: its recipe
// (D-203), only Home's own entry read again.
export const getHomeCached = () => cached(['store-home-v4'], [homeTag], () => getHome(storeClient()));

/** D-250: Home's Under $5, refreshed with Home; its slugs are in the key, so a changed list is read at once. */
export const getPickedCached = (slugs: readonly string[]) =>
  cached(['store-picked', slugs.join(',')], [homeTag], () => getPickedCards(storeClient(), slugs));

/** D-203: the shelf, refreshed when a recipe is published, changed or its kit's pieces change (features/admin/refresh-recipes.ts). */
export const getRecipesCached = () => cached(['store-recipes'], [recipesTag], () => getRecipes(storeClient()));

/**
 * One recipe's page; null when it isn't live. The title and the page share one read (React's cache). Its own key since
 * D-229's choices: an entry cached without them would break the kit, and SHAPE would read every page again.
 */
export const getRecipeCached = cache((slug: string) =>
  cached(['store-recipe', 'choices', slug], [recipeTag(slug)], () => getRecipe(storeClient(), slug)),
);

/** D-254: the tools' listings, one entry for every recipe page. None (or a database without the migration yet): no tools shown. */
export const getRecipeToolsCached = cache(() =>
  cached(['store-recipe-tools'], [listingsTag], () => getRecipeTools(storeClient())).catch(() => []),
);

/** D-157: a state's page head (no card lists), refreshed like the region page with the state. */
export const getRegionHeadCached = (regionSlug: string) =>
  cached(['store-region-head', regionSlug], [regionsTag, regionTag(regionSlug)], () =>
    getRegionHead(storeClient(), regionSlug),
  );

// React's cache: the page's title (generateMetadata) and the page share one read. unstable_cache alone let both miss
// at once, so a product page built for the first time called store_product_page twice (measured 2026-11-03).
export const getProductPageCached = cache((regionSlug: string, productSlug: string) =>
  cached(['store-product-page', regionSlug, productSlug], [productTag(regionSlug, productSlug)], () =>
    getProductPage(storeClient(), regionSlug, productSlug),
  ),
);

/** D-247: the pieces a state's story names and the kinds it has itself, refreshed with the state. The story is part of the key. */
export const getStateShelfCached = (regionSlug: string, slugs: string[]) =>
  cached(['store-state-shelf', regionSlug, slugs.join(',')], [regionTag(regionSlug)], () => getStateShelf(storeClient(), regionSlug, slugs));

/** D-253: a state's newest own pieces, only to know its kinds and picture them; refreshed with the state. */
export const getStateOwnCached = (regionSlug: string) =>
  cached(['store-state-own', regionSlug], [regionTag(regionSlug)], () => getStateOwn(storeClient(), regionSlug));

/**
 * See all pages and their filters (/api/browse, D-136): light cards without stock, so a sale never has to refresh
 * them (only STORE_TAG). One entry per filter set and page.
 */
const browseKey = (filter: BrowseFilter): string[] => [
  filter.productType,
  filter.regionSlug ?? '',
  filter.categorySlug ?? '',
  filter.subSlug ?? '',
  String(filter.minCents ?? ''),
  String(filter.maxCents ?? ''),
  (filter.sizes ?? []).join('|'),
  filter.sort ?? 'new',
  filter.forWho ?? '',
  String(filter.offset ?? 0),
  String(filter.limit ?? 24),
];

/** store_browse() with its Size / Pack list kept to the sizes worth a filter (size-facet.ts), before it is cached. */
const browseRead = async (filter: BrowseFilter) =>
  usefulSizes(await browseProducts(storeClient(), filter), filter.sizes);

export const browseCached = (filter: BrowseFilter) =>
  cached(['store-browse', ...browseKey(filter)], [listingsTag], () => browseRead(filter));

/**
 * The endless scroll's pages past the first 480 cards (2026-10-30): read straight from the database, not stored in the
 * data cache, so a shopper scrolling deep never adds page-cache writes (D-145); the CDN still keeps each answer.
 */
export const browseFresh = async (filter: BrowseFilter) => slimCards(await browseRead(filter));

/**
 * D-157: a state page's own inventory (each type's first cards): refreshed with its state, like the state page was
 * before, so a sale shows "Sold out" on the state's page at once (revalidate.ts). Its own entries: See all's stay as
 * they are. One more data-cache entry per type when a state's piece sells; no extra page.
 */
export const browseStateCached = (filter: BrowseFilter & { regionSlug: string }) =>
  cached(
    ['store-browse-state', ...browseKey(filter)],
    [listingsTag, regionsTag, regionTag(filter.regionSlug)],
    () => browseRead(filter),
  );

/**
 * D-240: the closed states and the state that opens next: one small answer every page shares, refreshed with STORE_TAG (closing
 * or opening a state, saving the launch). A failed read (a database without the migration yet) is "none", never a broken page.
 */
export const getLaunchCached = cache(
  (): Promise<StoreLaunch> => cached(['store-launch'], [], () => getLaunch(storeClient())).catch(() => NO_LAUNCH),
);

/** D-240: asked only when a product page finds no piece on sale: one that waits for its state says Sold out. */
export const getWaitingPieceCached = cache((regionSlug: string, productSlug: string) =>
  cached(['store-waiting-piece', regionSlug, productSlug], [productTag(regionSlug, productSlug)], () =>
    getWaitingPiece(storeClient(), regionSlug, productSlug),
  ).catch(() => null),
);

/** Demo mode (D-078): the banner on every store page. Refreshed with STORE_TAG or within the day (STORE_REVALIDATE_SECONDS). */
export const isDemoStoreCached = () => cached(['store-demo'], [], () => isDemoStore(storeClient()));

/** The Shipping & returns page's numbers (migration 27); a settings save refreshes it with STORE_TAG. */
// v4: Singapore's rate (D-243); a new key, so only this entry is read again
export const getStorePolicyCached = () => cached(['store-policy-v4'], [], () => getStorePolicy(storeClient()));

/** D-233: only the info pages read it, so saving the business details refreshes them and no other page. */
export const businessTag = 'store:business';
export const getBusinessCached = () =>
  cached(['store-business'], [businessTag], async () => (await getStorePolicy(storeClient())).business);

/** D-208: the countries IWC sells in, for the pages that say so (D-224); Admin → Countries refreshes it with STORE_TAG or the day does. */
export const getCountriesCached = () => cached(['store-countries'], [], () => getCountries(storeClient()));

/** D-257: the categories on sale; the admin's switch refreshes it with STORE_TAG. */
const openCategoriesCached = () => cached(['store-open-categories'], [], () => getOpenCategories(storeClient()));
/** Whether a category's address leads somewhere: a group (Traditional Wear) always does, and a failed read hides nothing. */
export async function categoryIsOpen(): Promise<(slug: string) => boolean> {
  const open = await openCategoriesCached().catch(() => null);
  return (slug) => !open?.length || slug === TRADITIONAL_WEAR.slug || open.includes(slug);
}

export const listProductPathsCached = () =>
  cached(['store-product-paths'], [listingsTag], () => listProductPaths(storeClient()));

/**
 * Search is per query: not cached (dynamic page, still one round trip, D-160's store_search_page with its counts).
 * `limit` grows with "Show more", which reads from the first result again; only the first unfiltered read is
 * recorded for Insights (C7).
 */
export function searchStorePage(query: string, filter: SearchFilter) {
  return searchPage(storeClient(), query, filter);
}
