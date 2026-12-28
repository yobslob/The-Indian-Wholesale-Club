-- D-247: two ways of browsing that the names of pieces could not give.
--
-- 1. Traditional Wear: a group of the clothing categories one wears to a pooja or a wedding, at /clothing?category=traditional-wear.
--    It holds no pieces of its own: a saree stays in Sarees and is in the group because Sarees is. Change the group by its rows.
--
-- 2. Spiritual by tradition. D-218 read a piece's faith from the words of its name and called everything left Hindu. On the live
--    store that put pooja mats under Muslim ("prayer mat") and tulsi malas under Christian ("rosary"). Now a person sets it, for
--    each piece, in product_traditions: none, one or several. A piece without one is in Spiritual's All and nowhere else.
--    catalogue/traditions.csv is the list checked so far and `node scripts/traditions.mjs` turns it into the inserts. Until a
--    tradition has a piece the store does not show it.
--
-- Size: two small tables; product_place loses the Spiritual pieces' sub-category (one row each). store_browse gains one list.

create table if not exists public.category_groups (
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  member text not null,   -- a category's slug; one that is not there matches nothing
  sort_order integer not null default 0,
  -- pieces of that category whose name has one of these words stay out of the group (a corset top is filed under Kurtas)
  skip text,
  primary key (slug, member)
);
create table if not exists public.product_traditions (
  product_id uuid not null references public.products (id) on delete cascade,
  tradition text not null references public.subcategories (slug) on update cascade on delete cascade,
  -- why: what on the piece says so. A person's words, for the next person.
  because text not null check (length(btrim(because)) >= 3),
  created_at timestamptz not null default now(),
  primary key (product_id, tradition),
  check (tradition like 'faith-%')
);
create index if not exists product_traditions_tradition_idx on public.product_traditions (tradition, product_id);

alter table public.category_groups enable row level security;
alter table public.product_traditions enable row level security;
drop policy if exists admin_all on public.category_groups;
create policy admin_all on public.category_groups to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists admin_all on public.product_traditions;
create policy admin_all on public.product_traditions to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
revoke all on public.category_groups, public.product_traditions from anon;

insert into public.category_groups (slug, name, member, sort_order, skip)
select 'traditional-wear', 'Traditional Wear', m, 10,
       case when m in ('kurtas', 'suits-and-sets') then 'corset|halter ?necks?|key ?hole|deep back|criss ?cross|cover-?up|strap|co-?ords?|skirt|short kurtis?' end
from unnest(array['sarees', 'lehengas', 'suits-and-sets', 'kurtas', 'dupattas-and-stoles', 'shawls', 'dhotis-and-mundus', 'headwear']) m
on conflict do nothing;

-- the names no longer decide
update public.subcategories set words = null where category_slug = 'pooja-and-spiritual';

CREATE OR REPLACE FUNCTION public._refresh_places()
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
             where s.category_slug = l.cat and s.category_slug <> 'pooja-and-spiritual'   -- traditions are set by hand (D-247)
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
           (p_sub is null or sb.slug = p_sub
             -- D-247: a tradition is what a person set on the piece, never what its name says; a piece may have several
             or exists (select 1 from public.product_traditions pt where pt.product_id = p.id and pt.tradition = p_sub)) as b_ok,
           -- L8: pieces published at the same moment take turns by shop and category
           row_number() over (partition by p.published_at, bp.source_site, p.category_slug order by md5(p.id::text)) as turn,
           md5(coalesce(bp.source_site, '') || coalesce(p.category_slug, '')) as lane,
           -- D-195: 'any-state' is every state's pieces and none of the all-India ones (Traditional wear)
           ((p_region is null and ow.slug is null) or p.region_slug = p_region
             or (p_region = 'any-state' and p.region_slug is not null)
             or (p_region <> 'any-state' and p.region_slug is null and coalesce(ow.slug, p_region) = p_region)) as r_ok,
           (p_category is null or p.category_slug = p_category
             -- D-247: a group of categories (Traditional Wear) is their pieces together
             or exists (select 1 from public.category_groups g where g.slug = p_category and g.member = p.category_slug
                           and (g.skip is null or p.name !~* ('\m(' || g.skip || ')\M')))
             -- a Buddha filed under Decor is still found in Spiritual, once
             or (p_category = 'pooja-and-spiritual' and exists (select 1 from public.product_traditions pt where pt.product_id = p.id))) as c_ok,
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
      -- own: on a state's page, whether the state itself has any of it (D-247)
      select jsonb_agg(jsonb_build_object('slug', g.category_slug, 'name', g.category_name, 'count', g.n, 'own', g.own)
                       order by g.n desc, g.category_name)
      from (select category_slug, category_name, count(*) as n, coalesce(bool_or(region_slug = p_region), false) as own from typed where r_ok and p_ok and s_ok and f_ok
            group by category_slug, category_name) g),
      '[]'::jsonb),
    -- D-247: the groups of categories this type has, with what is in them now
    'groups', coalesce((
      select jsonb_agg(jsonb_build_object('slug', x.slug, 'name', x.name, 'count', x.n) order by x.sort_order, x.name)
      from (select g.slug, min(g.name) as name, min(g.sort_order) as sort_order, count(*) as n
            from public.category_groups g join typed t on t.category_slug = g.member
                 and (g.skip is null or t.name !~* ('\m(' || g.skip || ')\M')) and t.r_ok and t.p_ok and t.s_ok and t.f_ok
            group by g.slug) x), '[]'::jsonb),
    -- D-191: the rail: the sub-categories in view with their counts and the photo of each one's first piece (a chosen
    -- category's in their order; all of a type's, biggest first)
    'subcategories', coalesce((
      select jsonb_agg(jsonb_build_object('slug', g.sub_slug, 'name', sc.name, 'category_slug', sc.category_slug, 'count', g.n, 'own', g.own,
                                          'image_path', (select sp.primary_image_path from public.store_products sp where sp.id = g.first_id))
                       order by case when p_category is null then -g.n end, sc.sort_order, sc.name)
      from (select sub_slug, count(*) as n, (array_agg(id order by (region_slug is not distinct from p_region) desc, score desc, band, pop_turn))[1] as first_id,
                   coalesce(bool_or(region_slug = p_region), false) as own
            from typed where r_ok and c_ok and p_ok and s_ok and f_ok and sub_slug is not null
            group by sub_slug
            -- D-247: the traditions, from the hand-set list; a piece with two is counted under each
            union all
            select pt.tradition, count(*), (array_agg(t.id order by t.score desc, t.band, t.pop_turn))[1],
                   coalesce(bool_or(t.region_slug = p_region), false)
            from public.product_traditions pt
            join typed t on t.id = pt.product_id and t.r_ok and t.c_ok and t.p_ok and t.s_ok and t.f_ok
            where p_category is not distinct from 'pooja-and-spiritual' or p_category is null
            group by pt.tradition) g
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
