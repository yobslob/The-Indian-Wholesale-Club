-- D-238 (migration 20261224090300): a listing's margin prices it as finance's food sheet does, at home and abroad.
begin;
select tests.setup();
-- ₹248 · 1 kg: cost ₹2,275.56. At 20% (the food divisor) $30.92, as the sheet has it; at 25% $32.98; at 30% $35.33.
select tests.assert(public._auto_price_cents(24800, 1000, 'food') = 3092, 'no margin: the divisor''s price');
select tests.assert(public._auto_price_cents(24800, 1000, 'food', null, 20) = 3092, '20% is the divisor''s own price');
select tests.assert(public._auto_price_cents(24800, 1000, 'food', null, 25) = 3298, '25%');
select tests.assert(public._auto_price_cents(24800, 1000, 'food', null, 30) = 3533, '30%');
select tests.assert(public._auto_price_cents(24800, 1000, 'food', 10, 30) = public._auto_price_cents(24800, 1000, 'food', 10), 'a markup wins');
select tests.assert(public._auto_price_cents(null, 1000, 'food', null, 30) is null, 'no shop price, no price');

insert into public.products (slug, name, product_type, region_id, category_id, price_cents, status, shop_price_paise, price_auto)
values ('m-atta', 'Margin test atta', 'food', tests.id('region'), tests.id('cat_food'), 100, 'draft', 24800, true);
insert into public.product_variants (product_id, sku, label, qty_listed, weight_g, weight_source, net_qty, shop_price_paise)
select id, 'm-' || g, g || ' g', 5, g, 'shop', g || ' g', paise from public.products, (values (1000, 24800), (500, 13000)) v(g, paise) where slug = 'm-atta';
set local role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
select tests.assert(public.ops_set_markups(jsonb_build_array(jsonb_build_object('id', (select id from public.products where slug = 'm-atta'), 'price_margin_pct', 25))) = 1, 'the script sets a margin');
select tests.assert(public.ops_set_markups(jsonb_build_array(jsonb_build_object('id', (select id from public.products where slug = 'm-atta'), 'price_margin_pct', 25))) = 0, 'and nothing the second time');
reset role;
select set_config('request.jwt.claims', '', true);
select tests.assert((select array_agg(price_cents order by weight_g desc) = array[3298, public._auto_price_cents(13000, 500, 'food', null, 25)] from public.product_variants where sku like 'm-%'),
  'every option is priced at it at once');
select tests.assert((select price_cents = public._auto_price_cents(13000, 500, 'food', null, 25) and markup_pct is null from public.products where slug = 'm-atta'),
  'the card shows the lowest');
select tests.assert((select public._country_price_cents(v.id, c.iso2) = v.price_cents + round(1000 * (c.inr_per_kg - 2000) / (10.0 * public._price_rate() * 0.75))::integer
                       from public.product_variants v, (select iso2, inr_per_kg from public.ship_countries where inr_per_kg <> 2000 order by iso2 limit 1) c where v.sku = 'm-1000'),
  'abroad the freight''s difference takes the same margin');
update public.product_variants set shop_price_paise = 30000 where sku = 'm-1000';
select tests.assert((select price_cents = public._auto_price_cents(30000, 1000, 'food', null, 25) from public.product_variants where sku = 'm-1000'),
  'a new shop price keeps the margin');
rollback;
