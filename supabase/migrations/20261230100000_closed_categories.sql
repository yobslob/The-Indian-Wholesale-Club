-- D-257 (founder, 2026-12-30): only traditional Indian clothing sells; the Western categories come off the store.
--
-- A category can be taken off sale and put back, as a state is closed and opened (D-240). What "off sale" is:
-- categories.is_active = false, a column that until now was true everywhere and hid nothing but the name.
--
-- One rule holds at every door (the trigger _closed_category_product): a listing may not be live while its category is off
-- sale. Whatever tries (Publish all, the sourcing runner, a held listing coming back, an admin, a state's opening), it is
-- archived and kept in category_closures, so putting the category back brings back exactly what the switch took away.
--
-- This migration then does the founder's turn-down: Indian pieces filed under a Western category (a Nehru jacket under
-- Jackets, a saree blouse under Tops) move to the category they belong to, and the four categories go off sale. On the live
-- store of 2026-12-30 that is about 1,300 of 2,050 clothing listings off and about 64 moved.
--
-- What it costs: one row per listing put away (about 100 bytes; 1,300 rows, 0.2 MB). Fewer live listings make every list,
-- the sitemap and the product feed smaller.

create table public.category_closures (
  -- deferred: a listing written straight as live is recorded before its own row is there
  product_id uuid primary key references public.products(id) on delete cascade deferrable initially deferred,
  category_id uuid not null references public.categories(id) on delete cascade,
  was_on_sale boolean not null,
  tried_at timestamptz,
  kept_back text check (char_length(kept_back) <= 300),
  closed_at timestamptz not null default now()
);
comment on table public.category_closures is
  'D-257: what waits for its category to go back on sale, a row per listing (it is archived meanwhile). kept_back: why the last opening left it';
create index category_closures_category_idx on public.category_closures (category_id, product_id);
alter table public.category_closures enable row level security;
create policy admin_read on public.category_closures for select to authenticated using ((select public.is_admin()));
revoke all on public.category_closures from anon, authenticated;
grant select on public.category_closures to authenticated;
grant all on public.category_closures to service_role;
comment on column public.categories.is_active is 'D-257: false = off sale: its listings wait in category_closures, and the runner searches nothing for it';
-- food sells inside recipes too, whose kits a switch here would break: food is never closed this way
alter table public.categories add constraint categories_food_stays check (is_active or product_type <> 'food');

-- Runs after the weight and quality gates and before products_zz_closed_state, so the two never both keep a piece.
create function public._closed_category_product() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_closed boolean;
  v_was boolean;
begin
  if new.status <> 'live' and (tg_op = 'INSERT' or old.status <> 'archived') then
    return new;
  end if;
  v_closed := new.category_id is distinct from nullif(current_setting('iwc.opening_category', true), '')::uuid
    and exists (select 1 from public.categories c where c.id = new.category_id and not c.is_active);
  if new.status = 'live' and v_closed then
    -- a state that opens hands its piece over: it waits for the category alone now
    delete from public.state_closures where product_id = new.id returning was_on_sale into v_was;
    insert into public.category_closures (product_id, category_id, was_on_sale)
    values (new.id, new.category_id, coalesce(v_was, false) or (tg_op = 'UPDATE' and (old.status = 'live' or old.published_at is not null)))
    on conflict (product_id) do update
      set category_id = excluded.category_id, was_on_sale = category_closures.was_on_sale or excluded.was_on_sale, kept_back = null;
    new.status := 'archived';
  elsif tg_op = 'UPDATE' and old.status = 'archived' then
    if new.status <> 'archived' then
      delete from public.category_closures where product_id = new.id;   -- back on sale, or taken out by hand
    elsif new.category_id is distinct from old.category_id then
      if v_closed then
        update public.category_closures set category_id = new.category_id where product_id = new.id;
      else   -- moved to a category that sells: an admin sets it live like any other, past every gate
        delete from public.category_closures where product_id = new.id;
      end if;
    end if;
  end if;
  return new;
end $$;
revoke all on function public._closed_category_product() from public, anon, authenticated;
create trigger products_zy_closed_category before insert or update of status, category_id on public.products
  for each row execute function public._closed_category_product();

-- As 20261225090100_state_closures: two listings that sold side by side come back side by side.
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
      if old.status = 'paused' or exists (select 1 from public.state_closures c where c.product_id = new.id and c.was_on_sale)
         or exists (select 1 from public.category_closures c where c.product_id = new.id and c.was_on_sale) then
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
end $function$;

