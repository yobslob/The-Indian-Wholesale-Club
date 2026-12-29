import { z } from 'zod';

import { PRODUCT_TYPES } from '@repo/shared/domain';

import { recipeCardSchema } from './recipes';
import { orderHomeGiftSchema, orderSavingSchema } from './send-home';

/**
 * Shapes of everything the customer side reads (store_* views and functions).
 * zod strips unknown keys, so even if the database ever returned an extra
 * column it would not reach the UI (defense in depth for D-003 / INV-1).
 */

const productType = z.enum(PRODUCT_TYPES);
const isoDate = z.string(); // 'YYYY-MM-DD'
const isoDateTime = z.string();

export const deliveryWindowSchema = z.object({
  est_delivery_from: isoDate,
  est_delivery_to: isoDate,
});

export const regionCardSchema = z.object({
  slug: z.string(),
  name: z.string(),
  is_live: z.boolean(),
  accent_color: z.string().nullable(),
  hero_image_path: z.string().nullable(),
  greeting_native: z.string().nullable(),
  greeting_script: z.string().nullable(),
  greeting_latin: z.string().nullable(),
  tagline: z.string().nullable(),
});

export const regionSchema = regionCardSchema.extend({
  id: z.string().uuid(),
  sort_order: z.number().int(),
  greeting_meaning: z.string().nullable(),
  story: z.string().nullable(),
});

/** D-140 (F9): an option the card's + offers (a size, a pack, a flavour), its own price and what is left. */
export const cardOptionSchema = z.object({
  id: z.string().uuid(),
  label: z.string(),
  options: z.record(z.string()).default({}),
  price_cents: z.number().int(),
  available: z.number().int(),
  /** D-194: its look's photo, from /api/card-options only; absent on cached cards and older answers. */
  image_path: z.string().nullable().optional(),
});

export const productCardSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: z.string(),
  product_type: productType,
  /** Empty for an all-India listing (D-121): the store shows no state, never an invented one. */
  region_slug: z.string().nullable(),
  region_name: z.string().nullable(),
  category_slug: z.string(),
  category_name: z.string(),
  price_cents: z.number().int(),
  primary_image_path: z.string().nullable(),
  /** A food piece's pack size ("200 g"), shown on its card (D-122); null otherwise. Optional until migration 52. */
  pack: z.string().nullable().optional(),
  /** D-140 (F9): every option the card's + offers; optional until migration 20261018120000, null when coming soon. */
  options: z.array(cardOptionSchema).nullable().optional(),
  /**
   * D-145: set by the website's cache (apps/web/features/catalog/slim-cards.ts) when it keeps a card's options out of
   * the page: how many there are and whether every one is sold out; the + reads them when pressed (getCardOptions).
   */
  choices: z.number().int().optional(),
  sold_out: z.boolean().optional(),
  /** D-190: shows a struck-through price (wasCents); absent otherwise. Optional until migration 20261110090000. */
  offer: z.boolean().optional(),
});

/** Set only when the product has exactly one variant and it is in stock: a card's "Add" puts it in the bag. */
export const quickAddSchema = z.object({
  variant_id: z.string().uuid(),
  label: z.string(),
  price_cents: z.number().int(),
});

/** Product card with availability, as store_home / store_region_page / store_product_page return it (C1). */
export const regionProductCardSchema = productCardSchema.extend({
  available: z.number().int(),
  published_at: isoDateTime.nullable(),
  quick_add: quickAddSchema.nullable(),
});

export const productSchema = productCardSchema.extend({
  region_id: z.string().uuid().nullable(),
  category_id: z.string().uuid(),
  summary: z.string().nullable(),
  description: z.string().nullable(),
  story: z.string().nullable(),
  craft: z.string().nullable(),
  attributes: z.record(z.unknown()),
  published_at: isoDateTime.nullable(),
  /** A piece already in the US (a clearance piece, D-072): it ships at once. */
  is_us_stock: z.boolean().default(false),
  /** D-171: false for a piece made outside India (it says "Imported" only); optional until migration 20261105100000. */
  made_in_india: z.boolean().nullable().optional(),
});

