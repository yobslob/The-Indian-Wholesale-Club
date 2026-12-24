-- D-240 (founder, 2026-12-24, "State by state"): a state can be closed and opened.
--
-- Closing a state takes its own listings and recipes off the store and remembers each one; opening it brings back exactly
-- those. The global feed (no state on the listing) is never touched.
--
-- What "closed" is: regions.closed_at. It is apart from is_live, which on 2026-12-24 is off for most states whose pieces
-- sell all the same: this migration closes nothing, and the store is the same until an admin presses Close.
--
-- One rule holds at every door (the trigger _closed_state_product): a listing may not be live while its state is closed, or
-- while the store it ships from (D-240, ships_from) belongs to a closed state. Whatever tries (Publish all, the sourcing
-- runner, a held listing coming back, an admin), it is archived and kept in state_closures, ready for the opening. So a
-- state's new shelf can be published, past the quality gate (D-233), while the state is closed.
--
-- What it costs: one row per waiting listing (about 100 bytes; 15,000 listings, 1.5 MB); an admin's Close and Open run in
-- batches inside the 8 s limit (D-146) and refresh the store once, at the end (D-145).

alter table public.regions
  add column closed_at timestamptz,
  add constraint regions_closed_is_not_live check (closed_at is null or not is_live);
comment on column public.regions.closed_at is 'D-240: closed by an admin; its own pieces and recipes wait in state_closures until it opens';

create table public.state_closures (
  id bigint generated always as identity primary key,
  region_id uuid not null references public.regions(id) on delete cascade,
  -- deferred: a listing written straight as live is recorded before its own row is there
  product_id uuid unique references public.products(id) on delete cascade deferrable initially deferred,
  recipe_id uuid unique references public.recipes(id) on delete cascade deferrable initially deferred,
  was_on_sale boolean not null,
  home_rank integer,
  tried_at timestamptz,
  kept_back text check (char_length(kept_back) <= 300),
  closed_at timestamptz not null default now(),
  check (num_nonnulls(product_id, recipe_id) = 1)
);
comment on table public.state_closures is
  'D-240: what waits for a state to open, a row per listing or recipe (it is archived meanwhile). kept_back: why the last opening left it';
create index state_closures_region_idx on public.state_closures (region_id, id);
alter table public.state_closures enable row level security;
create policy admin_read on public.state_closures for select to authenticated using ((select public.is_admin()));
revoke all on public.state_closures from anon, authenticated;
grant select on public.state_closures to authenticated;
grant all on public.state_closures to service_role;

-- The closed state that keeps a piece off the store: its own, or its store's. The one being opened counts as open.
create function public._closed_state(p_region uuid, p_ships_from uuid) returns uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select r.id from public.regions r
   where r.closed_at is not null
     and r.id in (p_region, (select sp.region_id from public.ship_places sp where sp.id = p_ships_from))
     and r.id is distinct from nullif(current_setting('iwc.opening_state', true), '')::uuid
   order by (r.id = p_region) desc nulls last limit 1;
$$;
revoke all on function public._closed_state(uuid, uuid) from public, anon, authenticated;

-- Named to run after every other BEFORE trigger on products: the weight and quality gates have judged it by then.
create function public._closed_state_product() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_closed uuid;
  v_sells boolean;
begin
  if new.status <> 'live' and (tg_op = 'INSERT' or old.status <> 'archived') then
    return new;
  end if;
  v_closed := public._closed_state(new.region_id, new.ships_from);
  if new.status = 'live' and v_closed is not null then
    insert into public.state_closures (region_id, product_id, was_on_sale)
    values (v_closed, new.id, tg_op = 'UPDATE' and (old.status = 'live' or old.published_at is not null))
    on conflict (product_id) do update
      set region_id = excluded.region_id, was_on_sale = state_closures.was_on_sale or excluded.was_on_sale, kept_back = null;
    new.status := 'archived';
  elsif tg_op = 'UPDATE' and old.status = 'archived' then
    if new.status <> 'archived' then
      delete from public.state_closures where product_id = new.id;   -- opened, or taken out by hand
    elsif (new.region_id, new.ships_from) is distinct from (old.region_id, old.ships_from)
          and exists (select 1 from public.state_closures where product_id = new.id) then
      if v_closed is not null then
        update public.state_closures set region_id = v_closed where product_id = new.id;
      else   -- moved out of the closed state: it sells again, unless a gate refused it at the last opening
        delete from public.state_closures where product_id = new.id returning kept_back is null into v_sells;
        if v_sells then new.status := 'live'; end if;
      end if;
    end if;
  end if;
  return new;
