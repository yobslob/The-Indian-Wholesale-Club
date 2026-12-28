import type { PhotoBudget } from './budget';
import type { Db } from './db';
import type { Lanes } from './lanes';
import type { ShopStats } from './log';
import type { Redo } from './redo';
import type { SourcingPlan, SourcingShop } from '@repo/shared/sourcing/auto';

/** Everything a run shares. `db` is null on a dry run (`try`): nothing is written. */
export interface RunContext {
  db: Db | null;
  plan: SourcingPlan;
  lanes: Lanes;
  stats: ShopStats;
  known: Set<string>;
  now: Date;
  /** D-168: new photos made again before upload (`run` only); absent or null: they go up as they are. */
  redo?: Redo | null;
  /** D-171: the photo store space this run may still use (`--photo-gb`); absent: no cap. */
  budget?: PhotoBudget | null;
  /** D-240: the run fills a state's own store: its pieces ship from there and stay drafts until they are gone through. */
  store?: { slug: string; state: string } | null;
}

export const shopOf = (ctx: RunContext, site: string): SourcingShop | undefined =>
  ctx.plan.shops.find((s) => s.site === site);

/** The shops the founder named (D-118), for a dry run without the database. Same as the migration's list. */
export const DEFAULT_SHOPS: SourcingShop[] = [
  {
    site: 'blinkit.com',
    label: 'Blinkit',
    reader: 'blinkit',
    product_types: ['food', 'home'],
    delivery_days: 3,
  },
  {
    site: 'zepto.com',
    label: 'Zepto',
    reader: 'zepto',
    product_types: ['food', 'home'],
    delivery_days: 3,
  },
  {
    site: 'swiggy.com',
    label: 'Instamart',
    reader: 'instamart',
    product_types: ['food', 'home'],
    delivery_days: 3,
  },
  {
    site: 'bigbasket.com',
    label: 'BigBasket',
    reader: 'bigbasket',
    product_types: ['food', 'home'],
    delivery_days: 3,
  },
  {
    site: 'amazon.in',
    label: 'Amazon India',
    reader: 'amazon',
    product_types: ['clothing', 'food', 'home'],
    delivery_days: null,
  },
  {
    site: 'flipkart.com',
    label: 'Flipkart',
    reader: 'flipkart',
    product_types: ['clothing', 'food', 'home'],
    delivery_days: null,
  },
  {
    site: 'myntra.com',
    label: 'Myntra',
    reader: 'myntra',
    product_types: ['clothing'],
    delivery_days: 3,
  },
  {
    site: 'oyela.in',
    label: 'Oyela',
    reader: 'shopify',
    product_types: ['clothing'],
    delivery_days: 3,
  },
  {
    site: 'nishorama.com',
    label: 'Nishorama',
    reader: 'shopify',
    product_types: ['clothing'],
    delivery_days: 3,
  },
  {
    site: 'offduty.in',
    label: 'Offduty',
    reader: 'shopify',
    product_types: ['clothing'],
    delivery_days: 3,
  },
  {
    site: 'newme.asia',
    label: 'NEWME',
    reader: 'newme',
    product_types: ['clothing'],
    delivery_days: 10,
  },
  {
    site: 'savana.com',
    label: 'Savana',
    reader: 'savana',
    product_types: ['clothing'],
    delivery_days: 10,
  },
];
