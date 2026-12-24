-- D-240 (migration 20261225090000): an order leaves from the hub as before; a state store's pieces become a shipment of
-- their own, its desk sees only those (no price, no email), and nothing says so to the customer.
begin;
select tests.setup();
insert into public.regions (slug, name) values ('sp-state', 'Store State');
insert into public.ship_places (slug, city, region_id, is_ready) select 'sp-city', 'Storetown', id, true from public.regions where slug = 'sp-state';
select tests.remember('place', (select id from public.ship_places where slug = 'sp-city'));
insert into public.regions (slug, name) values ('sp-other', 'Other State');
insert into public.ship_places (slug, city, region_id) select 'sp-far', 'Fartown', id from public.regions where slug = 'sp-other';
select tests.create_user('packer', 'packer@example.test');
select tests.create_user('unconfirmed', 'later@example.test');
select tests.create_user('far', 'far@example.test');
update auth.users set email_confirmed_at = now() where id in (tests.id('packer'), tests.id('far'));
insert into public.place_staff (email, place_id) values ('packer@example.test', tests.id('place')), ('later@example.test', tests.id('place'));
insert into public.place_staff (email, place_id) select 'far@example.test', id from public.ship_places where slug = 'sp-far';

update public.pricing_settings set food_delivery_days_min = 7, food_delivery_days_max = 12 where id = 1;
insert into public.products (slug, name, product_type, region_id, category_id, price_cents, status, ships_from, source_url, source_site)
values ('sp-hub', 'Place test besan', 'food', null, tests.id('cat_food'), 400, 'draft', null, null, null),
       ('sp-store', 'Place test khakhra', 'food', (select id from public.regions where slug = 'sp-state'), tests.id('cat_food'), 600, 'draft', tests.id('place'), 'https://blinkit.com/prn/x/prid/1', 'blinkit.com');
insert into public.product_variants (product_id, sku, label, options, qty_listed, weight_g, weight_source, shop_price_paise, net_qty)
select id, slug, case slug when 'sp-hub' then '300 g' else '100 g' end, '{}', 5, case slug when 'sp-hub' then 300 else 100 end, 'shop', 9000,
       case slug when 'sp-hub' then '300 g' else '100 g' end from public.products where slug like 'sp-%';
update public.products set status = 'live', published_at = now() where slug like 'sp-%';

create function pg_temp.buy(p_skus text[], p_pi text, p_ship integer) returns uuid language plpgsql as $$
declare v_items jsonb; v_sum integer; v_id uuid;
begin
  select jsonb_agg(jsonb_build_object('variant_id', v.id, 'quantity', 1, 'unit_price_cents', coalesce(v.price_cents, p.price_cents))),
         sum(coalesce(v.price_cents, p.price_cents)) into v_items, v_sum
    from public.product_variants v join public.products p on p.id = v.product_id where v.sku = any (p_skus);
  select o.order_id into v_id from public.create_order(jsonb_build_object(
    'email', 'buyer@example.test', 'items', v_items, 'subtotal_cents', v_sum, 'shipping_cents', p_ship, 'total_cents', v_sum + p_ship,
    'payment_intent_id', p_pi,
    'shipping_address', jsonb_build_object('name', 'A Buyer', 'line1', '1 Main St', 'city', 'Edison', 'state', 'NJ', 'postal_code', '08817', 'country', 'US'))) o;
  return v_id;
end $$;

-- everything from the hub: one shipment, no place, on the hub's list, as before
select tests.remember('o1', pg_temp.buy(array['sp-hub'], 'pi_sp_1', 1000));
select tests.assert((select count(*) = 1 and bool_and(ships_from is null and shipping_cents = 1000) from public.order_shipments where order_id = tests.id('o1')), 'a hub order is as it was');

-- food from the hub and food from the store: two shipments, same days, one Shipping split by weight
select tests.remember('o2', pg_temp.buy(array['sp-hub', 'sp-store'], 'pi_sp_2', 1001));
select tests.assert((select count(*) = 2 and sum(shipping_cents) = 1001 and count(distinct (kind, est_delivery_from, est_delivery_to)) = 1
                       and count(ships_from) = 1 from public.order_shipments where order_id = tests.id('o2')), 'two places, two shipments, the same promise and total');
select tests.assert((select shipping_cents = 250 and seq = 2 from public.order_shipments where order_id = tests.id('o2') and ships_from is not null), 'a quarter of the weight, a quarter of Shipping');
select tests.assert((select shipping_cents = 751 from public.order_shipments where order_id = tests.id('o2') and ships_from is null), 'the hub keeps the rest, to the cent');
-- clothing and food from the hub, food from the store: three
select tests.remember('o3', pg_temp.buy(array['TEST-LIVE-S', 'sp-hub', 'sp-store'], 'pi_sp_3', 0))
  where exists (select 1 from public.product_variants where sku = 'TEST-LIVE-S');
-- only the store's: one shipment, the store's
select tests.remember('o4', pg_temp.buy(array['sp-store'], 'pi_sp_4', 500));
select tests.assert((select count(*) = 1 and bool_and(ships_from = tests.id('place') and shipping_cents = 500) from public.order_shipments where order_id = tests.id('o4')), 'only the store: one shipment');
select tests.assert(not (public._order_shipments_json(tests.id('o2'))::text ~* 'storetown|sp-city|ships_from|place'), 'a customer''s order names no place');

