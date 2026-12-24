-- D-233 (migration 20261223090000): one judge at every door. Publishing refuses, a later change holds, a repaired cause
-- puts back, an approval lasts until the facts change, and a pass that would empty the store stops itself.
begin;
select tests.setup();

create function pg_temp.add(p_slug text, p_name text, p_type public.product_type, p_g integer, p_paise integer, p_cents integer, p_label text default 'One size')
returns uuid language plpgsql as $$
declare v uuid;
begin
  insert into public.products (slug, name, product_type, region_id, category_id, price_cents, status, price_auto)
  values (p_slug, p_name, p_type, tests.id('region'), tests.id('cat_food'), p_cents, 'draft', false)
  returning id into v;
  insert into public.product_variants (product_id, sku, label, options, qty_listed, weight_g, weight_source, shop_price_paise, net_qty)
  values (v, p_slug, p_label, '{}', 5, p_g, 'shop', p_paise, case when p_type = 'food' then p_g || ' g' end);
  return v;
end $$;
create function pg_temp.up(p_slug text) returns text language plpgsql as $$
begin
  update public.products set status = 'live', published_at = now() where slug = p_slug;
  return 'live';
exception when check_violation then return sqlerrm;
end $$;
create function pg_temp.st(p_slug text) returns text language sql as $$
  select status || coalesce(':' || array_to_string(held_for, ','), '') from public.products where slug = p_slug;
$$;

-- 1. publishing
select pg_temp.add('q-ok', 'Gate test bhujia 200 g', 'food', 200, 9000, 500);
select tests.assert(pg_temp.up('q-ok') = 'live', 'a true listing goes live');
select pg_temp.add('q-protein', 'Gate test chips 5g Protein', 'food', 5, 3000, 42);
select tests.assert(pg_temp.up('q-protein') like 'quality_held:%nutrient claim%', 'a nutrient''s number is not the pack');
select pg_temp.add('q-words', 'Gate test mustard', 'food', 1, 20000, 300, '113 g');
select tests.assert(pg_temp.up('q-words') like '%another weight%', 'an option''s own words win over its weight');
select pg_temp.add('q-size', 'Gate test atta 500 g', 'food', 1000, 9000, 700, '1 kg');
select tests.assert(pg_temp.up('q-size') = 'live', 'a name written for another pack size is not an error');
select pg_temp.add('q-dear', 'Gate test ladoo', 'food', 500, 9000, 103187);
select tests.assert(pg_temp.up('q-dear') like '%more than the limit%', 'a thousand-dollar sweet waits for a person');
select pg_temp.add('q-meat', 'Gate test boneless chicken pickle', 'food', 200, 9000, 900);
select tests.assert(pg_temp.up('q-meat') like '%meat or poultry%', 'meat waits');
select pg_temp.add('q-masala', 'Gate test chicken masala', 'food', 100, 9000, 400);
select tests.assert(pg_temp.up('q-masala') = 'live', 'a masala for meat is not meat (D-201)');
select pg_temp.add('q-dog', 'Gate test dog chew sticks', 'food', 100, 9000, 400);
select tests.assert(pg_temp.up('q-dog') like '%not food%', 'a dog chew is not food');
select pg_temp.add('q-twin', 'Gate test bhujia 200 g', 'food', 200, 9000, 500);
select tests.assert(pg_temp.up('q-twin') like '%is the same%', 'the same listing twice is refused');
select pg_temp.add('q-shop', 'Gate test chana by Flipkart Grocery', 'food', 500, 9000, 600);
select tests.assert((select name = 'Gate test chana' from public.products where slug = 'q-shop') and pg_temp.up('q-shop') = 'live',
  'a shop''s name leaves the name as it is written');

-- 2. a change to a live listing
update public.product_variants set weight_g = 37500 where sku = 'q-ok';
select tests.assert(pg_temp.st('q-ok') = 'live', 'no middle price yet for its category: nothing to compare a weight with');
insert into public.quality_bands values (tests.id('cat_food'), 45000, 100);
update public.product_variants set weight_g = 37400 where sku = 'q-ok';
select tests.assert(pg_temp.st('q-ok') = 'paused:per_kilo', 'a weight written later is judged at once');
update public.product_variants set qty_listed = 6 where sku = 'q-ok';
select tests.assert(pg_temp.st('q-ok') = 'paused:per_kilo', 'stock moves change nothing');
update public.product_variants set weight_g = 200 where sku = 'q-ok';
select tests.assert(pg_temp.st('q-ok') = 'live', 'the cause gone, it is back by itself');
update public.products set description = 'Sold on Flipkart.' where slug = 'q-ok';
select tests.assert(pg_temp.st('q-ok') = 'paused:shop_name', 'a shop named in the words takes it off (D-003)');
update public.products set price_cents = 20000 where slug = 'q-masala';
update public.product_variants set price_cents = 20000 where sku = 'q-masala';
select tests.assert(pg_temp.st('q-masala') = 'paused:price', 'a price past the limit is judged');
update public.product_variants set weight_g = 5, weight_source = 'weighed' where sku = 'q-protein';
select tests.assert(pg_temp.up('q-protein') = 'live', 'a weight a person put on the scale is never doubted');

