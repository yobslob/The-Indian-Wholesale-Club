import { unwrap, type IwcClient } from '../client';

/**
 * D-246: foods of a state's own store that say no state, though their brand is that state's own (the founder's yes came after
 * they were added). Drafts only: nothing a customer sees changes, so no page is refreshed.
 */
export interface StoreFoods {
  regionId: string;
  state: string;
  ids: string[];
}

/** One press does this many at most; the ones left stay on the page for the next. */
const MOST = 100;

/** The words as typed, anywhere in the name ("wagh bakri"), not as a pattern. */
const inName = (words: string): string => `%${words.replace(/[\\%_]/g, '\\$&')}%`;

export async function listStoreFoodsWithoutState(client: IwcClient, words: string): Promise<StoreFoods[]> {
  if (words.trim().length < 3) return [];
  const rows = unwrap(
    await client
      .from('products')
      .select('id, store:ship_places(region:regions(id, name))')
      .eq('state_page_only', true)
      .eq('product_type', 'food')
      .eq('status', 'draft')
      .is('region_id', null)
      .ilike('name', inName(words.trim()))
      .order('id')
      .limit(MOST),
  );
  const byState = new Map<string, StoreFoods>();
  for (const { id, store } of rows) {
    if (!store?.region) continue;
    const { id: regionId, name: state } = store.region;
    const of = byState.get(regionId) ?? { regionId, state, ids: [] };
    of.ids.push(id);
    byState.set(regionId, of);
  }
  return [...byState.values()];
}

/** They say the state and join the whole store, as a piece the runner lists as the state's own. */
export async function sayStateOnStoreFoods(client: IwcClient, words: string, regionId: string): Promise<number> {
  const ids = (await listStoreFoodsWithoutState(client, words)).find((s) => s.regionId === regionId)?.ids ?? [];
  if (!ids.length) return 0;
  const changed = unwrap(
    await client
      .from('products')
      .update({ region_id: regionId, state_page_only: false })
      .in('id', ids)
      .eq('status', 'draft')
      .is('region_id', null)
      .select('id'),
  );
  return changed.length;
}
