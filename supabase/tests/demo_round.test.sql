-- The demo round (migration 29, D-078): photo credits.
begin;
select tests.setup();

-- Photo credits reach the product page.
insert into public.product_media (product_id, storage_path, alt_text, sort_order, is_primary, credit)
values (tests.id('p_live'), 'products/x/1-demo.jpg', 'Test (demo photo)', 0, true, '"Saree" by A. Person is licensed under CC BY 2.0.');
set local role anon;
select tests.assert((select credit like '%CC BY 2.0%' from public.store_media where product_id = tests.id('p_live')),
  'a photo''s credit is in store_media');
reset role;
rollback;
