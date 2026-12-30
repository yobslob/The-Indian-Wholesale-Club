-- D-257 (migration 20261230100000): a category off sale puts away exactly its own pieces, brings back exactly those, and
-- nothing of it reaches the store by any door, a state's opening included.
begin;
select tests.setup();
select tests.create_user('worker', 'worker@example.test');
update public.profiles set role = 'worker' where id = tests.id('worker');
insert into public.categories (product_type, slug, name) values ('clothing', 'cc-west', 'Closed test'), ('clothing', 'cc-trad', 'Open test');
create function pg_temp.cat(p text) returns uuid language sql as $$ select id from public.categories where slug = p $$;
create function pg_temp.st(p text) returns text language sql as $$ select status::text from public.products where slug = p $$;

insert into public.products (slug, name, product_type, region_id, category_id, price_cents, status, wears, attributes)
select s, 'Closing test ' || s, 'clothing', case when s = 'cc-state' then tests.id('region') end,
       pg_temp.cat(case when s = 'cc-kurta' then 'cc-trad' else 'cc-west' end), 2000, 'draft', 'women', '{"fibre_content": "cotton", "care": "Hand wash"}'
  from unnest(array['cc-one', 'cc-two', 'cc-state', 'cc-draft', 'cc-away', 'cc-kurta', 'cc-weigh']) s;
insert into public.product_variants (product_id, sku, label, options, qty_listed, weight_g, weight_source, shop_price_paise)
select id, slug, 'M', '{"size": "M"}', 5, 300, 'shop', 60000 from public.products where slug like 'cc-%';
update public.products set status = 'live', published_at = '2026-11-01' where slug in ('cc-one', 'cc-two', 'cc-state', 'cc-kurta', 'cc-weigh');
update public.products set status = 'archived' where slug = 'cc-away';   -- put away by hand: not the switch's to bring back
insert into public.sourcing_targets (name, query, product_type, category_id, status, tier)
values ('cc west', 'cc west', 'clothing', pg_temp.cat('cc-west'), 'queued', 1), ('cc trad', 'cc trad', 'clothing', pg_temp.cat('cc-trad'), 'queued', 1);
update public.sourcing_settings set targets_per_run = 50 where id = 1;

-- only an admin
set local role authenticated;
select tests.act_as(tests.id('cust_a'));
select tests.assert_fails(format('select public.admin_close_category(%L)', pg_temp.cat('cc-west')), 'admin_only', 'a customer closes nothing');
select tests.assert_fails(format('select public.admin_open_category(%L)', pg_temp.cat('cc-west')), 'admin_only', 'nor opens');
select tests.assert_fails('select public.admin_category_sales()', 'admin_only', 'nor reads the numbers');
reset role;
select tests.act_as(tests.id('admin'));
select tests.assert_fails(format('select public.admin_close_category(%L)', tests.id('cat_food')), 'category_not_found', 'food is never closed: recipes need it');

-- off sale, in batches
create function pg_temp.off() returns integer language plpgsql as $$
declare n integer := 0; begin
  loop n := n + 1; exit when (public.admin_close_category(pg_temp.cat('cc-west'), 2) ->> 'left')::integer = 0 or n > 20; end loop; return n; end $$;
create function pg_temp.back() returns integer language plpgsql as $$
declare n integer := 0; r jsonb; v timestamptz; k integer := 0; begin
  loop r := public.admin_open_category(pg_temp.cat('cc-west'), v, 2); v := (r ->> 'run')::timestamptz; k := k + (r ->> 'kept_back')::integer; n := n + 1;
       exit when (r ->> 'left')::integer = 0 or n > 20; end loop; return k; end $$;
select tests.assert(pg_temp.off() = 2, 'four pieces, two a call');
select tests.assert(pg_temp.st('cc-one') = 'archived' and pg_temp.st('cc-state') = 'archived' and pg_temp.st('cc-kurta') = 'live', 'its pieces are put away, the others sell');
select tests.assert((select count(*) from public.category_closures where category_id = pg_temp.cat('cc-west')) = 4, 'and remembered: not the draft, not the one put away by hand');
select tests.assert(not exists (select 1 from public.store_categories where slug = 'cc-west') and not exists (select 1 from public.store_products where category_slug = 'cc-west'), 'the store shows none of it');

