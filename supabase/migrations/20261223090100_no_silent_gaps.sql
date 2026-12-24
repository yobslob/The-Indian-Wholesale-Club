-- D-233: an empty setting is said to an admin, never swallowed by a page.
--
-- Contact and About stood on their "coming soon" lines, and Shipping & returns left out what Settings did not have, and
-- no one was told.
--   1. what customers are told about the business is two settings, and the store reads only those;
--   2. Today lists what is still empty, for as long as it is (admin_attention, launch_gaps);
--   3. sold-out pieces come after the ones that can be bought.
-- (What happens after delivery is D-235's: 20261224090100.)
-- Costs: one boolean a listing; no new timer.

-- ------------------------------------------------------------------ 1. who customers buy from
-- D-234: customers are told the support email and that IWC is in New Jersey, USA; nothing else about who runs it.
insert into public.business_details (key, label, value, is_placeholder, group_name, sort_order) values
  ('about_text', 'About us in your own words (empty: the story on the page now)', '', false, 'Customers see this', 2)
on conflict (key) do nothing;
insert into public.business_details (key, label, value, is_placeholder, group_name, sort_order)
values ('support_email', 'Support email', 'jgonsalves@indianwholesaleclub.com', false, 'Customers see this', 1)
on conflict (key) do update
  set group_name = excluded.group_name, sort_order = excluded.sort_order, label = excluded.label,
      value = case when business_details.is_placeholder then excluded.value else business_details.value end,
      is_placeholder = false;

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
    -- D-197: US dollars to each currency, for the prices shown in Canada, Australia and New Zealand
    'fx', jsonb_build_object('ca', s.fx_usd_cad, 'au', s.fx_usd_aud, 'nz', s.fx_usd_nzd),
    'cancel_fee_pct', s.cancel_fee_pct,
    -- D-233: the Terms state the saving only while there is one (none since D-222)
    'save_pct', nullif(s.save_pct, 0),
    -- D-233: who customers buy from, from Settings; only these two keys, and only once they are filled in
    'business', coalesce((
      select jsonb_object_agg(b.key, btrim(b.value)) from public.business_details b
       where b.key in ('support_email', 'about_text')
         and not b.is_placeholder and btrim(b.value) <> '' and b.value !~* '^to fill'), '{}'::jsonb),
    'return_claim_days', s.return_claim_days,
    'return_tiers', coalesce((
      select jsonb_agg(jsonb_build_object('days', t.days, 'kept_pct', t.pct) order by t.days)
      from (values (s.return_tier1_days, s.return_tier1_pct), (s.return_tier2_days, s.return_tier2_pct),
                   (s.return_tier3_days, s.return_tier3_pct)) t (days, pct)
      where t.days is not null and t.pct is not null), '[]'::jsonb),
    'tax', coalesce((
      select jsonb_agg(jsonb_build_object('state', r.state, 'rate_pct', r.rate_pct, 'clothing', r.taxes_clothing,
                                          'food', r.taxes_food, 'general', r.taxes_general)
                       order by r.state)
      from public.tax_rates r), '[]'::jsonb))
  from public.pricing_settings s
  where s.id = 1;
$function$;

-- ------------------------------------------------------------------ 2. what is still empty
create function public._launch_gaps() returns text[]
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  s public.pricing_settings;
  v_gaps text[] := '{}';
  v_text text;
  v_timers integer;
begin
  select * into s from public.pricing_settings where id = 1;
  if s.delivery_days_min is null or s.delivery_days_max is null or s.food_delivery_days_min is null or s.food_delivery_days_max is null then
    v_gaps := v_gaps || 'Settings: the delivery days are empty, so no page can say when an order arrives'::text;
  end if;
  if s.shipping_flat_cents is null or s.free_shipping_min_cents is null then
    v_gaps := v_gaps || 'Settings: the shipping price or the free shipping line is empty'::text;
  end if;
  if not exists (select 1 from public.tax_rates) then
    v_gaps := v_gaps || 'No state''s sales tax is set up (D-073)'::text;
  end if;
  select string_agg(b.label, ', ' order by b.sort_order) into v_text
    from public.business_details b where b.group_name = 'Customers see this' and b.is_placeholder;
  if v_text is not null then
    v_gaps := v_gaps || ('Settings, Customers see this, still to fill in: ' || v_text);
  end if;
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    execute 'select count(*) from cron.job where active and jobname = any ($1)' into v_timers
      using array['iwc-email-outbox', 'iwc-tidy', 'iwc-quality', 'iwc-payment-sweep'];
    if v_timers < 4 then
      v_gaps := v_gaps || 'A database timer is missing or off (emails, payments, tidying or the nightly listing check)'::text;
    end if;
  end if;
  return v_gaps;
end $$;
revoke all on function public._launch_gaps() from public, anon, authenticated;

create or replace function public.admin_attention()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'errors_24h', (select count(*) from public.admin_error_events where created_at > now() - interval '24 hours'),
    'payments_to_check', (select count(*) from public.failed_reconciliations where resolved_at is null),
    'disputes_open', (select count(*) from public.payment_disputes where closed_at is null),
    'emails_stuck', (select count(*) from public.email_outbox
                     where status = 'dead_letter' or (status = 'pending' and created_at < now() - interval '1 hour')),
    -- D-233: listings the gate took off the store, a nightly pass that stopped or did not run, and what customers miss
    'held_off_store', (select count(*) from public.products where held_at is not null and status = 'paused'),
    'quality_stopped', (select coalesce(stopped_note,
                                 case when coalesce(pass_done_at, created_at) < now() - interval '3 days' then 'The nightly check of the listings has not finished for three days' end)
                          from public.quality_settings where id = 1),
    'launch_gaps', to_jsonb(public._launch_gaps()));
