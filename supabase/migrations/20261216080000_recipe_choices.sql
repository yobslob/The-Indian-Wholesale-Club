-- D-229 (founder 2026-12-14): "show all the listings of an item instead of picking one ourselves, so the user can
-- choose". A recipe page's IWC line now carries `choices`: the relevant in-stock listings for its match words (the same
-- ranking as the pick, D-216's `_recipe_ranked`), cheapest first, at most 9 besides the line's own piece (10 to choose
-- from, as Blinkit shows), each with only what the bag's line needs. The line's own piece (IWC's pick) stays its
-- default. The card's kit price (`_store_recipe_kit`) is unchanged: it is the picks.
-- Cost: no new table or index. The page's cached read grows by about 3 KB an ingredient. Measured on 12,000 food
-- listings: store_recipe 0.11 s for a recipe of four ingredients, once when its page is rebuilt.

-- The ranking, its rules and results unchanged (20261214090000_recipe_without_words). `best` was worked out again for every match (1.6 s for
-- four ingredients): each step is now done once, and the plain word match runs before the "no maida" pattern.
create or replace function public._recipe_ranked(p_words text[])
returns table (words text, variant_id uuid, product_id uuid, price_cents integer, name text, relevant boolean)
language sql stable security definer set search_path = public, pg_temp as $$
  with wanted as materialized (
    select d.words, cardinality(regexp_split_to_array(d.words, ' ')) as n,
           array(select '% ' || w || '%' from regexp_split_to_table(d.words, ' ') w) as pats,
           -- "for" and "with" only for a one-word line: "masala for biryani" is a biryani masala; also "no added maida"
           -- and "0% maida" (20261214090000: the name's "%" is a space by now)
           ' (no|non|zero|0|without|less' || case when d.words !~ ' ' then '|for|with' else '' end || ')( added)? ('
             || replace(d.words, ' ', '|') || ')( |$)| (' || replace(d.words, ' ', '|') || ') ?(free|less)( |$)' as nots
    from (select distinct btrim(regexp_replace(lower(x), '[^a-z0-9]+', ' ', 'g')) as words
          from unnest(p_words) x) d
    where d.words <> ''),
  listings as materialized (
    select v.id as variant_id, p.id as product_id, coalesce(v.price_cents, p.price_cents) as price_cents, p.name,
           c.slug as cat, ' ' || btrim(regexp_replace(lower(p.name), '[^a-z0-9]+', ' ', 'g')) || ' ' as lwords
    from public.products p
    join public.product_variants v on v.product_id = p.id and v.is_active
    left join public.categories c on c.id = p.category_id
    where p.status = 'live' and p.product_type = 'food' and v.qty_listed - v.qty_reserved > 0
      and coalesce(v.price_cents, p.price_cents) is not null
      and (not p.is_placeholder or public.dev_preview())),
  matched as materialized (
    select w.words, w.n, w.nots, l.*
    from wanted w
    join listings l on l.lwords like all (w.pats)),
  found as materialized (
    select l.words, l.variant_id, l.product_id, l.price_cents, l.name, l.cat,
           -- how much of the name the line's words are, brand words counted, numbers, sizes and pack words not
           l.n::numeric / greatest(l.n, (
             select count(*) from regexp_split_to_table(btrim(l.lwords), ' ') x
             where x !~ '^[0-9]' and x not in ('g', 'gm', 'gms', 'gram', 'grams', 'kg', 'kgs', 'ml', 'l', 'ltr',
               'litre', 'liter', 'pack', 'packs', 'pc', 'pcs', 'piece', 'pieces', 'x', 'of', 'and', 'the', 'in',
               'pouch', 'jar', 'box', 'bottle', 'combo', 'set'))) as fit
    from matched l
    where l.lwords !~ l.nots),
  shelf as materialized (
    select distinct on (s.words) s.words, s.cat
    from (select f.words, f.cat,
                 count(distinct f.product_id) * case when f.cat in ('whole-spices', 'ground-spices', 'masala-blends',
                   'rice-flours-and-staples', 'pickles-and-chutneys', 'tea-and-drinks') then 3 else 1 end as weight
          from found f group by f.words, f.cat) s
    order by s.words, s.weight desc, s.cat),
  best as materialized (
    select f.words, max(f.fit) as fit
    from found f join shelf s on s.words = f.words and s.cat is not distinct from f.cat
    group by f.words)
  select f.words, f.variant_id, f.product_id, f.price_cents, f.name,
         (f.cat is not distinct from s.cat and f.fit * 3 >= b.fit) as relevant
  from found f
  join shelf s on s.words = f.words
  join best b on b.words = f.words;
$$;
revoke all on function public._recipe_ranked(text[]) from public, anon, authenticated;

create or replace function public.store_recipe(p_slug text) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  with recipe as (
    select r.*, k.kit_cents, k.kit_count
    from public.recipes r
    cross join lateral public._store_recipe_kit(r.id) k
    where r.slug = p_slug and r.status = 'live' and r.content_status = 'approved'
      and (not r.is_placeholder or public.dev_preview()) and k.kit_count > 0),
  lines as (
    select i.*, btrim(regexp_replace(lower(coalesce(i.match_words, '')), '[^a-z0-9]+', ' ', 'g')) as words
    from public.recipe_ingredients i join recipe r on r.id = i.recipe_id),
  ranked as (
    select rk.words, sv.id as variant_id, sv.price_cents,
           row_number() over (partition by rk.words order by sv.price_cents, sp.name, sv.id) as n,
           jsonb_build_object(
             'variant_id', sv.id, 'product_id', sp.id, 'product_name', sp.name, 'product_slug', sp.slug,
             'region_slug', sp.region_slug, 'region_name', sp.region_name, 'variant_label', sv.label,
             'net_qty', sv.net_qty, 'price_cents', sv.price_cents, 'image_path', sp.primary_image_path,
             'product_type', sp.product_type) as piece
    from public._recipe_ranked(array(select distinct l.words from lines l where l.source = 'iwc' and l.words <> '')) rk
    join public.store_variants sv on sv.id = rk.variant_id and sv.available > 0 and sv.price_cents is not null
    join public.store_products sp on sp.id = sv.product_id and sp.product_type = 'food'
    where rk.relevant)
  select jsonb_build_object(
    'slug', r.slug, 'name', r.name, 'kind', r.kind, 'blurb', r.blurb, 'minutes', r.minutes,
    'soak_hours', r.soak_hours, 'serves', r.serves, 'effort', r.effort, 'photo_path', r.photo_path,
    'photo_credit', r.photo_credit,
    'region_slug', g.slug, 'region_name', g.name, 'steps', r.steps, 'published_at', r.published_at,
    'updated_at', r.updated_at, 'kit_cents', r.kit_cents, 'kit_count', r.kit_count,
    'lines', coalesce((
      select jsonb_agg(case when i.source = 'local' or sp.id is null then
               jsonb_build_object('source', 'local', 'label', i.label, 'amount', i.amount)
             else jsonb_build_object(
               'source', 'iwc', 'label', i.label, 'amount', i.amount, 'instead_of', i.instead_of,
               'available', sv.available > 0,
               'variant_id', sv.id, 'product_id', sp.id, 'product_name', sp.name, 'product_slug', sp.slug,
               'region_slug', sp.region_slug, 'region_name', sp.region_name, 'variant_label', sv.label,
               'net_qty', sv.net_qty, 'price_cents', sv.price_cents, 'image_path', sp.primary_image_path,
               'product_type', sp.product_type,
               'option_count', (select count(*) from public.store_variants o where o.product_id = sp.id),
               'choices', coalesce((
                 select jsonb_agg(c.piece order by c.n)
                 from (select k.piece, k.n from ranked k where k.words = i.words and k.variant_id <> sv.id
                       order by k.n limit 9) c), '[]'::jsonb))
             end order by i.sort, i.label)
      from lines i
      left join public.store_variants sv on sv.id = i.variant_id
      left join public.store_products sp on sp.id = sv.product_id and sp.product_type = 'food'
      where i.instead_of is null or coalesce(sv.available, 0) > 0), '[]'::jsonb))
  from recipe r
  left join public.regions g on g.id = r.region_id;
$$;

notify pgrst, 'reload schema';
