-- =============================================================================
-- D-238: food at finance's margins. Finance prices food by a margin on the selling price for each kind of food (its sheet's
-- List tab), where home & gifts and clothing have a markup on cost for each listing (D-220, D-237). A listing may now carry a
-- margin: price = (shop price / 0.90 + priced weight x 2) / (1 - margin) / the price rate. Without one the type's divisor
-- prices it as before, so nothing changes until scripts/finance-prices.mjs sets them; a markup, where there is one, wins.
-- The margins themselves are not in this file. Costs: one empty column (no table rewrite).
-- =============================================================================

alter table public.products add column price_margin_pct smallint check (price_margin_pct between 1 and 90);
comment on column public.products.price_margin_pct is
  'D-238: % of the selling price: price = (shop / 0.90 + priced weight x 2) / (1 - margin) / the rate; null = the type''s divisor; markup_pct wins';

create function public._auto_price_cents(p_shop_paise integer, p_weight_g integer, p_type public.product_type,
                                         p_markup_pct integer, p_margin_pct integer) returns integer
language sql stable security definer set search_path = public, pg_temp as $$
  select case when p_markup_pct is null and p_margin_pct is not null and p_shop_paise is not null and p_weight_g is not null
              then round((p_shop_paise / 0.90 + 200 * p_weight_g) / public._price_rate() / (1 - p_margin_pct / 100.0))::integer
              else public._auto_price_cents(p_shop_paise, p_weight_g, p_type, p_markup_pct) end;
$$;
revoke all on function public._auto_price_cents(integer, integer, public.product_type, integer, integer) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public._product_auto_price(p_product uuid, p_shop_paise integer, p_category uuid, p_type product_type)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with w as (
    select (select max(v.weight_g) from public.product_variants v
             where v.product_id = p_product and v.is_active) as g,
           coalesce((select x.heavy_item from public.products x where x.id = p_product), false) as heavy,
           (select x.markup_pct::integer from public.products x where x.id = p_product) as markup,
           (select x.price_margin_pct from public.products x where x.id = p_product) as margin
  )
  select coalesce(
    (select min(public._auto_price_cents(v.shop_price_paise,
                                     public._priced_weight(coalesce(v.weight_g, w.g, public._fallback_weight_g(p_type, v.shop_price_paise, p_category)), w.heavy),
                                     p_type, w.markup, w.margin))
       from public.product_variants v
      where v.product_id = p_product and v.is_active and v.shop_price_paise is not null),
    public._auto_price_cents(p_shop_paise,
                             public._priced_weight(coalesce(w.g, public._fallback_weight_g(p_type, p_shop_paise, p_category)), w.heavy),
                             p_type, w.markup, w.margin))
  from w;
$function$;

CREATE OR REPLACE FUNCTION public._reprice_some(p_ids uuid[])
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_variants integer;
  v_products integer;
begin
  -- variants with their own shop price (manual prices, price_auto off, are left alone)
  update public.product_variants v
     set price_cents = n.price, heavy_cents = n.heavy
    from (select w.id,
                 public._auto_price_cents(w.shop, public._priced_weight(w.g, w.heavy_item), w.product_type, w.markup, w.margin) as price,
                 case when w.heavy_item
                      then greatest(public._auto_price_cents(w.shop, w.g, w.product_type, w.markup, w.margin)
                                    - public._auto_price_cents(w.shop, public._priced_weight(w.g, true), w.product_type, w.markup, w.margin), 0)
                      else 0 end as heavy
            from (select v2.id, v2.shop_price_paise as shop, x.product_type, x.heavy_item, x.markup_pct::integer as markup, x.price_margin_pct as margin,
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

CREATE OR REPLACE FUNCTION public._country_price_cents(p_variant uuid, p_country text)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce(v.price_cents, p.price_cents)
         + case when coalesce(r.rate, 2000) = 2000 then 0
                else round(public._priced_weight(coalesce(v.weight_g, public._pricing_weight_g(p.id), 0), p.heavy_item)
                           * (r.rate - 2000)
                           / case when p.markup_pct is not null then 10.0 * public._price_rate() / (1 + p.markup_pct / 100.0)
                                  else 10.0 * public._price_rate()
                                       * coalesce(1 - p.price_margin_pct / 100.0,
                                                  case p.product_type when 'food' then 0.80 when 'home' then 0.50 else 0.60 end)
                             end)::integer
           end
  from public.product_variants v
  join public.products p on p.id = v.product_id
  cross join (select public._country_rate(p_country) as rate) r
  where v.id = p_variant;
$function$;

CREATE OR REPLACE FUNCTION public._country_heavy_cents(p_variant uuid, p_country text)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select case when not (p.heavy_item and p.price_auto) then 0
              else coalesce(v.heavy_cents, 0)
                   + case when coalesce(r.rate, 2000) = 2000 then 0
                          else round((coalesce(v.weight_g, public._pricing_weight_g(p.id), 0)
                                      - public._priced_weight(coalesce(v.weight_g, public._pricing_weight_g(p.id), 0), true))
                                     * (r.rate - 2000)
                                     / case when p.markup_pct is not null then 10.0 * public._price_rate() / (1 + p.markup_pct / 100.0)
                                            else 10.0 * public._price_rate() * coalesce(1 - p.price_margin_pct / 100.0, 0.50) end)::integer
                     end end
  from public.product_variants v
  join public.products p on p.id = v.product_id
  cross join (select public._country_rate(p_country) as rate) r
  where v.id = p_variant;
$function$;

CREATE OR REPLACE FUNCTION public.ops_set_markups(p_items jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
     set markup_pct = case when i ? 'markup_pct' then (i ->> 'markup_pct')::smallint else p.markup_pct end,
         price_margin_pct = case when i ? 'price_margin_pct' then (i ->> 'price_margin_pct')::smallint else p.price_margin_pct end
    from jsonb_array_elements(p_items) i
   where p.id = (i ->> 'id')::uuid
     and ((i ? 'markup_pct' and p.markup_pct is distinct from (i ->> 'markup_pct')::smallint)
          or (i ? 'price_margin_pct' and p.price_margin_pct is distinct from (i ->> 'price_margin_pct')::smallint));
  get diagnostics v_n = row_count;
  return v_n;
end $function$;

create trigger products_margin_reprice after update of price_margin_pct on public.products
  for each row when (old.price_margin_pct is distinct from new.price_margin_pct) execute function public._reprice_on_heavy();

notify pgrst, 'reload schema';
