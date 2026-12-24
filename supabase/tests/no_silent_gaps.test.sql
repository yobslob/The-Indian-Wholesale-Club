-- D-233 (migration 20261223090100): an empty setting is said to an admin; the store reads only the details customers are
-- told; sold-out pieces come last.
begin;
select tests.setup();

select tests.assert((select discount_type::text = 'percentage' and discount_value = 10 and max_discount_cents = 900
                       from public.promo_codes where code = 'WELCOME10'),
  'WELCOME10 is what the site says: 10% off, up to $9 (packages/shared/src/domain/first-order.ts)');

select tests.assert((select array_agg(k) from jsonb_object_keys(store_policy() -> 'business') k) = array['support_email'],
  'customers are told the support email, and nothing else about who runs it (D-234)');
update public.business_details set value = 'A private return address', is_placeholder = false where key = 'us_return_address';
update public.business_details set value = 'A private importer', is_placeholder = false where key = 'importer_name';
update public.business_details set value = 'Our story.' where key = 'about_text';
select tests.assert(store_policy() -> 'business' ->> 'about_text' = 'Our story.' and store_policy()::text not like '%private%',
  'the store reads the customers'' own details and no other (non-negotiable 1)');

select tests.act_as(tests.id('admin'));
select tests.assert(public.admin_attention() ->> 'launch_gaps' like '%overseas handling fee%', 'Today names what is still empty');
update public.pricing_settings set replace_fee_cents = 1900, delivery_days_min = null where id = 1;
select tests.assert(public.admin_attention() ->> 'launch_gaps' like '%delivery days are empty%'
  and public.admin_attention() ->> 'launch_gaps' not like '%handling fee%', 'and only that');
update public.quality_settings set created_at = now() - interval '4 days', pass_done_at = null where id = 1;
select tests.assert(public.admin_attention() ->> 'quality_stopped' like '%three days%', 'and a nightly check that never ran');

-- sold out last, whatever the sort
insert into public.products (slug, name, product_type, region_id, category_id, price_cents, status, published_at)
values ('last-a', 'Last test sold out', 'food', tests.id('region'), tests.id('cat_food'), 100, 'draft', now()),
       ('last-b', 'Last test in stock', 'food', tests.id('region'), tests.id('cat_food'), 900, 'draft', now() - interval '9 days');
insert into public.product_variants (product_id, sku, label, options, qty_listed, weight_g, weight_source, net_qty)
select id, slug, 'One size', '{}', case slug when 'last-a' then 0 else 5 end, 100, 'shop', '100 g' from public.products where slug like 'last-%';
update public.products set status = 'live' where slug like 'last-%';
select public._refresh_places();
select tests.assert(
  (select array_agg(x ->> 'slug') filter (where x ->> 'slug' like 'last-%')
     from jsonb_array_elements(store_browse('food', p_limit => 500, p_sort => s) -> 'products') x) = array['last-b', 'last-a'],
  'sold out comes after in stock, sorted by ' || s)
from unnest(array['new', 'price-asc', 'popular']) s;
rollback;
