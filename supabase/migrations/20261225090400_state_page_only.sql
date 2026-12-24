-- D-241 (founder, 2026-12-24, asked whether a state store's everyday pieces show across the whole store: "some of them").
--
-- An everyday piece has no state on its listing (D-004), and a piece without a state sits in the whole store and on every state's
-- page (D-121). products.state_page_only (20261225090300) keeps one to the page of the state whose store ships it, and to search;
-- without it, it is everywhere as before. False for every listing today, so every answer below is the same until one is marked.
-- Each function is as its last migration left it, with that one condition. What it costs: one lookup by key for each piece read.

CREATE OR REPLACE FUNCTION public.store_browse(p_type text, p_region text DEFAULT NULL::text, p_category text DEFAULT NULL::text, p_offset integer DEFAULT 0, p_limit integer DEFAULT 24, p_min_cents integer DEFAULT NULL::integer, p_max_cents integer DEFAULT NULL::integer, p_sizes text DEFAULT NULL::text, p_sort text DEFAULT NULL::text, p_for text DEFAULT NULL::text, p_sub text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with wanted as (
    select nullif(array_remove(array(select public._size_norm(x) from unnest(string_to_array(p_sizes, '|')) x), null), '{}') as sizes,
           case when p_for in ('women', 'men') then p_for end as for_,
           coalesce(p_sort, 'new') as sort_,
           -- D-191: Popular's long tail takes turns week by week
           to_char(current_date, 'IYYY-IW') as week,
           -- D-144: Clothing's default view, the only one with a drawer and the step-up order
           (coalesce(p_sort, 'new') in ('low', 'popular') and p_type = 'clothing' and p_category is null and p_sub is null) as drawer_on),
  typed as (
    select p.id, p.slug, p.name, p.product_type, p.region_slug, p.region_name, p.category_slug, p.category_name,
           p.price_cents, p.published_at, bp.wears,
           -- D-241: the one state whose page shows it, when it is not for the whole store
           ow.slug as only_slug,
           -- D-191: the sub-category and Popular's numbers, worked out once a day (_refresh_places)
           sb.slug as sub_slug, coalesce(pl.score, 0) as score, coalesce(pl.band, 1) as band, coalesce(pl.sold_out, false) as sold_out,
           md5(p.id::text || w.week) as pop_turn,
           (p_sub is null or sb.slug = p_sub) as b_ok,
           -- L8: pieces published at the same moment take turns by shop and category
           row_number() over (partition by p.published_at, bp.source_site, p.category_slug order by md5(p.id::text)) as turn,
           md5(coalesce(bp.source_site, '') || coalesce(p.category_slug, '')) as lane,
           -- D-195: 'any-state' is every state's pieces and none of the all-India ones (Traditional wear)
           ((p_region is null and ow.slug is null) or p.region_slug = p_region
             or (p_region = 'any-state' and p.region_slug is not null)
             or (p_region <> 'any-state' and p.region_slug is null and coalesce(ow.slug, p_region) = p_region)) as r_ok,
           (p_category is null or p.category_slug = p_category) as c_ok,
           ((p_min_cents is null and p_max_cents is null)
             or (p.price_cents >= coalesce(p_min_cents, 0)
                 and p.price_cents <= coalesce(p_max_cents, 2147483647))) as p_ok,
           (w.sizes is null or exists (
              select 1 from public.product_variants v
              where v.product_id = p.id and v.is_active
                and public._variant_size(v.options, p.product_type) = any (w.sizes))) as s_ok,
           (w.for_ is null or bp.wears in (w.for_, 'unisex')) as f_ok,
           -- D-144: a finishing touch, drawn in the drawer instead of the list
           (w.drawer_on and p.category_slug in ('accessories', 'headwear')) as touch
    from public.store_products p
    join public.products bp on bp.id = p.id
    left join public.product_place pl on pl.product_id = p.id
    left join public.subcategories sb on sb.id = pl.subcategory_id
    left join public.ship_places op on bp.state_page_only and op.id = bp.ships_from
    left join public.regions ow on ow.id = op.region_id
    cross join wanted w
    where p.product_type::text = p_type),
  shown as (select * from typed where r_ok and c_ok and b_ok and p_ok and s_ok and f_ok and not touch),
  touches as (select * from typed where r_ok and c_ok and b_ok and p_ok and s_ok and f_ok and touch),
  -- the active variants of the pieces in view, read once (typed holds only pieces customers may see)
  vs as materialized (
    select t.id, t.product_type, coalesce(v.options ->> 'size', '') as sz, coalesce(v.options ->> 'pack', '') as pk
    from typed t
    join public.product_variants v on v.product_id = t.id and v.is_active
    where t.r_ok and t.c_ok and t.b_ok and t.p_ok and t.f_ok),
  -- each distinct raw size or pack spelled once (materialized: else _variant_size is inlined into every option)
  spelled as materialized (
    select d.sz, d.pk, d.product_type,
           public._variant_size(jsonb_build_object('size', nullif(d.sz, ''), 'pack', nullif(d.pk, '')), d.product_type) as size
    from (select distinct sz, pk, product_type from vs) d)
  select jsonb_build_object(
    'total', (select count(*) from shown),
    'all_total', (select count(*) from typed where only_slug is null),
    'states_total', (select count(*) from typed where p_ok and s_ok and f_ok and only_slug is null),
    'regions', coalesce((
      select jsonb_agg(jsonb_build_object('slug', g.region_slug, 'name', g.region_name,
                                'count', g.n + (select count(*) from typed where region_slug is null and p_ok and s_ok and f_ok
                                                 and coalesce(only_slug, g.region_slug) = g.region_slug))
             order by g.region_name)
      from (select region_slug, region_name, count(*) filter (where p_ok and s_ok and f_ok) as n
            from typed where region_slug is not null
            group by region_slug, region_name) g), '[]'::jsonb),
    'categories', coalesce((
      select jsonb_agg(jsonb_build_object('slug', g.category_slug, 'name', g.category_name, 'count', g.n)
                       order by g.n desc, g.category_name)
      from (select category_slug, category_name, count(*) as n from typed where r_ok and p_ok and s_ok and f_ok
            group by category_slug, category_name) g),
      '[]'::jsonb),
    -- D-191: the rail: the sub-categories in view with their counts and the photo of each one's first piece (a chosen
    -- category's in their order; all of a type's, biggest first)
    'subcategories', coalesce((
      select jsonb_agg(jsonb_build_object('slug', g.sub_slug, 'name', sc.name, 'category_slug', sc.category_slug, 'count', g.n,
                                          'image_path', (select sp.primary_image_path from public.store_products sp where sp.id = g.first_id))
                       order by case when p_category is null then -g.n end, sc.sort_order, sc.name)
      from (select sub_slug, count(*) as n, (array_agg(id order by score desc, band, pop_turn))[1] as first_id
            from typed where r_ok and c_ok and p_ok and s_ok and f_ok and sub_slug is not null
            group by sub_slug) g
      join public.subcategories sc on sc.slug = g.sub_slug), '[]'::jsonb),
    -- D-140: For, counted with every other filter applied (unisex pieces count under both)
    'wears', (select jsonb_build_object(
                'women', count(*) filter (where wears in ('women', 'unisex')),
                'men', count(*) filter (where wears in ('men', 'unisex')))
              from typed where r_ok and c_ok and b_ok and p_ok and s_ok),
    -- each distinct size or pack is spelled once (a few dozen), then pieces are counted per spelling
    'sizes', coalesce((
      select jsonb_agg(jsonb_build_object('value', g.size, 'count', g.n) order by g.size)
      from (select sp.size, count(distinct vs.id) as n
            from vs
            join spelled sp on sp.sz = vs.sz and sp.pk = vs.pk and sp.product_type = vs.product_type
            where sp.size is not null
            group by sp.size) g), '[]'::jsonb),
    'prices', (
      select case when count(*) > 0 then jsonb_build_object(
               'min', min(price_cents), 'max', max(price_cents),
               'q1', percentile_disc(0.25) within group (order by price_cents),
               'q2', percentile_disc(0.5) within group (order by price_cents),
               'q3', percentile_disc(0.75) within group (order by price_cents)) end
      from typed where r_ok and c_ok and b_ok and s_ok and f_ok),
    'products', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', s.id, 'slug', s.slug, 'name', s.name, 'product_type', s.product_type,
               'region_slug', s.region_slug, 'region_name', s.region_name,
               'category_slug', s.category_slug, 'category_name', s.category_name,
               'price_cents', s.price_cents, 'primary_image_path', (select sp.primary_image_path from public.store_products sp where sp.id = s.id),
               'pack', public._store_pack(s.id, s.name, s.product_type),
               -- D-140 (F9): the card's + picks a size or pack right there
               'options', public._store_card_options(s.id)) || public._offer_key(s.id)
             order by s.k)
      from (select x.*,
                   row_number() over (order by
                     -- L2, founder 2026-11-03: the state's own pieces before the all-India ones, whatever the sort
                     case when p_region is not null then region_slug is null end,
                     -- D-233: what can be bought before what is sold out, whatever the sort
                     sold_out,
                     -- D-144: one of each, then step up. D-191: on Popular too, by each category's best
                     case when w.drawer_on or w.sort_ = 'popular' then step end,
                     case when w.sort_ = 'popular' then score end desc,
                     case when w.sort_ = 'popular' then band end,
                     case when w.sort_ = 'popular' then pop_turn end,
                     case when w.sort_ in ('price-asc', 'low') then price_cents end,
                     case when w.sort_ = 'price-desc' then price_cents end desc,
                     published_at desc nulls last, turn, lane, name, id) as k
            from (select shown.*,
                         row_number() over (partition by (p_region is not null and region_slug is null), category_slug
                                            order by sold_out, case when v.sort_ = 'popular' then score end desc,
                                                     case when v.sort_ = 'popular' then band end,
                                                     case when v.sort_ = 'popular' then pop_turn end,
                                                     price_cents, id) as step
                  from shown cross join wanted v) x
            cross join wanted w
            order by k
            offset greatest(coalesce(p_offset, 0), 0)
            limit least(greatest(coalesce(p_limit, 24), 1), 500)) s), '[]'::jsonb),
    -- D-144: the finishing touches by price, 12 for every 24 cards drawn
    'drawer_total', (select count(*) from touches),
    'drawer', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', t.id, 'slug', t.slug, 'name', t.name, 'product_type', t.product_type,
               'region_slug', t.region_slug, 'region_name', t.region_name,
               'category_slug', t.category_slug, 'category_name', t.category_name,
               'price_cents', t.price_cents, 'primary_image_path', (select sp.primary_image_path from public.store_products sp where sp.id = t.id),
               'pack', public._store_pack(t.id, t.name, t.product_type),
               'options', public._store_card_options(t.id)) || public._offer_key(t.id)
             order by t.k)
      from (select touches.*,
                   row_number() over (order by case when p_region is not null then region_slug is null end, sold_out,
                                               price_cents, published_at desc nulls last, name, id) as k
            from touches
            order by k
            offset greatest(coalesce(p_offset, 0), 0) / 2
            limit (least(greatest(coalesce(p_limit, 24), 1), 500) + 1) / 2) t), '[]'::jsonb));