export const variantSchema = z.object({
  id: z.string().uuid(),
  product_id: z.string().uuid(),
  label: z.string(),
  options: z.record(z.unknown()),
  price_cents: z.number().int(),
  available: z.number().int(),
  sort_order: z.number().int(),
  /** D-133: a food option's net quantity as its label states it ("400 g"); optional until migration 20261016160000. */
  net_qty: z.string().nullable().optional(),
  /** Heavy-item shipping for one, added in the bag (founder 2026-10-24; 0 = none); absent before 20261028100000. */
  heavy_cents: z.number().int().min(0).default(0),
  /** D-221: a food option's own weight as its page shows it (pack, net quantity or a read weight); absent before 20261214090100. */
  pack: z.string().nullable().optional(),
});

export const mediaSchema = z.object({
  id: z.string().uuid(),
  product_id: z.string().uuid(),
  variant_id: z.string().uuid().nullable(),
  storage_path: z.string(),
  alt_text: z.string(),
  sort_order: z.number().int(),
  is_primary: z.boolean(),
  /** The attribution a free-licence photo needs (demo round, D-078); shown under the photo. */
  credit: z.string().nullable().default(null),
  /** An AI-generated model photo (D-100, D-101); the product's Details say so. */
  is_ai: z.boolean().default(false),
});

export const homeSchema = z.object({
  regions: z.array(regionCardSchema),
  /** D-169: the founder's Home photos, in the admin's order. */
  album: z.array(z.object({ storage_path: z.string(), alt_text: z.string() })).default([]),
  /** D-187: the category tiles, biggest first: count and the photo of its newest piece. */
  categories: z.array(
    z.object({
      slug: z.string(),
      name: z.string(),
      product_type: productType,
      count: z.number().int(),
      image_path: z.string().nullable(),
      /** D-190: Shirts and Tops share a category; the tile opens it for men or women. Optional until migration 20261110090000. */
      for: z.enum(['women', 'men']).nullable().optional(),
      /** D-190: Gifts opens all of its type, not a category (`slug` is where an older app, which ignores this, lands). */
    }),
  ),
  /** D-187: What everyone missed this week: most ordered in the last 7 days, 12 at most (ranking only, D-003). */
  most_ordered: z.array(regionProductCardSchema),
  /** D-187: The kirana counter: live pieces under $5, cheapest first, 12 at most. */
  under_5: z.array(regionProductCardSchema),
  /** D-187: the twelve newest of Clothing and of Home & gifts (Just listed). */
  just_listed_types: z.record(z.array(regionProductCardSchema)),
  /** D-140 (L7): Home's band, from the store's policy. */
  band: z.object({ free_min_cents: z.number().int().nullable() }).nullable(),
  /** D-204: Home's Cook at home row (the pinned recipe first); empty hides the section. */
  recipes: z.array(recipeCardSchema).default([]),
});

/** A region album photo (D-051): only the file and what it shows. */
export const albumPhotoSchema = z.object({ storage_path: z.string(), alt_text: z.string() });

export const regionPageSchema = z.object({
  region: regionSchema,
  /** The region album, in the admin's order (migration 10). */
  album: z.array(albumPhotoSchema),
  /** The cards the page draws, newest first: the newest 12 (New arrivals) and the first 12 of each category. */
  products: z.array(regionProductCardSchema),
  /** Every category of the region with its real total (the section pills, See all), biggest first. */
  category_counts: z.array(
    z.object({ slug: z.string(), name: z.string(), product_type: productType, count: z.number().int() }),
  ),
  /** Most wanted: up to 12 in-stock pieces ordered most in the last 30 days (D-058). Ranking only, no counts. */
  most_wanted: z.array(regionProductCardSchema),
  /** Curated for you: up to 12 admin picks in the region (D-056). */
  curated: z.array(regionProductCardSchema),
  /** Leaving soon: up to 12 live pieces with 1 to leaving_soon_max left, fewest first (D-056). */
  leaving_soon: z.array(regionProductCardSchema),
});

/**
 * D-157: a state's page head (store_region_head): the region, its album, Most wanted, Picked for you and each type's
 * count (its own pieces and the all-India ones). The inventory is read per type with store_browse().
 */
export const regionHeadSchema = regionPageSchema.pick({ region: true, album: true, most_wanted: true, curated: true }).extend({
  type_counts: z.object({ clothing: z.number().int(), food: z.number().int(), home: z.number().int() }),
});

