-- D-221 (founder, 2026-12-12): a food listing goes live only when its page shows a weight. Since D-202 the store
-- shows a weight only when someone read it (the pack's words, the net quantity, the name, or an option weighed, typed,
-- read from the shop or from the label); an estimate is hidden, and 2,105 live food listings showed none. D-129's
-- check (every active option has a weight) stays; this adds, for food, the weight customers see.
--
-- Every path that publishes already takes a refusal one listing at a time (Publish all drafts and the runner catch
-- it and say why; the admin's Publish shows it), so a food draft on an estimate simply stays a draft.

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
create function public._food_weight_shown(p_product uuid, p_name text) returns text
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

-- As 20261015160000_weights, and for food the weight its page shows (D-221).
create or replace function public._weight_before_live() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_missing text;
begin
  if new.status = 'live' and (tg_op = 'INSERT' or old.status is distinct from 'live')
     and not new.is_placeholder and not new.is_us_stock then
    select string_agg(v.label, ', ' order by v.sort_order, v.label) into v_missing
      from public.product_variants v
     where v.product_id = new.id and v.is_active and v.weight_g is null;
    if v_missing is not null then
      raise exception 'weight_missing: % has no weight for %: its price would rest on a guess (D-129)',
        new.name, left(v_missing, 120) using errcode = '23514';
    end if;
    -- on publish (draft to live, as every path does): a listing inserted live has no options yet to judge
    if tg_op = 'UPDATE' and new.product_type = 'food' and public._food_weight_shown(new.id, new.name) is null then
      raise exception 'weight_missing: % shows no weight: an estimate is not shown, so read it from the label or the shop, or type it (D-221)',
        new.name using errcode = '23514';
    end if;
  end if;
  return new;
end $$;
revoke all on function public._weight_before_live() from public, anon, authenticated;

notify pgrst, 'reload schema';
