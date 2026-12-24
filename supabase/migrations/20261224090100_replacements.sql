-- =============================================================================
-- D-235: a delivered piece is replaced, not returned for money. Supersedes D-071's returns and their windows. The customer
-- asks on the order page (damaged, not what they ordered, or another size or colour); a person answers by email. A damaged
-- or wrong piece costs the customer nothing; another size or colour has an overseas handling fee, charged once they say yes. The admin marks it sent.
-- Cancelling before the order leaves India (D-072) and refunds for a piece that never came (D-030) stay as they are.
-- Rows of the old kind stay as they were and can still be finished in the admin.
-- Costs: two settings, two short columns; no timer.
-- =============================================================================

alter table public.pricing_settings
  add column replace_days integer check (replace_days > 0),
  add column replace_fee_cents integer check (replace_fee_cents >= 0);
comment on column public.pricing_settings.replace_days is 'D-235: ask for a replacement within this many days of delivery; empty = no last day is said or checked';
comment on column public.pricing_settings.replace_fee_cents is 'D-235: the overseas handling fee of another size or colour (damaged or wrong: none); empty = the store says there is one and that we email it first';
-- nothing promises a return any more (Home's band, the store policy)
update public.pricing_settings
   set return_claim_days = null, return_tier1_days = null, return_tier1_pct = null, return_tier2_days = null,
       return_tier2_pct = null, return_tier3_days = null, return_tier3_pct = null
 where id = 1;

alter table public.returns
  add column kind text not null default 'return' check (kind in ('return', 'replacement')),
  add column wish text check (length(wish) <= 500),
  drop constraint returns_reason_check,
  drop constraint returns_status_check,
  add constraint returns_reason_check check (reason in ('damaged', 'wrong', 'changed_mind', 'other_option')),
  add constraint returns_status_check check (status in ('requested', 'received', 'refunded', 'rejected', 'replaced'));

-- Whether this piece can be asked about now, and whether another size or colour is one of the reasons (not for food).
create function public._replacement_open(p_item uuid, p_reason text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((
    select i.status = 'active' and o.status = 'delivered' and public._delivered_at(o.id) is not null
           and not exists (select 1 from public.returns r where r.order_item_id = i.id)
           and (s.replace_days is null or now() <= public._delivered_at(o.id) + make_interval(days => s.replace_days))
           and (p_reason in ('damaged', 'wrong') or (p_reason = 'other_option' and p.product_type is distinct from 'food'))
      from public.order_items i
      join public.orders o on o.id = i.order_id
      join public.pricing_settings s on s.id = 1
      left join public.products p on p.id = i.product_id
     where i.id = p_item), false);
$$;

create function public.request_replacement(p_order uuid, p_item uuid, p_reason text, p_wish text) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_id uuid;
begin
  if not public.is_admin() and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  perform 1 from public.orders where id = p_order for update;
  if not exists (select 1 from public.order_items where id = p_item and order_id = p_order) then
    raise exception 'item_not_in_order' using errcode = 'P0001';
  end if;
  if not public._replacement_open(p_item, p_reason) then
    raise exception 'not_replaceable' using errcode = 'P0001';
  end if;
  insert into public.returns (order_id, order_item_id, kind, reason, refund_cents, wish)
  values (p_order, p_item, 'replacement', p_reason, 0, nullif(btrim(p_wish), ''))
  returning id into v_id;
  insert into public.order_events (order_id, kind, visible_to_customer, internal_note)
  values (p_order, 'replacement_requested', true, p_reason);
  return v_id;
end $$;

create function public.admin_replacement_sent(p_return uuid, p_note text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_order uuid;
begin
  if not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  update public.returns set status = 'replaced', decided_at = now(), note = nullif(btrim(p_note), '')
   where id = p_return and kind = 'replacement' and status = 'requested'
  returning order_id into v_order;
  if v_order is null then
    raise exception 'return_not_open' using errcode = 'P0001';
  end if;
  insert into public.order_events (order_id, kind, visible_to_customer, internal_note)
  values (v_order, 'replacement_sent', true, nullif(btrim(p_note), ''));
end $$;

create or replace function public.admin_return_rejected(p_return uuid, p_note text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  update public.returns set status = 'rejected', decided_at = now(), note = p_note
   where id = p_return and status in ('requested', 'received');
  if not found then
    raise exception 'return_not_open' using errcode = 'P0001';
  end if;
  insert into public.order_events (order_id, kind, visible_to_customer, internal_note)
  select order_id, case kind when 'replacement' then 'replacement_rejected' else 'return_rejected' end, true, p_note
    from public.returns where id = p_return;
end $$;

-- A replacement is never money back: only an old return is received and refunded.
create function public._only_returns_refund() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if new.kind = 'replacement' and new.status in ('received', 'refunded') then
    raise exception 'return_not_open' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger returns_only_returns_refund before update of status on public.returns
  for each row execute function public._only_returns_refund();

create or replace function public._order_actions(p_order uuid) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'can_cancel', public._in_india(o) and not public._food_bought(o.id),
    'cancel_refund_cents', case when public._in_india(o) and not public._food_bought(o.id)
                                then public._customer_cancel_cents(o.id) end,
    'delay_open', public._delay_open(o.id),
    'delay_refund_cents', case when public._delay_open(o.id) then public._delay_refund_cents(o.id) end,
    'delay_shipment', case when public._delay_open(o.id)
                           then (select sh.seq from public.order_shipments sh where sh.id = public._delay_shipment(o.id)) end,
    -- TODO(D-235): drop 'returns' when no installed app reads it
    'returns', '[]'::jsonb,
    'replace_fee_cents', (select s.replace_fee_cents from public.pricing_settings s where s.id = 1),
    'replacements', coalesce((
      select jsonb_agg(jsonb_build_object(
               'item_id', i.id,
               'can_ask', public._replacement_open(i.id, 'damaged'),
               'other_option', public._replacement_open(i.id, 'other_option'),
               'status', r.status)
             order by i.product_name)
      from public.order_items i
      left join public.returns r on r.order_item_id = i.id
      where i.order_id = o.id and o.status = 'delivered' and i.status = 'active'), '[]'::jsonb))
  from public.orders o where o.id = p_order;
$$;

drop function public.request_return(uuid, uuid, text);
drop function public._return_quote(uuid, text);

revoke all on function public._replacement_open(uuid, text), public.request_replacement(uuid, uuid, text, text),
  public.admin_replacement_sent(uuid, text), public._only_returns_refund() from public, anon, authenticated;
grant execute on function public.request_replacement(uuid, uuid, text, text) to service_role;
grant execute on function public.admin_replacement_sent(uuid, text) to authenticated, service_role;

create or replace function public.store_policy()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select jsonb_build_object(
    'shipping_flat_cents', s.shipping_flat_cents,
    'free_shipping_min_cents', s.free_shipping_min_cents,
    'bulk_saving_from_cents', s.bulk_saving_from_cents,
    'min_order_cents', s.min_order_cents,
    -- clothing and home & gifts, and food: in delivery days (D-187)
    'delivery_days_min', s.delivery_days_min,
    'delivery_days_max', s.delivery_days_max,
    'food_delivery_days_min', s.food_delivery_days_min,
    'food_delivery_days_max', s.food_delivery_days_max,
    'us_delivery_days_min', s.domestic_days_min,
    'us_delivery_days_max', s.domestic_days_max,
    -- TODO(D-187): drop when app <next version> is the minimum (it hides its 7-day store on these)
    'express_days_min', null,
    'express_days_max', null,
    'quick_delivery_days_min', null,
    'quick_delivery_days_max', null,
    'quick_delivery_min_cents', null,
    'quick_delivery_on', false,
    -- D-197: US dollars to each currency, for the prices shown in Canada, Australia and New Zealand
    'fx', jsonb_build_object('ca', s.fx_usd_cad, 'au', s.fx_usd_aud, 'nz', s.fx_usd_nzd),
    'cancel_fee_pct', s.cancel_fee_pct,
    -- D-233: the Terms state the saving only while there is one (none since D-222)
    'save_pct', nullif(s.save_pct, 0),
    -- D-233: who customers buy from, from Settings; only these two keys, and only once they are filled in
    'business', coalesce((
      select jsonb_object_agg(b.key, btrim(b.value)) from public.business_details b
       where b.key in ('support_email', 'about_text')
         and not b.is_placeholder and btrim(b.value) <> '' and b.value !~* '^to fill'), '{}'::jsonb),
    -- D-235: no returns; a delivered piece can be replaced. The fee is said once it is set, else that we say it first.
    'replace_days', s.replace_days,
    'replace_fee_cents', s.replace_fee_cents,
    -- TODO(D-235): drop when no installed app reads them (it says its return windows from these)
    'return_claim_days', null,
    'return_tiers', '[]'::jsonb,
    'tax', coalesce((
      select jsonb_agg(jsonb_build_object('state', r.state, 'rate_pct', r.rate_pct, 'clothing', r.taxes_clothing,
                                          'food', r.taxes_food, 'general', r.taxes_general)
                       order by r.state)
      from public.tax_rates r), '[]'::jsonb))
  from public.pricing_settings s
  where s.id = 1;
$function$;

create or replace function public._launch_gaps() returns text[]
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  s public.pricing_settings;
  v_gaps text[] := '{}';
  v_text text;
  v_timers integer;
begin
  select * into s from public.pricing_settings where id = 1;
  if s.replace_fee_cents is null then
    v_gaps := v_gaps || 'Settings: the overseas handling fee for another size or colour is empty, so the store only says that there is one (D-235)'::text;
  end if;
  if s.delivery_days_min is null or s.delivery_days_max is null or s.food_delivery_days_min is null or s.food_delivery_days_max is null then
    v_gaps := v_gaps || 'Settings: the delivery days are empty, so no page can say when an order arrives'::text;
  end if;
  if s.shipping_flat_cents is null or s.free_shipping_min_cents is null then
    v_gaps := v_gaps || 'Settings: the shipping price or the free shipping line is empty'::text;
  end if;
  if not exists (select 1 from public.tax_rates) then
    v_gaps := v_gaps || 'No state''s sales tax is set up (D-073)'::text;
  end if;
  select string_agg(b.label, ', ' order by b.sort_order) into v_text
    from public.business_details b where b.group_name = 'Customers see this' and b.is_placeholder;
  if v_text is not null then
    v_gaps := v_gaps || ('Settings, Customers see this, still to fill in: ' || v_text);
  end if;
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    execute 'select count(*) from cron.job where active and jobname = any ($1)' into v_timers
      using array['iwc-email-outbox', 'iwc-tidy', 'iwc-quality', 'iwc-payment-sweep'];
    if v_timers < 4 then
      v_gaps := v_gaps || 'A database timer is missing or off (emails, payments, tidying or the nightly listing check)'::text;
    end if;
  end if;
  return v_gaps;
end $$;

notify pgrst, 'reload schema';
