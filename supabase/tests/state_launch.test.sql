-- D-240 (migrations 20261225090200, 20261225090300): the launch shows only once its words are approved; a sign-up is for a
-- closed state, once, removable, emailed once and only with a postal address; the runner's shelf row ships from its store.
begin;
select tests.setup();
update public.business_details set value = 'TO FILL', is_placeholder = true where key = 'postal_address';
insert into public.regions (slug, name) values ('sl-state', 'Launch State');
select tests.remember('st', (select id from public.regions where slug = 'sl-state'));

select tests.assert(public.store_launch() ->> 'launch' is null, 'nothing is shown by itself');
select tests.assert_fails($$update public.state_launch set shown = true, region_id = tests.id('st'), opens_at = now()$$, '23514', 'nor before its words are approved');
select tests.assert(not public.join_state_waitlist('sl-state', 'a@example.test', 'Tell me when it opens'), 'no sign-up for a state that is not closed');
update public.regions set closed_at = now() where id = tests.id('st');
update public.state_launch set region_id = tests.id('st'), opens_at = '2027-01-26 14:00+00', words_approved_at = now(), shown = true;
select tests.assert((public.store_launch() -> 'launch' ->> 'slug') = 'sl-state' and not (public.store_launch() -> 'launch' ->> 'open')::boolean, 'approved, it is announced');

select tests.assert(public.join_state_waitlist('sl-state', ' A@Example.test ', 'Tell me when it opens'), 'a sign-up');
select tests.assert(public.join_state_waitlist('sl-state', 'a@example.test', 'Tell me when it opens'), 'twice looks the same to whoever asks');
select tests.assert((select count(*) = 1 from public.state_waitlist where email = 'a@example.test'), 'and is one row');
select public.join_state_waitlist('sl-state', 'b@example.test', 'Tell me when it opens');
select tests.assert_fails($$select public.join_state_waitlist('sl-state', 'no-email', 'Tell me when it opens')$$, '23514', 'only an email');

set local role anon;
select tests.assert_fails($$select public.join_state_waitlist('sl-state', 'c@example.test', 'Tell me when it opens')$$, '42501', 'only the website''s own route signs up');
select tests.assert_fails('select count(*) from public.state_waitlist', '42501', 'nobody reads the list');
set local role authenticated;
select tests.act_as(tests.id('cust_a'));
select tests.assert((select count(*) from public.state_waitlist) = 0, 'a customer reads none of it');
select tests.assert_fails(format('select public.admin_email_state_open(%L)', tests.id('st')), 'admin_only', 'nor emails it');

