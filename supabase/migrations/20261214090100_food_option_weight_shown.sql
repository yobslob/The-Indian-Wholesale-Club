-- D-221, second part (founder 2026-12-13: food "still showing without any weight"). 20261212090000 went out without it:
-- a listing with several options (flavours, "Pack of 2") showed a weight on its product page only with one option, so
-- 469 live listings showed none there. Now each option carries its own weight to the page (store_variants.pack) and a
-- food listing with several options goes live only when each shows one, or its name has one.

-- An option's own weight as its page shows it (D-191, D-202): the pack's words, the net quantity, or a weight someone
-- read (shop, admin, weighed, packed; an estimate never shows). Food only. A listing with several options shows the
-- picked one's next to the price, unless its own name ("400 g", "Mango (500 Grams)") already says it.
create or replace view public.store_variants as
 select v.id,
    v.product_id,
    v.label,
    v.options,
    coalesce(v.price_cents, p.price_cents) as price_cents,
    greatest(v.qty_listed - v.qty_reserved, 0) as available,
    v.sort_order,
    case when p.product_type = 'food'::product_type then v.net_qty else null::text end as net_qty,
    case when p.heavy_item and p.price_auto then v.heavy_cents else 0 end as heavy_cents,
    case when p.product_type = 'food'::product_type then coalesce(
      nullif(v.options ->> 'pack', ''),
      nullif(v.net_qty, ''),
      case when v.weight_source in ('shop', 'admin', 'weighed', 'packed') and v.weight_g > 0 then
        case when v.weight_g >= 1000 then trim_scale(round(v.weight_g / 1000.0, 2))::text || ' kg'
             else v.weight_g::text || ' g' end end) end as pack
   from public.product_variants v
     join public.products p on p.id = v.product_id
  where v.is_active and p.status = 'live'::product_status and (not p.is_placeholder or public.dev_preview());

-- The weight a food listing's page would show, read from its own rows (not store_variants, which holds only live
-- listings): as _store_pack, the pack's words first, then the net quantity, the name's own numbers and a weight
-- someone read (_pack_by_weight). Null when the page would show none, and when the listing has several options and
-- one of them shows none of its own (its name, pack, net quantity or a read weight) while the listing's name has none.
create or replace function public._food_weight_shown(p_product uuid, p_name text) returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select case when (select count(*) from public.product_variants v where v.product_id = p_product and v.is_active) > 1
                   and lower(p_name) !~ '[0-9]+(\.[0-9]+)? ?(kg|gms|gm|g|ml|l)([^a-z]|$)'
                   and exists (
                     select 1 from public.product_variants v
                      where v.product_id = p_product and v.is_active
                        and coalesce(v.options ->> 'pack', '') = '' and coalesce(v.net_qty, '') = ''
                        and not coalesce(v.weight_source in ('shop', 'admin', 'weighed', 'packed') and v.weight_g > 0, false)
                        and v.label !~* '[0-9]+(\.[0-9]+)?\s*(kg|kgs|kilograms?|g|gm|gms|gr|grams?|ml|l|litres?|liters?)\y')
              then null
         else coalesce(
    (select nullif(v.options ->> 'pack', '') from public.product_variants v
      where v.product_id = p_product and v.is_active and coalesce(v.options ->> 'pack', '') <> '' limit 1),
    (select v.net_qty from public.product_variants v
      where v.product_id = p_product and v.is_active and coalesce(v.net_qty, '') <> '' limit 1),
    substring(lower(p_name) from '([0-9]+(\.[0-9]+)? ?(kg|gms|gm|g|ml|l))([^a-z]|$)'),
    public._pack_by_weight(p_product, 'food')) end;
$$;
revoke all on function public._food_weight_shown(uuid, text) from public, anon, authenticated;

notify pgrst, 'reload schema';