-- As 20261016120000_runner_by_type, and nothing is searched for a category that is off sale.
CREATE OR REPLACE FUNCTION public.worker_sourcing_plan(p_checks integer DEFAULT 400, p_type product_type DEFAULT NULL::product_type, p_site text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  s public.sourcing_settings;
  v_now timestamptz := clock_timestamp();   -- marks this call's claims (two calls in one transaction differ)
begin
  if not public.is_worker() then
    raise exception 'worker_only' using errcode = '42501';
  end if;
  select * into s from public.sourcing_settings where id = 1;
  update public.sourcing_targets set status = 'queued', claimed_at = null
   where (status = 'searching' and claimed_at < now() - interval '6 hours')
      or (status = 'none' and searched_at < now() - interval '30 days');
  update public.sourcing_targets t set status = 'searching', claimed_at = v_now
    from (select id from public.sourcing_targets where status = 'queued'
             -- D-257: nothing is searched for a category that is off sale
             and category_id in (select id from public.categories where is_active)
             and (p_type is null or product_type = p_type)
             and (p_site is null or sites is null or p_site = any(sites))
           order by tier nulls last, created_at limit s.targets_per_run for update skip locked) q
   where t.id = q.id;

  return jsonb_build_object(
    'settings', to_jsonb(s) - 'id' - 'updated_at' - 'updated_by',
    'shops', coalesce((select jsonb_agg(jsonb_build_object('site', site, 'label', label, 'reader', reader,
                                                          'product_types', product_types, 'delivery_days', delivery_days)
                                        order by sort_order)
                         from public.sourcing_shops
                        where is_enabled and (p_site is null or site = p_site)
                          and (p_type is null or p_type = any(product_types))), '[]'::jsonb),
    'targets', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'query', t.query,
                                                            'must_match', t.must_match, 'product_type', t.product_type,
                                                            'category', c.slug, 'region', r.slug, 'tier', t.tier,
                                                            'sites', t.sites, 'min_price_paise', t.min_price_paise,
                                                            'max_price_paise', t.max_price_paise, 'listings', t.listings)
                                          order by t.tier nulls last, t.created_at)
                           from public.sourcing_targets t
                           join public.categories c on c.id = t.category_id
                           left join public.regions r on r.id = t.region_id
                          where t.status = 'searching' and t.claimed_at = v_now), '[]'::jsonb),
    'checks', coalesce((select jsonb_agg(q.x) from (
        select jsonb_build_object(
                 'product_id', p.id, 'name', p.name,
                 'sources', (select jsonb_agg(jsonb_build_object('id', ps.id, 'site', ps.site, 'page_url', ps.page_url,
                                                                'item_url', ps.item_url, 'item_key', ps.item_key,
                                                                'label', v.label, 'options', v.options))
                               from public.product_sources ps
                               join public.product_variants v on v.id = ps.variant_id
                              where ps.product_id = p.id)) as x
          from public.products p
         where p.status <> 'archived'
           and (p_type is null or p.product_type = p_type)
           and exists (select 1 from public.product_sources ps where ps.product_id = p.id)
           and (p_site is null or not exists (select 1 from public.product_sources ps
                                               where ps.product_id = p.id and ps.site <> p_site))
           and (p.source_checked_at is null
                or p.source_checked_at < now() - make_interval(days => s.check_every_days))
         order by p.source_checked_at nulls first
         limit greatest(least(p_checks, 2000), 0)) q), '[]'::jsonb),
    'known', coalesce((select jsonb_agg(site || '|' || item_key) from public.product_sources
                        where item_key is not null), '[]'::jsonb));
end $function$;

-- ------------------------------------------------------------------ Admin -> Products -> Categories

-- Clothing's and home's categories, with what sells and what waits.
create function public.admin_category_sales() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  return (
    with sells as (select category_id, count(*) as n from public.products where status = 'live' and product_type <> 'food' group by 1),
         waits as (select category_id, count(*) as n, count(kept_back) as kept from public.category_closures group by 1)
    select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'product_type', c.product_type, 'on_sale', c.is_active,
             'live', coalesce(s.n, 0), 'waiting', coalesce(w.n, 0), 'kept_back', coalesce(w.kept, 0))
             order by c.product_type, c.sort_order, c.name), '[]'::jsonb)
      from public.categories c
      left join sells s on s.category_id = c.id
      left join waits w on w.category_id = c.id
     where c.product_type <> 'food');
end $$;

-- Takes a category off sale, p_limit listings a call; the page calls again until left is 0. From the first call on nothing
-- new of it can go live, so a run that stops halfway is finished by pressing it again.
create function public.admin_close_category(p_category uuid, p_limit integer default 200) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_type public.product_type;
  v_pieces integer;
  v_left integer;