-- 3. a person decides
select tests.act_as(tests.id('customer'));
select tests.assert_fails('select public.admin_quality_held()', 'admin_only', 'customers cannot see what is held');
select tests.assert_fails(format('select public.admin_quality_approve(array[%L]::uuid[])', gen_random_uuid()), 'admin_only', 'nor approve it');
select tests.act_as(tests.id('admin'));
select tests.assert((public.admin_quality_held() ->> 'off_store')::integer = 2, 'the admin sees both held listings');
select tests.assert(jsonb_array_length(public.admin_quality_approve(array(select id from public.products where slug in ('q-ok', 'q-masala'))) -> 'live') = 1,
  'the dear one is approved; the shop''s name cannot be');
select tests.assert(pg_temp.st('q-masala') = 'live' and pg_temp.st('q-ok') = 'paused:shop_name', 'and they are where that puts them');
update public.product_variants set shop_price_paise = 9100 where sku = 'q-masala';
select tests.assert(pg_temp.st('q-masala') = 'live', 'an approval outlives a price moving');
update public.product_variants set weight_g = 90 where sku = 'q-masala';
select tests.assert(pg_temp.st('q-masala') = 'paused:price', 'but not a new weight');

-- 4. the pass
update public.quality_settings set max_hold_pct = 0 where id = 1;
do $$
begin
  for i in 1..60 loop
    perform pg_temp.add('q-many-' || i, 'Gate test sweet ' || i, 'food', 200, 9000, 500);
    perform pg_temp.up('q-many-' || i);
  end loop;
end $$;
update public.quality_settings set food_max_cents = 100, pass_after = '00000000-0000-0000-0000-000000000000' where id = 1;
do $$ begin while public._quality_step(5000) > 0 loop null; end loop; end $$;
select tests.assert((select count(*) = 60 from public.products where slug like 'q-many-%' and status = 'live'),
  'a rule gone wrong stops itself instead of emptying the store');
select tests.assert((select stopped_note is not null from public.quality_settings where id = 1)
  and exists (select 1 from public.admin_error_events where event = 'quality.pass_stopped'), 'and says so');
update public.quality_settings set food_max_cents = 450, max_hold_pct = 100, pass_after = '00000000-0000-0000-0000-000000000000' where id = 1;
do $$ begin while public._quality_step(20) > 0 loop null; end loop; end $$;
select tests.assert((select count(*) = 60 from public.products where slug like 'q-many-%' and status = 'paused' and held_for = '{price}'),
  'within the limit it holds them, batch after batch');
update public.quality_settings set food_max_cents = 15000, pass_after = '00000000-0000-0000-0000-000000000000' where id = 1;
do $$ begin while public._quality_step(20) > 0 loop null; end loop; end $$;
select tests.assert((select count(*) = 60 from public.products where slug like 'q-many-%' and status = 'live' and held_for is null and held_at is null)
  and (select stopped_at is null and pass_done_at is not null from public.quality_settings where id = 1), 'and brings them back when the rule is put right');

-- the website is told the addresses of the pages that changed, or to refresh everything
select tests.assert((select x -> 'pages' -> 0 ->> 'slug' = 'q-ok' and x -> 'pages' -> 0 ? 'region' and x -> 'recipes' = '[]'::jsonb
  from public._listings_moved(array(select id from public.products where slug = 'q-ok')) x), 'a page''s address goes with the news');
select tests.assert(public._listings_moved(array(select gen_random_uuid() from generate_series(1, 101))) = '{"all": true}'::jsonb,
  'more than 100: the store once');

-- 5. a person's own pause stays theirs
update public.products set status = 'paused' where slug = 'q-many-1';
update public.product_variants set weight_g = 210 where sku = 'q-many-1';
select tests.assert(pg_temp.st('q-many-1') = 'paused', 'a listing an admin paused is never put back by the gate');
-- D-236: once finance's list is on, only what it checked is on the store
update public.quality_settings set checked_only = true where id = 1;
select pg_temp.add('q-new', 'Gate test new namkeen 200 g', 'food', 200, 9000, 500);
select tests.assert(pg_temp.up('q-new') like 'quality_held:%finance has not checked it%', 'an unchecked listing is refused');
select tests.assert(pg_temp.st('q-new') like 'draft%', 'and stays a draft');
update public.products set held_for = array['not_checked'] where slug = 'q-new';
select tests.act_as(tests.id('admin'));
select tests.assert(jsonb_array_length(public.admin_quality_approve(array[(select id from public.products where slug = 'q-new')]) -> 'live') = 1,
  'an admin''s approval is the check');
select tests.assert((select status = 'live' and exists (select 1 from public.product_checks c where c.product_id = p.id) from public.products p where slug = 'q-new'), 'and it is live');
update public.products set name = 'Gate test new namkeen 200 g pack' where slug = 'q-new';
select tests.assert(pg_temp.st('q-new') = 'live', 'a new name does not ask finance again');
update public.product_checks set by_sheet = true;
update public.product_variants set price_cents = 27800 where sku = 'q-new';
select tests.assert(pg_temp.st('q-new') = 'live', 'a price finance has seen is not held for being high');
rollback;
