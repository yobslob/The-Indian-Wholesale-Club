-- D-240 (migration 20261225090100): closing a state puts away exactly its own pieces and recipes, opening it brings back
-- exactly those, nothing of a closed state reaches the store by any door, and the global feed never moves.
begin;
select tests.setup();
insert into public.products (slug, name, product_type, region_id, category_id, price_cents, status, published_at)
values ('sc-one', 'Closure test khakhra 200 g', 'food', tests.id('region'), tests.id('cat_food'), 500, 'draft', null),
       ('sc-twin', 'Closure test khakhra 200 g', 'food', tests.id('region'), tests.id('cat_food'), 500, 'draft', null),
       ('sc-draft', 'Closure test thepla 200 g', 'food', tests.id('region'), tests.id('cat_food'), 600, 'draft', null),
       ('sc-global', 'Closure test besan 500 g', 'food', null, tests.id('cat_food'), 400, 'draft', null),
       ('sc-away', 'Closure test gathiya 200 g', 'food', tests.id('region'), tests.id('cat_food'), 450, 'draft', null);
insert into public.product_variants (product_id, sku, label, options, qty_listed, weight_g, weight_source, shop_price_paise, net_qty)
select id, slug, '200 g', '{}', 5, 200, 'shop', 9000, '200 g' from public.products where slug like 'sc-%';
update public.products set status = 'live', published_at = '2026-11-01' where slug in ('sc-one', 'sc-global');
-- its twin was already selling when the gate came (D-233 leaves such pairs): on sale without passing it
alter table public.products disable trigger products_weight_before_live;
update public.products set status = 'live', published_at = '2026-11-02' where slug = 'sc-twin';
alter table public.products enable trigger products_weight_before_live;
update public.products set status = 'archived' where slug = 'sc-away';   -- put away by hand: not the closing's to bring back

insert into public.recipes (slug, name, region_id, kind, content_status, home_rank) values ('sc-dish', 'Closure dish', tests.id('region'), 'snacks', 'approved', null),
  ('sc-new-dish', 'Closure new dish', tests.id('region'), 'snacks', 'approved', null), ('sc-world', 'Global dish', null, 'snacks', 'approved', null);
insert into public.recipe_ingredients (recipe_id, label, amount, source, variant_id, match_words, sort)
select r.id, 'Khakhra', '1', 'iwc', (select v.id from public.product_variants v where v.sku = case r.slug when 'sc-world' then 'sc-global' else 'sc-one' end), 'closure khakhra', 1
  from public.recipes r where r.slug like 'sc-%';
update public.recipes set status = 'live' where slug in ('sc-dish', 'sc-world');
update public.recipes set home_rank = 991 where slug = 'sc-dish';

update public.product_variants set weight_g = 300, weight_source = 'shop' where product_id = (select id from public.products where slug = 'test-live');

create function pg_temp.st(p_slug text) returns text language sql as $$ select status::text from public.products where slug = p_slug $$;
create function pg_temp.close_all() returns integer language plpgsql as $$
declare n integer := 0; r jsonb;
begin
  loop r := public.admin_close_state(tests.id('region'), 1); n := n + 1; exit when (r ->> 'left')::integer = 0 or n > 50; end loop;
  return n;
end $$;
create function pg_temp.open_all() returns jsonb language plpgsql as $$
declare n integer := 0; r jsonb; v_run timestamptz; v_kept integer := 0;
begin
  loop r := public.admin_open_state(tests.id('region'), v_run, 1); v_run := (r ->> 'run')::timestamptz; v_kept := v_kept + (r ->> 'kept_back')::integer;
       n := n + 1; exit when (r ->> 'left')::integer = 0 or n > 50; end loop;
  return jsonb_build_object('calls', n, 'kept', v_kept);
end $$;

-- the migration alone closes nothing: a state that is not live sells as before
select tests.assert((select not is_live and closed_at is null from public.regions where id = tests.id('region')), 'not live is not closed');
select tests.assert(pg_temp.st('sc-one') = 'live' and public.store_product_page('test-region', 'sc-one') is not null, 'and its pieces sell');
select tests.assert(public.store_waiting_piece('test-region', 'sc-one') is null, 'a piece on sale is not a waiting one');

-- only an admin
set local role authenticated;
select tests.act_as(tests.id('cust_a'));
select tests.assert_fails(format('select public.admin_close_state(%L)', tests.id('region')), 'admin_only', 'a customer closes nothing');
select tests.assert_fails(format('select public.admin_open_state(%L)', tests.id('region')), 'admin_only', 'nor opens');
select tests.assert_fails('select public.admin_states()', 'admin_only', 'nor reads the numbers');
select tests.assert((select count(*) from public.state_closures) = 0, 'a customer sees no closure');

select tests.act_as(tests.id('admin'));
select tests.assert(pg_temp.close_all() >= 3, 'closing runs in batches');
select tests.assert(pg_temp.st('sc-one') = 'archived' and pg_temp.st('sc-twin') = 'archived' and pg_temp.st('test-live') = 'archived', 'its pieces are put away');
select tests.assert(pg_temp.st('sc-global') = 'live' and (select status = 'live' from public.recipes where slug = 'sc-world'), 'the global feed never moves');
select tests.assert((select status = 'archived' from public.recipes where slug = 'sc-dish'), 'its recipe too');
select tests.assert(not exists (select 1 from public.state_closures c join public.products p on p.id = c.product_id where p.slug in ('sc-away', 'sc-draft')),
  'what was put away by hand, and a draft, are not recorded');