/** D-247, store_state_shelf(): the state's own pieces its page names, in order, and the kinds of goods it has itself. */
export const stateShelfSchema = z.object({
  picks: z.array(regionProductCardSchema),
  kinds: z.array(z.object({ product_type: productType, slug: z.string(), name: z.string(), count: z.number().int() })),
});

export const stateOwnSchema = z.object({
  slug: z.string(),
  product_type: productType,
  category_slug: z.string(),
  primary_image_path: z.string().nullable(),
});

/** Stars from customers who received the piece (store_reviews, D-239): no words and nothing of who gave them (INV-1). */
export const reviewsSummarySchema = z.object({
  count: z.number().int(),
  average: z.number().nullable(),
  histogram: z.record(z.enum(['1', '2', '3', '4', '5']), z.number().int()),
});

export const productPageSchema = z.object({
  product: productSchema,
  variants: z.array(variantSchema),
  media: z.array(mediaSchema),
  /** Up to 12 other live products in the same category, own region first. */
  similar: z.array(regionProductCardSchema),
  /** The region's other admin picks (Curated for you, D-056). */
  curated: z.array(regionProductCardSchema),
  /** A US piece's window: today + the US delivery days (null for pieces coming from India). */
  ships_from_us: z.object({ est_delivery_from: isoDate, est_delivery_to: isoDate }).nullable().default(null),
  reviews: reviewsSummarySchema,
});

export const customerStatusSchema = z.enum([
  'pending',
  'confirmed',
  'preparing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
]);

export const orderSummarySchema = z.object({
  id: z.string().uuid(),
  order_number: z.string(),
  email: z.string(),
  customer_status: customerStatusSchema,
  est_delivery_from: isoDate.nullable(),
  est_delivery_to: isoDate.nullable(),
  subtotal_cents: z.number().int(),
  discount_cents: z.number().int(),
  shipping_cents: z.number().int(),
  tax_cents: z.number().int(),
  total_cents: z.number().int(),
  currency: z.string(),
  payment_status: z.string(),
  shipping_address: z.record(z.unknown()),
  tracking_number: z.string().nullable(),
  carrier: z.string().nullable(),
  created_at: isoDateTime,
  shipping_method: z.enum(['standard', 'express']),
  refunded_cents: z.number().int(),
  /** D-205: the Send home gift inside total_cents (0: none). */
  home_gift_cents: z.number().int().default(0),
});

export const orderItemSchema = z.object({
  id: z.string().uuid(),
  order_id: z.string().uuid(),
  product_id: z.string().uuid().nullable(),
  product_name: z.string(),
  variant_label: z.string(),
  region_name: z.string().nullable(),
  quantity: z.number().int(),
  unit_price_cents: z.number().int(),
  total_price_cents: z.number().int(),
  status: z.enum(['active', 'unavailable', 'refunded']),
  /** The product's photo (D-088); null when it has none. Optional until every reader runs migration 30. */
  image_path: z.string().nullable().optional(),
  /** D-171: false for a piece made outside India (its invoice line says "Imported"); optional until 20261105100000. */
  made_in_india: z.boolean().nullable().optional(),
});

export const orderEventSchema = z.object({
  id: z.string().uuid(),
  order_id: z.string().uuid(),
  kind: z.string(),
  message: z.string().nullable(),
  created_at: isoDateTime,
  /** D-154: the shipment it is about (1 or 2), null for the whole order. Optional until migration 20261024090000. */
  shipment: z.number().int().nullable().optional(),
});

/**
 * D-154, D-187: one of the order's shipments (one, or two when food travels apart): its kind, dates, status, tracking
 * and which pieces. Nothing operational (D-003).
 */
export const orderShipmentSchema = z.object({
  seq: z.number().int(),
  // TODO(D-187): the database answers 'quick' for a food shipment until app <next version> is the minimum; read as 'food'.
  kind: z
    .enum(['quick', 'food', 'standard', 'express'])
    .transform((kind): 'food' | 'standard' | 'express' => (kind === 'quick' ? 'food' : kind)),
  status: z.enum(['open', 'shipped', 'delivered', 'cancelled']),
  est_delivery_from: z.string().nullable(),
  est_delivery_to: z.string().nullable(),
  shipping_cents: z.number().int(),
  carrier: z.string().nullable(),
  tracking_number: z.string().nullable(),
  shipped_at: isoDateTime.nullable(),
  item_ids: z.array(z.string().uuid()),
});

