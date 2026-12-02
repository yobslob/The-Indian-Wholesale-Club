import { NextResponse } from 'next/server';

import { getRecipesCached } from '@/features/catalog/data';
import { KIND_LABEL } from '@/features/recipes/recipe-card';
import { limitRequestLocal } from '@/lib/rate-limit';

/**
 * The shelf's search box (D-216): each live recipe's address with the words it can be found by (name, state, kind,
 * ingredients), so /recipes itself carries none of them (its weight, monitoring.md §9). Read once, when the box is first
 * used; Vercel's CDN keeps it an hour (free, not the page cache); the function reads the shelf's own cached entry, so the
 * database is not asked.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const limited = limitRequestLocal(request.headers, 'searchHints');
  if (limited) return limited;
  const recipes = await getRecipesCached();
  const list = recipes.map((r) => [
    r.slug,
    r.name,
    `${r.region_name ?? 'All of India'} ${KIND_LABEL[r.kind]}`,
    r.words ?? '',
  ]);
  return NextResponse.json(list, {
    headers: {
      'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