select tests.act_as(tests.id('admin'));
select tests.assert_fails(format('select public.admin_email_state_open(%L)', tests.id('st')), 'state_not_open', 'no email before it is open');
select public.admin_open_state(tests.id('st'));
select tests.assert((public.store_launch() -> 'launch' ->> 'open')::boolean, 'open, the site says so');
select tests.assert_fails(format('select public.admin_email_state_open(%L)', tests.id('st')), 'postal_address_missing', 'no email without the address the law asks for');
reset role;
update public.business_details set value = 'PO Box 1, Edison, NJ', is_placeholder = false where key = 'postal_address';
set local role authenticated;
select tests.act_as(tests.id('admin'));
select tests.assert(public.admin_email_state_open(tests.id('st'), 1) = '{"queued": 1, "left": 1}'::jsonb, 'in batches');
select tests.assert((public.admin_email_state_open(tests.id('st')) ->> 'left')::integer = 0 and (public.admin_email_state_open(tests.id('st')) ->> 'queued')::integer = 0, 'each once');
reset role;
select tests.assert((select count(*) = 2 and bool_and(payload ->> 'state' = 'sl-state' and payload ? 'leave') from public.email_outbox where kind = 'state_open'), 'two emails wait, with their way out');
-- D-241: every past customer, once a state, never one who opted out
select public.leave_state_waitlist((select leave_token from public.state_waitlist where email = 'b@example.test'));
select tests.assert(exists (select 1 from public.email_optouts where email = 'b@example.test'), 'whoever leaves is remembered');
insert into public.email_optouts (email) values ('cust.b@example.test');
set local role authenticated;
select tests.act_as(tests.id('cust_a'));
select tests.assert_fails('select public.admin_past_customers()', 'admin_only', 'a customer counts nobody');
select tests.assert((select count(*) from public.email_optouts) = 0, 'nor reads who left');
select tests.act_as(tests.id('admin'));
select tests.assert(public.admin_past_customers() >= 1, 'the admin sees how many');
select public.admin_email_state_open(tests.id('st'), 500, true);
reset role;
select tests.assert((select count(*) = 1 and bool_and((payload ->> 'customer')::boolean) from public.email_outbox where kind = 'state_open' and recipient = 'cust.a@example.test'), 'a past customer gets it');
select tests.assert(not exists (select 1 from public.email_outbox where kind = 'state_open' and recipient = 'cust.b@example.test'), 'one who opted out does not');
select tests.assert((select count(*) = 1 from public.email_outbox where kind = 'state_open' and recipient = 'a@example.test'), 'nobody gets it twice');
set local role authenticated;
select tests.act_as(tests.id('admin'));
select tests.assert(public.admin_email_state_open(tests.id('st'), 500, true) = '{"left": 0, "queued": 0}'::jsonb, 'pressed again, nothing goes');
reset role;
update public.state_waitlist set emailed_at = now() - interval '61 days';
select public._tidy_waitlist();
select tests.assert((select count(*) = 0 from public.state_waitlist where source = 'asked'), 'two months after the email, who asked is deleted');

-- the runner's shelf
select tests.create_user('worker', 'worker@example.test');
update public.profiles set role = 'worker' where id = tests.id('worker');
insert into public.ship_places (slug, city, region_id, lat, lon) values ('sl-city', 'Shelftown', tests.id('st'), 23.03, 72.58);
create function pg_temp.row(p_key text) returns jsonb language sql as $$
  select jsonb_build_object('site', 'blinkit.com', 'page_url', 'https://blinkit.com/prn/x/prid/' || p_key, 'name', 'Shelf khakhra ' || p_key, 'slug', 'shelf-khakhra-' || p_key,
    'attributes', '{}'::jsonb, 'variants', jsonb_build_array(jsonb_build_object('item_key', p_key, 'item_url', 'https://blinkit.com/prn/x/prid/' || p_key,
      'label', '200 g', 'options', '{"pack": "200 g"}'::jsonb, 'price_paise', 9000, 'in_stock', true, 'weight_g', 200, 'weight_source', 'shop', 'net_qty', '200 g')))
$$;
set local role authenticated;
select tests.act_as(tests.id('admin'));
select tests.assert_fails('select public.worker_places()', 'worker_only', 'the runner''s doors are the runner''s');
select tests.act_as(tests.id('worker'));
select tests.assert(public.worker_places() @> '[{"slug": "sl-city", "state": "sl-state"}]'::jsonb, 'the runner reads the places');
select tests.assert((public.worker_shelf_add('sl-city', 'own', 'food', 'test-food', pg_temp.row('9001')) ->> 'created')::boolean, 'a piece of the state');
select tests.assert((public.worker_shelf_add('sl-city', 'state_page', 'food', 'test-food', pg_temp.row('9002')) ->> 'created')::boolean, 'an everyday piece');
select tests.assert((public.worker_shelf_add('sl-city', 'everywhere', 'food', 'test-food', pg_temp.row('9003')) ->> 'created')::boolean, 'one for the whole store');
select tests.assert(not (public.worker_shelf_add('sl-city', 'everywhere', 'food', 'test-food', pg_temp.row('9001')) ->> 'created')::boolean, 'never the same product twice');
select tests.assert_fails($$select public.worker_shelf_add('nowhere', 'own', 'food', 'test-food', '{}')$$, 'place_not_found', 'only for a place there is');
reset role;
select tests.assert((select count(*) = 3 and bool_and(p.status = 'draft' and sp.slug = 'sl-city') and count(p.region_id) = 1 and count(*) filter (where p.state_page_only) = 1
                       from public.products p join public.ship_places sp on sp.id = p.ships_from where p.slug like 'shelf-khakhra%'), 'drafts, from the store, only the state''s own says the state');
