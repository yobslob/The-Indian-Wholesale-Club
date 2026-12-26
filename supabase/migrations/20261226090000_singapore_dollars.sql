-- D-243 (founder 2026-12-26): Singapore sees every price in its own dollars, as Canada, Australia and New Zealand do
-- (D-197). Prices stay worked out in US dollars; this is only the rate they are shown at, set in Admin → Settings.
-- Seeded with the European Central Bank's reference rate of 2026-12-24: 1.2991. Empty = Singapore sees US dollars.
-- Orders, checkout and Stripe stay in US dollars. Cost: one number on one row; no new read.

alter table public.pricing_settings
  add column if not exists fx_usd_sgd numeric(10, 4) check (fx_usd_sgd > 0);

update public.pricing_settings set fx_usd_sgd = coalesce(fx_usd_sgd, 1.2991) where id = 1;

-- as in 20261224090100_replacements, plus fx.sg
create or replace function public.store_policy()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select jsonb_build_object(
    'shipping_flat_cents', s.shipping_flat_cents,
    'free_shipping_min_cents', s.free_shipping_min_cents,
    'bulk_saving_from_cents', s.bulk_saving_from_cents,
    'min_order_cents', s.min_order_cents,
    -- clothing and home & gifts, and food: in delivery days (D-187)
    'delivery_days_min', s.delivery_days_min,
    'delivery_days_max', s.delivery_days_max,
    'food_delivery_days_min', s.food_delivery_days_min,
    'food_delivery_days_max', s.food_delivery_days_max,
    'us_delivery_days_min', s.domestic_days_min,
    'us_delivery_days_max', s.domestic_days_max,
    -- TODO(D-187): drop when app <next version> is the minimum (it hides its 7-day store on these)
    'express_days_min', null,
    'express_days_max', null,
    'quick_delivery_days_min', null,
    'quick_delivery_days_max', null,
    'quick_delivery_min_cents', null,
    'quick_delivery_on', false,
    -- D-197: US dollars to each currency, for the prices shown in Canada, Australia, New Zealand and Singapore (D-243)
    'fx', jsonb_build_object('ca', s.fx_usd_cad, 'au', s.fx_usd_aud, 'nz', s.fx_usd_nzd, 'sg', s.fx_usd_sgd),
    'cancel_fee_pct', s.cancel_fee_pct,
    -- D-233: the Terms state the saving only while there is one (none since D-222)
    'save_pct', nullif(s.save_pct, 0),
    -- D-233: who customers buy from, from Settings; only these two keys, and only once they are filled in
    'business', coalesce((
      select jsonb_object_agg(b.key, btrim(b.value)) from public.business_details b
       where b.key in ('support_email', 'about_text')
         and not b.is_placeholder and btrim(b.value) <> '' and b.value !~* '^to fill'), '{}'::jsonb),
    -- D-235: no returns; a delivered piece can be replaced. The fee is said once it is set, else that we say it first.
    'replace_days', s.replace_days,
    'replace_fee_cents', s.replace_fee_cents,
    -- TODO(D-235): drop when no installed app reads them (it says its return windows from these)
    'return_claim_days', null,
    'return_tiers', '[]'::jsonb,
    'tax', coalesce((
      select jsonb_agg(jsonb_build_object('state', r.state, 'rate_pct', r.rate_pct, 'clothing', r.taxes_clothing,
                                          'food', r.taxes_food, 'general', r.taxes_general)
                       order by r.state)
      from public.tax_rates r), '[]'::jsonb))
  from public.pricing_settings s
  where s.id = 1;
$function$;

notify pgrst, 'reload schema';
