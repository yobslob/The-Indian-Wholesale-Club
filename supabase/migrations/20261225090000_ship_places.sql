-- D-240 (founder, 2026-12-24, "State by state"): a second kind of place orders ship from.
--
-- Until now every piece was bought to the India hub and shipped from there. From Gujarat on, a state may have a store of
-- its own in one of its cities, which buys, packs and ships that state's pieces to the customer's door. So a listing says
-- where its order goes (products.ships_from; null = the hub, every listing today), apart from its state: the state says
-- what a piece is (D-004), ships_from where its order goes, and no customer surface ever reads it (D-003).
--
--  1. ship_places, and place_staff: who may open a store's desk (their email, confirmed by Supabase Auth; no admin role).
--  2. An order is split by place after it is made as today: _split_by_place() does nothing for an order that leaves from
--     one place, so today's orders are made exactly as before. The dates and the Shipping total do not change.
--  3. The store's desk: desk_orders(), desk_step(), desk_ship(): its own pieces only, never a price, a margin or an email.
--  4. The hub's own lists (admin_to_order) leave a store's pieces out: the hub must not buy them.
-- What it costs: two small tables and three empty columns; no page-cache write, egress or R2.

create table public.ship_places (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 40),
  city text not null check (length(btrim(city)) between 2 and 60),
  region_id uuid not null unique references public.regions(id) on delete restrict,   -- one store a state (founder)
  lat numeric(9, 6) check (lat between 6 and 38),
  lon numeric(9, 6) check (lon between 68 and 98),
  carrier text not null default 'ShipGlobal' check (length(btrim(carrier)) between 2 and 40),
  is_ready boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((lat is null) = (lon is null))
);
comment on table public.ship_places is 'D-240: a state''s own store that buys, packs and ships its pieces. Admin only: never on a customer surface (D-003)';
create trigger ship_places_set_updated_at before update on public.ship_places for each row execute function public.set_updated_at();

create table public.place_staff (
  email text primary key check (email = lower(btrim(email)) and email like '%_@_%'),
  place_id uuid not null references public.ship_places(id) on delete cascade,
  added_at timestamptz not null default now()
);
create index place_staff_place_idx on public.place_staff (place_id);
comment on table public.place_staff is 'D-240: who may open a store''s desk; the email is confirmed by Supabase Auth';

alter table public.ship_places enable row level security;
alter table public.place_staff enable row level security;
create policy admin_all on public.ship_places to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy admin_all on public.place_staff to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
revoke all on public.ship_places, public.place_staff from anon;
grant select, insert, update, delete on public.ship_places, public.place_staff to authenticated;
grant all on public.ship_places, public.place_staff to service_role;

alter table public.products add column ships_from uuid references public.ship_places(id) on delete restrict;
comment on column public.products.ships_from is 'D-240: the store that buys and ships it; null = the hub. Admin only (D-003)';
create index products_ships_from_idx on public.products (ships_from) where ships_from is not null;

alter table public.pickups
  add column ships_from uuid references public.ship_places(id) on delete restrict,
  add column problem text check (char_length(problem) <= 200);
comment on column public.pickups.problem is 'D-240: what a store''s desk said about a piece it cannot get; an admin decides';
create index pickups_ships_from_idx on public.pickups (ships_from) where ships_from is not null;

alter table public.order_shipments
  add column ships_from uuid references public.ship_places(id) on delete restrict,
  drop constraint order_shipments_seq_check,
  add constraint order_shipments_seq_check check (seq between 1 and 9);
create index order_shipments_ships_from_idx on public.order_shipments (ships_from) where ships_from is not null;

-- ------------------------------------------------------------------ the order, split by place

-- As 20261109090000_simple_rules, with the place the piece is bought by.
CREATE OR REPLACE FUNCTION public._pickup_source()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v public.product_variants;
begin
  select * into v from public.product_variants where id = new.variant_id;
  new.shop_price_paise := coalesce(v.shop_price_paise, new.shop_price_paise);
  new.source_id := coalesce(new.source_id, v.source_id);
  new.ships_from := (select p.ships_from from public.products p where p.id = v.product_id);
  return new;
end $function$

;

