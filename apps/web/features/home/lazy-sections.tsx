'use client';

import { useNear, useNearComponent } from './use-near';

import type { RegionCard, StoreLaunch } from '@repo/db/store';

/**
 * Pick your home on Home, drawn in the browser as it comes near (launch QA C-2, brought back with the section by D-247): the
 * page carries only the states' names, and the map's 44 KB of outlines come with its code at the first scroll. Until then a box
 * of its height holds its place, so nothing below it moves. Without JavaScript, /states has the same section whole.
 */

type StampRegion = Pick<RegionCard, 'slug' | 'name' | 'is_live' | 'accent_color' | 'hero_image_path'>;

const loadPick = (): Promise<React.ComponentType<{ regions: RegionCard[]; launch?: StoreLaunch }>> =>
  import('@/features/regions/pick-home').then((m) => m.PickHome);
const warm = (): void => void loadPick();

/**
 * Pick your home (pick-home.tsx): the map and its 44 KB of outlines come with its code instead of twice in the page.
 * Its box is about the section's height: two panels side by side from 1101 px, one above the other below.
 */
export function LazyPickHome({ regions, launch }: { regions: StampRegion[]; launch: StoreLaunch }): React.JSX.Element {
  const [ref, near] = useNear<HTMLDivElement>(warm);
  const [Pick, box] = useNearComponent(near, loadPick);
  if (Pick) {
    return (
      <div ref={box}>
        {/* the fields PickHome reads; the greetings and taglines stay out of the page */}
        <Pick regions={regions as RegionCard[]} launch={launch} />
      </div>
    );
  }
  return <div ref={ref} aria-hidden="true" className="min-h-[1250px] min-[1101px]:min-h-[800px]" />;
}
