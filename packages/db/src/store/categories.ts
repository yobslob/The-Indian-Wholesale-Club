import { z } from 'zod';

import { unwrap, type IwcClient } from '../client';

/** D-257: the slugs of the categories on sale. One an admin took off sale is not here, nor is any piece of it in the store. */
export async function getOpenCategories(client: IwcClient): Promise<string[]> {
  return z.array(z.object({ slug: z.string() })).parse(unwrap(await client.from('store_categories').select('slug'))).map((c) => c.slug);
}