end $$;
revoke all on function public._closed_state_product() from public, anon, authenticated;
create trigger products_zz_closed_state before insert or update of status, region_id, ships_from on public.products
  for each row execute function public._closed_state_product();

create function public._closed_state_recipe() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_closed uuid;
begin
  if new.status <> 'live' and (tg_op = 'INSERT' or old.status <> 'archived') then
    return new;
  end if;
  v_closed := public._closed_state(new.region_id, null);
  if new.status = 'live' and v_closed is not null then
    insert into public.state_closures (region_id, recipe_id, was_on_sale, home_rank)
    values (v_closed, new.id, tg_op = 'UPDATE' and old.status = 'live', new.home_rank)
    on conflict (recipe_id) do update
      set region_id = excluded.region_id, was_on_sale = state_closures.was_on_sale or excluded.was_on_sale, kept_back = null;
    new.status := 'archived';
    new.home_rank := null;
  elsif tg_op = 'UPDATE' and old.status = 'archived' then
    if new.status <> 'archived' then
      delete from public.state_closures where recipe_id = new.id;
    elsif new.region_id is distinct from old.region_id
          and exists (select 1 from public.state_closures where recipe_id = new.id) then
      if v_closed is not null then
        update public.state_closures set region_id = v_closed where recipe_id = new.id;
      else
        delete from public.state_closures where recipe_id = new.id;   -- it stays archived: its kit was never checked here
      end if;
    end if;
  end if;
  return new;
end $$;
revoke all on function public._closed_state_recipe() from public, anon, authenticated;
create trigger recipes_zz_closed_state before insert or update of status, region_id on public.recipes
  for each row execute function public._closed_state_recipe();

-- As 20261223090000_quality_gate: two listings that sold side by side come back side by side (a new twin is still refused).
CREATE OR REPLACE FUNCTION public._weight_before_live()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_missing text;
  v_bad text[];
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
    -- on publish (draft to live, as every path does): a listing inserted live has no options yet to judge; the options'
    -- own trigger judges it as they arrive
    if tg_op = 'UPDATE' then
      if new.product_type = 'food' and public._food_weight_shown(new.id, new.name) is null then
        raise exception 'weight_missing: % shows no weight: an estimate is not shown, so read it from the label or the shop, or type it (D-221)',
          new.name using errcode = '23514';
      end if;
      v_bad := public._standing_problems(new);
      if old.status = 'paused' or exists (select 1 from public.state_closures c where c.product_id = new.id and c.was_on_sale) then
        v_bad := array_remove(v_bad, 'duplicate');
      end if;
      if cardinality(v_bad) > 0 then
        raise exception 'quality_held: %: % (Products, Check before live, D-233)', left(new.name, 80), public._problem_words(v_bad)
          using errcode = '23514';
      end if;
    end if;
  end if;
  -- on the store, or put away by a person: nothing is held any more
  if tg_op = 'UPDATE' and new.status is distinct from old.status and new.status <> 'paused' then
    new.held_at := null;
    if new.status in ('live', 'archived') then new.held_for := null; end if;
  end if;
  return new;
end $function$

;