-- no door
update public.products set status = 'live' where slug = 'cc-draft';
select tests.assert(pg_temp.st('cc-draft') = 'archived' and (select not was_on_sale from public.category_closures c join public.products p on p.id = c.product_id where p.slug = 'cc-draft'), 'publishing only makes it wait');
insert into public.products (slug, name, product_type, category_id, price_cents, status, wears, attributes) values ('cc-new', 'Closing test new', 'clothing', pg_temp.cat('cc-west'), 2000, 'live', 'women', '{"care": "Hand wash"}');
select tests.assert(pg_temp.st('cc-new') = 'archived', 'nor one written straight as live');
delete from public.products where slug = 'cc-new';
update public.products set category_id = pg_temp.cat('cc-west') where slug = 'cc-kurta';
select tests.assert(pg_temp.st('cc-kurta') = 'archived', 'nor one moved in');
update public.products set category_id = pg_temp.cat('cc-trad') where slug = 'cc-kurta';
select tests.assert(pg_temp.st('cc-kurta') = 'archived' and not exists (select 1 from public.category_closures c join public.products p on p.id = c.product_id where p.slug = 'cc-kurta'), 'moved out, it waits for no category');
update public.products set status = 'live' where slug = 'cc-kurta';
select tests.assert(pg_temp.st('cc-kurta') = 'live', 'and an admin sets it live like any other');

-- a state that closes and opens meanwhile: its piece still waits for the category
select tests.assert((public.admin_close_state(tests.id('region')) ->> 'left')::integer = 0, 'the state closes');
update public.products set status = 'live' where slug = 'cc-state';
create function pg_temp.open_state() returns integer language plpgsql as $$
declare n integer := 0; r jsonb; v timestamptz; begin
  loop r := public.admin_open_state(tests.id('region'), v, 5); v := (r ->> 'run')::timestamptz; n := n + 1; exit when (r ->> 'left')::integer = 0 or n > 20; end loop; return n; end $$;
insert into public.state_closures (region_id, product_id, was_on_sale) select tests.id('region'), id, true from public.products where slug = 'cc-state';
select tests.assert(pg_temp.open_state() <= 20, 'the state opens to the end');
select tests.assert(pg_temp.st('cc-state') = 'archived' and not exists (select 1 from public.state_closures c join public.products p on p.id = c.product_id where p.slug = 'cc-state')
  and (select was_on_sale from public.category_closures c join public.products p on p.id = c.product_id where p.slug = 'cc-state'), 'its piece is handed to the category, still off the store');

-- the runner searches only for what sells
select tests.act_as(tests.id('worker'));
create temp table planned on commit drop as select public.worker_sourcing_plan() -> 'targets' as t;
select tests.assert((select t @> '[{"name": "cc trad"}]' and not t @> '[{"name": "cc west"}]' from planned), 'no search for a category off sale');
select tests.act_as(tests.id('admin'));

-- back on sale: exactly those, at their own date; one the gates refuse stays with the reason
update public.product_variants set weight_g = null where sku = 'cc-weigh';
select tests.assert(pg_temp.back() = 1, 'one is refused');
select tests.assert(pg_temp.st('cc-one') = 'live' and pg_temp.st('cc-two') = 'live' and pg_temp.st('cc-state') = 'live' and pg_temp.st('cc-draft') = 'live', 'the rest sell again');
select tests.assert((select published_at::date = '2026-11-01' from public.products where slug = 'cc-one'), 'not as new arrivals');
select tests.assert(pg_temp.st('cc-away') = 'archived', 'what was put away by hand stays so');
select tests.assert(pg_temp.st('cc-weigh') = 'archived' and (select kept_back like 'weight_missing%' from public.category_closures c join public.products p on p.id = c.product_id where p.slug = 'cc-weigh'), 'the refused one says why');
select tests.assert((select is_active from public.categories where slug = 'cc-west'), 'the category is on sale');
select tests.assert((select x @> '[{"name": "Closed test", "on_sale": true, "live": 4, "waiting": 1, "kept_back": 1}]' from (select public.admin_category_sales() x) q), 'and the admin page counts it');
rollback;
