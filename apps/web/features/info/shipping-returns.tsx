import { infoBlocks } from '@repo/shared/info';

import { getCountriesCached, getStorePolicyCached } from '@/features/catalog/data';
import { supportEmail } from '@/lib/env';

import { InfoBlocks } from './info-blocks';

/**
 * This page's wording comes from @repo/shared/info, one source with the app's help sheet (D-095); every number from
 * store_policy(), the same settings the rules apply (D-008).
 */
export async function ShippingReturnsText(): Promise<React.JSX.Element> {
  const [policy, countries] = await Promise.all([getStorePolicyCached(), getCountriesCached()]);
  return <InfoBlocks blocks={infoBlocks('shipping-returns', { policy, countries: countries.length, email: supportEmail() })} />;
}
