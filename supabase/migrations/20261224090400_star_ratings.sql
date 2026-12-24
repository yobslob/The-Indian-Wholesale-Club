-- =============================================================================
-- D-239: stars instead of written reviews. Only a customer who bought a piece and received it is asked, on the order's own
-- page, once a piece, with an account or without. Stars alone: no words, name or photos, so nothing waits for an admin and
-- every rating counts. "Write a review" for everyone (D-051, D-056, D-090) is gone; what was written stays in the table, unseen,
-- and its stars count when its writer had received the piece.
-- Costs: one short column and its index; a rating rebuilds the piece's own page once.
-- =============================================================================

alter table public.reviews
  alter column user_id drop not null,
  alter column body set default '',
  alter column display_name set default '',
  drop constraint reviews_body_check,
  drop constraint reviews_display_name_check,
  add constraint reviews_body_check check (char_length(body) <= 2000),
  add constraint reviews_display_name_check check (char_length(display_name) <= 60),
  add column order_item_id uuid references public.order_items (id) on delete set null,
  add constraint reviews_one_per_piece unique (order_item_id);
comment on column public.reviews.order_item_id is 'D-239: the delivered piece these stars are for; a guest''s has no user_id';

-- nobody writes to the table but rate_piece(): no words, no photos
drop policy reviews_own_insert on public.reviews;
drop policy review_photos_own_insert on public.review_photos;
-- if exists: production lost it with its first Supabase project, and the deploy of 2026-12-24 stopped here
drop policy if exists "iwc review photo insert" on storage.objects;
revoke insert on public.reviews, public.review_photos from anon, authenticated;

create or replace function public._reviews_before_insert() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  new.is_verified_buyer := new.order_item_id is not null and exists (
    select 1 from public.order_items i join public.orders o on o.id = i.order_id
     where i.id = new.order_item_id and i.product_id = new.product_id and i.status = 'active' and o.status = 'delivered');
  if not new.is_verified_buyer and not new.is_placeholder then
    raise exception 'not_received' using errcode = 'P0001';
  end if;
  new.status := 'approved';
  new.body := '';
  new.display_name := '';
  return new;
end $$;

-- The stars this order's customer has given a product, in this order or an earlier one (their account's, or their email's).
create function public._stars_given(p_order uuid, p_product uuid) returns smallint
language sql stable security definer set search_path = public, pg_temp as $$
  select r.rating
    from public.orders o
    join public.reviews r on r.product_id = p_product
    left join public.order_items i on i.id = r.order_item_id
    left join public.orders ro on ro.id = i.order_id
   where o.id = p_order and (r.user_id = o.user_id or lower(ro.email) = lower(o.email))
   order by r.created_at desc limit 1;
$$;

-- The customer's stars (through the website's server, which has checked the order number and email). Answers with the piece's
-- page, for the website to rebuild.
create function public.rate_piece(p_order uuid, p_item uuid, p_stars integer) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  o public.orders;
  v_product uuid;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'service_only' using errcode = '42501';
  end if;
  if p_stars is null or p_stars not between 1 and 5 then
    raise exception 'stars_invalid' using errcode = 'P0001';
  end if;
  select * into o from public.orders where id = p_order for update;
  select i.product_id into v_product from public.order_items i
   where i.id = p_item and i.order_id = p_order and i.status = 'active';
  if v_product is null or o.status is distinct from 'delivered' then
    raise exception 'not_received' using errcode = 'P0001';
  end if;
  if public._stars_given(p_order, v_product) is not null then
    raise exception 'already_rated' using errcode = 'P0001';
  end if;
  insert into public.reviews (product_id, user_id, order_item_id, rating) values (v_product, o.user_id, p_item, p_stars);
  return (select jsonb_build_object('region_slug', r.slug, 'slug', p.slug)
            from public.products p left join public.regions r on r.id = p.region_id where p.id = v_product);
