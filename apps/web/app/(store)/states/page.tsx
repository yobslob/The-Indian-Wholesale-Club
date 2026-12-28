import { getHomeCached, getLaunchCached } from '@/features/catalog/data';
import { boardFont } from '@/features/regions/directory-fonts';
import { PickHome } from '@/features/regions/pick-home';
import { DELIVERED } from '@/lib/seo-categories';

import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Pick your home',
  description: `All 28 states and 8 union territories of India: pick the one you miss and shop its clothing, food and gifts. ${DELIVERED}`,
  alternates: { canonical: '/states' },
};

/**
 * All 36 regions, states and UTs together (D-002): the same "Pick your home" section as Home (map, open regions as
 * stamps, every other region A–Z), as it first was (D-247). Same cached call as the home page.
 */
export default async function StatesPage(): Promise<React.JSX.Element> {
  const [{ regions }, launch] = await Promise.all([getHomeCached(), getLaunchCached()]);
  const sorted = [...regions].sort((a, b) => a.name.localeCompare(b.name, 'en'));
  return (
    <div className="space-y-6">
      <div>
        <h1 className={`${boardFont.className} text-ink text-[clamp(32px,3vw,52px)] font-medium leading-tight tracking-[-0.03em]`}>Pick your home</h1>
        <p className="text-ink-muted mt-1.5 text-sm">All 28 states and 8 union territories. Find yours on the map or by name.</p>
      </div>
      <PickHome regions={sorted} launch={launch} />
    </div>
  );
}
