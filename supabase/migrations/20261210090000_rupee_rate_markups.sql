-- =============================================================================
-- D-220: prices follow the rupee each time it reaches a new whole number; a listing can carry its own markup (the
-- founder's home decor sheet).
--  - pricing_settings.price_inr_per_usd (whole rupees, ₹92 as D-128 had it): every automatic price divides by it.
--    Send home's daily check (set_send_home_rate, D-206) offers it the day's rate: a new whole number moves it, one more
--    than 10% away is held for an admin (Admin → Send home, Use it), the same whole number changes nothing.
--  - A move re-prices every listing priced by the rules, 500 listings a minute (pg_cron `iwc-reprice`, scheduled only
--    while it runs, D-146), then asks the website once to refresh the store's pages (/api/internal/prices-moved).
--  - products.markup_pct: % on cost. Price = (shop ₹ ÷ 0.90 + priced weight × ₹2) × (1 + markup) ÷ the rate, to the
--    cent, as the sheet prices it; empty = the category's divisor (D-128). It stays when the shop price moves.
--  - Orders keep the rate they were placed at (order_items.inr_per_usd).
-- Cost (D-147): two small columns on products (about 2 bytes a listing), five on the one settings row. While a move is
-- re-priced, one job a minute and a run-details row each (cleared by iwc-tidy); then one store refresh, as a settings
-- save does (each page written again on its next visit). No new store reads.
-- =============================================================================

alter table public.pricing_settings
  add column price_inr_per_usd smallint not null default 92 check (price_inr_per_usd between 40 and 250),
  add column price_rate_at timestamptz,
  add column price_rate_held smallint check (price_rate_held between 40 and 250),
  add column price_rate_held_at timestamptz,
  add column reprice_after uuid;

comment on column public.pricing_settings.price_inr_per_usd is
  'D-220: the whole rupees a dollar every automatic price divides by; moved by the daily check (set_send_home_rate)';
comment on column public.pricing_settings.price_rate_held is
  'D-220: a whole rupee more than 10% from price_inr_per_usd, waiting for an admin (admin_use_price_rate)';
comment on column public.pricing_settings.reprice_after is
  'D-220: while a rate move is re-priced, the last listing done (uuid order); null when none is running';

alter table public.products
  add column markup_pct smallint check (markup_pct between 0 and 1000);

comment on column public.products.markup_pct is
  'D-220: % on cost: price = (shop ₹ ÷ 0.90 + priced weight × ₹2) × (1 + markup) ÷ the rate; null = the divisor (D-128)';

-- ---------------------------------------------------------------- the formula

create function public._price_rate() returns integer
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((select price_inr_per_usd from public.pricing_settings where id = 1), 92)::integer;
$$;

-- D-128 with D-220: adjusted cost = shop ₹ ÷ 0.90; shipping = weight g × ₹2; ÷ the price rate; then × (1 + markup) when
-- the listing has one, else ÷ the category's divisor (food 0.80, clothing 0.60, home & gifts 0.50); to the cent.
create function public._auto_price_cents(p_shop_paise integer, p_weight_g integer, p_type public.product_type,
                                         p_markup_pct integer)
returns integer
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  v_cost numeric;
begin
  if p_shop_paise is null or p_weight_g is null then
    return null;
  end if;
  v_cost := (p_shop_paise / 0.90 + 200 * p_weight_g) / public._price_rate();
  if p_markup_pct is not null then
    return round(v_cost * (1 + p_markup_pct / 100.0))::integer;
  end if;
  return round(v_cost / case p_type when 'food' then 0.80 when 'home' then 0.50 else 0.60 end)::integer;
end $$;

-- The listing without a markup (new listings, the runner's ordering of candidates).
create or replace function public._auto_price_cents(p_shop_paise integer, p_weight_g integer, p_type public.product_type)
returns integer
language sql stable security definer set search_path = public, pg_temp as $$
  select public._auto_price_cents(p_shop_paise, p_weight_g, p_type, null::integer);
$$;

-- As 20261028100000, with the listing's markup.
create or replace function public._product_auto_price(p_product uuid, p_shop_paise integer, p_category uuid, p_type product_type)
returns integer
language sql stable security definer set search_path to 'public', 'pg_temp' as $function$
  with w as (
    select (select max(v.weight_g) from public.product_variants v
             where v.product_id = p_product and v.is_active) as g,
           coalesce((select x.heavy_item from public.products x where x.id = p_product), false) as heavy,
           (select x.markup_pct::integer from public.products x where x.id = p_product) as markup
  )
  select coalesce(
    (select min(public._auto_price_cents(v.shop_price_paise,
                                     public._priced_weight(coalesce(v.weight_g, w.g, public._fallback_weight_g(p_type, v.shop_price_paise, p_category)), w.heavy),
                                     p_type, w.markup))
       from public.product_variants v
      where v.product_id = p_product and v.is_active and v.shop_price_paise is not null),
    public._auto_price_cents(p_shop_paise,
                             public._priced_weight(coalesce(w.g, public._fallback_weight_g(p_type, p_shop_paise, p_category)), w.heavy),
                             p_type, w.markup))
  from w;
$function$;

-- As 20261028100000's _reprice_products, for a set of listings (null = all), with each listing's markup.
create function public._reprice_some(p_ids uuid[])
returns integer
language plpgsql security definer set search_path to 'public', 'pg_temp' as $function$
declare
  v_variants integer;
  v_products integer;
begin
  -- variants with their own shop price (manual prices, price_auto off, are left alone)
  update public.product_variants v
     set price_cents = n.price, heavy_cents = n.heavy
    from (select w.id,
                 public._auto_price_cents(w.shop, public._priced_weight(w.g, w.heavy_item), w.product_type, w.markup) as price,
                 case when w.heavy_item
                      then greatest(public._auto_price_cents(w.shop, w.g, w.product_type, w.markup)
                                    - public._auto_price_cents(w.shop, public._priced_weight(w.g, true), w.product_type, w.markup), 0)
                      else 0 end as heavy
            from (select v2.id, v2.shop_price_paise as shop, x.product_type, x.heavy_item, x.markup_pct::integer as markup,
                         coalesce(v2.weight_g,
                                  (select max(v3.weight_g) from public.product_variants v3
                                    where v3.product_id = x.id and v3.is_active),
                                  public._fallback_weight_g(x.product_type, v2.shop_price_paise, x.category_id)) as g
                    from public.product_variants v2
                    join public.products x on x.id = v2.product_id
                   where x.price_auto and v2.shop_price_paise is not null and (p_ids is null or x.id = any(p_ids))) w) n
   where v.id = n.id and n.price is not null
     and (v.price_cents is distinct from n.price or v.heavy_cents is distinct from coalesce(n.heavy, 0));
  get diagnostics v_variants = row_count;

  update public.products p
     set price_cents = n.price
    from (select x.id, public._product_auto_price(x.id, x.shop_price_paise, x.category_id, x.product_type) as price
            from public.products x
           where x.price_auto and (p_ids is null or x.id = any(p_ids))) n
   where p.id = n.id and n.price is not null and p.price_cents is distinct from n.price;
  get diagnostics v_products = row_count;
  return v_variants + v_products;
end $function$;

create or replace function public._reprice_products(p_product uuid default null)
returns integer
language sql security definer set search_path to 'public', 'pg_temp' as $function$
  select public._reprice_some(case when p_product is null then null else array[p_product] end);
$function$;

-- A markup set or changed reprices that listing at once (the heavy item's trigger function does exactly that).
create trigger products_markup_reprice after update of markup_pct on public.products
  for each row when (old.markup_pct is distinct from new.markup_pct) execute function public._reprice_on_heavy();

-- D-208 abroad, as 20261129090000: the freight's extra ₹ a kg takes the listing's factor and the price rate
-- (920 was 10 × ₹92).
create or replace function public._country_price_cents(p_variant uuid, p_country text) returns integer
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(v.price_cents, p.price_cents)
         + case when coalesce(r.rate, 2000) = 2000 then 0
                else round(public._priced_weight(coalesce(v.weight_g, public._pricing_weight_g(p.id), 0), p.heavy_item)
                           * (r.rate - 2000)
                           / case when p.markup_pct is not null then 10.0 * public._price_rate() / (1 + p.markup_pct / 100.0)
                                  else 10.0 * public._price_rate()
                                       * case p.product_type when 'food' then 0.80 when 'home' then 0.50 else 0.60 end
                             end)::integer
           end
  from public.product_variants v
  join public.products p on p.id = v.product_id
  cross join (select public._country_rate(p_country) as rate) r
  where v.id = p_variant;
$$;

create or replace function public._country_heavy_cents(p_variant uuid, p_country text) returns integer
language sql stable security definer set search_path = public, pg_temp as $$
  select case when not (p.heavy_item and p.price_auto) then 0
              else coalesce(v.heavy_cents, 0)
                   + case when coalesce(r.rate, 2000) = 2000 then 0
                          else round((coalesce(v.weight_g, public._pricing_weight_g(p.id), 0)
                                      - public._priced_weight(coalesce(v.weight_g, public._pricing_weight_g(p.id), 0), true))
                                     * (r.rate - 2000)
                                     / case when p.markup_pct is not null then 10.0 * public._price_rate() / (1 + p.markup_pct / 100.0)
                                            else 10.0 * public._price_rate() * 0.50 end)::integer
                     end end
  from public.product_variants v
  join public.products p on p.id = v.product_id
  cross join (select public._country_rate(p_country) as rate) r
  where v.id = p_variant;
$$;

-- An order keeps the rate it was priced at (as 20261109090000, the rate no longer fixed).
create or replace function public._order_item_snapshot() returns trigger
language plpgsql security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v record;
begin
  select coalesce(pv.shop_price_paise, p.shop_price_paise) as shop_paise, pv.weight_g, pv.weight_source, p.price_auto
    into v
    from public.product_variants pv join public.products p on p.id = pv.product_id
   where pv.id = new.variant_id;
  new.shop_price_paise := coalesce(new.shop_price_paise, v.shop_paise);
  new.weight_g := coalesce(new.weight_g, v.weight_g);
  new.weight_source := coalesce(new.weight_source, v.weight_source);
  new.inr_per_usd := coalesce(new.inr_per_usd, public._price_rate());  -- D-220: the day's whole rupee
  new.pricing_rule := coalesce(new.pricing_rule, case when v.price_auto is false then 'hand' else 'beta' end);
  return new;
end $$;

-- ---------------------------------------------------------------- the rate moves

-- A new price rate starts the re-pricing: from the first listing, one batch a minute while it runs.
create function public._price_rate_moved() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.price_inr_per_usd is distinct from old.price_inr_per_usd then
    new.price_rate_at := now();
    new.reprice_after := '00000000-0000-0000-0000-000000000000';
    if exists (select 1 from pg_extension where extname = 'pg_cron') then
      perform cron.schedule('iwc-reprice', '* * * * *', 'select public._reprice_step()');
    end if;
  end if;
  return new;
end $$;
create trigger pricing_settings_rate_moved before update of price_inr_per_usd on public.pricing_settings
  for each row execute function public._price_rate_moved();

-- One batch: the next p_limit listings priced by the rules, in id order. When none is left, the job stops and the
-- website refreshes the store once. Returns how many listings it took.
create function public._reprice_step(p_limit integer default 500) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_after uuid;
  v_ids uuid[];
begin
  select reprice_after into v_after from public.pricing_settings where id = 1 for update;
  if v_after is null then
    return 0;
  end if;
  select array_agg(id order by id) into v_ids
    from (select id from public.products where price_auto and id > v_after order by id limit p_limit) x;
  if v_ids is null then
    update public.pricing_settings set reprice_after = null where id = 1;
    if exists (select 1 from pg_extension where extname = 'pg_cron') then
      perform cron.unschedule(jobid) from cron.job where jobname = 'iwc-reprice';
    end if;
    perform public._kick_prices_moved();
    return 0;
  end if;
  perform public._reprice_some(v_ids);
  update public.pricing_settings set reprice_after = v_ids[array_length(v_ids, 1)] where id = 1;
  return array_length(v_ids, 1);
end $$;

-- The website refreshes the store's pages once (the same Vault secrets as the other timers).
create function public._kick_prices_moved() returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_url text;
  v_secret text;
begin
  if not exists (select 1 from pg_extension where extname = 'pg_net') then
    return;
  end if;
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'iwc_site_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'iwc_outbox_secret';
  if v_url is null or v_secret is null then
    return;
  end if;
  perform net.http_post(
    url := rtrim(v_url, '/') || '/api/internal/prices-moved',
    headers := jsonb_build_object('Authorization', 'Bearer ' || v_secret, 'Content-Type', 'application/json'),
    body := '{}'::jsonb);
exception when undefined_table or invalid_schema_name then
  return;
end $$;

-- The day's rate offered to the prices: its whole number moves the price rate; more than 10% away it is held.
create function public._price_rate_offer(p_rate numeric) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_whole integer := floor(p_rate)::integer;
  v_now integer;
begin
  select price_inr_per_usd into v_now from public.pricing_settings where id = 1 for update;
  if v_whole = v_now then
    update public.pricing_settings set price_rate_held = null, price_rate_held_at = null
     where id = 1 and price_rate_held is not null;
    return 'same';
  end if;
  if abs(v_whole - v_now)::numeric / v_now > 0.10 then
    update public.pricing_settings set price_rate_held = v_whole, price_rate_held_at = now() where id = 1;
    return 'held';
  end if;
  update public.pricing_settings set price_inr_per_usd = v_whole, price_rate_held = null, price_rate_held_at = null
   where id = 1;
  return 'moved';
end $$;

-- As 20261126090000, then the prices are offered the same rate (D-220). Its checks are the safety barrier.
create or replace function public.set_send_home_rate(p_rate numeric) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_last numeric;
begin
  if coalesce(auth.role(), '') <> 'service_role' and not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  if p_rate is null or p_rate < 40 or p_rate > 250 then
    raise exception 'rate_out_of_range' using errcode = 'P0001';
  end if;
  -- the jump check compares with a recent rate only, so a rate left unchecked for a week can always be caught up
  select send_home_inr_per_usd into v_last from public.pricing_settings
   where id = 1 and send_home_rate_at > now() - interval '7 days';
  if v_last is not null and abs(p_rate - v_last) / v_last > 0.1 then
    raise exception 'rate_jumped' using errcode = 'P0001';
  end if;
  update public.pricing_settings set send_home_inr_per_usd = round(p_rate, 4), send_home_rate_at = now() where id = 1;
  perform public._price_rate_offer(p_rate);
end $$;

-- Admin → Send home's Use it: the held whole rupee becomes the price rate.
create function public.admin_use_price_rate() returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  update public.pricing_settings
     set price_inr_per_usd = price_rate_held, price_rate_held = null, price_rate_held_at = null
   where id = 1 and price_rate_held is not null;
end $$;

-- scripts/home-markups.mjs (the founder runs it, D-220): sets the sheet's markups, a batch of listings a call
-- (D-146); each changed listing is re-priced by products_markup_reprice. Service role only. Returns how many changed.
create function public.ops_set_markups(p_items jsonb) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_n integer;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'service_only' using errcode = '42501';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 500 then
    raise exception 'items_invalid' using errcode = 'P0001';
  end if;
  update public.products p
     set markup_pct = (i ->> 'markup_pct')::smallint
    from jsonb_array_elements(p_items) i
   where p.id = (i ->> 'id')::uuid and p.markup_pct is distinct from (i ->> 'markup_pct')::smallint;
  get diagnostics v_n = row_count;
  return v_n;
end $$;

-- The same script's last call: the store's pages are refreshed once, after its last batch.
create function public.ops_prices_changed() returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'service_only' using errcode = '42501';
  end if;
  perform public._kick_prices_moved();
end $$;

revoke all on function public._price_rate(), public._auto_price_cents(integer, integer, public.product_type, integer),
  public._auto_price_cents(integer, integer, public.product_type), public._reprice_some(uuid[]),
  public._price_rate_moved(), public._reprice_step(integer), public._kick_prices_moved(),
  public._price_rate_offer(numeric), public.admin_use_price_rate(), public.ops_set_markups(jsonb),
  public.ops_prices_changed()
  from public, anon, authenticated;
grant execute on function public.admin_use_price_rate() to authenticated;  -- admins only, checked inside
grant execute on function public.ops_set_markups(jsonb), public.ops_prices_changed() to service_role;

notify pgrst, 'reload schema';