-- Each shipment whose pieces leave from two places or more becomes one per place, with the same kind and dates; its share of
-- Shipping is divided by weight, so the shipments still add up to what was paid. One place: only the place is written.
create function public._split_by_place(p_order uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  sh public.order_shipments;
  g record;
  v_seq smallint;
  v_new uuid;
  v_left integer;
  v_share integer;
begin
  if not exists (select 1 from public.order_items i join public.products p on p.id = i.product_id
                  where i.order_id = p_order and p.ships_from is not null) then
    return;
  end if;
  select max(seq) into v_seq from public.order_shipments where order_id = p_order;
  for sh in select * from public.order_shipments where order_id = p_order order by seq loop
    v_left := sh.shipping_cents;
    for g in
      select x.place, x.grams, sum(x.grams) over () as all_grams,
             row_number() over (order by x.place nulls first) as n
        from (select p.ships_from as place,
                     sum(i.quantity * greatest(coalesce(v.weight_g, public._pricing_weight_g(p.id), 1), 1)) as grams
                from public.order_items i
                join public.products p on p.id = i.product_id
                left join public.product_variants v on v.id = i.variant_id
               where i.shipment_id = sh.id
               group by p.ships_from) x
       order by n
    loop
      if g.n = 1 then
        update public.order_shipments set ships_from = g.place where id = sh.id;
        continue;
      end if;
      v_share := least(round(sh.shipping_cents * g.grams / g.all_grams)::integer, v_left);
      v_left := v_left - v_share;
      v_seq := v_seq + 1;
      insert into public.order_shipments (order_id, seq, kind, est_delivery_from, est_delivery_to, shipping_cents, ships_from)
      values (p_order, v_seq, sh.kind, sh.est_delivery_from, sh.est_delivery_to, v_share, g.place)
      returning id into v_new;
      update public.order_items i set shipment_id = v_new
        from public.products p
       where i.shipment_id = sh.id and p.id = i.product_id and p.ships_from is not distinct from g.place;
    end loop;
    if v_left <> sh.shipping_cents then
      update public.order_shipments set shipping_cents = v_left where id = sh.id;
    end if;
  end loop;
end $$;
revoke all on function public._split_by_place(uuid) from public, anon, authenticated;

-- As 20261128090000_save_five, with the split as its last step (the order, its pieces and its total are made as before).
CREATE OR REPLACE FUNCTION public.create_order(p_order jsonb)
 RETURNS TABLE(order_id uuid, order_number text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_gift jsonb := p_order -> 'home_gift';
  v_saving jsonb := p_order -> 'saving';
  v_goods jsonb := p_order - 'home_gift' - 'saving';
  v_cents integer;
  v_save integer;
  v_outcome text;
  v_id uuid;
  v_number text;
  v_gift_id uuid;
  v_email text;
  v_user uuid;
  v_used integer;
begin
  v_cents := case when jsonb_typeof(v_gift) = 'object' then coalesce((v_gift ->> 'usd_cents')::integer, 0) else 0 end;
  if v_cents > 0 then
    if v_cents > (p_order ->> 'total_cents')::integer - v_cents then
      raise exception 'gift_over_order' using errcode = 'P0001';
    end if;
    select g.order_id, g.order_number into v_id, v_number
      from public._create_order_goods(jsonb_set(v_goods, '{total_cents}',
                                                to_jsonb((p_order ->> 'total_cents')::integer - v_cents))) g;
    update public.orders set home_gift_cents = v_cents, total_cents = total_cents + v_cents where id = v_id;
    perform public._add_home_gift(v_id, v_gift);
  else
    select g.order_id, g.order_number into v_id, v_number from public._create_order_goods(v_goods) g;
  end if;

  -- D-208: the coins this order used spend the kept part first (the website writes coins_used on the order itself)
  v_used := coalesce((p_order ->> 'coins_used')::integer, 0);
  if v_used > 0 then
    update public.profiles p
       set coins = greatest(0, p.coins - least(p.saved_coins, v_used)), saved_coins = p.saved_coins - least(p.saved_coins, v_used)
     where p.id = (select o.user_id from public.orders o where o.id = v_id);
  end if;

  v_save := case when jsonb_typeof(v_saving) = 'object' then coalesce((v_saving ->> 'cents')::integer, 0) else 0 end;
  if v_save > 0 then
    v_outcome := case when v_saving ->> 'outcome' = 'gift' and jsonb_typeof(v_saving -> 'gift') = 'object'
                      then 'gift' else 'coins' end;
    select o.email, o.user_id into v_email, v_user from public.orders o where o.id = v_id;
    if v_outcome = 'gift' then
      perform public._add_home_gift(v_id, (v_saving -> 'gift') || jsonb_build_object('usd_cents', v_save, 'keep_pct', 0));
      update public.home_gifts set funded_by = 'iwc' where home_gifts.order_id = v_id returning id into v_gift_id;
    end if;
    insert into public.order_savings (order_id, profile_id, email, save_cents, save_pct, outcome, home_gift_id)
    values (v_id, v_user, lower(v_email), v_save, coalesce((v_saving ->> 'pct')::numeric, 0), v_outcome, v_gift_id);
    perform public._credit_saving(v_id);
  end if;
  perform public._split_by_place(v_id);
  return query select v_id, v_number;
end $function$

;

-- ------------------------------------------------------------------ the hub's list, without the stores' pieces

-- As 20261109090200_simple_drops: the hub buys only what ships from the hub.
CREATE OR REPLACE FUNCTION public.admin_to_order()
 RETURNS TABLE(pickup_id uuid, order_id uuid, order_number text, ordered_on timestamp with time zone, product_id uuid, product_name text, variant_label text, quantity integer, sold_paise integer, site text, item_url text, item_key text, now_paise integer, in_stock boolean, delivery_days smallint, image_path text, buy_by timestamp with time zone, ship_by timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  -- Food is bought within 2 hours of the order and leaves the hub the next day (D-154, the 7 days depend on it).
  return query
  select pk.id, o.id, o.order_number, o.created_at, p.id, oi.product_name, oi.variant_label, pk.quantity,
         pk.shop_price_paise, coalesce(ps.site, pk.site, p.source_site), coalesce(ps.item_url, p.source_url), ps.item_key,
         ps.price_paise, ps.in_stock, ps.delivery_days,
         (select m.storage_path from public.product_media m where m.product_id = p.id
           order by m.is_primary desc, m.sort_order limit 1),
         case when sh.kind = 'food' then o.created_at + interval '2 hours' end,
         case when sh.kind = 'food' then o.created_at + interval '1 day' end
    from public.pickups pk
    join public.order_items oi on oi.id = pk.order_item_id
    join public.orders o on o.id = oi.order_id
    left join public.order_shipments sh on sh.id = oi.shipment_id
    left join public.product_variants pv on pv.id = pk.variant_id
    left join public.products p on p.id = pv.product_id
    left join public.product_sources ps on ps.id = pk.source_id
   where pk.status = 'pending' and pk.ordered_at is null and oi.status = 'active'
     and pk.ships_from is null
     and o.payment_status in ('paid', 'partially_refunded') and o.status in ('confirmed', 'collecting')
   order by o.created_at, pk.id;
end $function$

;

-- ------------------------------------------------------------------ one door for an admin and a store's desk
-- mark_pickup() and ship_shipment() keep their names, checks and answers; what they do moves to two internal functions
-- the store's desk uses too, after its own check.

CREATE OR REPLACE FUNCTION public._mark_pickup(p_pickup uuid, p_status pickup_status, p_photo_path text DEFAULT NULL::text, p_note text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_pickup public.pickups%rowtype;
  v_order_id uuid;
begin
  if p_status = 'pending' then
    raise exception 'invalid_pickup_status' using errcode = 'P0001';
  end if;

  select * into v_pickup from public.pickups where id = p_pickup for update;
  if not found or v_pickup.status <> 'pending' then
    raise exception 'pickup_not_pending' using errcode = 'P0001';
  end if;

  -- Either way the piece leaves the shop's listed stock and its reservation ends.
  perform public._set_stock_context(p_status::text::public.stock_reason, 'pickup', p_pickup, p_note);
  update public.product_variants
     set qty_listed = qty_listed - v_pickup.quantity,
         qty_reserved = qty_reserved - v_pickup.quantity
   where id = v_pickup.variant_id;
  perform public._set_stock_context(null, null, null, null);

  update public.pickups
     set status = p_status, picked_at = now(), picked_by = auth.uid(),
         photo_path = coalesce(p_photo_path, photo_path), note = coalesce(p_note, note)
   where id = p_pickup;

  if p_status = 'unavailable' then
    -- D-030: refund that item and notify. The refund itself is done by the
    -- server through Stripe, which then marks the item 'refunded'.
    update public.order_items set status = 'unavailable' where id = v_pickup.order_item_id
    returning order_id into v_order_id;
    insert into public.order_events (order_id, kind, visible_to_customer, internal_note, actor)
    values (v_order_id, 'item_unavailable', true, p_note, auth.uid());
  end if;
end $function$

;
revoke all on function public._mark_pickup(uuid, public.pickup_status, text, text) from public, anon, authenticated;

create or replace function public.mark_pickup(p_pickup uuid, p_status public.pickup_status, p_photo_path text default null, p_note text default null)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  perform public._mark_pickup(p_pickup, p_status, p_photo_path, p_note);
end $$;

CREATE OR REPLACE FUNCTION public._ship_shipment(p_shipment uuid, p_carrier text, p_tracking text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_sh public.order_shipments;
  v_order public.orders;
begin
  if length(btrim(coalesce(p_carrier, ''))) not between 2 and 40
     or length(btrim(coalesce(p_tracking, ''))) not between 4 and 60 then
    raise exception 'invalid_tracking' using errcode = 'P0001';
  end if;
  select o.* into v_order from public.orders o join public.order_shipments sh on sh.order_id = o.id
   where sh.id = p_shipment for update of o;
  select * into v_sh from public.order_shipments where id = p_shipment for update;
  if not found or v_sh.status <> 'open' then
    raise exception 'shipment_not_open' using errcode = 'P0001';
  end if;
  if v_order.status not in ('confirmed', 'collecting', 'packed', 'in_transit', 'arrived') or exists (
       select 1 from public.pickups p join public.order_items oi on oi.id = p.order_item_id
       where oi.shipment_id = p_shipment and oi.status = 'active' and p.status = 'pending') then
    raise exception 'pieces_not_picked' using errcode = 'P0001';
  end if;
  update public.order_shipments
     set status = 'shipped', carrier = btrim(p_carrier), tracking_number = btrim(p_tracking), shipped_at = now()
   where id = p_shipment;
  insert into public.order_events (order_id, shipment_id, kind, visible_to_customer, actor)
  values (v_order.id, p_shipment, 'shipped', true, auth.uid());
  perform public._settle_order(v_order.id);
end $function$

;
revoke all on function public._ship_shipment(uuid, text, text) from public, anon, authenticated;

create or replace function public.ship_shipment(p_shipment uuid, p_carrier text, p_tracking text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  perform public._ship_shipment(p_shipment, p_carrier, p_tracking);
end $$;

-- ------------------------------------------------------------------ the store's desk

-- The signed-in person's store, or null. The email is read from Supabase Auth and must be confirmed there: signing up with
-- someone else's address opens nothing.
create function public._my_place() returns uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select s.place_id from auth.users u join public.place_staff s on s.email = lower(u.email)
   where u.id = auth.uid() and u.email_confirmed_at is not null;
$$;
revoke all on function public._my_place() from public, anon, authenticated;

create function public.desk_place() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('city', p.city, 'carrier', p.carrier) from public.ship_places p where p.id = public._my_place();
$$;

-- What the store has to do, the oldest first, and what it sent in the last 14 days. The address only while the parcel is
-- still there; never a price, what was paid, a margin or the customer's email.
create function public.desk_orders() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  v_place uuid := public._my_place();
begin
  if v_place is null then
    raise exception 'desk_only' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'shipment_id', sh.id, 'order_number', o.order_number, 'seq', sh.seq, 'ordered_at', o.created_at,
             'food', sh.kind = 'food', 'status', sh.status, 'tracking_number', sh.tracking_number,
             'arrive_by', sh.est_delivery_to,
             'address', case when sh.status = 'open' then o.shipping_address end,
             'pieces', (select coalesce(jsonb_agg(jsonb_build_object(
                                 'pickup_id', pk.id, 'name', i.product_name, 'label', i.variant_label, 'quantity', pk.quantity,
                                 'item_url', coalesce(ps.item_url, p.source_url),
                                 'image_path', (select m.storage_path from public.product_media m where m.product_id = p.id
                                                 order by m.is_primary desc, m.sort_order limit 1),
                                 'problem', pk.problem,
                                 'step', case when pk.status = 'picked' then 'packed' when pk.ordered_at is not null then 'bought'
                                              else 'to_buy' end)
                               order by i.product_name, i.variant_label), '[]'::jsonb)
                          from public.order_items i
                          join public.pickups pk on pk.order_item_id = i.id
                          left join public.products p on p.id = i.product_id
                          left join public.product_sources ps on ps.id = pk.source_id
                         where i.shipment_id = sh.id and i.status = 'active'))
           order by (sh.status <> 'open'), o.created_at, sh.seq)
      from public.order_shipments sh
      join public.orders o on o.id = sh.order_id
     where sh.ships_from = v_place
       and o.payment_status in ('paid', 'partially_refunded') and o.status not in ('pending_payment', 'cancelled', 'refunded')
       and (sh.status = 'open' or (sh.status = 'shipped' and sh.shipped_at > now() - interval '14 days'))), '[]'::jsonb);
end $$;

-- p_step: bought, to_buy (undo, before it is packed), packed, missing (the store cannot get it: an admin refunds it).
create function public.desk_step(p_pickup uuid, p_step text, p_note text default null) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_place uuid := public._my_place();
  v public.pickups;
begin
  if v_place is null then
    raise exception 'desk_only' using errcode = '42501';
  end if;
  select pk.* into v from public.pickups pk
    join public.order_items i on i.id = pk.order_item_id and i.status = 'active'
    join public.orders o on o.id = i.order_id
   where pk.id = p_pickup and pk.ships_from = v_place and pk.status = 'pending'
     and o.payment_status in ('paid', 'partially_refunded') and o.status not in ('pending_payment', 'cancelled', 'refunded')
     for update of pk;
  if not found then
    raise exception 'pickup_not_pending' using errcode = 'P0001';
  end if;
  if p_step = 'bought' then
    update public.pickups set ordered_at = coalesce(ordered_at, now()), ordered_by = auth.uid(), problem = null where id = p_pickup;
  elsif p_step = 'to_buy' then
    update public.pickups set ordered_at = null, ordered_by = null, problem = null where id = p_pickup;
  elsif p_step = 'missing' then
    update public.pickups set problem = left(coalesce(nullif(btrim(p_note), ''), 'Not in the shop'), 200) where id = p_pickup;
  elsif p_step = 'packed' then
    if v.ordered_at is null then
      raise exception 'not_bought' using errcode = 'P0001';
    end if;
    update public.pickups set problem = null where id = p_pickup;
    perform public._mark_pickup(p_pickup, 'picked');
  else
    raise exception 'invalid_step' using errcode = 'P0001';
  end if;
end $$;

create function public.desk_ship(p_shipment uuid, p_tracking text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_place uuid := public._my_place();
  v_carrier text;
begin
  if v_place is null then
    raise exception 'desk_only' using errcode = '42501';
  end if;
  select p.carrier into v_carrier from public.order_shipments sh join public.ship_places p on p.id = sh.ships_from
   where sh.id = p_shipment and sh.ships_from = v_place;
  if not found then
    raise exception 'shipment_not_open' using errcode = 'P0001';
  end if;
  perform public._ship_shipment(p_shipment, v_carrier, p_tracking);
end $$;

-- The admin's view of every store's open pieces (Admin -> To order -> State stores).
create function public.admin_place_pieces() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'pickup_id', pk.id, 'city', pl.city, 'order_id', o.id, 'order_number', o.order_number, 'ordered_on', o.created_at,
             'product_name', i.product_name, 'variant_label', i.variant_label, 'quantity', pk.quantity,
             'step', case when pk.status = 'picked' then 'packed' when pk.ordered_at is not null then 'bought' else 'to_buy' end,
             'problem', pk.problem, 'item_url', coalesce(ps.item_url, p.source_url))
           order by (pk.problem is null), pl.city, o.created_at)
      from public.pickups pk
      join public.ship_places pl on pl.id = pk.ships_from
      join public.order_items i on i.id = pk.order_item_id and i.status = 'active'
      join public.orders o on o.id = i.order_id
      join public.order_shipments sh on sh.id = i.shipment_id and sh.status = 'open'
      left join public.products p on p.id = i.product_id
      left join public.product_sources ps on ps.id = pk.source_id
     where o.payment_status in ('paid', 'partially_refunded') and o.status not in ('pending_payment', 'cancelled', 'refunded')), '[]'::jsonb);
end $$;

revoke all on function public.desk_place(), public.desk_orders(), public.desk_step(uuid, text, text),
  public.desk_ship(uuid, text), public.admin_place_pieces() from public, anon;
grant execute on function public.desk_place(), public.desk_orders(), public.desk_step(uuid, text, text),
  public.desk_ship(uuid, text), public.admin_place_pieces() to authenticated;

notify pgrst, 'reload schema';
