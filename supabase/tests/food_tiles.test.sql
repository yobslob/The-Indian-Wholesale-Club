-- Food's tile pictures (migration 20261231090000, D-259): the worker reads food's main photos without one, sets and takes
-- away a photo's own; every tile then shows it while the product's page keeps its photos; a changed photo loses it.
begin;
select tests.setup();
select tests.create_user('worker', 'worker@example.test');
update public.profiles set role = 'worker' where id = tests.id('worker');
insert into public.products (slug, name, product_type, region_id, category_id, price_cents, status, is_us_stock)
values ('pt-food', 'PT bhujia', 'food', tests.id('region'), tests.id('cat_food'), 900, 'live', true),
       ('pt-gone', 'PT archived', 'food', tests.id('region'), tests.id('cat_food'), 900, 'archived', false);
select tests.remember('food', (select id from public.products where slug = 'pt-food'));
select tests.remember('gone', (select id from public.products where slug = 'pt-gone'));
insert into public.product_media (product_id, storage_path, sort_order, is_primary, redo)
values (tests.id('food'), 'products/' || tests.id('food') || '/s/f1.jpg', 0, true, 'fresh'),
       (tests.id('food'), 'products/' || tests.id('food') || '/s/f2.jpg', 1, false, null),
       (tests.id('gone'), 'products/' || tests.id('gone') || '/s/g.jpg', 0, true, null),
       (tests.id('p_live'), 'products/' || tests.id('p_live') || '/s/cloth.jpg', 0, true, null);
create function pg_temp.at(p text) returns text language sql as $$ select 'products/' || tests.id('food') || '/s/' || p $$;
create function pg_temp.planned() returns jsonb language sql as $$
  select l from jsonb_array_elements(public.worker_photo_tile_plan(null, 200) -> 'listings') l
   where l ->> 'product_id' = tests.id('food')::text $$;
create function pg_temp.shown() returns text language sql as $$
  select primary_image_path from public.store_products where id = tests.id('food') $$;

set local role authenticated;
select tests.act_as(tests.id('admin'));
select tests.assert_fails($$select public.worker_photo_tile_plan()$$, 'worker_only', 'an admin cannot plan');
select tests.act_as(tests.id('cust_a'));
select tests.assert_fails($$select public.worker_photo_tile_set('x', 'y')$$, 'worker_only', 'a customer cannot set one');

select tests.act_as(tests.id('worker'));
select tests.assert(jsonb_array_length(pg_temp.planned() -> 'photos') = 1
                    and pg_temp.planned() -> 'photos' -> 0 ->> 'path' = pg_temp.at('f1.jpg'), 'only the main photo');
select tests.assert(not exists (select 1 from jsonb_array_elements(public.worker_photo_tile_plan(null, 200) -> 'listings') l
                                 where l ->> 'product_id' in (tests.id('gone')::text, tests.id('p_live')::text)),
                    'no archived listing, no clothing');
select tests.assert_fails(format($$select public.worker_photo_tile_set(%L, %L)$$, pg_temp.at('f1.jpg'),
                                 'products/' || tests.id('gone') || '/s/cut-abc123-f1.jpg'),
                          'bad_path', 'a tile picture stays in its listing''s folder');
select tests.assert_fails(format($$select public.worker_photo_tile_set(%L, %L)$$, pg_temp.at('f1.jpg'),
                                 pg_temp.at('cut-abc123-f2.jpg')), 'bad_path', 'and carries its photo''s name');
select tests.assert_fails(format($$select public.worker_photo_tile_set(%L, %L)$$, pg_temp.at('f1.jpg'),
                                 pg_temp.at('f1.jpg')), 'bad_path', 'the photo itself is no tile picture');
select tests.assert(not public.worker_photo_tile_set(pg_temp.at('old.jpg'), pg_temp.at('cut-abc123-old.jpg')),
                    'a photo changed meanwhile is left alone');
select tests.assert(not public.worker_photo_tile_set(pg_temp.at('f2.jpg'), pg_temp.at('cut-abc123-f2.jpg')),
                    'only the main photo has one');
select tests.assert(not public.worker_photo_tile_set('products/' || tests.id('p_live') || '/s/cloth.jpg',
                                                     'products/' || tests.id('p_live') || '/s/cut-abc123-cloth.jpg'), 'only food');
select tests.assert(pg_temp.shown() = pg_temp.at('f1.jpg'), 'without one a tile shows the photo');
select tests.assert(public.worker_photo_tile_set(pg_temp.at('f1.jpg'), pg_temp.at('cut-abc123-f1.jpg')), 'it is set');
select tests.assert(pg_temp.planned() is null, 'and leaves the plan');
select tests.assert(pg_temp.shown() = pg_temp.at('cut-abc123-f1.jpg'), 'every tile shows it');
select tests.assert((select array_agg(storage_path order by sort_order) from public.store_media where product_id = tests.id('food'))
                    = array[pg_temp.at('f1.jpg'), pg_temp.at('f2.jpg')], 'the product''s page keeps its photos');
select tests.assert(public.worker_photo_stems_in_use(array[pg_temp.at('cut-abc123-f1'), pg_temp.at('f1'), pg_temp.at('x')])
                    @> array[pg_temp.at('cut-abc123-f1'), pg_temp.at('f1')], 'the audit counts both as shown');
select tests.assert(public.worker_photo_tile_set(pg_temp.at('f1.jpg'), null), 'it is taken away');
select tests.assert(pg_temp.shown() = pg_temp.at('f1.jpg'), 'and the tile shows the photo again');
select tests.assert(public.worker_photo_tile_set(pg_temp.at('f1.jpg'), pg_temp.at('cut-abc124-f1.jpg')), 'set again');
reset role;
update public.product_media set storage_path = pg_temp.at('new.jpg') where storage_path = pg_temp.at('f1.jpg');
select tests.assert(pg_temp.shown() = pg_temp.at('new.jpg'), 'a changed photo loses its old tile picture');
rollback;