-- D-242: priced as finance's sheet does, at 20%: (90 / 0.90 + 200 g x 2) / 0.80 / the price rate
select tests.assert((select bool_and(p.price_cents = round((90 / 0.90 + 400) / 0.80 / (select price_inr_per_usd from public.pricing_settings where id = 1) * 100))
                       from public.products p where p.slug like 'shelf-khakhra%'), 'a new food from the store sells at 20%');
select tests.assert(not exists (select 1 from public.sourcing_targets where status in ('queued', 'searching') and name like 'Shelf sl-city%'), 'the runner''s searches never see the shelf''s target');
set local role authenticated;
select tests.act_as(tests.id('worker'));
select tests.assert(jsonb_array_length(public.worker_verify_plan('food', null, 100, true, 'sl-state')) = 3, 'a state''s verify reads its store''s pieces');
select tests.assert(jsonb_array_length(public.worker_verify_plan('food', null, 100, false, 'sl-state')) = 0, 'drafts only when asked');
reset role;
-- where each one shows (D-241)
insert into public.regions (slug, name) values ('sl-other', 'Other Launch State');
insert into public.products (slug, name, product_type, region_id, category_id, price_cents, status)
values ('sl-other-own', 'Shelf other own', 'food', (select id from public.regions where slug = 'sl-other'), tests.id('cat_food'), 300, 'draft');
insert into public.product_variants (product_id, sku, label, options, qty_listed, weight_g, weight_source, shop_price_paise, net_qty)
select id, slug, '200 g', '{}', 5, 200, 'shop', 9000, '200 g' from public.products where slug = 'sl-other-own';
update public.products set status = 'live', published_at = now() where slug like 'shelf-khakhra%' or slug = 'sl-other-own';
create function pg_temp.seen(p_region text) returns text language sql as $$
  select string_agg(right(p ->> 'name', 4), ',' order by p ->> 'name') from jsonb_array_elements(public.store_browse('food', p_region, 'test-food', 0, 100) -> 'products') p
   where p ->> 'name' like 'Shelf khakhra%'
$$;
select tests.assert(pg_temp.seen(null) = '9001,9003', 'See all has the state''s own and the one for the whole store');
select tests.assert(pg_temp.seen('sl-state') = '9001,9002,9003', 'the state''s page has all three');
select tests.assert(pg_temp.seen('sl-other') = '9003', 'another state''s page only the one for the whole store');
select tests.assert((public.store_region_head('sl-state') -> 'type_counts' ->> 'food')::integer = (public.store_region_head('sl-other') -> 'type_counts' ->> 'food')::integer + 1, 'the pages'' own counts agree (two of its own and one everyday, against one of its own)');
select tests.assert((select (r ->> 'count')::integer from jsonb_array_elements(public.store_browse('food', null, 'test-food') -> 'regions') r where r ->> 'slug' = 'sl-state')
  = (public.store_region_head('sl-state') -> 'type_counts' ->> 'food')::integer, 'the state filter''s number is what the state shows');
select tests.assert(public.store_product_page('india', (select slug from public.products where name = 'Shelf khakhra 9002')) is not null, 'its own page opens');
select tests.assert(not (public.store_product_page('india', (select slug from public.products where name = 'Shelf khakhra 9002')) -> 'product')::text ~ 'sl-state|state_page|ships_from', 'and says nothing of where it ships from');
select tests.assert(public.store_product_page('sl-other', 'sl-other-own')::text not like '%Shelf khakhra 9002%', 'nor is it offered beside another state''s piece');
rollback;
