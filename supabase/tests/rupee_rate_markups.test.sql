-- D-220 (migration 20261210090000): a listing's markup prices it as the founder's sheet does, and the price rate moves
-- only when the day's rate reaches a new whole number, with the safety barrier.
begin;
select tests.setup();

-- The sheet's worked example: ₹899, 620 g, cost ₹2,238.89 = $24.34; at a 10% markup $26.77; by the divisor $48.67.
select tests.assert(public._auto_price_cents(89900, 620, 'home', 10) = 2677, 'D-220: the sheet''s example at 10% is $26.77');
select tests.assert(public._auto_price_cents(89900, 620, 'home') = 4867, 'without a markup the divisor prices it ($48.67)');
select tests.assert(public._auto_price_cents(89900, 620, 'home', 100) = public._auto_price_cents(89900, 620, 'home'),
  'a 100% markup is the home divisor''s own price');
select tests.assert(public._auto_price_cents(10000, 100, 'food') = 423, 'D-128''s food example is unchanged at ₹92');

-- a plain piece and a heavy one, priced by the rules
insert into public.categories (product_type, slug, name, sort_order) values ('home', 'test-decor', 'Test decor', 9);
insert into public.products (slug, name, product_type, region_id, category_id, price_cents, status,
                             shop_price_paise, price_auto)
select x.slug, x.name, 'home', tests.id('region'), c.id, 5000, 'live', x.shop, true
from public.categories c
cross join (values ('test-diya', 'Brass diya', 89900), ('test-cooker', 'Steel pressure cooker 3 L', 180000)) x(slug, name, shop)
where c.slug = 'test-decor';
insert into public.product_variants (product_id, sku, label, qty_listed, weight_g, shop_price_paise)
select p.id, upper(replace(p.slug, '-', '')), 'One size', 10, case p.slug when 'test-diya' then 620 else 3000 end,
       p.shop_price_paise
from public.products p where p.slug in ('test-diya', 'test-cooker');

create temp table price on commit drop as
select p.slug, p.price_cents as card, v.price_cents as option, v.heavy_cents as heavy
from public.products p join public.product_variants v on v.product_id = p.id where false;
create function pg_temp.prices() returns setof price language sql as $$
  select p.slug, p.price_cents, v.price_cents, v.heavy_cents
  from public.products p join public.product_variants v on v.product_id = p.id
  where p.slug in ('test-diya', 'test-cooker');
$$;

select tests.assert((select option = 4867 and card = 4867 from pg_temp.prices() where slug = 'test-diya'),
  'before a markup the diya is $48.67');

-- the script's call: service role only, then each listing re-priced at once
select tests.assert_fails($$select public.ops_set_markups('[]'::jsonb)$$, 'service_only',
  'ops_set_markups is the service role''s only');
set local role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
select tests.assert(public.ops_set_markups(jsonb_build_array(
    jsonb_build_object('id', (select id from public.products where slug = 'test-diya'), 'markup_pct', 10),
    jsonb_build_object('id', (select id from public.products where slug = 'test-cooker'), 'markup_pct', 150))) = 2,
  'the script sets two markups');
reset role;
select set_config('request.jwt.claims', '', true);

select tests.assert((select option = 2677 and card = 2677 from pg_temp.prices() where slug = 'test-diya'),
  'a markup re-prices the listing and its option as the sheet does');
select tests.assert(
  (select option = public._auto_price_cents(180000, 1500, 'home', 150)
          and heavy = public._auto_price_cents(180000, 3000, 'home', 150) - public._auto_price_cents(180000, 1500, 'home', 150)
     from pg_temp.prices() where slug = 'test-cooker'),
  'a heavy piece with a markup: half its weight in the price, the other half its Heavy-item shipping (D-155)');

-- the weekly check moves the shop price: the markup stays
update public.product_variants set shop_price_paise = 99900
 where product_id = (select id from public.products where slug = 'test-diya');
select tests.assert((select option = public._auto_price_cents(99900, 620, 'home', 10) from pg_temp.prices() where slug = 'test-diya'),
  'a new shop price keeps the markup');

-- the day's rate: the same whole number changes nothing
update public.pricing_settings set send_home_inr_per_usd = null, send_home_rate_at = null where id = 1;
set local role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
select public.set_send_home_rate(92.99);
reset role;
select tests.assert((select price_inr_per_usd = 92 and reprice_after is null from public.pricing_settings where id = 1),
  'D-220: ₹92.99 is still 92: nothing moves');

-- a new whole number moves the rate and starts the re-pricing
set local role service_role;
select public.set_send_home_rate(93.20);
reset role;
select set_config('request.jwt.claims', '', true);
select tests.assert((select price_inr_per_usd = 93 and reprice_after is not null and price_rate_at is not null
                       from public.pricing_settings where id = 1),
  'D-220: ₹93.20 moves the price rate to 93 and starts the re-pricing');
select tests.assert(exists (select 1 from cron.job where jobname = 'iwc-reprice'), 'the re-pricing job runs while it is needed');
select tests.assert((select option = round((99900 / 0.90 + 200 * 620) / 92 * 1.10)::integer from pg_temp.prices() where slug = 'test-diya'),
  'listings wait for their batch (still priced at ₹92)');

do $$ begin
  for i in 1 .. 1000 loop
    exit when public._reprice_step(500) = 0 and (select reprice_after is null from public.pricing_settings where id = 1);
  end loop;
end $$;
select tests.assert((select option = public._auto_price_cents(99900, 620, 'home', 10) and option < round((99900 / 0.90 + 200 * 620) / 92 * 1.10)::integer
                       from pg_temp.prices() where slug = 'test-diya'),
  'after the batches, a weaker rupee lowers the dollar price');
select tests.assert((select reprice_after is null from public.pricing_settings where id = 1)
                    and not exists (select 1 from cron.job where jobname = 'iwc-reprice'),
  'when every listing is done the job stops');

-- the barrier: more than 10% from the price rate is held for an admin
select tests.assert(public._price_rate_offer(104.5) = 'held', 'a whole rupee 11% away is held');
select tests.assert((select price_inr_per_usd = 93 and price_rate_held = 104 from public.pricing_settings where id = 1),
  'the held rate does not price anything');
select tests.assert_fails($$select public.admin_use_price_rate()$$, 'admin_only', 'only an admin can use a held rate');
select tests.act_as(tests.id('admin'));
set local role authenticated;
select public.admin_use_price_rate();
reset role;
select tests.assert((select price_inr_per_usd = 104 and price_rate_held is null and reprice_after is not null
                       from public.pricing_settings where id = 1),
  'Use it makes the held rate the price rate and re-prices');

rollback;