begin
  if not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  select product_type into v_type from public.categories where id = p_category for update;
  if not found or v_type = 'food' then
    raise exception 'category_not_found' using errcode = 'P0001';
  end if;
  update public.categories set is_active = false where id = p_category and is_active;
  -- "set to live" while the category is off sale is what the trigger archives and records: one path for every closing
  update public.products set status = 'live'
   where id in (select id from public.products where status = 'live' and category_id = p_category
                 order by id limit least(greatest(coalesce(p_limit, 200), 1), 500));
  get diagnostics v_pieces = row_count;
  select count(*) into v_left from public.products where status = 'live' and category_id = p_category;
  return jsonb_build_object('pieces', v_pieces, 'left', v_left);
end $$;

-- Puts a category back on sale, p_limit listings a call. p_run: null on the first call, then what that call answered, so
-- each listing is tried once a press. One the gates refuse now stays put away with the reason and never stops the others.
create function public.admin_open_category(p_category uuid, p_run timestamptz default null, p_limit integer default 150) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_run timestamptz := coalesce(p_run, clock_timestamp());
  c record;
  v_pieces integer := 0;
  v_kept integer := 0;
  v_left integer;
begin
  if not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  perform 1 from public.categories where id = p_category for update;
  if not found then
    raise exception 'category_not_found' using errcode = 'P0001';
  end if;
  perform set_config('iwc.opening_category', p_category::text, true);
  for c in
    select * from public.category_closures
     where category_id = p_category and (tried_at is null or tried_at < v_run)
     order by product_id limit least(greatest(coalesce(p_limit, 150), 1), 300)
  loop
    begin
      update public.products
         set status = 'live', published_at = case when c.was_on_sale then coalesce(published_at, now()) else now() end
       where id = c.product_id;
      v_pieces := v_pieces + 1;
    exception when check_violation then
      update public.category_closures set tried_at = v_run, kept_back = left(sqlerrm, 300) where product_id = c.product_id;
      v_kept := v_kept + 1;
    end;
  end loop;
  select count(*) into v_left from public.category_closures where category_id = p_category and (tried_at is null or tried_at < v_run);
  if v_left = 0 then
    update public.categories set is_active = true where id = p_category and not is_active;
  end if;
  perform set_config('iwc.opening_category', '', true);
  return jsonb_build_object('pieces', v_pieces, 'kept_back', v_kept, 'left', v_left, 'run', v_run);
end $$;

revoke all on function public.admin_category_sales(), public.admin_close_category(uuid, integer),
  public.admin_open_category(uuid, timestamptz, integer) from public, anon;
grant execute on function public.admin_category_sales(), public.admin_close_category(uuid, integer),
  public.admin_open_category(uuid, timestamptz, integer) to authenticated;

-- ------------------------------------------------------------------ the turn-down itself

-- Saree blouses get their own line under Sarees (first: "Silk Zari Saree Blouse" is not a silk saree).
insert into public.subcategories (category_slug, slug, name, sort_order, words)
select 'sarees', 'saree-blouses', 'Saree Blouses', 0, 'saree blouses?|readymade (\w+ ){0,2}blouses?'
 where not exists (select 1 from public.subcategories where slug = 'saree-blouses');

-- The Indian pieces filed under a Western category, whatever their status, to where they belong. Read against the 1,363
-- live names in the four categories on 2026-12-30: 64 move, none of them Western.
update public.products p set category_id = dest.id
  from public.categories src, public.categories dest,
       (values ('jackets-and-knitwear', 'suits-and-sets', 'nehru|\m(bandhgalas?|sherwanis?)\M'),
               ('shirts-and-tops', 'sarees', '\m(saree blouses?|readymade (\w+ ){0,2}blouses?|cholis?)\M'),
               ('shirts-and-tops', 'kurtas', '\m(kurtas?|kurtis?)\M'),
               ('jeans-and-trousers', 'suits-and-sets', '\m(salwars?|churidars?|patialas?|palazzos?|shararas?)\M'),
               ('jeans-and-trousers', 'dhotis-and-mundus', '\m(dhotis?|veshtis?|mundus?)\M'),
               ('co-ords-and-dresses', 'suits-and-sets', '\m(anarkalis?|ethnic|dupattas?|palazzos?|kurtas?|kurtis?|lehengas?|shararas?)\M')
       ) as m (from_slug, to_slug, words)
 where src.slug = m.from_slug and dest.slug = m.to_slug and p.category_id = src.id and p.name ~* m.words;

update public.categories set is_active = false
 where slug in ('jeans-and-trousers', 'shirts-and-tops', 'co-ords-and-dresses', 'jackets-and-knitwear');
update public.products p set status = 'live'
  from public.categories c where c.id = p.category_id and not c.is_active and p.status = 'live';

select public._refresh_places();

notify pgrst, 'reload schema';
