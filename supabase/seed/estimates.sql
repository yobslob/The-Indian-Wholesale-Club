-- =============================================================================
-- Claude's placeholders for the after-sale numbers and the re-check interval, each from its decision. Empty settings
-- are filled; a number the founder set is never touched. The full list with where to change each:
-- docs/product.md §Prices and numbers. Applied by `supabase db reset` (local) and `pnpm dev:estimates` (the current local database,
-- no reset). The paused price formula's estimates and their labels went with it (D-187, 10 Y-2).
-- =============================================================================

update public.pricing_settings set
  stale_listing_days = coalesce(stale_listing_days, 14),              -- every shop re-checked about twice a month
  cancel_fee_pct = coalesce(cancel_fee_pct, 0),                       -- D-072: no fee while the order is in India
  export_cancel_deduction_pct = coalesce(export_cancel_deduction_pct, 25),  -- D-072: shipping is spent once it left India
  clearance_discount_pct = coalesce(clearance_discount_pct, 30)       -- D-072: sold from the US at 30% off what was paid
where id = 1;
