-- D-247: a state's named pieces are its own and in the order asked; a group of categories is browsed as one; a tradition is what a
-- person set, and nothing in a name gives one.
begin;
select tests.setup();
alter table public.products disable trigger products_wears;

insert into public.products (slug, name, product_type, region_id, category_id, price_cents, status, published_at, is_placeholder) values
  ('ss-one', 'First', 'clothing', tests.id('region'), tests.id('cat_clothing'), 3000, 'live', now(), false),
  ('ss-two', 'Hindu prayer mat, rosary, Buddha', 'clothing', tests.id('region'), tests.id('cat_clothing'), 3000, 'live', now(), false),
  ('ss-india', 'From all of India', 'clothing', null, tests.id('cat_clothing'), 3000, 'live', now(), false);
insert into public.product_variants (product_id, sku, label, qty_listed)
select id, upper(slug), 'Free size', 5 from public.products where slug like 'ss-%';
insert into public.category_groups (slug, name, member) select 'ss-group', 'A group', slug from public.categories where id = tests.id('cat_clothing');
insert into public.subcategories (category_slug, slug, name, sort_order) values
  ('pooja-and-spiritual', 'faith-hindu', 'Hindu', 80), ('pooja-and-spiritual', 'faith-jain', 'Jain', 30) on conflict (slug) do nothing;
insert into public.product_traditions (product_id, tradition, because)
select id, t, 'a test' from public.products, unnest(array['faith-hindu', 'faith-jain']) t where slug = 'ss-one';

set local role anon;
select tests.assert(
  (select array_agg(c ->> 'slug') from jsonb_array_elements(public.store_state_shelf('test-region', array['ss-two', 'ss-india', 'gone', 'ss-one']) -> 'picks') c)
  = array['ss-two', 'ss-one'], 'the state''s own pieces, in the order asked; one from all of India or not there is left out');
select tests.assert(public.store_state_shelf('no-such-state', array['ss-one']) -> 'picks' = '[]'::jsonb, 'another state has none of them');
select tests.assert(
  (public.store_browse('clothing', p_category => 'ss-group') ->> 'total')::int
  = (public.store_browse('clothing', p_category => (select p.category_slug from public.store_products p where p.slug = 'ss-one')) ->> 'total')::int,
  'a group of one category lists what that category lists');
select tests.assert((public.store_browse('clothing', p_sub => 'faith-hindu') ->> 'total')::int >= 1
  and (public.store_browse('clothing', p_sub => 'faith-jain') ->> 'total')::int >= 1, 'a piece set for two traditions is found under each');
select tests.assert(
  (select count(*) from jsonb_array_elements(public.store_browse('clothing', p_category => 'pooja-and-spiritual') -> 'products') c where c ->> 'slug' = 'ss-one') = 1,
  'and once among everything');
select tests.assert(not exists (
  select 1 from unnest(array['faith-hindu', 'faith-jain', 'faith-muslim', 'faith-christian', 'faith-buddhist']) f,
                jsonb_array_elements(public.store_browse('clothing', p_sub => f) -> 'products') c where c ->> 'slug' = 'ss-two'),
  'words in a name set no tradition');
reset role;
rollback;