/** A piece that arrived (D-239): the stars its customer gave it, or null while they can still give them. */
export const orderRatingSchema = z.object({ item_id: z.string().uuid(), stars: z.number().int().min(1).max(5).nullable() });

/** A delivered piece's replacement (D-235): whether it can be asked for now, and how the one asked for stands. */
export const orderReplacementSchema = z.object({
  item_id: z.string().uuid(),
  /** Damaged, or not what they ordered. */
  can_ask: z.boolean(),
  /** Also for another size or colour (not food). */
  other_option: z.boolean(),
  /** Null: not asked for yet. The old kinds (a return, D-071) still have their own. */
  status: z.enum(['requested', 'received', 'refunded', 'rejected', 'replaced']).nullable(),
});

/**
 * What the customer may do now, with the refunds: cancel until the order leaves India (D-072), keep or cancel after
 * a delay (D-008), ask for a delivered piece to be replaced (D-235).
 */
export const orderActionsSchema = z.object({
  can_cancel: z.boolean(),
  cancel_refund_cents: z.number().int().nullable(),
  delay_open: z.boolean(),
  delay_refund_cents: z.number().int().nullable(),
  /** D-154: the delay is about this shipment only (1 or 2); null for the whole order. */
  delay_shipment: z.number().int().nullable().optional(),
  ratings: z.array(orderRatingSchema).default([]),
  replacements: z.array(orderReplacementSchema).default([]),
  /** D-235: the overseas handling fee; null: it is emailed before anything is charged. */
  replace_fee_cents: z.number().int().nullable().default(null),
});

export const orderDetailSchema = z.object({
  order: orderSummarySchema,
  items: z.array(orderItemSchema),
  events: z.array(orderEventSchema),
  /** D-154: one or two shipments. */
  shipments: z.array(orderShipmentSchema).default([]),
  actions: orderActionsSchema.nullable().default(null),
  /** D-205: the order's Send home gift, with what has gone home so far. */
  home_gift: orderHomeGiftSchema.nullable().default(null),
  saving: orderSavingSchema.nullable().default(null),
});

export type DeliveryWindow = z.infer<typeof deliveryWindowSchema>;
export type RegionCard = z.infer<typeof regionCardSchema>;
export type Region = z.infer<typeof regionSchema>;
export type ProductCard = z.infer<typeof productCardSchema>;
export type RegionProductCard = z.infer<typeof regionProductCardSchema>;

/** store_type_rows(): one row per category, its total and its first 12 cards (D-062). */
export const typeRowSchema = z.object({
  slug: z.string(),
  name: z.string(),
  count: z.number().int(),
  products: z.array(regionProductCardSchema),
});
export type TypeRow = z.infer<typeof typeRowSchema>;

