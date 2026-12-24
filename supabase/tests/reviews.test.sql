-- Star ratings (D-239, migration 20261224090400): only for a piece that was received, once, with an account or without; no
-- words anywhere; what the store shows. Customer A's order is delivered; customer B's is not.
begin;
select tests.setup();
update public.orders set status = 'delivered' where id = tests.id('order_a');
select tests.remember('piece_a', (select id from public.order_items where order_id = tests.id('order_a') and product_id = tests.id('p_live') limit 1));
select tests.remember('piece_b', (select id from public.order_items where order_id = tests.id('order_b') and product_id = tests.id('p_live') limit 1));

-- nobody writes to the table themselves
set local role authenticated;
select tests.act_as(tests.id('cust_a'));
select tests.assert_fails(
  format('insert into public.reviews (product_id, user_id, rating, body, display_name) values (%L, %L, 5, %L, %L)',
         tests.id('p_live'), tests.id('cust_a'), 'Words', 'Anu'), '42501', 'a customer cannot write a review');
select tests.assert_fails(format('select public.rate_piece(%L, %L, 5)', tests.id('order_a'), tests.id('piece_a')), '42501',
  'nor rate past the website''s server');
reset role;
select tests.assert_fails(
  format('insert into public.reviews (product_id, user_id, rating) values (%L, %L, 5)', tests.id('p_live'), tests.id('cust_a')),
  'not_received', 'no stars without a delivered piece, whoever asks');

select set_config('request.jwt.claims', '{"role": "service_role"}', true);
select tests.assert(public._order_actions(tests.id('order_b')) -> 'ratings' = '[]'::jsonb, 'an order on its way asks for nothing');
select tests.assert_fails(format('select public.rate_piece(%L, %L, 5)', tests.id('order_b'), tests.id('piece_b')), 'not_received',
  'and takes no stars');
select tests.assert_fails(format('select public.rate_piece(%L, %L, 5)', tests.id('order_a'), tests.id('piece_b')), 'not_received',
  'nor another order''s piece');
select tests.assert_fails(format('select public.rate_piece(%L, %L, 6)', tests.id('order_a'), tests.id('piece_a')), 'stars_invalid', 'one to five');
select tests.assert(exists (select 1 from jsonb_array_elements(public._order_actions(tests.id('order_a')) -> 'ratings') x
                             where x ->> 'item_id' = tests.id('piece_a')::text and x ->> 'stars' is null), 'a delivered piece is asked about');
select tests.assert(public.rate_piece(tests.id('order_a'), tests.id('piece_a'), 4) ->> 'slug' = 'test-live', 'the stars go in, and name the page');
select tests.assert((select status = 'approved' and is_verified_buyer and rating = 4 and body = '' and display_name = ''
                       from public.reviews where order_item_id = tests.id('piece_a')), 'at once, with no words and no name');
select tests.assert_fails(format('select public.rate_piece(%L, %L, 1)', tests.id('order_a'), tests.id('piece_a')), 'already_rated', 'once');
select tests.assert(exists (select 1 from jsonb_array_elements(public._order_actions(tests.id('order_a')) -> 'ratings') x
                             where (x ->> 'stars')::int = 4), 'the order shows the stars given');

-- a guest with the same email who buys it again is not asked twice; another guest is asked
update public.orders set status = 'delivered', user_id = null, email = (select email from public.orders where id = tests.id('order_a'))
 where id = tests.id('order_b');
select tests.assert_fails(format('select public.rate_piece(%L, %L, 1)', tests.id('order_b'), tests.id('piece_b')), 'already_rated',
  'the same customer, by email: once a piece');
update public.orders set email = 'someone.else@example.test' where id = tests.id('order_b');
select public.rate_piece(tests.id('order_b'), tests.id('piece_b'), 1);
select tests.assert((select user_id is null and is_verified_buyer from public.reviews where order_item_id = tests.id('piece_b')),
  'a guest rates what they received');
select set_config('request.jwt.claims', '', true);

-- one written before D-239 by someone who never received it counts for nothing
alter table public.reviews disable trigger reviews_before_insert;
insert into public.reviews (product_id, user_id, rating, body, display_name, status, is_verified_buyer)
values (tests.id('p_live'), tests.id('cust_b'), 5, 'Never had it', 'Ben', 'approved', false);
alter table public.reviews enable trigger reviews_before_insert;

set local role anon;
select tests.assert(
  (select (d ->> 'count')::int = 2 and (d ->> 'average')::numeric = 2.5 and (d -> 'histogram' ->> '4')::int = 1
          and (d -> 'histogram' ->> '1')::int = 1 and d -> 'items' = '[]'::jsonb
   from (select public.store_product_page('test-region', 'test-live') -> 'reviews' as d) x),
  'the store shows every star of the customers who received it, low ones too, and no words');
select tests.assert(
  not exists (select 1 from tests.json_keys(public.store_product_page('test-region', 'test-live')) k
              where k = any (tests.forbidden_keys())),
  'INV-1: no user id or other admin-only key');
select tests.assert_fails('select * from public.reviews', '42501', 'anon cannot read the table');
reset role;
update public.products set status = 'paused' where id = tests.id('p_live');
set local role anon;
select tests.assert((select count(*) from public.store_reviews) = 0, 'a hidden product shows no stars');
reset role;
rollback;
