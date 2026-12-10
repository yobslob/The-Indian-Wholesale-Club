/**
 * The automatic price of one piece (D-128), the same formula as the database's `_auto_price_cents()`, the source of
 * truth: prices are stored by the database. This copy previews a price on the listing forms as the admin types; a unit
 * test and a SQL test pin both to the same worked examples (D-187 removed the paused formula, archived in
 * docs/archive/pricing-full-formula.md).
 *
 * The founder's exact rules: (shop ₹ ÷ 0.90 + weight g × ₹2) ÷ the category's divisor (food 0.80, clothing 0.60,
 * home & gifts 0.50) ÷ the price rate, to the cent, no price ending. D-220: the rate is the day's whole rupee
 * (`pricing_settings.price_inr_per_usd`, ₹92 until it moves), and a listing with a markup is priced at cost × (1 + markup)
 * in place of the divisor, as the founder's home decor sheet does.
 */
import type { ProductType } from './product-types';

type N = number | null;

/** The settings a price preview still reads: home & gifts without a weight (D-121), the price rate (D-220). */
export interface PricingSettings {
  /** Whole rupees a dollar (D-220); ₹92 when not known. */
  inrPerUsd?: N;
  /** Grams per shop rupee. */
  homeEstGPerRupee?: N;
  /** The least it is estimated at. */
  homeEstMinG?: N;
}

/** D-128: the fixed numbers (the founder's exact rules), as the database's `_auto_price_cents()`. */
export const BETA_PRICING = {
  shopDivisor: 0.9,
  /** ₹2,000 a kg = ₹2 a gram = 200 paise a gram */
  shipPaisePerGram: 200,
  divisor: { food: 0.8, clothing: 0.6, home: 0.5 },
  /** D-128's rate, now only the default: the price rate moves with the day's whole rupee (D-220). */
  inrPerUsd: 92,
} as const;

/** D-128: a piece's subtotal in rupees (adjusted cost + shipping), before the category's divisor. */
export function betaSubtotalInr(shopPaise: number, weightG: number): number {
  return (shopPaise / BETA_PRICING.shopDivisor + BETA_PRICING.shipPaisePerGram * weightG) / 100;
}

/** D-128: the category's divisor (clothing for anything else). */
export function betaDivisor(type: ProductType | null | undefined): number {
  return type === 'food' || type === 'home' ? BETA_PRICING.divisor[type] : BETA_PRICING.divisor.clothing;
}

/**
 * D-190: the struck-through figure on a listing the database marks `offer`: price + (price − the piece's cost before
 * margin), which is price × (2 − the category's divisor) (food 1.2, clothing 1.4, home & gifts 1.5). Display only: never
 * charged, stored or sent to Stripe.
 */
export function wasCents(priceCents: number, type: ProductType | null | undefined): number {
  return Math.round(priceCents * (2 - betaDivisor(type)));
}

export interface PriceBreakdown {
  /** The piece's cost before margin (cents). */
  costCents: number;
  priceCents: number;
}

/** A pricing_settings row (snake_case, as the database returns it) → what a price preview reads. */
export function pricingSettingsFrom(row: Record<string, unknown>): PricingSettings {
  const n = (key: string): N => (row[key] === null || row[key] === undefined ? null : Number(row[key]));
  return {
    homeEstGPerRupee: n('home_est_g_per_rupee'),
    homeEstMinG: n('home_est_min_g'),
    inrPerUsd: n('price_inr_per_usd'),
  };
}

/**
 * The weight a piece without its own is priced at (D-121), as the database's `_fallback_weight_g()`: home & gifts is
 * estimated from its shop price (grams per rupee, at least the minimum, at most the category's typical weight), so a
 * ₹200 basket is not priced as a 1.5 kg brass lamp; every other type takes its category's weight.
 */
export function fallbackWeightG(
  type: ProductType | null | undefined,
  shopPaise: number | null,
  categoryG: number | null,
  s: PricingSettings,
): number | null {
  if (type !== 'home' || s.homeEstGPerRupee == null || shopPaise === null) return categoryG;
  const est = Math.max(s.homeEstMinG ?? 1, Math.round((shopPaise / 100) * s.homeEstGPerRupee));
  return Math.min(categoryG ?? 50_000, est);
}

export function autoPrice(input: {
  shopPricePaise: number | null;
  weightG: number | null;
  productType?: ProductType | null;
  /** Whole rupees a dollar (D-220); ₹92 when not given. */
  inrPerUsd?: number | null;
  /** The listing's markup, % on cost (D-220); none = the category's divisor. */
  markupPct?: number | null;
}): PriceBreakdown | null {
  const { shopPricePaise: shop, weightG: g } = input;
  if (shop === null || g === null) return null;
  if (!Number.isInteger(shop) || shop < 0) throw new RangeError('shopPricePaise must be a non-negative integer');
  if (!Number.isInteger(g) || g <= 0) throw new RangeError('weightG must be a positive integer');
  const rate = input.inrPerUsd && input.inrPerUsd > 0 ? input.inrPerUsd : BETA_PRICING.inrPerUsd;
  const cost = (betaSubtotalInr(shop, g) * 100) / rate;
  const price = input.markupPct == null ? cost / betaDivisor(input.productType) : cost * (1 + input.markupPct / 100);
  return { costCents: Math.round(cost), priceCents: Math.round(price) };
}