/** store_browse(): one page of a See all list, its total, and the counts behind the state and category filters. */
const filterCountSchema = z.object({ slug: z.string(), name: z.string(), count: z.number().int(), own: z.boolean().optional() });
export const browsePageSchema = z.object({
  total: z.number().int(),
  /** Every piece of the type, whatever the filters (D-122); optional until migration 52. */
  all_total: z.number().int().optional(),
  /** Every state with pieces of this type (the state filter), A–Z. */
  regions: z.array(filterCountSchema),
  /** The categories within the chosen state (the category filter), biggest first. */
  categories: z.array(filterCountSchema),
  /** D-247: groups of categories (Traditional Wear), chosen like a category. Absent until migration 20261228090100. */
  groups: z.array(filterCountSchema).default([]),
  /** D-191: the rail: the sub-categories in view, each with its first piece's photo. */
  subcategories: z
    .array(
      z.object({
        slug: z.string(),
        name: z.string(),
        category_slug: z.string(),
        count: z.number().int(),
        /** D-247: on a state's page, the state itself has some of it. */
        own: z.boolean().optional(),
        image_path: z.string().nullable(),
      }),
    )
    .default([]),
  /** D-136 (optional until migration 20261016210000): pieces in all states with the price and size filters applied. */
  states_total: z.number().int().optional(),
  /** D-136: every size (or food pack) with its pieces, each counted with the other filters applied. */
  sizes: z.array(z.object({ value: z.string(), count: z.number().int() })).default([]),
  /** D-140 (optional until migration 20261018100000): clothing for women and for men, unisex counted under both. */
  wears: z.object({ women: z.number().int(), men: z.number().int() }).nullable().optional(),
  /** D-136: the card prices (cents) with the other filters applied, for the price slider and its ranges; null when none. */
  prices: z
    .object({ min: z.number().int(), max: z.number().int(), q1: z.number().int(), q2: z.number().int(), q3: z.number().int() })
    .nullable()
    .default(null),
  products: z.array(productCardSchema),
  /** D-144: Clothing's finishing touches (accessories, turbans) by price, 12 for every 24 cards; empty elsewhere. */
  drawer: z.array(productCardSchema).default([]),
  drawer_total: z.number().int().default(0),
});
export type BrowsePage = z.infer<typeof browsePageSchema>;
export type QuickAdd = z.infer<typeof quickAddSchema>;
export type CardOption = z.infer<typeof cardOptionSchema>;
export type ReviewsSummary = z.infer<typeof reviewsSummarySchema>;
export type Product = z.infer<typeof productSchema>;
export type Variant = z.infer<typeof variantSchema>;
export type Media = z.infer<typeof mediaSchema>;
export type HomeData = z.infer<typeof homeSchema>;
export type RegionPage = z.infer<typeof regionPageSchema>;
export type StateShelf = z.infer<typeof stateShelfSchema>;
export type StateOwn = z.infer<typeof stateOwnSchema>;
export type RegionHead = z.infer<typeof regionHeadSchema>;
export type ProductPage = z.infer<typeof productPageSchema>;
export type CustomerStatus = z.infer<typeof customerStatusSchema>;
export type OrderSummary = z.infer<typeof orderSummarySchema>;
export type OrderItem = z.infer<typeof orderItemSchema>;
export type OrderEvent = z.infer<typeof orderEventSchema>;
export type OrderShipment = z.infer<typeof orderShipmentSchema>;
export type OrderDetail = z.infer<typeof orderDetailSchema>;
export type OrderActions = z.infer<typeof orderActionsSchema>;

/** store_policy() (migration 27): the terms the Shipping & returns page states, the same numbers the rules use. */
export const storePolicySchema = z.object({
  shipping_flat_cents: z.number().int().nullable(),
  free_shipping_min_cents: z.number().int().nullable(),
  /** D-187: the bulk saving and the heavy-item discount start here ($99.99). */
  bulk_saving_from_cents: z.number().int().nullable(),
  /** D-109: the smallest order that can check out. */
  min_order_cents: z.number().int().nullable().default(null),
  /** D-187: clothing and home & gifts, and food, in delivery days (business days). */
  delivery_days_min: z.number().int().nullable(),
  delivery_days_max: z.number().int().nullable(),
  food_delivery_days_min: z.number().int().nullable(),
  food_delivery_days_max: z.number().int().nullable(),
  us_delivery_days_min: z.number().int().nullable(),
  us_delivery_days_max: z.number().int().nullable(),
  /** D-197: US dollars to each currency, for the prices shown abroad; null = not set (US dollars shown). */
  fx: z
    .object({
      ca: z.coerce.number().nullable(),
      au: z.coerce.number().nullable(),
      nz: z.coerce.number().nullable(),
      // D-243: absent until its migration has run
      sg: z.coerce.number().nullable().default(null),
    })
    .default({ ca: null, au: null, nz: null, sg: null }),
  cancel_fee_pct: z.coerce.number().nullable(),
  replace_days: z.number().int().nullable().default(null),
  replace_fee_cents: z.number().int().nullable().default(null),
  tax: z.array(
    z.object({ state: z.string(), rate_pct: z.coerce.number(), clothing: z.boolean(), food: z.boolean(), general: z.boolean() }),
  ),
  /** D-233: the saving on every order, while there is one, and the business details customers see, those filled in. */
  save_pct: z.coerce.number().nullable().default(null),
  business: z
    .object({
      support_email: z.string(),
      about_text: z.string(),
    })
    .partial()
    .default({}),
});
export type StorePolicy = z.infer<typeof storePolicySchema>;
export type OrderRating = z.infer<typeof orderRatingSchema>;
export type OrderReplacement = z.infer<typeof orderReplacementSchema>;
