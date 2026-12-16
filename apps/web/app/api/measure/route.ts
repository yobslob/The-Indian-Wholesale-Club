import { after } from 'next/server';
import { z } from 'zod';

import { cleanHref } from '@/lib/analytics';
import { tellGoogle } from '@/lib/measure';
import { limitRequestLocal } from '@/lib/rate-limit';

const text = z.string().max(200);
const item = z
  .object({
    item_id: text,
    item_name: text,
    item_category: text,
    item_category2: text,
    item_variant: text,
    price: z.number(),
    quantity: z.number(),
  })
  .partial();

/** Only these facts pass: anything else a page adds is dropped here, so a mistake can't carry a customer's details out. */
const params = z.object({
  page_location: z.string().url().max(500).transform(cleanHref).optional(),
  page_referrer: z.string().max(500).optional(),
  page_title: text.optional(),
  currency: z.literal('USD').optional(),
  value: z.number().optional(),
  items: z.array(item).max(50).optional(),
  method: text.optional(),
  choice: text.optional(),
  problem: text.optional(),
  platform: text.optional(),
  country: text.optional(),
  metric: text.optional(),
  rating: text.optional(),
  landing_page: text.optional(),
  item_list_name: text.optional(),
  link_url: text.optional(),
  link_text: text.optional(),
  area: text.optional(),
  button: text.optional(),
  description: text.optional(),
  fatal: z.boolean().optional(),
  search_term: text.optional(),
  results: z.number().optional(),
  recipe: text.optional(),
  pieces: z.number().optional(),
  product_type: text.optional(),
  filters: text.optional(),
  shown: z.number().optional(),
});

/** Never `purchase`: a paid order is told by /api/orders, from the order itself. */
const body = z.object({
  events: z
    .array(z.object({ name: z.string().regex(/^(?!purchase$)[a-z][a-z_]{1,38}$/), params }))
    .min(1)
    .max(20),
});

/**
 * POST /api/measure (D-223): what happened on the pages where Google's tag is off, told to Google Analytics by us
 * (lib/measure.ts). Answers at once; the telling follows.
 */
export async function POST(request: Request): Promise<Response> {
  if (request.headers.get('sec-fetch-site') !== 'same-origin') return new Response(null, { status: 403 });
  const limited = limitRequestLocal(request.headers, 'measure');
  if (limited) return limited;
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  after(() => tellGoogle(request.headers, parsed.data.events));
  return new Response(null, { status: 204 });
}
