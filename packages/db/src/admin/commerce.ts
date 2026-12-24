import { z } from 'zod';

import { unwrap, unwrapPage, type Enum, type Insert, type IwcClient, type Update } from '../client';

import { filterWords, getOrderCounts } from './operations';

// ---------------------------------------------------------------- promo codes (kept from the old admin)

export async function listPromoCodes(client: IwcClient) {
  return unwrap(
    await client
      .from('promo_codes')
      .select(
        'id, code, discount_type, discount_value, min_order_cents, max_uses, uses_count, valid_from, valid_until, is_active, created_at',
      )
      .order('created_at', { ascending: false }),
  );
}

/** Codes are stored upper-case (CHECK). */
export async function createPromoCode(client: IwcClient, input: Insert<'promo_codes'>) {
  unwrap(
    await client.from('promo_codes').insert({ ...input, code: input.code.trim().toUpperCase() }),
  );
}

export async function updatePromoCode(client: IwcClient, id: string, patch: Update<'promo_codes'>) {
  unwrap(await client.from('promo_codes').update(patch).eq('id', id));
}

// ---------------------------------------------------------------- customers

/** A page of customer accounts, newest first, with how many orders each placed; search by email or name. */
export async function pageCustomers(client: IwcClient, filter: { search?: string; offset?: number; limit?: number } = {}) {
  let query = client
    .from('profiles')
    .select('id, email, full_name, phone, created_at, orders(count)', { count: 'exact' })
    .eq('role', 'customer');
  const q = filterWords(filter.search ?? '');
  if (q.length >= 2) query = query.or(`email.ilike.%${q}%,full_name.ilike.%${q}%,phone.ilike.%${q}%`);
  const offset = filter.offset ?? 0;
  return unwrapPage(
    await query
      .order('created_at', { ascending: false })
      .order('id')
      .range(offset, offset + (filter.limit ?? 50) - 1),
  );
}

// ---------------------------------------------------------------- Today (admin.md: what needs doing now)

const OPEN_ORDER_STATUSES: Enum<'order_status'>[] = [
  'pending_payment',
  'confirmed',
  'collecting',
  'packed',
  'in_transit',
  'arrived',
  'shipped',
];

export interface TodaySummary {
  ordersByStatus: Partial<Record<Enum<'order_status'>, number>>;
  draftProducts: number;
  /** Live variants to re-check; null until the founder sets the number of days (D-047). */
  staleVariants: number | null;
}

async function countRows(
  promise: PromiseLike<{ count: number | null; error: { message: string } | null }>,
): Promise<number> {
  const { count, error } = await promise;
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function getTodaySummary(client: IwcClient): Promise<TodaySummary> {
  const [counts, draftProducts, staleDays, stale] = await Promise.all([
    getOrderCounts(client),
    countRows(
      client.from('products').select('id', { count: 'exact', head: true }).eq('status', 'draft'),
    ),
    client.from('pricing_settings').select('stale_listing_days').eq('id', 1).single(),
    client.rpc('admin_stale_variants', undefined, { get: true }),
  ]);
  const ordersByStatus: TodaySummary['ordersByStatus'] = {};
  for (const status of OPEN_ORDER_STATUSES) {
    const n = counts.byStatus[status];
    if (n) ordersByStatus[status] = n;
  }
  const staleVariants = unwrap(staleDays).stale_listing_days === null ? null : unwrap(stale).length;
  return { ordersByStatus, draftProducts, staleVariants };
}

/** D-096: what waits behind each section of the admin's sidebar. Head counts only, one round trip each, in parallel. */
export interface WaitingCounts {
  ordersToShip: number;
  /** D-140: sold pieces still to order from their shop (pending, not yet ordered). */
  toOrder: number;
  drafts: number;
  returns: number;
  /** D-205: Send home gifts not sent yet (to send or on hold). */
  sendHome: number;
}

export async function getWaitingCounts(client: IwcClient): Promise<WaitingCounts> {
  const head = { count: 'exact', head: true } as const;
  const [ordersToShip, toOrder, drafts, returns, sendHome] = await Promise.all([
    countRows(client.from('orders').select('id', head).eq('status', 'arrived')),
    // the To order list's own rule (paid, open orders, active lines), so the sidebar and the list agree
    client.rpc('admin_to_order', undefined, { get: true }).then((r) => unwrap(r).length),
    countRows(client.from('products').select('id', head).eq('status', 'draft')),
    countRows(client.from('returns').select('id', head).eq('status', 'requested')),
    countRows(client.from('home_gifts').select('id', head).in('status', ['to_send', 'on_hold'])),
  ]);
  return { ordersToShip, toOrder, drafts, returns, sendHome };
}

/**
 * Quick find (D-096, Ctrl+K): orders by number, email or the name they ship to; products by name; customers by
 * email or name. Five of each, admin only (RLS). The words are stripped of PostgREST's filter characters before they
 * reach `or()`.
 */
export async function adminQuickFind(client: IwcClient, words: string) {
  const q = filterWords(words);
  if (q.length < 2) return { orders: [], products: [], customers: [] };
  const like = `%${q}%`;
  const [orders, products, customers] = await Promise.all([
    client
      .from('orders')
      .select('id, order_number, email, status, shipping_address, created_at')
      .or(`order_number.ilike.${like},email.ilike.${like},shipping_address->>fullName.ilike.${like}`)
      .order('created_at', { ascending: false })
      .limit(5),
    client
      .from('products')
      .select('id, name, status, region:regions(name), media:product_media(storage_path, is_primary)')
      .ilike('name', like)
      .order('updated_at', { ascending: false })
      .limit(5),
    client.from('profiles').select('id, email, full_name').eq('role', 'customer').or(`email.ilike.${like},full_name.ilike.${like}`).limit(5),
  ]);
  return { orders: unwrap(orders), products: unwrap(products), customers: unwrap(customers) };
}

// ---------------------------------------------------------------- Insights (real numbers only, no fabricated analytics)

const salesLineSchema = z.object({
  name: z.string(),
  pieces: z.number(),
  revenue_cents: z.number(),
});
const salesSchema = z.object({
  totals: z.object({ orders: z.number(), pieces: z.number(), revenue_cents: z.number() }),
  by_region: z.array(salesLineSchema),
  by_category: z.array(salesLineSchema),
  by_shop: z.array(salesLineSchema),
});
export type Sales = z.infer<typeof salesSchema>;

/**
 * Pieces and revenue by state, category and shop (the listing's site), computed in SQL (admin_sales): active lines of paid orders that
 * were not cancelled, placed since `since` (all time when null). Revenue is before tax and shipping.
 */
export async function getSales(client: IwcClient, since: Date | null): Promise<Sales> {
  const data = unwrap(await client.rpc('admin_sales', since ? { p_since: since.toISOString() } : {}, { get: true }));
  return salesSchema.parse(data);
}

const demandSchema = z.object({
  top_searches: z.array(z.object({ query: z.string(), count: z.number(), last_results: z.number() })),
  empty_searches: z.array(z.object({ query: z.string(), count: z.number() })),
  most_saved: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      region: z.string(),
      status: z.string(),
      saves: z.number(),
      available: z.number(),
    }),
  ),
});
export type Demand = z.infer<typeof demandSchema>;