$function$;

CREATE OR REPLACE FUNCTION public.store_region_head(p_region_slug text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select jsonb_build_object(
    'region', to_jsonb(r),
    'album', coalesce((
      select jsonb_agg(jsonb_build_object('storage_path', ph.storage_path, 'alt_text', ph.alt_text)
                       order by ph.sort_order, ph.created_at)
      from public.region_photos ph where ph.region_id = r.id), '[]'::jsonb),
    -- every piece the state's page lists, by type: its own and the all-India ones (D-121), as the switch counts them
    'type_counts', (
      select jsonb_object_agg(t.product_type, coalesce(c.n, 0))
      from unnest(enum_range(null::public.product_type)) t(product_type)
      left join (select p.product_type, count(*) as n
                 from public.store_products p
                 where (p.region_id = r.id or p.region_id is null)
              and not exists (select 1 from public.products x where x.id = p.id and x.state_page_only
                          and x.ships_from is distinct from (select sp.id from public.ship_places sp where sp.region_id = r.id))
                 group by p.product_type) c on c.product_type = t.product_type),
    'most_wanted', coalesce((
      select jsonb_agg(public._store_product_card(w.id) order by w.all_india, w.ordered desc, w.published_at desc nulls last, w.name)
      from (select p.id, p.published_at, p.name, o.ordered, (p.region_id is null) as all_india
            from public.store_products p
            join (select oi.product_id, sum(oi.quantity) as ordered
                  from public.order_items oi
                  join public.orders od on od.id = oi.order_id
                  where od.created_at >= now() - interval '30 days'
                    and od.payment_status in ('paid', 'partially_refunded')
                    and od.status not in ('pending_payment', 'cancelled', 'refunded')
                    and oi.status = 'active'
                  group by oi.product_id) o on o.product_id = p.id
            where (p.region_id = r.id or p.region_id is null)
              and not exists (select 1 from public.products x where x.id = p.id and x.state_page_only
                          and x.ships_from is distinct from (select sp.id from public.ship_places sp where sp.region_id = r.id))
              and exists (select 1 from public.store_variants v where v.product_id = p.id and v.available > 0)
            order by (p.region_id is null), o.ordered desc, p.published_at desc nulls last, p.name
            limit 12) w), '[]'::jsonb),
    'curated', coalesce((
      select jsonb_agg(public._store_product_card(c.id) order by c.all_india, c.published_at desc nulls last, c.name)
      from (select p.id, p.published_at, p.name, (p.region_id is null) as all_india from public.store_products p
            where (p.region_id = r.id or p.region_id is null)
              and not exists (select 1 from public.products x where x.id = p.id and x.state_page_only
                          and x.ships_from is distinct from (select sp.id from public.ship_places sp where sp.region_id = r.id)) and p.is_curated
            order by (p.region_id is null), p.published_at desc nulls last, p.name limit 12) c), '[]'::jsonb)
  )
  from public.store_regions r
  where r.slug = p_region_slug;
$function$;

CREATE OR REPLACE FUNCTION public.store_region_page(p_region_slug text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select jsonb_build_object(
    'region', to_jsonb(r),
    'album', coalesce((
      select jsonb_agg(jsonb_build_object('storage_path', ph.storage_path, 'alt_text', ph.alt_text)
                       order by ph.sort_order, ph.created_at)
      from public.region_photos ph where ph.region_id = r.id), '[]'::jsonb),
    'products', coalesce((
      select jsonb_agg(public._store_product_card(s.id) order by s.all_india, s.published_at desc nulls last, s.name)
      from (select p.id, p.published_at, p.name, (p.region_id is null) as all_india,
                   row_number() over (order by (p.region_id is null), p.published_at desc nulls last, p.name) as overall,
                   row_number() over (partition by p.category_id
                                      order by (p.region_id is null), p.published_at desc nulls last, p.name) as in_category
            from public.store_products p
            where (p.region_id = r.id or p.region_id is null)
              and not exists (select 1 from public.products x where x.id = p.id and x.state_page_only
                          and x.ships_from is distinct from (select sp.id from public.ship_places sp where sp.region_id = r.id))) s
      where s.overall <= 12 or s.in_category <= 12), '[]'::jsonb),
    'category_counts', coalesce((
      select jsonb_agg(jsonb_build_object('slug', c.category_slug, 'name', c.category_name,
                                          'product_type', c.product_type, 'count', c.n)
                       order by c.n desc, c.category_name)
      from (select p.category_slug, p.category_name, p.product_type, count(*) as n
            from public.store_products p
            where (p.region_id = r.id or p.region_id is null)
              and not exists (select 1 from public.products x where x.id = p.id and x.state_page_only
                          and x.ships_from is distinct from (select sp.id from public.ship_places sp where sp.region_id = r.id))
            group by p.category_slug, p.category_name, p.product_type) c), '[]'::jsonb),
    'most_wanted', coalesce((
      select jsonb_agg(public._store_product_card(w.id) order by w.all_india, w.ordered desc, w.published_at desc nulls last, w.name)
      from (select p.id, p.published_at, p.name, o.ordered, (p.region_id is null) as all_india
            from public.store_products p
            join (select oi.product_id, sum(oi.quantity) as ordered
                  from public.order_items oi
                  join public.orders od on od.id = oi.order_id
                  where od.created_at >= now() - interval '30 days'
                    and od.payment_status in ('paid', 'partially_refunded')
                    and od.status not in ('pending_payment', 'cancelled', 'refunded')
                    and oi.status = 'active'
                  group by oi.product_id) o on o.product_id = p.id
            where (p.region_id = r.id or p.region_id is null)
              and not exists (select 1 from public.products x where x.id = p.id and x.state_page_only
                          and x.ships_from is distinct from (select sp.id from public.ship_places sp where sp.region_id = r.id))
              and exists (select 1 from public.store_variants v where v.product_id = p.id and v.available > 0)
            order by (p.region_id is null), o.ordered desc, p.published_at desc nulls last, p.name
            limit 12) w), '[]'::jsonb),
    'curated', coalesce((
      select jsonb_agg(public._store_product_card(c.id) order by c.all_india, c.published_at desc nulls last, c.name)
      from (select p.id, p.published_at, p.name, (p.region_id is null) as all_india from public.store_products p
            where (p.region_id = r.id or p.region_id is null)
              and not exists (select 1 from public.products x where x.id = p.id and x.state_page_only
                          and x.ships_from is distinct from (select sp.id from public.ship_places sp where sp.region_id = r.id)) and p.is_curated
            order by (p.region_id is null), p.published_at desc nulls last, p.name limit 12) c), '[]'::jsonb),
    'leaving_soon', coalesce((
      select jsonb_agg(public._store_product_card(l.id) order by l.all_india, l.available, l.published_at desc nulls last, l.name)
      from (select p.id, p.published_at, p.name, a.available, (p.region_id is null) as all_india
            from public.store_products p
            cross join lateral (select coalesce(sum(v.available), 0) as available
                                from public.store_variants v where v.product_id = p.id) a
            where (p.region_id = r.id or p.region_id is null)
              and not exists (select 1 from public.products x where x.id = p.id and x.state_page_only
                          and x.ships_from is distinct from (select sp.id from public.ship_places sp where sp.region_id = r.id)) and a.available between 1 and public._leaving_soon_max()
            order by (p.region_id is null), a.available, p.published_at desc nulls last, p.name limit 12) l), '[]'::jsonb)
  )
  from public.store_regions r
  where r.slug = p_region_slug;
$function$;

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
               where o.category_id = p.category_id and o.id <> p.id and not exists (select 1 from public.products x where x.id = o.id and x.state_page_only)
                 and coalesce(o.region_id, '00000000-0000-0000-0000-000000000000'::uuid) = coalesce(p.region_id, '00000000-0000-0000-0000-000000000000'::uuid)
               order by o.published_at desc nulls last, o.name limit 12)
              union all
              (select o.id, o.published_at, o.name, false
               from public.store_products o
               where o.category_id = p.category_id and not exists (select 1 from public.products x where x.id = o.id and x.state_page_only)
                 and coalesce(o.region_id, '00000000-0000-0000-0000-000000000000'::uuid) <> coalesce(p.region_id, '00000000-0000-0000-0000-000000000000'::uuid)
               order by o.published_at desc nulls last, o.name limit 12)) u
            order by u.same_region desc, u.published_at desc nulls last, u.name
            limit 12) s), '[]'::jsonb),
    'curated', coalesce((
      select jsonb_agg(public._store_product_card(c.id) order by c.published_at desc nulls last, c.name)
      from (select o.id, o.published_at, o.name from public.store_products o
            where coalesce(o.region_id, '00000000-0000-0000-0000-000000000000'::uuid) = coalesce(p.region_id, '00000000-0000-0000-0000-000000000000'::uuid) and o.is_curated and o.id <> p.id and not exists (select 1 from public.products x where x.id = o.id and x.state_page_only)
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

CREATE OR REPLACE FUNCTION public.store_type_rows(p_type text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object(
           'slug', c.category_slug, 'name', c.category_name, 'count', c.n,
           'products', (select jsonb_agg(public._store_product_card(t.id) order by t.published_at desc nulls last, t.name)
                        from (select p.id, p.published_at, p.name from public.store_products p
                              where p.product_type::text = p_type and p.category_slug = c.category_slug and not exists (select 1 from public.products x where x.id = p.id and x.state_page_only)
                              order by p.published_at desc nulls last, p.name limit 12) t))
         order by c.n desc, c.category_name), '[]'::jsonb)
  from (select p.category_slug, p.category_name, count(*) as n
        from public.store_products p
        where p.product_type::text = p_type and not exists (select 1 from public.products x where x.id = p.id and x.state_page_only)
        group by p.category_slug, p.category_name) c;
$function$;

CREATE OR REPLACE FUNCTION public.store_home()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with ranked as (
    select p.id, p.product_type, p.published_at, p.name,
           row_number() over (partition by p.published_at, bp.source_site, p.category_slug order by md5(p.id::text)) as turn,
           md5(coalesce(bp.source_site, '') || coalesce(p.category_slug, '')) as lane
    from public.store_products p
    join public.products bp on bp.id = p.id and not bp.state_page_only),
  newest as (
    select x.*,
           row_number() over (partition by x.product_type order by x.published_at desc nulls last, x.turn, x.lane, x.name) as k,
           row_number() over (order by x.published_at desc nulls last, x.name) as overall
    from ranked x),
  -- The tiles (D-190, D-191; their photos: apps/web/features/home/tile-photos.ts), each with its count, biggest first. A
  -- tile with a `who` counts as that filter does: pieces for them and unisex pieces.
  tile_list (category_slug, label, who) as (
    values ('snacks-and-namkeen', null, null), ('bakery-and-biscuits', null, null), ('sweets', null, null),
           ('rice-flours-and-staples', null, null), ('masala-blends', null, null), ('pickles-and-chutneys', null, null),
           ('whole-spices', null, null), ('tea-and-drinks', null, null), ('papad-and-wadi', null, null),
           ('pooja-and-spiritual', null, null), ('thaali-and-serveware', null, null), ('handicrafts-and-decor', null, null),
           ('shirts-and-tops', 'Shirts', 'men'), ('shirts-and-tops', 'Tops', 'women'),
           ('jeans-and-trousers', 'Pants', null), ('co-ords-and-dresses', 'Dresses', null),
           ('kurtas', 'Kurtis', 'women'), ('sarees', 'Sarees', null)),
  tiles as (
    select l.category_slug, coalesce(l.label, min(p.category_name)) as category_name, min(p.product_type::text)::public.product_type as product_type,
           l.who, count(*) as n,
           -- the photo of its newest piece that has one
           (array_agg(p.primary_image_path order by p.published_at desc nulls last, p.id)
              filter (where p.primary_image_path is not null))[1] as image_path
    from tile_list l
    join public.store_products p on p.category_slug = l.category_slug
    join public.products bp on bp.id = p.id
    where not bp.state_page_only and (l.who is null or bp.wears in (l.who, 'unisex'))
    group by l.category_slug, l.label, l.who),
  -- Pieces ordered this week (paid, not cancelled), only to order the row: the counts never leave (D-003)
  ordered as (
    select oi.product_id as id, sum(oi.quantity) as n, max(p.published_at) as published_at
    from public.order_items oi
    join public.orders od on od.id = oi.order_id
    join public.products p on p.id = oi.product_id
    where od.created_at >= now() - interval '7 days'
      and od.payment_status in ('paid', 'partially_refunded')
      and od.status not in ('pending_payment', 'cancelled', 'refunded')
      and oi.status = 'active'
      and p.status = 'live' and not p.state_page_only and (not p.is_placeholder or public.dev_preview())
    group by oi.product_id
    order by n desc, published_at desc nulls last, oi.product_id
    limit 12),
  cheap as (
    select p.id, p.price_cents
    from public.store_products p
    where p.price_cents < 500 and not exists (select 1 from public.products x where x.id = p.id and x.state_page_only)
    order by p.price_cents, p.id
    limit 12)
  select jsonb_build_object(
    'regions', coalesce((
      select jsonb_agg(jsonb_build_object(
               'slug', r.slug, 'name', r.name, 'is_live', r.is_live, 'accent_color', r.accent_color,
               'hero_image_path', r.hero_image_path, 'greeting_native', r.greeting_native,
               'greeting_script', r.greeting_script, 'greeting_latin', r.greeting_latin, 'tagline', r.tagline)
             order by r.sort_order, r.name)
      from public.store_regions r), '[]'::jsonb),
    -- D-169: the founder's Home photos only, in the admin's order
    'album', coalesce((
      select jsonb_agg(jsonb_build_object('storage_path', a.storage_path, 'alt_text', a.alt_text)
                       order by a.sort_order, a.created_at)
      from (select h.storage_path, h.alt_text, h.sort_order, h.created_at
            from public.home_photos h
            order by h.sort_order, h.created_at
            limit 60) a), '[]'::jsonb),
    'categories', coalesce((
      select jsonb_agg(jsonb_build_object(
               'slug', t.category_slug, 'name', t.category_name, 'product_type', t.product_type, 'count', t.n,
               'for', t.who, 'image_path', t.image_path)
             order by t.n desc, t.category_name)
      from tiles t), '[]'::jsonb),
    'most_ordered', coalesce((
      select jsonb_agg(public._store_product_card(o.id) order by o.n desc, o.published_at desc nulls last, o.id)
      from ordered o), '[]'::jsonb),
    'under_5', coalesce((
      select jsonb_agg(public._store_product_card(c.id) order by c.price_cents, c.id)
      from cheap c), '[]'::jsonb),
    'just_listed', coalesce((  -- TODO(D-187): drop when app <next version> is the minimum (its Home's only row)
      select jsonb_agg(public._store_product_card(n.id) order by n.overall)
      from newest n where n.overall <= 12), '[]'::jsonb),
    'just_listed_types', (
      select jsonb_object_agg(t.product_type, coalesce((
               select jsonb_agg(public._store_product_card(n.id) order by n.k)
               from newest n where n.product_type = t.product_type and n.k <= 12), '[]'::jsonb))
      from (values ('clothing'::public.product_type), ('home'::public.product_type)) t(product_type)),
    'delivery', (select to_jsonb(d) from public.store_next_delivery() d limit 1),  -- TODO(D-187): drop when app <next version> is the minimum
    -- D-140 (L7): the band under Just listed, from the same numbers as the Shipping & returns page
    'band', (select jsonb_build_object('free_min_cents', p -> 'free_shipping_min_cents',
                                       'return_claim_days', p -> 'return_claim_days')
             from public.store_policy() p),
    -- D-204: Home's Cook at home row
    'recipes', public._store_home_recipes()
  );
$function$;

notify pgrst, 'reload schema';
