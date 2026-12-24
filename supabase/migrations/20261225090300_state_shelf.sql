-- D-240 (founder, 2026-12-24, "State by state"): the sourcing runner's doors for a state's own shelf.
--
--  1. worker_places(): the state stores and where they stand, so the runner reads a shop as the store sees it.
--  2. worker_shelf_add(): one reviewed row of a shelf becomes a draft that ships from that store. It goes through
--     worker_sourcing_add (D-118), so nothing already listed is listed twice, its price follows the rules and it is a draft
--     until published past the quality gate (D-233).
--  3. worker_verify_plan() can be asked for one state: its listings and those that wait for its opening, so their stock and
--     prices are true on the day. Asked without a state it answers as before.
-- What it costs: nothing until the runner is started.

create function public.worker_places() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_worker() then
    raise exception 'worker_only' using errcode = '42501';
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('slug', p.slug, 'city', p.city, 'lat', p.lat, 'lon', p.lon,
                                                       'state', r.slug) order by p.slug)
                     from public.ship_places p join public.regions r on r.id = p.region_id), '[]'::jsonb);
end $$;

-- p_shows: own = the state's own piece, its listing says the state; state_page = no state on its listing (D-004), shown on that
-- state's page only; everywhere = no state, in the whole store (founder, D-241: some of them).
alter table public.products
  add column state_page_only boolean not null default false,
  add constraint products_state_page_needs_store check (not state_page_only or ships_from is not null);
comment on column public.products.state_page_only is 'D-241: a store''s everyday piece shown only on its store''s state page and in search. Admin only (D-003)';
create index products_state_page_only_idx on public.products (id) where state_page_only;

create function public.worker_shelf_add(p_place text, p_shows text, p_type public.product_type, p_category text, p_listing jsonb)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_place public.ship_places;
  v_region uuid;
  v_category uuid;
  v_name text;
  v_target uuid;
  v_added jsonb;
begin
  if not public.is_worker() then
    raise exception 'worker_only' using errcode = '42501';
  end if;
  if p_shows is null or p_shows not in ('own', 'state_page', 'everywhere') then
    raise exception 'shows_invalid' using errcode = 'P0001';
  end if;
  select * into v_place from public.ship_places where slug = p_place;
  if not found then
    raise exception 'place_not_found' using errcode = 'P0001';
  end if;
  select id into v_category from public.categories where slug = p_category and product_type = p_type;
  if not found then
    raise exception 'category_not_found' using errcode = 'P0001';
  end if;
  v_region := case when p_shows = 'own' then v_place.region_id end;
  v_name := left('Shelf ' || p_place || ': ' || p_category, 120);
  -- the shelf's own target, held only inside this call: the runner's searches never see it
  select id into v_target from public.sourcing_targets
   where region_id is not distinct from v_region and lower(name) = lower(v_name) for update;
  if not found then
    insert into public.sourcing_targets (name, query, product_type, category_id, region_id, status, created_by)
    values (v_name, v_name, p_type, v_category, v_region, 'searching', auth.uid()) returning id into v_target;
  else
    update public.sourcing_targets set status = 'searching' where id = v_target;
  end if;
  v_added := public.worker_sourcing_add(v_target, p_listing);
  if (v_added ->> 'created')::boolean then
    update public.products set ships_from = v_place.id, state_page_only = (p_shows = 'state_page') where id = (v_added ->> 'product_id')::uuid;
  end if;
  update public.sourcing_targets set status = 'paused', searched_at = now() where id = v_target;
  return v_added;
end $$;

drop function public.worker_verify_plan(public.product_type, uuid, integer, boolean);
CREATE OR REPLACE FUNCTION public.worker_verify_plan(p_type product_type DEFAULT NULL::product_type, p_after uuid DEFAULT NULL::uuid, p_limit integer DEFAULT 50, p_drafts boolean DEFAULT false, p_state text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if not public.is_worker() then
    raise exception 'worker_only' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'product_id', p.id, 'name', p.name, 'status', p.status, 'product_type', p.product_type,
             'shop_title', p.shop_title,
             'sources', (select coalesce(jsonb_agg(jsonb_build_object(
                                   'id', ps.id, 'variant_id', ps.variant_id, 'site', ps.site,
                                   'page_url', ps.page_url, 'item_url', ps.item_url, 'item_key', ps.item_key,
                                   'label', v.label, 'options', v.options)
                                 order by ps.created_at), '[]'::jsonb)
                           from public.product_sources ps
                           join public.product_variants v on v.id = ps.variant_id
                          where ps.product_id = p.id),
             'variants', (select coalesce(jsonb_agg(jsonb_build_object(
                                    'id', v.id, 'label', v.label, 'weight_g', v.weight_g,
                                    'weight_source', v.weight_source, 'net_qty', v.net_qty,
                                    'is_active', v.is_active)
                                  order by v.sort_order, v.label), '[]'::jsonb)
                            from public.product_variants v where v.product_id = p.id))
           order by p.id)
      from (select p.* from public.products p
             where not p.is_placeholder and not p.is_us_stock
               and (p_type is null or p.product_type = p_type)
               and (p.status in ('live', 'paused') or (p_drafts and p.status = 'draft')
                    or (p_state is not null and exists (select 1 from public.state_closures c where c.product_id = p.id)))
               and (p_state is null
                    or p.region_id = (select r.id from public.regions r where r.slug = p_state)
                    or p.ships_from = (select sp.id from public.ship_places sp join public.regions r on r.id = sp.region_id where r.slug = p_state))
               and (p_after is null or p.id > p_after)
               and exists (select 1 from public.product_sources ps where ps.product_id = p.id)
             order by p.id
             limit least(greatest(p_limit, 1), 100)) p), '[]'::jsonb);
end $function$

;
revoke all on function public.worker_places(), public.worker_shelf_add(text, text, public.product_type, text, jsonb),
  public.worker_verify_plan(public.product_type, uuid, integer, boolean, text) from public, anon;
grant execute on function public.worker_places(), public.worker_shelf_add(text, text, public.product_type, text, jsonb),
  public.worker_verify_plan(public.product_type, uuid, integer, boolean, text) to authenticated;

notify pgrst, 'reload schema';
