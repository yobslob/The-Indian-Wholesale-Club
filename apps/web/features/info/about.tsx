import { infoBlocks } from '@repo/shared/info';

import { getBusinessCached, getCountriesCached } from '@/features/catalog/data';

import { InfoBlocks } from './info-blocks';

/** This page's wording comes from @repo/shared/info, one source with the app's help sheet (D-095); the founder's story from Settings (D-233). */
export async function AboutText(): Promise<React.JSX.Element> {
  const [business, countries] = await Promise.all([getBusinessCached(), getCountriesCached()]);
  return <InfoBlocks blocks={infoBlocks('about', { business, countries: countries.length })} />;
}
