import { infoBlocks } from '@repo/shared/info';

import { metrics, supportEmail } from '@/lib/env';

import { InfoBlocks } from './info-blocks';

/**
 * This page's wording comes from @repo/shared/info, one source with the app's help sheet (D-095); the support
 * address from NEXT_PUBLIC_CONTACT_EMAIL (D-215).
 */
export function PrivacyText(): React.JSX.Element {
  const { google, vercel } = metrics();
  return <InfoBlocks blocks={infoBlocks('privacy', { email: supportEmail(), metrics: { google: google !== null, vercel } })} />;
}