-- A closed state's recipe may be made ready with the pieces that wait beside it.
CREATE OR REPLACE FUNCTION public._recipe_blockers(p_id uuid)
 RETURNS text[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select array_remove(array[
    case when r.content_status <> 'approved' then 'words_not_approved' end,
    case when not exists (
           select 1 from public.recipe_ingredients i
           join public.product_variants v on v.id = i.variant_id and v.is_active
           join public.products p on p.id = v.product_id and p.product_type = 'food'
                and (p.status = 'live' or exists (select 1 from public.state_closures c where c.product_id = p.id and c.region_id = r.region_id))
           where i.recipe_id = r.id and i.source = 'iwc' and i.instead_of is null)
         then 'no_iwc_line' end], null)
  from public.recipes r where r.id = p_id;
$function$

;

-- ------------------------------------------------------------------ Admin -> States

-- One call: every state with what sells and what waits, and the global feed's own numbers (region_id null).
create function public.admin_states() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  return (
    with pieces as (select region_id, count(*) as n from public.products where status = 'live' group by region_id),
    dishes as (select region_id, count(*) as n from public.recipes where status = 'live' group by region_id),
    waits as (select region_id, count(product_id) as pieces, count(recipe_id) as recipes, count(kept_back) as kept_back
                from public.state_closures group by region_id)
    select jsonb_build_object(
      'global', jsonb_build_object('pieces', coalesce((select n from pieces where region_id is null), 0),
                                   'recipes', coalesce((select n from dishes where region_id is null), 0)),
      'states', (select jsonb_agg(jsonb_build_object(
                   'id', r.id, 'slug', r.slug, 'name', r.name, 'is_live', r.is_live, 'closed_at', r.closed_at,
                   'content_status', r.content_status, 'greeting', nullif(concat_ws(' · ', r.greeting_native, r.greeting_latin), ''),
                   'pieces', coalesce(p.n, 0), 'recipes', coalesce(d.n, 0),
                   'waiting_pieces', coalesce(w.pieces, 0), 'waiting_recipes', coalesce(w.recipes, 0),
                   'kept_back', coalesce(w.kept_back, 0), 'store_city', sp.city, 'store_ready', coalesce(sp.is_ready, false))
                 order by r.sort_order, r.name)
                 from public.regions r
                 left join pieces p on p.region_id = r.id
                 left join dishes d on d.region_id = r.id
                 left join waits w on w.region_id = r.id
                 left join public.ship_places sp on sp.region_id = r.id)));
end $$;

-- Closes a state, p_limit listings a call; the page calls again until left is 0. From the first call on nothing new of the
-- state can go live, so a run that stops halfway is finished by pressing Close again.
create function public.admin_close_state(p_region uuid, p_limit integer default 200) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_place uuid := (select id from public.ship_places where region_id = p_region);
  v_pieces integer;
  v_recipes integer;
  v_left integer;
begin
  if not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  update public.regions set closed_at = coalesce(closed_at, now()), is_live = false where id = p_region;
  if not found then
    raise exception 'state_not_found' using errcode = 'P0001';
  end if;
  -- "set to live" while the state is closed is what the trigger archives and records: one path for every closing
  update public.recipes set status = 'live' where region_id = p_region and status = 'live';
  get diagnostics v_recipes = row_count;
  update public.products set status = 'live'
   where id in (select id from public.products
                 where status = 'live' and (region_id = p_region or ships_from = v_place)
                 order by id limit least(greatest(coalesce(p_limit, 200), 1), 500));
  get diagnostics v_pieces = row_count;
  select count(*) into v_left from public.products where status = 'live' and (region_id = p_region or ships_from = v_place);
  return jsonb_build_object('pieces', v_pieces, 'recipes', v_recipes, 'left', v_left);
end $$;

-- Opens a state, p_limit listings a call: the pieces, then the recipes (a kit needs its pieces on sale). p_run is null on the
-- first call and what that call answered on the next ones, so each row is tried once a press. A piece the gates refuse now
-- (its weight or price went wrong meanwhile) stays put away with the reason; it never stops the others. The state is open to
-- customers only with the last batch, when the page refreshes the store once.
create function public.admin_open_state(p_region uuid, p_run timestamptz default null, p_limit integer default 100) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_run timestamptz := coalesce(p_run, clock_timestamp());
  c record;
  v_new uuid[];
  v_pieces integer := 0;
  v_recipes integer := 0;
  v_kept integer := 0;
  v_left integer;
begin
  if not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  perform 1 from public.regions where id = p_region for update;
  if not found then
    raise exception 'state_not_found' using errcode = 'P0001';
  end if;
  perform set_config('iwc.opening_state', p_region::text, true);

  for c in
    select * from public.state_closures
     where region_id = p_region and (tried_at is null or tried_at < v_run)
     order by (recipe_id is not null), id
     limit least(greatest(coalesce(p_limit, 100), 1), 300)
  loop
    begin
      if c.product_id is not null then
        update public.products
           set status = 'live', published_at = case when c.was_on_sale then coalesce(published_at, now()) else now() end
         where id = c.product_id;
        v_pieces := v_pieces + 1;
      else
        -- a recipe that was never on sale takes the state's own pieces, which came back just before it; one that was keeps
        -- the kit it had
        if not c.was_on_sale then
          v_new := array[c.recipe_id];
          update public.recipe_ingredients set source = 'iwc'
           where recipe_id = c.recipe_id and source = 'local' and match_words ~ '[A-Za-z0-9]';
          perform public._recipe_pick(v_new, true, true);
        end if;
        update public.recipes set status = 'live' where id = c.recipe_id;
        if c.home_rank is not null and not exists (select 1 from public.recipes where home_rank = c.home_rank) then
          update public.recipes set home_rank = c.home_rank where id = c.recipe_id;
        end if;
        v_recipes := v_recipes + 1;
      end if;
    exception when check_violation then
      update public.state_closures set tried_at = v_run, kept_back = left(sqlerrm, 300) where id = c.id;
      v_kept := v_kept + 1;
    end;
  end loop;

  select count(*) into v_left from public.state_closures where region_id = p_region and (tried_at is null or tried_at < v_run);
  if v_left = 0 then
    update public.regions set closed_at = null, is_live = true where id = p_region;
  end if;
  perform set_config('iwc.opening_state', '', true);
  return jsonb_build_object('pieces', v_pieces, 'recipes', v_recipes, 'kept_back', v_kept, 'left', v_left, 'run', v_run);
end $$;

-- What the last opening left out, with the reason, to fix from its page.
create function public.admin_kept_back(p_region uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(to_jsonb(x)) from (
      select c.product_id, c.recipe_id, coalesce(p.name, r.name) as name, c.kept_back as why
        from public.state_closures c
        left join public.products p on p.id = c.product_id
        left join public.recipes r on r.id = c.recipe_id
       where c.region_id = p_region and c.kept_back is not null
       order by c.id limit 100) x), '[]'::jsonb);