/** What customers look for (searches, including ones that found nothing) and save, since `since` (admin_demand). */
export async function getDemand(client: IwcClient, since: Date | null): Promise<Demand> {
  const data = unwrap(await client.rpc('admin_demand', since ? { p_since: since.toISOString() } : {}, { get: true }));
  return demandSchema.parse(data);
}

const searchFixesSchema = z.array(
  z.object({
    query: z.string(),
    fixed: z.string(),
    count: z.number(),
    /** The words that changed: [typed, read as, already a synonym]. */
    pairs: z.array(z.tuple([z.string(), z.string(), z.boolean()])).default([]),
  }),
);
export type SearchFixes = z.infer<typeof searchFixesSchema>;

/**
 * D-160: searches answered only after a spelling fix ("kurtha" → "kurta"), since `since`: words customers use that the
 * listings do not (a synonym to add, a name to write differently). Empty until migration 20261030090000 is applied.
 */
export async function getSearchFixes(client: IwcClient, since: Date | null): Promise<SearchFixes> {
  const res = await client.rpc('admin_search_fixes', since ? { p_since: since.toISOString() } : {}, { get: true });
  if (res.error?.code === 'PGRST202' || res.error?.code === '42883') return [];
  return searchFixesSchema.parse(unwrap(res));
}

/** D-160: a customer's word joins the synonyms of the word search read it as (Insights' "Add as a synonym"). */
export async function addSearchSynonym(client: IwcClient, term: string, means: string): Promise<void> {
  unwrap(await client.rpc('admin_add_synonym', { p_term: term, p_means: means }));
}

const attentionSchema = z.object({
  errors_24h: z.number(),
  payments_to_check: z.number(),
  /** Launch QA F-3 (migration 20261108090300); 0 before it is applied. */
  disputes_open: z.number().default(0),
  emails_stuck: z.number(),
  /** D-233 (migrations 20261223090000 and …0100); nothing before they are applied. */
  held_off_store: z.number().default(0),
  quality_stopped: z.string().nullable().default(null),
  launch_gaps: z.array(z.string()).default([]),
});
export type Attention = z.infer<typeof attentionSchema>;

/** Today's red count (F-3): money at risk, unresolved failed reconciliations and open disputes. */
export function moneyAtRisk(a: Attention): number {
  return a.payments_to_check + a.disputes_open;
}

/** B-8: what an admin should look at (server errors in 24 h, payments to check, stuck customer emails). Counts only. */
export async function getAttention(client: IwcClient): Promise<Attention> {
  return attentionSchema.parse(unwrap(await client.rpc('admin_attention', undefined, { get: true })));
}

/** The lines an admin reads for Attention; empty when all is well. */
export function attentionLines(a: Attention): string[] {
  return [
    a.disputes_open > 0
      ? `${a.disputes_open} open dispute(s): answer each in Stripe → Disputes before its due date`
      : '',
    a.payments_to_check > 0
      ? `${a.payments_to_check} payment(s) refunded or unmatched: check them in Stripe (failed_reconciliations)`
      : '',
    a.emails_stuck > 0 ? `${a.emails_stuck} customer email(s) stuck in the outbox: is email set up (ops.md)?` : '',
    a.errors_24h > 0 ? `${a.errors_24h} server error(s) in the last 24 hours (admin_error_events, the logs)` : '',
    a.quality_stopped ? `${a.quality_stopped}: see Products → Check before live` : '',
    // D-233: what customers miss while it is empty; said every day until it is filled in
    ...a.launch_gaps,
  ].filter(Boolean);
}
