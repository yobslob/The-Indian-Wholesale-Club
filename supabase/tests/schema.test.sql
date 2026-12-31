-- INV-9 + structural guarantees that the other invariants rely on.
begin;

select tests.assert(
  not exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and (column_name like '%\_cents' or column_name like '%\_paise')
      and data_type not in ('integer', 'bigint')),
  'INV-9: every *_cents / *_paise column is an integer');

select tests.assert(
  (select count(*) from information_schema.columns c
   join information_schema.tables t on t.table_schema = c.table_schema and t.table_name = c.table_name
   where c.table_schema = 'public' and t.table_type = 'BASE TABLE'
     and (c.column_name like '%\_cents' or c.column_name like '%\_paise')) >= 15,
  'INV-9: money columns exist (guards against the check above passing vacuously)');

select tests.assert(
  not exists (select 1 from pg_tables where schemaname = 'public' and not rowsecurity),
  'every public table has row level security enabled');

select tests.assert(
  not exists (
    select 1 from information_schema.role_table_grants
    where table_schema = 'public' and grantee in ('anon', 'authenticated')
      and table_name in ('webhook_events', 'pending_orders', 'failed_reconciliations', 'email_outbox',
                         'admin_error_events', 'admin_emails')),
  'operations tables and the admin allowlist are service-role only');

select tests.assert(
  not exists (
    select 1 from information_schema.role_table_grants
    where table_schema = 'public' and grantee = 'anon' and table_name not like 'store\_%'
      and table_name <> 'variant_availability'),
  'anon can only read store_* views and variant_availability');

-- Future migrations get Supabase's default "grant all on functions"; this catches
-- any public function that becomes callable by the wrong role.
select tests.assert(
  (select coalesce(array_agg(p.proname::text order by p.proname), '{}')
   from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute'))
  = array['dev_preview', 'is_product_visible', 'store_bag_charges', 'store_browse', 'store_countries', 'store_country_money', 'store_country_prices',
          'store_home', 'store_launch', 'store_next_delivery', 'store_policy',
          'store_product_page', 'store_recipe', 'store_recipe_tools', 'store_recipes', 'store_region_head', 'store_region_page',
          'store_search', 'store_search_hints', 'store_search_page', 'store_send_home', 'store_state_shelf', 'store_type_rows', 'store_waiting_piece'],
  'anon can execute only the store-facing functions');

select tests.assert(
  (select coalesce(array_agg(p.proname::text order by p.proname), '{}')
   from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute'))
  = array['admin_accept_weights', 'admin_add_synonym', 'admin_archive_unready_drafts', 'admin_assign_weights', 'admin_attention', 'admin_cancel_after_export',
          'admin_cancel_after_export_cents', 'admin_cancel_shipment', 'admin_category_sales', 'admin_close_category', 'admin_close_state', 'admin_create_listing',
          'admin_demand', 'admin_email_state_open', 'admin_food_watch', 'admin_home_gift_failed', 'admin_home_gift_sent', 'admin_kept_back', 'admin_mark_ordered', 'admin_open_category', 'admin_open_state', 'admin_order_counts', 'admin_order_home_photos', 'admin_past_customers', 'admin_pin_recipe', 'admin_place_pieces', 'admin_price_preview', 'admin_price_sheet', 'admin_publish_drafts', 'admin_quality_approve', 'admin_quality_held',
          'admin_recipe_blockers', 'admin_recipe_matches', 'admin_recipes_fill_cheapest', 'admin_recipes_missing_piece', 'admin_recipes_pick_again', 'admin_recipes_publish_all',
          'admin_rename_listings', 'admin_replacement_sent', 'admin_return_received', 'admin_return_refunded',
          'admin_return_rejected', 'admin_sales', 'admin_save_shop_bill', 'admin_saving_gift_failed', 'admin_search_fixes', 'admin_send_home', 'admin_set_listed_qty', 'admin_set_shop_bill_final',
          'admin_shop_bill', 'admin_sourcing_review', 'admin_stale_variants', 'admin_states', 'admin_to_order', 'admin_unmark_ordered', 'admin_use_price_rate', 'admin_waitlist_counts',
          'admin_weigh_pickup', 'admin_weight_plan', 'admin_weights_to_check', 'cancel_after_delay', 'cancel_order', 'cancel_refund_cents',
          'change_delivery_window', 'change_shipment_window', 'deliver_order', 'deliver_shipment', 'desk_orders', 'desk_place', 'desk_ship', 'desk_step',
          'dev_preview', 'is_admin', 'is_product_visible', 'is_worker', 'item_refund_cents',
          'keep_after_delay', 'mark_pickup', 'refund_order_item',
          'set_fx_rates', 'set_send_home_rate', 'ship_order', 'ship_shipment', 'shipment_cancel_cents', 'store_bag_charges', 'store_browse', 'store_countries', 'store_country_money', 'store_country_prices', 'store_home', 'store_launch', 'store_my_order', 'store_my_people', 'store_next_delivery',
          'store_policy', 'store_product_page', 'store_recipe', 'store_recipe_tools', 'store_recipes', 'store_region_head',
          'store_region_page', 'store_search', 'store_search_hints', 'store_search_page', 'store_send_home', 'store_state_shelf', 'store_type_rows', 'store_waiting_piece',
          
          
          'worker_clothing_plan', 'worker_description_plan', 'worker_description_set', 'worker_estimate_plan', 'worker_food_plan', 'worker_food_prices', 'worker_home_plan', 'worker_label_plan', 'worker_liquid_plan', 'worker_look_photo_plan', 'worker_look_photo_tag', 'worker_look_photos_add', 'worker_look_photos_undo', 'worker_may_add_photos', 'worker_photo_redo_drop', 'worker_photo_redo_plan',
          'worker_photo_redo_scene', 'worker_photo_redo_set', 'worker_photo_stems_in_use', 'worker_photo_tile_plan', 'worker_photo_tile_set', 'worker_places', 'worker_product_wears', 'worker_set_class_weights',
          'worker_set_estimates', 'worker_set_food_names', 'worker_set_food_weights', 'worker_set_home_weights', 'worker_set_liquids', 'worker_set_origin', 'worker_set_shop_titles', 'worker_set_weights', 'worker_shelf_add', 'worker_sourcing_add',
          'worker_sourcing_checked', 'worker_sourcing_log', 'worker_sourcing_media', 'worker_sourcing_plan',
          'worker_sourcing_target_done', 'worker_sourcing_target_release', 'worker_verify_plan', 'worker_weight_plan', 'worker_weight_references', 'worker_weights_tried'],
  'signed-in users can execute only store, admin-, desk- and worker-checked functions (never create_order)');

rollback;
