-- D-222 (founder 2026-12-13): Send home's 5% goes off the store and the coupons come back as they were before D-208.
-- 1. No order saves 5% any more: Settings' save_pct empty (its own "empty = no saving"); every table, function and the
--    desk stay, so it can come back by filling the setting in. Coins already kept stay the customer's.
-- 2. The savings IWC promised to send home and has not sent become Coins, as the desk's "couldn't send" does
--    (admin_saving_gift_failed), with an email saying why. A gift a customer paid for (D-205) stays on the desk.
-- 3. D-191's four public coupons are on again with D-191's terms: WELCOME10 10% up to $9 on a first order, SAVE7 $7
--    from $99, SAVE12 $12 from $150, SAVE20 $20 from $199. Any other code stays as the admin left it.
-- Size: four rows updated, one per open gift; no new column, table or page-cache write.

update public.pricing_settings set save_pct = null where id = 1;

do $$
declare
  v_gift public.home_gifts;
  v_order public.orders;
begin
  for v_gift in
    select g.* from public.home_gifts g
     where g.funded_by = 'iwc' and g.status in ('on_hold', 'to_send', 'failed')
     order by g.created_at
  loop
    select * into v_order from public.orders where id = v_gift.order_id for update;
    update public.home_gifts set status = 'cancelled', failed_reason = 'Send home paused (D-222)' where id = v_gift.id;
    update public.order_savings set outcome = 'coins', gift_failed = true where order_id = v_order.id;
    perform public._credit_saving(v_order.id);
    insert into public.email_outbox (kind, recipient, payload)
    values ('home_gift_failed', v_order.email, jsonb_build_object('orderNumber', v_order.order_number, 'paused', true));
  end loop;
end $$;

-- D-191's own statement (migration 20261111090000), so the terms are exactly the ones the founder gave
insert into public.promo_codes (code, discount_type, discount_value, min_order_cents, max_discount_cents,
                                new_customers_only, is_public)
values ('WELCOME10', 'percentage', 10, 0, 900, true, true),
       ('SAVE7', 'fixed', 700, 9900, null, false, true),
       ('SAVE12', 'fixed', 1200, 15000, null, false, true),
       ('SAVE20', 'fixed', 2000, 19900, null, false, true)
on conflict (code) do update
  set discount_type = excluded.discount_type, discount_value = excluded.discount_value,
      min_order_cents = excluded.min_order_cents, max_discount_cents = excluded.max_discount_cents,
      new_customers_only = excluded.new_customers_only, is_public = true, is_active = true,
      max_uses = null, valid_from = null, valid_until = null;

comment on column public.pricing_settings.save_pct is
  'D-208: the % of every order''s goods IWC gives back, sent home or kept as Coins. Empty = no saving (D-222, since 2026-12-13).';
