import { infoBlocks } from '@repo/shared/info';

import { getBusinessCached, getStorePolicyCached } from '@/features/catalog/data';

import { InfoBlocks } from './info-blocks';

/** This page's wording comes from @repo/shared/info, one source with the app's help sheet (D-095). */
export async function TermsText(): Promise<React.JSX.Element> {
  const [policy, business] = await Promise.all([getStorePolicyCached(), getBusinessCached()]);
  return <InfoBlocks blocks={infoBlocks('terms', { policy, business })} />;
}
