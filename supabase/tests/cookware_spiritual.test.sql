-- D-218, D-247: Cookware & Kitchen's sub-categories are read from each listing's name; Spiritual's traditions never are: a person sets them.
begin;
select tests.setup();
insert into public.categories (product_type, slug, name, sort_order)
values ('home', 'pooja-and-spiritual', 'Spiritual', 1), ('home', 'thaali-and-serveware', 'Cookware & Kitchen', 2)
on conflict (slug) do nothing;
create function pg_temp.cat(p_slug text) returns uuid language sql as $$
  select id from public.categories where slug = p_slug
$$;

insert into public.products (slug, name, product_type, category_id, price_cents, status, published_at)
select x.slug, x.name, 'home', pg_temp.cat(x.cat), 900, 'live', now()
from (values
  ('sp-ganesh', 'Brass Ganesh Idol for Pooja Room', 'pooja-and-spiritual'),
  ('sp-quran', 'Wooden Quran Stand (Rehal) with Carving', 'pooja-and-spiritual'),
  ('sp-kara', 'Sterling Silver Sikh Kara for Men', 'pooja-and-spiritual'),
  ('sp-navkar', 'Navkar Mantra Frame in Gold Foil', 'pooja-and-spiritual'),
  ('sp-bowl', 'Tibetan Singing Bowl Set with Mallet', 'pooja-and-spiritual'),
  ('sp-rosary', 'Wooden Rosary Beads with Cross', 'pooja-and-spiritual'),
  ('sp-divo', 'Parsi Afargan in Silver Plate', 'pooja-and-spiritual'),
  ('sp-menorah', 'Brass Menorah, 9 Branch', 'pooja-and-spiritual'),
  ('sp-agarbatti', 'Cycle Pure Agarbatti, Pack of 6', 'pooja-and-spiritual'),
  ('ck-cooker', 'Prestige Popular 3 L Pressure Cooker', 'thaali-and-serveware'),
  ('ck-dabba', 'Steel Masala Dabba with 7 Bowls', 'thaali-and-serveware'),
  ('ck-tiffin', 'Steel Tiffin Lunch Box, 3 Tier', 'thaali-and-serveware')) x(slug, name, cat);
insert into public.product_variants (product_id, sku, label, qty_listed, weight_g, weight_source, options)
select id, 'CS-' || slug, 'One size', 5, 500, 'shop', '{}'::jsonb
from public.products where slug like 'sp-%' or slug like 'ck-%';

select public._refresh_places();
create function pg_temp.sub_of(p_slug text) returns text language sql as $$
  select s.slug from public.product_place pl
  join public.products p on p.id = pl.product_id
  left join public.subcategories s on s.id = pl.subcategory_id
  where p.slug = p_slug
$$;

select tests.assert(
  (select string_agg(pg_temp.sub_of(s), ',' order by s) from unnest(array[
     'sp-bowl', 'sp-divo', 'sp-ganesh', 'sp-kara', 'sp-menorah', 'sp-navkar', 'sp-quran', 'sp-rosary']) s)
  is null, 'no name puts a piece in a tradition');
insert into public.product_traditions (product_id, tradition, because)
select p.id, x.t, 'a test' from (values ('sp-quran', 'faith-muslim'), ('sp-kara', 'faith-sikh'), ('sp-bowl', 'faith-buddhist'), ('sp-bowl', 'faith-hindu')) x(slug, t)
join public.products p on p.slug = x.slug;
select tests.assert(pg_temp.sub_of('ck-cooker') = 'cookware', 'a cooker is in Pots, Pans & Cookers');
select tests.assert(pg_temp.sub_of('ck-dabba') = 'kitchen-tools', 'a masala dabba is a kitchen tool, not storage');
select tests.assert(pg_temp.sub_of('ck-tiffin') = 'lunch-and-storage', 'the serveware keeps its sub-categories');

set local role anon;
select tests.assert(
  (select count(*) = 4 and bool_and((s ->> 'count')::int >= 1)
   from public.store_browse('home', p_category => 'pooja-and-spiritual', p_sort => 'popular') b
   cross join jsonb_array_elements(b -> 'subcategories') s
   where s ->> 'category_slug' = 'pooja-and-spiritual'),
  'Spiritual''s page lists the traditions that have a piece, and no other');
select tests.assert(
  (select count(*) = 1 from jsonb_array_elements(public.store_browse('home', p_category => 'pooja-and-spiritual', p_limit => 500) -> 'products') c
   where c ->> 'slug' = 'sp-bowl')
  and (select count(*) = 1 from jsonb_array_elements(public.store_browse('home', p_category => 'pooja-and-spiritual', p_limit => 500) -> 'products') c
   where c ->> 'slug' = 'sp-agarbatti'),
  'All has every piece once: one with two traditions, one with none');
reset role;

rollback;