set local role authenticated;
select tests.act_as(tests.id('admin'));
select tests.assert((select count(*) from public.admin_to_order() t where t.order_id = tests.id('o2')) = 1
  and not exists (select 1 from public.admin_to_order() t where t.order_id = tests.id('o4')), 'the hub is not asked to buy the store''s pieces');
select tests.assert(jsonb_array_length(public.admin_place_pieces()) >= 2, 'the admin sees them apart');
select tests.assert_fails('select public.desk_orders()', 'desk_only', 'an admin is not a store');

-- who may open the desk
select tests.act_as(tests.id('cust_a'));
select tests.assert_fails('select public.desk_orders()', 'desk_only', 'a customer sees no desk');
select tests.assert(public.desk_place() is null, 'nor a hint of one');
select tests.assert_fails('select public.admin_place_pieces()', 'admin_only', 'nor the admin''s list');
select tests.assert((select count(*) from public.ship_places) = 0 and (select count(*) from public.place_staff) = 0, 'nor the places');
select tests.act_as(tests.id('unconfirmed'));
select tests.assert_fails('select public.desk_orders()', 'desk_only', 'an email that was never confirmed opens nothing');

select tests.act_as(tests.id('packer'));
select tests.assert(jsonb_array_length(public.desk_orders()) = (select 2 + (case when tests.id('o3') is null then 0 else 1 end)), 'the store sees its own shipments');
select tests.assert(not exists (select 1 from tests.json_keys(public.desk_orders()) k where k ~ '(cents|paise|price|paid|email|margin)'), 'and never a price or an email');
select tests.assert(public.desk_orders()::text not like '%Place test besan%', 'nor the hub''s pieces of the same order');
select tests.remember('sh', (select (x ->> 'shipment_id')::uuid from jsonb_array_elements(public.desk_orders()) x
  where x ->> 'order_number' = (public.desk_orders() -> 0 ->> 'order_number') limit 1));
select tests.remember('pk', (select (x -> 'pieces' -> 0 ->> 'pickup_id')::uuid from jsonb_array_elements(public.desk_orders()) x where (x ->> 'shipment_id')::uuid = tests.id('sh')));
select tests.assert_fails(format('select public.desk_ship(%L, ''SG123456'')', tests.id('sh')), 'pieces_not_picked', 'nothing ships before it is packed');
select tests.assert_fails(format('select public.desk_step(%L, ''packed'')', tests.id('pk')), 'not_bought', 'nor is packed before it is bought');
select public.desk_step(tests.id('pk'), 'missing', 'None today');
select public.desk_step(tests.id('pk'), 'bought');
select public.desk_step(tests.id('pk'), 'packed');

select tests.act_as(tests.id('far'));
select tests.assert(jsonb_array_length(public.desk_orders()) = 0, 'another store sees none of it');
select tests.assert_fails(format('select public.desk_ship(%L, ''SG123456'')', tests.id('sh')), 'shipment_not_open', 'nor ships it');

select tests.act_as(tests.id('packer'));
select tests.assert_fails(format('select public.ship_shipment(%L, ''ShipGlobal'', ''SG123456'')', tests.id('sh')), 'admin_only', 'the admin''s own door stays shut');
select public.desk_ship(tests.id('sh'), 'SG123456');
reset role;
select tests.assert((select status = 'shipped' and carrier = 'ShipGlobal' and tracking_number = 'SG123456' from public.order_shipments where id = tests.id('sh')), 'shipped with its number');
select tests.assert(exists (select 1 from public.email_outbox where kind = 'order_update' and payload ->> 'kind' = 'shipped' and recipient = 'buyer@example.test'), 'the customer gets the usual email');
select tests.act_as(tests.id('packer'));
set local role authenticated;
select tests.assert((select x ->> 'address' is null from jsonb_array_elements(public.desk_orders()) x where (x ->> 'shipment_id')::uuid = tests.id('sh')), 'and the address leaves the desk with the parcel');
reset role;

-- a closed state holds back everything its store ships, also a piece without a state
insert into public.products (slug, name, product_type, region_id, category_id, price_cents, status, ships_from)
values ('sp-everyday', 'Place test poha', 'food', null, tests.id('cat_food'), 300, 'draft', tests.id('place'));
insert into public.product_variants (product_id, sku, label, options, qty_listed, weight_g, weight_source, shop_price_paise, net_qty)
select id, slug, '100 g', '{}', 5, 100, 'shop', 9000, '100 g' from public.products where slug = 'sp-everyday';
update public.regions set closed_at = now(), is_live = false where slug = 'sp-state';
update public.products set status = 'live', published_at = now() where slug = 'sp-everyday';
select tests.assert((select status = 'archived' from public.products where slug = 'sp-everyday'), 'it waits for the store''s state');
select tests.act_as(tests.id('admin'));
select public.admin_open_state((select id from public.regions where slug = 'sp-state'));
select tests.assert((select status = 'live' and region_id is null from public.products where slug = 'sp-everyday'), 'and opens with it, still claiming no state');
rollback;