end $$;
revoke all on function public._stars_given(uuid, uuid), public.rate_piece(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.rate_piece(uuid, uuid, integer) to service_role;

-- the stars of written reviews whose writer had received the piece, until now waiting for an admin
update public.reviews set status = 'approved' where status = 'pending' and is_verified_buyer;

drop function public.review_eligibility(uuid);
drop function public._is_verified_buyer(uuid, uuid);
drop view public.store_review_photos;
drop view public.store_reviews;
create view public.store_reviews as
  select r.id, r.product_id, r.rating, r.created_at
    from public.reviews r
   where r.status = 'approved' and public.is_product_visible(r.product_id)
     and (r.is_verified_buyer or (r.is_placeholder and public.dev_preview()));
grant select on public.store_reviews to anon, authenticated;

CREATE OR REPLACE FUNCTION public.store_product_page(p_region_slug text, p_product_slug text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select jsonb_build_object(
    -- D-191: its weight, as the cards show it
    'product', (to_jsonb(p) - 'search' - 'is_curated') || public._offer_key(p.id)
               || jsonb_build_object('pack', public._store_pack(p.id, p.name, p.product_type)),
    'variants', coalesce((
      select jsonb_agg(to_jsonb(v) order by v.sort_order, v.label)
      from public.store_variants v where v.product_id = p.id), '[]'::jsonb),
    'media', coalesce((
      select jsonb_agg(to_jsonb(m) order by m.is_primary desc, m.sort_order)
      from public.store_media m where m.product_id = p.id), '[]'::jsonb),
    'similar', coalesce((
      select jsonb_agg(public._store_product_card(s.id) order by s.same_region desc, s.published_at desc nulls last, s.name)
      from (select u.* from (
              (select o.id, o.published_at, o.name, true as same_region
               from public.store_products o
               where o.category_id = p.category_id and o.id <> p.id
                 and coalesce(o.region_id, '00000000-0000-0000-0000-000000000000'::uuid) = coalesce(p.region_id, '00000000-0000-0000-0000-000000000000'::uuid)
               order by o.published_at desc nulls last, o.name limit 12)
              union all
              (select o.id, o.published_at, o.name, false
               from public.store_products o
               where o.category_id = p.category_id
                 and coalesce(o.region_id, '00000000-0000-0000-0000-000000000000'::uuid) <> coalesce(p.region_id, '00000000-0000-0000-0000-000000000000'::uuid)
               order by o.published_at desc nulls last, o.name limit 12)) u
            order by u.same_region desc, u.published_at desc nulls last, u.name
            limit 12) s), '[]'::jsonb),
    'curated', coalesce((
      select jsonb_agg(public._store_product_card(c.id) order by c.published_at desc nulls last, c.name)
      from (select o.id, o.published_at, o.name from public.store_products o
            where coalesce(o.region_id, '00000000-0000-0000-0000-000000000000'::uuid) = coalesce(p.region_id, '00000000-0000-0000-0000-000000000000'::uuid) and o.is_curated and o.id <> p.id
            order by o.published_at desc nulls last, o.name limit 12) c), '[]'::jsonb),
    -- D-239: stars only, from customers who received it
    'reviews', (select jsonb_build_object(
                  'count', count(*), 'average', round(avg(r.rating), 1),
                  'histogram', jsonb_build_object(
                    '5', count(*) filter (where r.rating = 5), '4', count(*) filter (where r.rating = 4),
                    '3', count(*) filter (where r.rating = 3), '2', count(*) filter (where r.rating = 2),
                    '1', count(*) filter (where r.rating = 1)),
                  'items', '[]'::jsonb)   -- TODO(D-239): drop when no installed app reads it
                from public.store_reviews r where r.product_id = p.id),
    'delivery', (select to_jsonb(d) from public.store_next_delivery() d limit 1),  -- TODO(D-187): drop when app <next version> is the minimum
    'quick_delivery', null,  -- TODO(D-187): drop when app <next version> is the minimum
    -- A piece already in the US ships at once: its window is today + the US delivery days.
    'ships_from_us', case when p.is_us_stock then (
      select jsonb_build_object('est_delivery_from', current_date + s.domestic_days_min,
                                'est_delivery_to', current_date + s.domestic_days_max)
      from public.pricing_settings s
      where s.id = 1 and s.domestic_days_min is not null and s.domestic_days_max is not null) end
  )
  from public.store_products p
  where coalesce(p.region_slug, 'india') = p_region_slug and p.slug = p_product_slug;
$function$;

CREATE OR REPLACE FUNCTION public._order_actions(p_order uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select jsonb_build_object(
    'can_cancel', public._in_india(o) and not public._food_bought(o.id),
    'cancel_refund_cents', case when public._in_india(o) and not public._food_bought(o.id)
                                then public._customer_cancel_cents(o.id) end,
    'delay_open', public._delay_open(o.id),
    'delay_refund_cents', case when public._delay_open(o.id) then public._delay_refund_cents(o.id) end,
    'delay_shipment', case when public._delay_open(o.id)
                           then (select sh.seq from public.order_shipments sh where sh.id = public._delay_shipment(o.id)) end,
    -- TODO(D-235): drop 'returns' when no installed app reads it
    'returns', '[]'::jsonb,
    'replace_fee_cents', (select s.replace_fee_cents from public.pricing_settings s where s.id = 1),
    -- D-239: each piece that arrived, once: its stars, or null while they can still be given
    'ratings', coalesce((
      select jsonb_agg(jsonb_build_object('item_id', x.id, 'stars', public._stars_given(o.id, x.product_id)) order by x.product_name)
      from (select distinct on (i.product_id) i.id, i.product_id, i.product_name
              from public.order_items i
             where i.order_id = o.id and o.status = 'delivered' and i.status = 'active' and i.product_id is not null
             order by i.product_id, i.id) x), '[]'::jsonb),
    'replacements', coalesce((
      select jsonb_agg(jsonb_build_object(
               'item_id', i.id,
               'can_ask', public._replacement_open(i.id, 'damaged'),
               'other_option', public._replacement_open(i.id, 'other_option'),
               'status', r.status)
             order by i.product_name)
      from public.order_items i
      left join public.returns r on r.order_item_id = i.id
      where i.order_id = o.id and o.status = 'delivered' and i.status = 'active'), '[]'::jsonb))
  from public.orders o where o.id = p_order;
$function$;

notify pgrst, 'reload schema';