end $function$;

-- ------------------------------------------------------------------ 3. sold out comes last
alter table public.product_place add column sold_out boolean not null default false;

create or replace function public._refresh_places()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_n integer;
begin
  -- a new biscuit imported into Snacks & Namkeen moves over
  update public.products p
     set category_id = b.id
    from public.categories s, public.categories b
   where s.slug = 'snacks-and-namkeen' and b.slug = 'bakery-and-biscuits'
     and p.category_id = s.id
     and p.name ~* '\m(biscuits?|cookies?|rusks?|toasts?|crackers?|bourbon|marie|khari|nankhatai|naan ?khatai|cakes?|bakery|digestives?|oreo|hide ?& ?seek|good ?day|dark fantasy|jim ?jam|monaco|krackjack|parle-?g|tiger|cream wafers?|choco\w* wafers?|wafer rolls?|wafer bars?)\M';

  with live as (
    select p.id, p.name, p.price_cents, c.slug as cat
    from public.products p
    join public.categories c on c.id = p.category_id
    where p.status = 'live'),
  mids as (
    select cat, percentile_cont(0.5) within group (order by price_cents) as mid
    from live group by cat),
  sold as (
    select oi.product_id, sum(oi.quantity)::integer as n
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
    where o.created_at >= now() - interval '90 days'
      and o.payment_status in ('paid', 'partially_refunded')
      and oi.status = 'active'
    group by oi.product_id),
  worked as (
    select l.id,
           (select s.id from public.subcategories s
             where s.category_slug = l.cat
               and (s.words is null or l.name ~* ('\m(' || s.words || ')\M'))
             order by s.sort_order limit 1) as sub,
           coalesce(so.n, 0) as sold_90d,
           -- moderate for its category: 0.7 to 2 times the middle price; then 0.4 to 4 times; then the rest
           case when l.price_cents between m.mid * 0.7 and m.mid * 2 then 0
                when l.price_cents between m.mid * 0.4 and m.mid * 4 then 1
                else 2 end as band,
           -- D-233: nothing left to buy: the lists show it after what can be bought
           not exists (select 1 from public.product_variants v
                        where v.product_id = l.id and v.is_active and v.qty_listed > v.qty_reserved) as sold_out
    from live l
    join mids m on m.cat = l.cat
    left join sold so on so.product_id = l.id)
  insert into public.product_place as pl (product_id, subcategory_id, sold_90d, band, score, sold_out)
  select w.id, w.sub, w.sold_90d, w.band, w.sold_90d * (3 - w.band), w.sold_out from worked w
  on conflict (product_id) do update
    set subcategory_id = excluded.subcategory_id, sold_90d = excluded.sold_90d, band = excluded.band, score = excluded.score,
        sold_out = excluded.sold_out
    where (pl.subcategory_id, pl.sold_90d, pl.band, pl.score, pl.sold_out)
          is distinct from (excluded.subcategory_id, excluded.sold_90d, excluded.band, excluded.score, excluded.sold_out);
  get diagnostics v_n = row_count;
  return v_n;
end $function$;

create or replace function public.store_browse(p_type text, p_region text DEFAULT NULL::text, p_category text DEFAULT NULL::text, p_offset integer DEFAULT 0, p_limit integer DEFAULT 24, p_min_cents integer DEFAULT NULL::integer, p_max_cents integer DEFAULT NULL::integer, p_sizes text DEFAULT NULL::text, p_sort text DEFAULT NULL::text, p_for text DEFAULT NULL::text, p_sub text DEFAULT NULL::text)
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
           -- D-191: the sub-category and Popular's numbers, worked out once a day (_refresh_places)
           sb.slug as sub_slug, coalesce(pl.score, 0) as score, coalesce(pl.band, 1) as band, coalesce(pl.sold_out, false) as sold_out,
           md5(p.id::text || w.week) as pop_turn,
           (p_sub is null or sb.slug = p_sub) as b_ok,
           -- L8: pieces published at the same moment take turns by shop and category
           row_number() over (partition by p.published_at, bp.source_site, p.category_slug order by md5(p.id::text)) as turn,
           md5(coalesce(bp.source_site, '') || coalesce(p.category_slug, '')) as lane,
           -- D-195: 'any-state' is every state's pieces and none of the all-India ones (Traditional wear)
           (p_region is null or p.region_slug = p_region
             or (p_region = 'any-state' and p.region_slug is not null)
             or (p_region <> 'any-state' and p.region_slug is null)) as r_ok,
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
    'all_total', (select count(*) from typed),
    'states_total', (select count(*) from typed where p_ok and s_ok and f_ok),
    'regions', coalesce((
      select jsonb_agg(jsonb_build_object('slug', g.region_slug, 'name', g.region_name,
                                'count', g.n + (select count(*) from typed where region_slug is null and p_ok and s_ok and f_ok))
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

select public._refresh_places();
notify pgrst, 'reload schema';
