-- D-221 (founder, 2026-12-12): a food listing goes live only when its page shows a weight. Since D-202 the store
-- shows a weight only when someone read it (the pack's words, the net quantity, the name, or an option weighed, typed,
-- read from the shop or from the label); an estimate is hidden, and 2,105 live food listings showed none. D-129's
-- check (every active option has a weight) stays; this adds, for food, the weight customers see.
--
-- Every path that publishes already takes a refusal one listing at a time (Publish all drafts and the runner catch
-- it and say why; the admin's Publish shows it), so a food draft on an estimate simply stays a draft.

-- The weight a food listing's page would show, read from its own rows (not store_variants, which holds only live
-- listings): as _store_pack, the pack's words first, then the net quantity, the name's own numbers and a weight
-- someone read (_pack_by_weight). Null when the page would show none.
create function public._food_weight_shown(p_product uuid, p_name text) returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(
    (select nullif(v.options ->> 'pack', '') from public.product_variants v
      where v.product_id = p_product and v.is_active and coalesce(v.options ->> 'pack', '') <> '' limit 1),
    (select v.net_qty from public.product_variants v
      where v.product_id = p_product and v.is_active and coalesce(v.net_qty, '') <> '' limit 1),
    substring(lower(p_name) from '([0-9]+(\.[0-9]+)? ?(kg|gms|gm|g|ml|l))([^a-z]|$)'),
    public._pack_by_weight(p_product, 'food'));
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
