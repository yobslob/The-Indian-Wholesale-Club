import { infoBlocks } from '@repo/shared/info';

import { getBusinessCached } from '@/features/catalog/data';
import { supportEmail } from '@/lib/env';

import { InfoBlocks } from './info-blocks';

/**
 * This page's wording comes from @repo/shared/info, one source with the app's help sheet (D-095); the details from
 * Settings → Customers see this (D-233), else the support address from NEXT_PUBLIC_CONTACT_EMAIL (D-215).
 */
export async function ContactText(): Promise<React.JSX.Element> {
  return <InfoBlocks blocks={infoBlocks('contact', { email: supportEmail(), business: await getBusinessCached() })} />;
}