end $$;

revoke all on function public.admin_states(), public.admin_close_state(uuid, integer),
  public.admin_open_state(uuid, timestamptz, integer), public.admin_kept_back(uuid) from public, anon;
grant execute on function public.admin_states(), public.admin_close_state(uuid, integer),
  public.admin_open_state(uuid, timestamptz, integer), public.admin_kept_back(uuid) to authenticated;

-- ------------------------------------------------------------------ the store: sold out, not gone

-- A piece that was on sale and now waits: its page keeps its address and says Sold out. Null for anything else (the 404).
-- state: only when the listing itself says its state; a piece without one never names the state it waits for (D-003).
create function public.store_waiting_piece(p_region_slug text, p_product_slug text) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'name', p.name, 'product_type', p.product_type,
    'image_path', (select m.storage_path from public.product_media m where m.product_id = p.id
                    order by m.is_primary desc, m.sort_order limit 1),
    'state', case when r.closed_at is not null then jsonb_build_object('slug', r.slug, 'name', r.name) end)
  from public.products p
  join public.state_closures c on c.product_id = p.id and c.was_on_sale
  left join public.regions r on r.id = p.region_id
  where p.slug = p_product_slug and coalesce(r.slug, 'india') = p_region_slug and p.status = 'archived'
    and (not p.is_placeholder or public.dev_preview());
$$;
revoke all on function public.store_waiting_piece(text, text) from public;
grant execute on function public.store_waiting_piece(text, text) to anon, authenticated, service_role;

notify pgrst, 'reload schema';
