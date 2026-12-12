-- D-221 (migration 20261212090000): a food listing goes live only when its page shows a weight. An estimate is not
-- shown (D-202), so a food draft whose only weight is an estimate stays a draft; the pack's words, the net quantity,
-- the name's own numbers or a weight someone read all let it go live. Clothing is unchanged.
begin;
select tests.setup();

insert into public.products (slug, name, product_type, region_id, category_id, price_cents, status)
values ('shown-a', 'Shown test chikki', 'food', tests.id('region'), tests.id('cat_food'), 300, 'draft'),
       ('shown-b', 'Shown test murukku', 'food', tests.id('region'), tests.id('cat_food'), 300, 'draft'),
       ('shown-c', 'Shown test sev 200 g', 'food', tests.id('region'), tests.id('cat_food'), 300, 'draft');
insert into public.product_variants (product_id, sku, label, options, qty_listed, weight_g, weight_source)
select id, slug, 'One size', '{}', 5, 100, 'estimated' from public.products where slug like 'shown-%';

select tests.assert(public._food_weight_shown((select id from public.products where slug = 'shown-a'), 'Shown test chikki') is null,
  'an estimate is a weight the page does not show');
select tests.assert_fails(
  format('update public.products set status = %L where slug = %L', 'live', 'shown-a'),
  'weight_missing', 'a food listing whose only weight is an estimate cannot go live');

update public.product_variants set net_qty = '100 g' where sku = 'shown-a';
update public.products set status = 'live', published_at = now() where slug = 'shown-a';
select tests.assert((select status = 'live' from public.products where slug = 'shown-a'),
  'its net quantity is shown, so it goes live');

update public.product_variants set weight_g = 120, weight_source = 'shop' where sku = 'shown-b';
update public.products set status = 'live', published_at = now() where slug = 'shown-b';
select tests.assert((select status = 'live' from public.products where slug = 'shown-b'),
  'a weight read from the shop is shown, so it goes live');

update public.products set status = 'live', published_at = now() where slug = 'shown-c';
select tests.assert((select status = 'live' from public.products where slug = 'shown-c'),
  'the name''s own weight is shown, so it goes live');

rollback;