-- the store: sold out, not gone; checkout refuses it; no other door
reset role;
select tests.assert(public.store_product_page('test-region', 'sc-one') is null, 'no product page to buy from');
select tests.assert(public.store_waiting_piece('test-region', 'sc-one') -> 'state' ->> 'slug' = 'test-region', 'its address says which state it waits for');
select tests.assert(not exists (select 1 from tests.json_keys(public.store_waiting_piece('test-region', 'sc-one')) k where k = any (tests.forbidden_keys())), 'with nothing it should not say');
select tests.assert(public.store_waiting_piece('test-region', 'sc-away') is null and public.store_waiting_piece('test-region', 'sc-draft') is null, 'others stay a 404');
select tests.assert((select not (public.checkout_context(array[v.id]) -> 'stock' -> 0 ->> 'on_sale')::boolean from public.product_variants v where v.sku = 'sc-one'), 'checkout refuses it');
select tests.assert(public.store_launch() -> 'closed' ? 'test-region' and public.store_launch() ->> 'launch' is null, 'the pages know it is closed; no campaign is shown');

-- publishing while closed: judged, then kept for the opening
update public.products set status = 'live', published_at = now() where slug = 'sc-draft';
select tests.assert(pg_temp.st('sc-draft') = 'archived' and (select not was_on_sale from public.state_closures c join public.products p on p.id = c.product_id where p.slug = 'sc-draft'), 'a new piece waits');
select tests.assert(public.store_waiting_piece('test-region', 'sc-draft') is null, 'and has no page yet: nobody has its address');
insert into public.products (slug, name, product_type, region_id, category_id, price_cents, status, wears, attributes)
values ('sc-straight', 'Closure straight live', 'clothing', tests.id('region'), tests.id('cat_clothing'), 5000, 'live', 'women', '{"fibre_content": "100% cotton", "care": "Hand wash"}');
select tests.assert(pg_temp.st('sc-straight') = 'archived', 'nor does one written straight as live');
update public.recipes set status = 'live' where slug = 'sc-new-dish';
select tests.assert((select status = 'archived' from public.recipes where slug = 'sc-new-dish'), 'a recipe is made ready with pieces that wait beside it');

-- moved between a closed state and the global feed
update public.products set region_id = null where slug = 'sc-straight';
select tests.assert(pg_temp.st('sc-straight') = 'live' and not exists (select 1 from public.state_closures c join public.products p on p.id = c.product_id where p.slug = 'sc-straight'), 'out of the state, it sells');
update public.products set region_id = tests.id('region') where slug = 'sc-straight';
select tests.assert(pg_temp.st('sc-straight') = 'archived', 'and back in, it waits');
update public.products set status = 'draft' where slug = 'sc-straight';
select tests.assert(not exists (select 1 from public.state_closures c join public.products p on p.id = c.product_id where p.slug = 'sc-straight'), 'taken out by hand, the opening leaves it');

-- a piece that went wrong meanwhile does not come back, and does not stop the rest
update public.products set price_cents = 103187 where slug = 'sc-draft';

set local role authenticated;
select tests.act_as(tests.id('admin'));
select tests.assert((pg_temp.open_all() ->> 'kept')::integer = 1, 'opening leaves out only the piece the gate refuses');
select tests.assert((select is_live and closed_at is null from public.regions where id = tests.id('region')), 'the state is open');
select tests.assert(pg_temp.st('sc-one') = 'live' and pg_temp.st('sc-twin') = 'live' and pg_temp.st('test-live') = 'live', 'what sold sells again, twins too');
select tests.assert((select published_at = '2026-11-01' from public.products where slug = 'sc-one'), 'as old as it was');
select tests.assert(pg_temp.st('sc-away') = 'archived' and pg_temp.st('sc-draft') = 'archived', 'what was put away by hand stays, and the refused one');
select tests.assert(public.admin_kept_back(tests.id('region')) -> 0 ->> 'why' like 'quality_held%', 'the admin reads why');
select tests.assert((select status = 'live' and home_rank = 991 from public.recipes where slug = 'sc-dish'), 'the recipe is back in its place on Home');
select tests.assert((select status = 'live' from public.recipes where slug = 'sc-new-dish'), 'and the new one is on');
select tests.assert((select count(*) from public.state_closures where region_id = tests.id('region')) = 1, 'only the refused piece still waits');
reset role;
savepoint moved;
update public.products set region_id = null where slug = 'sc-draft';
select tests.assert(pg_temp.st('sc-draft') = 'archived', 'a refused piece does not slip past the gate by leaving its state');
rollback to moved;
update public.products set price_cents = 600 where slug = 'sc-draft';
update public.products set status = 'live' where slug = 'sc-draft';
select tests.assert(pg_temp.st('sc-draft') = 'live' and not exists (select 1 from public.state_closures where region_id = tests.id('region')), 'repaired, it goes on and nothing waits');
rollback;
