-- D-233 (founder 2026-12-23: "implement a full fledged repair design, which will stop all the leaks"): the quality gate.
--
-- Until now a listing was judged once, as it went live (_weight_before_live, D-129, D-221), and only for having a
-- weight. A weight, name or price written later, by any of the tools, reached the store unread. So a "5g Protein" chip bag sold
-- at $0.42 as 5 g, a sweet at $1,031 as 37.5 kg, and names said "by Flipkart" (D-003).
--
-- Now one function, _listing_problems, says what is wrong with a listing, and everything asks it:
--   1. publishing (every path: the admin, Publish all, the runner) is refused with the reason;
--   2. a change to a live listing's weights, options, words or price takes it off the store at once ("held": paused,
--      with held_for saying why) and puts it back by itself when the cause is gone;
--   3. a nightly pass reads every listing again, so a new rule or a moved middle price reaches old listings too.
-- The admin sees all of them in Products → Check before live: fix it, or say it is right ("Approve"), which holds until
-- its words or weights change. A pass that would hold too many stops and says so instead of emptying the store.
--
-- Tried on the live catalogue of 2026-12-22 (15,574 listings) before it was applied: 6 seconds of work in all, 76 listings held.
-- What it costs: 1,000 listings a minute for about 20 minutes a night; no page is rebuilt unless a listing was held or
-- came back; two small tables and three empty columns (no page-cache writes, egress or R2).

-- ------------------------------------------------------------------ 1. words that state a weight
-- The same reading as packages/shared/src/sourcing/weight.ts (parseWeight, withoutNutrients). The two are held together
-- by one list of cases, packages/shared/tests/fixtures/weight-words.json, which both test suites run.

create function public._nutrient_re(p_which text) returns text
language sql immutable parallel safe set search_path = public, pg_temp as $$
  select case p_which
    when 'after' then '(?<![0-9.])(100|[0-9]{1,2}(?:\.[0-9]+)?)\s*(?:grams?|gms?|gm|gr|g)(?![a-z])[\s-]*(?:[\s-]*(?:of|high|hi|added|plant-based|plant|whey|dietary|total|complete|real|pure|natural|vegan|veg|trans))*[\s-]*(?:protein|fib(?:re|er)s?)(?![a-z])(?![\s-]*(?:free|less))'
    when 'before' then '(?:protein|fib(?:re|er))\s*(?:[:=–-]|of)?\s*(100|[0-9]{1,2}(?:\.[0-9]+)?)\s*(?:grams?|gms?|gm|gr|g)(?![a-z])'
    when 'other' then '(?<![0-9.])(10|[0-9](?:\.[0-9]+)?)\s*(?:grams?|gms?|gm|gr|g)(?![a-z])[\s-]*(?:[\s-]*(?:of|high|hi|added|plant-based|plant|whey|dietary|total|complete|real|pure|natural|vegan|veg|trans))*[\s-]*(?:sugars?|fats?|carbs?|carbohydrates?|cholesterol)(?![a-z])(?![\s-]*(?:free|less))'
  end;
$$;

-- The text in lower case without its nutrient claims: "27g High Protein Oats 900 g" keeps only the 900 g.
create function public._without_nutrients(p_text text) returns text
language sql immutable parallel safe set search_path = public, pg_temp as $$
  select regexp_replace(regexp_replace(regexp_replace(
           regexp_replace(regexp_replace(lower(coalesce(p_text, '')), '[\u200e\u200f\u202a-\u202e\u00a0]', ' ', 'g'),
                          '([0-9]),([0-9]{3})(?![0-9])', '\1\2', 'g'),
           public._nutrient_re('after'), ' ', 'g'),
           public._nutrient_re('before'), ' ', 'g'),
           public._nutrient_re('other'), ' ', 'g');
$$;

-- The grams a text claims as a nutrient ("10g protein" → {10}).
create function public._nutrient_grams(p_text text) returns numeric[]
language sql immutable parallel safe set search_path = public, pg_temp as $$
  select coalesce(array_agg(distinct m[1]::numeric), '{}')
    from unnest(array['after', 'before', 'other']) w,
         lateral regexp_matches(lower(coalesce(p_text, '')), public._nutrient_re(w), 'g') m;
$$;

create function public._unit_grams(p_amount numeric, p_unit text) returns numeric
language sql immutable parallel safe set search_path = public, pg_temp as $$
  select p_amount * case when p_unit ~ '^k' then 1000 when p_unit ~ '^(pound|lb)' then 453.6
                         when p_unit ~ '^(ounce|oz)' then 28.35 when p_unit ~ '^(millilit|ml)' then 1
                         when p_unit ~ '^(lit|ltr|l$)' then 1000 else 1 end;
$$;

-- The one weight a text states, in grams ("500 g", "2 x 200 g", "200 g (Pack of 2)"); null when it states none, or
-- several with nothing to say which.
create function public._words_grams(p_text text) returns integer
language plpgsql immutable parallel safe set search_path = public, pg_temp as $$
declare
  c_amount constant text := '([0-9]+(?:\.[0-9]+)?)';
  c_unit constant text := '(kilograms?|kilos?|kgs?|grams?|gms?|gm|gr|g|pounds?|lbs?|ounces?|oz|millilit(?:er|re)s?|ml|lit(?:er|re)s?|ltrs?|ltr|l)(?![a-z])';
  t text := public._without_nutrients(p_text);
  m text[];
  v_all numeric[];
  v numeric;
  v_n integer := 1;
begin
  if t !~ '[0-9]' then return null; end if;
  m := regexp_match(t, '([0-9]{1,2})\s*[x×*]\s*' || c_amount || '\s*' || c_unit);
  if m is not null then
    v := m[1]::numeric * public._unit_grams(m[2]::numeric, m[3]);
  else
    m := regexp_match(t, c_amount || '\s*' || c_unit || '\s*[x×*]\s*([0-9]{1,2})(?![0-9.])');
    if m is not null then
      v := m[3]::numeric * public._unit_grams(m[1]::numeric, m[2]);
    else
      select array_agg(distinct round(public._unit_grams(x[1]::numeric, x[2]))), min(public._unit_grams(x[1]::numeric, x[2]))
        into v_all, v
        from regexp_matches(t, c_amount || '\s*' || c_unit, 'g') x;
      if v_all is null or cardinality(v_all) <> 1 then return null; end if;
      m := regexp_match(t, '\m(?:pack|set|combo|box) of ([0-9]{1,3})\M(?!\s*(?:g|gms?|grams?|kgs?|ml|l|ltrs?|lit(?:er|re)s?)\M)|\m([0-9]{1,2})\s*(?:packs|pouches|jars|bottles)\M');
      v_n := greatest(coalesce(m[1], m[2], '1')::integer, 1);
      if t !~ '\mtotal\M|\min all\M' then v := v * v_n; end if;
    end if;
  end if;
  return case when v between 1 and 50000 then round(v)::integer end;
end $$;

-- The weight written in a food's name, as its card and page show it ("400 g"); never a nutrient claim.
create function public._name_weight(p_name text) returns text
language sql immutable parallel safe set search_path = public, pg_temp as $$
  select regexp_replace(substring(public._without_nutrients(p_name) from '([0-9]+(\.[0-9]+)? ?(kg|gms|gm|g|ml|l))([^a-z]|$)'),
                        '([0-9]) ?(kg|gms|gm|g|ml|l)$', '\1 \2');
$$;

-- The two readers that show a weight from the name, now through it.
create or replace function public._store_pack(p_product uuid, p_name text, p_type public.product_type) returns text
language sql stable set search_path = public, pg_temp as $$
  select case when p_type in ('food', 'home') then coalesce(
    (select sv.options ->> 'pack' from public.store_variants sv
      where sv.product_id = p_product and coalesce(sv.options ->> 'pack', '') <> ''
      order by (sv.available > 0) desc, sv.price_cents, sv.sort_order limit 1),
    (select sv.net_qty from public.store_variants sv
      where sv.product_id = p_product and coalesce(sv.net_qty, '') <> ''
      order by (sv.available > 0) desc, sv.price_cents, sv.sort_order limit 1),
    public._name_weight(p_name),
    public._pack_by_weight(p_product, p_type))
  end;
$$;

create or replace function public._food_weight_shown(p_product uuid, p_name text) returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select case when (select count(*) from public.product_variants v where v.product_id = p_product and v.is_active) > 1
                   and public._name_weight(p_name) is null
                   and exists (
                     select 1 from public.product_variants v
                      where v.product_id = p_product and v.is_active
                        and coalesce(v.options ->> 'pack', '') = '' and coalesce(v.net_qty, '') = ''
                        and not coalesce(v.weight_source in ('shop', 'admin', 'weighed', 'packed') and v.weight_g > 0, false)
                        and v.label !~* '[0-9]+(\.[0-9]+)?\s*(kg|kgs|kilograms?|g|gm|gms|gr|grams?|ml|l|litres?|liters?)\y')
              then null
         else coalesce(
    (select nullif(v.options ->> 'pack', '') from public.product_variants v
      where v.product_id = p_product and v.is_active and coalesce(v.options ->> 'pack', '') <> '' limit 1),
    (select v.net_qty from public.product_variants v
      where v.product_id = p_product and v.is_active and coalesce(v.net_qty, '') <> '' limit 1),
    public._name_weight(p_name),
    public._pack_by_weight(p_product, 'food')) end;
$$;
revoke all on function public._food_weight_shown(uuid, text) from public, anon, authenticated;

-- ------------------------------------------------------------------ 2. what is certain is repaired as it is written
-- D-003, D-143: a shop's name is never part of a piece's name; a name never ends on a label with nothing after it
-- ("… Chicken Masala Weight:", "Ujjaini Sev Pack of"). tidyName in packages/shared/src/sourcing/title.ts does the same as a name is
-- made (same list of cases); this covers every other path. A paper weight keeps its name: only food loses a bare "Weight".
create function public._tidy_name(p_name text, p_food boolean) returns text
language plpgsql immutable parallel safe set search_path = public, pg_temp as $$
declare
  c_shops constant text := '(?:amazon(?:\.in)?|flipkart|myntra|ajio|meesho|nykaa|blinkit|zepto|swiggy instamart|instamart|bigbasket|jiomart|snapdeal)';
  t text := coalesce(p_name, '');
begin
  t := regexp_replace(t, '^\s*amazon (?:brand|basics)\M\s*[-–:]?\s*', '', 'i');
  t := regexp_replace(t, '\s+(?:by|from|on)\s+' || c_shops || '(?:\s+grocery)?\M', '', 'gi');
  t := regexp_replace(t, '\s*[|–-]\s*' || c_shops || '\s*$', '', 'i');
  t := regexp_replace(t, '[\s,|(–-]+(?:(?:net\s+)?(?:weight|wt|qty|quantity)\s*' || case when p_food then '[:.–-]*' else '[:–-]' end
                         || '|(?:pack|set|box|combo) of\s*[:.–-]*)\s*$', '', 'i');
  t := regexp_replace(regexp_replace(regexp_replace(t, '\s+', ' ', 'g'), '\(\s*\)', '', 'g'), '\s+,', ',', 'g');
  t := btrim(regexp_replace(t, '^[\s,:|&–-]+|[\s,:|&–-]+$', '', 'g'));
  return case when length(t) >= 3 then t else p_name end;
end $$;

create function public._tidy_listing_name() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  new.name := public._tidy_name(new.name, new.product_type = 'food');
  return new;
end $$;
-- named to run before the other BEFORE triggers that read the name (they run in alphabetical order)
create trigger products_a_tidy_name before insert or update of name on public.products
  for each row execute function public._tidy_listing_name();

-- ------------------------------------------------------------------ 3. what the gate knows
alter table public.products
  add column held_for text[],
  add column held_at timestamptz,
  add column quality_ok text;
comment on column public.products.held_for is 'D-233: why the listing cannot be on the store (_listing_problems); a paused one with held_at was taken off by the gate and comes back by itself';
comment on column public.products.quality_ok is 'D-233: an admin said it is right; the fingerprint of the words and weights they saw';
create index products_held_idx on public.products (held_at desc) where held_for is not null;
create index products_live_name_idx on public.products (lower(name)) where status = 'live';

-- The limits, in one row an admin may change (SQL editor; none is a price: they only decide what a person looks at first).
create table public.quality_settings (
  id integer primary key default 1 check (id = 1),
  food_max_cents integer not null default 15000 check (food_max_cents > 0),
  other_max_cents integer not null default 40000 check (other_max_cents > 0),
  per_kg_low numeric not null default 10 check (per_kg_low > 1),
  per_kg_high numeric not null default 15 check (per_kg_high > 1),
  hold_meat boolean not null default true,
  -- D-236: only listings finance checked (product_checks) are on the store; on once a sheet was read (20261224090200)
  checked_only boolean not null default false,
  -- a pass may hold at most this share of the live listings (and always 50) before it stops
  max_hold_pct numeric not null default 4 check (max_hold_pct between 0 and 100),
  pass_after uuid,
  pass_held uuid[] not null default '{}',
  pass_back uuid[] not null default '{}',
  pass_done_at timestamptz,
  stopped_at timestamptz,
  stopped_note text,
  created_at timestamptz not null default now()
);
insert into public.quality_settings (id) values (1);
alter table public.quality_settings enable row level security;
revoke all on public.quality_settings from anon, authenticated;
grant select, update on public.quality_settings to authenticated;
create policy admin_all on public.quality_settings to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- D-236: the listings finance checked (its sheets, or an admin's approval in Check before live). A table of its own: marking
-- 15,000 listings on `products` would rewrite every one of them.
create table public.product_checks (
  product_id uuid primary key references public.products (id) on delete cascade,
  -- on finance's sheets (their prices were read one by one), not only approved by an admin here
  by_sheet boolean not null default false,
  checked_at timestamptz not null default now()
);
alter table public.product_checks enable row level security;
revoke all on public.product_checks from anon, authenticated;
grant select on public.product_checks to authenticated;
create policy admin_read on public.product_checks for select to authenticated using ((select public.is_admin()));

-- Each food category's middle shop price a kilo, worked out before each pass.
create table public.quality_bands (
  category_id uuid primary key references public.categories (id) on delete cascade,
  per_kg_paise integer not null check (per_kg_paise > 0),
  listings integer not null
);
alter table public.quality_bands enable row level security;
revoke all on public.quality_bands from anon, authenticated;
grant select on public.quality_bands to authenticated;
create policy admin_read on public.quality_bands for select to authenticated using ((select public.is_admin()));

create function public._refresh_quality_bands() returns void
language sql security definer set search_path = public, pg_temp as $$
  insert into public.quality_bands as b (category_id, per_kg_paise, listings)
  select p.category_id,
         greatest(percentile_cont(0.5) within group (order by v.shop_price_paise * 1000.0 / v.weight_g), 1)::integer,
         count(distinct p.id)::integer
    from public.products p join public.product_variants v on v.product_id = p.id and v.is_active
   where p.status = 'live' and p.product_type = 'food' and not p.is_placeholder
     and v.shop_price_paise > 0 and v.weight_g > 0
   group by p.category_id
  having count(distinct p.id) >= 30
  on conflict (category_id) do update set per_kg_paise = excluded.per_kg_paise, listings = excluded.listings
    -- a middle that halved or doubled overnight is a bad import, not a market: the old one stays
    where excluded.per_kg_paise between b.per_kg_paise / 2 and b.per_kg_paise * 2;
$$;

-- ------------------------------------------------------------------ 4. the one judge
-- Why a listing cannot be on the store; empty = nothing found. A weight a person weighed or typed is never doubted.
--   nutrient    its weight is a nutrient claim's number ("5g Protein" sold as 5 g)
--   weight      an option's own words state another weight ("113 g" weighed as 1 g). The name alone is not proof: a listing named
--               "… 500 g" whose option is "1 kg" is right (675 such options on 2026-12-23)
--   per_kilo    its shop price a kilo is far outside its category's (a 37.5 kg sweet); salt, hing and saffron excepted
--   price       dearer than anyone would believe: a person looks first, unless finance has (product_checks.by_sheet, D-236): one 10 kg option
--               of 103 foods it checked passes the line
--   shop_name   a shop's name in the words customers read (D-003): the one that cannot be approved, only fixed
--   meat        meat or poultry, which US customs refuses from India without its own clearance; a masala for meat is not meat
--   not_food    a dog chew or garden seeds filed as food (so never in a recipe's kit either)
--   not_checked  finance has not checked it (D-236, while quality_settings.checked_only is on)
--   duplicate   another live listing has the same name, options and price: refused before it goes up; one already up stays
--               (the nightly live audit counts them)
create function public._listing_problems(p public.products) returns text[]
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  s public.quality_settings;
  v_food boolean := p.product_type = 'food';
  v_name text := lower(p.name);
  v_words text;
  v_claims numeric[];
  v_mid integer;
  v_sheet boolean := (select c.by_sheet from public.product_checks c where c.product_id = p.id);   -- null: not checked
  v_bad text[] := '{}';
  v record;
begin
  select * into s from public.quality_settings where id = 1;
  if v_food then
    v_claims := public._nutrient_grams(p.name);
    select b.per_kg_paise into v_mid from public.quality_bands b where b.category_id = p.category_id;
  end if;
  for v in
    select x.label, x.weight_g, x.shop_price_paise, coalesce(x.price_cents, p.price_cents) as cents,
           coalesce(x.weight_source in ('weighed', 'admin'), false) as by_hand, x.options ->> 'pack' as pack
      from public.product_variants x where x.product_id = p.id and x.is_active
  loop
    if not coalesce(v_sheet, false) and v.cents > (case when v_food then s.food_max_cents else s.other_max_cents end) then
      v_bad := v_bad || 'price'::text;
    end if;
    if v_food and v.weight_g is not null and not v.by_hand then
      if v.weight_g = any (v_claims) and coalesce(public._words_grams(p.name), 0) <> v.weight_g then
        v_bad := v_bad || 'nutrient'::text;
      else
        if abs(v.weight_g - public._words_grams(v.label)) > greatest(public._words_grams(v.label) * 0.12, 2) then
          v_bad := v_bad || 'weight'::text;
        end if;
        if v_mid is not null and v.shop_price_paise > 0
           and v_name !~ '\m(salt|namak|hing|asafoetida|saffron|kesar|zafran)\M'
           and (v.shop_price_paise * 1000.0 / v.weight_g > v_mid * s.per_kg_high
                or v.shop_price_paise * 1000.0 / v.weight_g < v_mid / s.per_kg_low) then
          v_bad := v_bad || 'per_kilo'::text;
        end if;
      end if;
    end if;
  end loop;

  select concat_ws(' ', p.name, p.summary, p.description, p.story, p.craft, string_agg(x.label, ' ')) into v_words
    from public.product_variants x where x.product_id = p.id and x.is_active;
  if v_words ~* '\m(amazon|flipkart|myntra|ajio|meesho|nykaa|blinkit|zepto|instamart|bigbasket|jiomart|snapdeal)\M' then
    v_bad := v_bad || 'shop_name'::text;
  end if;

  if s.checked_only and v_sheet is null then
    v_bad := v_bad || 'not_checked'::text;
  end if;

  if v_food then
    if s.hold_meat and public._is_meat(p.name, p.attributes ->> 'ingredients') then
      v_bad := v_bad || 'meat'::text;
    end if;
    if v_name ~ '\m(dogs?|cats?|pupp(y|ies)|pets?) (chews?|treats?|foods?|biscuits?)\M|\m(seeds? for (sowing|planting|gardening)|(sowing|gardening|germination) seeds?|live plants?|saplings?|shampoo|detergent|agarbatti|incense)\M' then
      v_bad := v_bad || 'not_food'::text;
    end if;
  end if;

  if p.product_type in ('food', 'home') and exists (
       select 1 from public.products o
        where o.status = 'live' and lower(o.name) = v_name and o.id <> p.id and o.product_type = p.product_type
          and o.price_cents = p.price_cents and not o.is_placeholder
          and (select array_agg(lower(a.label) order by lower(a.label)) from public.product_variants a where a.product_id = o.id and a.is_active)
              is not distinct from
              (select array_agg(lower(b.label) order by lower(b.label)) from public.product_variants b where b.product_id = p.id and b.is_active)) then
    v_bad := v_bad || 'duplicate'::text;
  end if;
  return coalesce((select array_agg(distinct x order by x) from unnest(v_bad) x), '{}');
end $$;

create function public._is_meat(p_name text, p_ingredients text) returns boolean
language sql immutable parallel safe set search_path = public, pg_temp as $$
  with n as (select regexp_replace(lower(coalesce(p_name, '')), 'non[- ]?veg(etarian)?', ' ', 'g') as t,
                    lower(coalesce(p_ingredients, '')) as i)
  select (t ~ '\m(chicken|mutton|lamb|beef|pork|bacon|ham|sausages?|salami|keema|kheema|duck|gosht)\M'
          and t !~ '\m(veg|vegetarian|vegan|soya|soy|mock|plant[- ]based|jackfruit)\M'
          and (t ~ '\m(pickle|achar|pachadi|soup|jerky|curry cuts?|boneless|minced|nuggets?)\M'
               or t !~ '\m(masalas?|masale|spices?|seasoning|rub|marinade|marination|marinate|powder|podi|flavou?r(ed)?|mix)\M'))
      or i ~ '\m(chicken|mutton|lamb|beef|pork|bacon|poultry)( (meat|fat|extract|powder|broth|stock))?\M'
    from n;
$$;

-- What an approval covers: these problems on these words and weights. Any of them changing asks again; a price moving with the
-- rupee does not.
create function public._quality_print(p public.products, p_problems text[]) returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select md5(concat_ws('|', array_to_string(p_problems, ','), p.name,
    (select string_agg(concat_ws(':', v.label, v.weight_g, v.net_qty), ',' order by v.id)
       from public.product_variants v where v.product_id = p.id and v.is_active)));
$$;

-- The problems that still stand: none when an admin approved exactly these (a shop's name is never approved, D-003).
create function public._standing_problems(p public.products) returns text[]
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  v_bad text[] := public._listing_problems(p);
begin
  if cardinality(v_bad) > 0 and not ('shop_name' = any (v_bad)) and p.quality_ok = public._quality_print(p, v_bad) then
    return '{}';
  end if;
  return v_bad;
end $$;

create function public._problem_words(p_problems text[]) returns text
language sql immutable parallel safe set search_path = public, pg_temp as $$
  select string_agg(case x
    when 'nutrient' then 'its weight is a nutrient claim, not the pack'
    when 'weight' then 'an option''s own words state another weight'
    when 'per_kilo' then 'its price a kilo is far from its category''s'
    when 'price' then 'it costs more than the limit for its type'
    when 'shop_name' then 'its words name a shop'
    when 'meat' then 'it is meat or poultry'
    when 'not_food' then 'it is not food'
    when 'not_checked' then 'finance has not checked it'
    when 'duplicate' then 'another live listing is the same'
    else x end, '; ') from unnest(p_problems) x;
$$;

-- ------------------------------------------------------------------ 5. holding, and putting back
-- Tells the website which pages lost or got back a listing (they are cached for a day): their addresses, and the recipes
-- whose kits hold them; more than 100 listings: the whole store once. Quiet where the timer's secrets are not set (local, tests).
create function public._listings_moved(p_ids uuid[]) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select case when cardinality(p_ids) > 100 then '{"all": true}'::jsonb else jsonb_build_object(
    'pages', coalesce((select jsonb_agg(jsonb_build_object('region', r.slug, 'slug', p.slug))
                         from public.products p left join public.regions r on r.id = p.region_id where p.id = any (p_ids)), '[]'::jsonb),
    'recipes', coalesce((select jsonb_agg(distinct x.slug)
                           from public.recipes x join public.recipe_ingredients i on i.recipe_id = x.id
                          where x.status = 'live' and i.product_id = any (p_ids)), '[]'::jsonb)) end;
$$;

create function public._kick_listings_moved(p_ids uuid[]) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_url text;
  v_secret text;
begin
  if coalesce(cardinality(p_ids), 0) = 0 or not exists (select 1 from pg_extension where extname = 'pg_net') then
    return;
  end if;
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'iwc_site_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'iwc_outbox_secret';
  if v_url is null or v_secret is null then return; end if;
  perform net.http_post(
    url := rtrim(v_url, '/') || '/api/internal/listings-moved',
    headers := jsonb_build_object('Authorization', 'Bearer ' || v_secret, 'Content-Type', 'application/json'),
    body := public._listings_moved(p_ids));
exception when undefined_table or invalid_schema_name then
  return;
end $$;

-- Judges these listings: a live one with a problem is held; a held one without comes back; a draft only learns why it
-- would be refused. p_most: hold none and answer 'stopped' when more than this many would go.
create function public._judge_listings(p_ids uuid[], p_most integer default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.products;
  v_bad text[];
  v_hold jsonb := '{}';
  v_held uuid[] := '{}';
  v_back uuid[] := '{}';
  v_id uuid;
begin
  for p in select * from public.products x
            where x.id = any (p_ids) and not x.is_placeholder and not x.is_us_stock and x.status <> 'archived'
              and (x.status <> 'paused' or x.held_at is not null)
            order by x.id
  loop
    v_bad := public._standing_problems(p);
    if p.status <> 'draft' then v_bad := array_remove(v_bad, 'duplicate'); end if;
    if p.status = 'live' then
      if cardinality(v_bad) > 0 then v_hold := v_hold || jsonb_build_object(p.id::text, to_jsonb(v_bad)); end if;
    elsif p.status = 'paused' and cardinality(v_bad) = 0 then
      begin
        update public.products set status = 'live' where id = p.id;
        v_back := v_back || p.id;
      exception when check_violation then
        null;   -- another gate still refuses it (no weight yet): it stays held
      end;
    elsif p.held_for is distinct from nullif(v_bad, '{}') then
      update public.products set held_for = nullif(v_bad, '{}') where id = p.id;
    end if;
  end loop;
  if p_most is not null and (select count(*) from jsonb_object_keys(v_hold)) > p_most then
    return jsonb_build_object('stopped', true, 'would_hold', (select count(*) from jsonb_object_keys(v_hold)),
                              'held', '[]'::jsonb, 'back', to_jsonb(v_back));
  end if;
  for v_id in select k::uuid from jsonb_object_keys(v_hold) k order by k loop
    update public.products
       set status = 'paused', held_at = now(),
           held_for = array(select jsonb_array_elements_text(v_hold -> v_id::text))
     where id = v_id;
    v_held := v_held || v_id;
  end loop;
  return jsonb_build_object('stopped', false, 'held', to_jsonb(v_held), 'back', to_jsonb(v_back));
end $$;

-- As 20261212090000 (D-129, D-221), then the gate: the one door to 'live'.
create or replace function public._weight_before_live() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_missing text;
  v_bad text[];
begin
  if new.status = 'live' and (tg_op = 'INSERT' or old.status is distinct from 'live')
     and not new.is_placeholder and not new.is_us_stock then
    select string_agg(v.label, ', ' order by v.sort_order, v.label) into v_missing
      from public.product_variants v
     where v.product_id = new.id and v.is_active and v.weight_g is null;
    if v_missing is not null then
      raise exception 'weight_missing: % has no weight for %: its price would rest on a guess (D-129)',
        new.name, left(v_missing, 120) using errcode = '23514';
    end if;
    -- on publish (draft to live, as every path does): a listing inserted live has no options yet to judge; the options'
    -- own trigger judges it as they arrive
    if tg_op = 'UPDATE' then
      if new.product_type = 'food' and public._food_weight_shown(new.id, new.name) is null then
        raise exception 'weight_missing: % shows no weight: an estimate is not shown, so read it from the label or the shop, or type it (D-221)',
          new.name using errcode = '23514';
      end if;
      v_bad := public._standing_problems(new);
      if old.status = 'paused' then v_bad := array_remove(v_bad, 'duplicate'); end if;
      if cardinality(v_bad) > 0 then
        raise exception 'quality_held: %: % (Products, Check before live, D-233)', left(new.name, 80), public._problem_words(v_bad)
          using errcode = '23514';
      end if;
    end if;
  end if;
  -- on the store, or put away by a person: nothing is held any more
  if tg_op = 'UPDATE' and new.status is distinct from old.status and new.status <> 'paused' then
    new.held_at := null;
    if new.status in ('live', 'archived') then new.held_for := null; end if;
  end if;
  return new;
end $$;
revoke all on function public._weight_before_live() from public, anon, authenticated;

-- A change to the options or the words of a listing on the store (or held) is judged when the statement is done, prices
-- worked out. Stock and price moves alone are not: they cannot make a listing untrue (a price past the limit does count).
create function public._judge_after_options() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_ids uuid[];
  r jsonb;
begin
  if tg_op = 'INSERT' then
    select array_agg(distinct p.id) into v_ids
      from new_rows n join public.products p on p.id = n.product_id
     where p.status = 'live' or p.held_at is not null;
  else
    select array_agg(distinct p.id) into v_ids
      from new_rows n join old_rows o on o.id = n.id join public.products p on p.id = n.product_id
      cross join public.quality_settings s
     where (p.status = 'live' or p.held_at is not null)
       and ((n.weight_g, n.weight_source, n.label, n.net_qty, n.is_active, n.shop_price_paise)
              is distinct from (o.weight_g, o.weight_source, o.label, o.net_qty, o.is_active, o.shop_price_paise)
            or (n.price_cents is distinct from o.price_cents
                and greatest(n.price_cents, o.price_cents)
                    > case when p.product_type = 'food' then s.food_max_cents else s.other_max_cents end));
  end if;
  if v_ids is not null then
    r := public._judge_listings(v_ids);
    perform public._kick_listings_moved(array(select jsonb_array_elements_text((r -> 'held') || (r -> 'back'))::uuid));
  end if;
  return null;
end $$;
create trigger product_variants_judge_new after insert on public.product_variants
  referencing new table as new_rows for each statement execute function public._judge_after_options();
create trigger product_variants_judge after update on public.product_variants
  referencing new table as new_rows old table as old_rows for each statement execute function public._judge_after_options();

create function public._judge_after_words() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_ids uuid[];
  r jsonb;
begin
  select array_agg(n.id) into v_ids
    from new_rows n join old_rows o on o.id = n.id
   where (n.status = 'live' or n.held_at is not null)
     and (n.name, n.summary, n.description, n.story, n.craft, n.category_id, n.product_type, n.attributes ->> 'ingredients')
           is distinct from
         (o.name, o.summary, o.description, o.story, o.craft, o.category_id, o.product_type, o.attributes ->> 'ingredients');
  if v_ids is not null then
    r := public._judge_listings(v_ids);
    perform public._kick_listings_moved(array(select jsonb_array_elements_text((r -> 'held') || (r -> 'back'))::uuid));
  end if;
  return null;
end $$;
create trigger products_judge after update on public.products
  referencing new table as new_rows old table as old_rows for each statement execute function public._judge_after_words();

-- ------------------------------------------------------------------ 6. the nightly pass
create function public._quality_start() returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform public._refresh_quality_bands();
  update public.quality_settings
     set pass_after = '00000000-0000-0000-0000-000000000000', pass_held = '{}', pass_back = '{}' where id = 1;
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('iwc-quality-step', '* * * * *', 'select public._quality_step()');
  end if;
end $$;

create function public._quality_step(p_limit integer default 1000) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  s public.quality_settings;
  v_ids uuid[];
  v_most integer;
  r jsonb;
begin
  select * into s from public.quality_settings where id = 1 for update;
  if s.pass_after is not null then
    select array_agg(id order by id) into v_ids
      from (select id from public.products
             where id > s.pass_after and not is_placeholder and (status in ('live', 'draft') or held_at is not null)
             order by id limit p_limit) x;
  end if;
  if v_ids is not null then
    -- the share is of the store as the pass found it: what it already held still counts
    v_most := greatest(50, ((select count(*) from public.products where status = 'live' and not is_placeholder)
                            + cardinality(s.pass_held)) * s.max_hold_pct / 100)::integer - cardinality(s.pass_held);
    r := public._judge_listings(v_ids, greatest(v_most, 0));
    if (r ->> 'stopped')::boolean then
      -- a rule or an import gone wrong would empty the store: hold no more, and tell a person
      insert into public.admin_error_events (event, context)
      values ('quality.pass_stopped', jsonb_build_object('held', cardinality(s.pass_held), 'would_hold_next', r -> 'would_hold'));
      update public.quality_settings
         set stopped_at = now(), pass_after = null,
             stopped_note = format('The nightly check stopped after holding %s listings: the next %s would have passed the limit',
                                   cardinality(s.pass_held), r ->> 'would_hold')
       where id = 1;
      v_ids := null;
    else
      update public.quality_settings
         set pass_after = v_ids[array_length(v_ids, 1)],
             pass_held = pass_held || array(select jsonb_array_elements_text(r -> 'held')::uuid),
             pass_back = pass_back || array(select jsonb_array_elements_text(r -> 'back')::uuid)
       where id = 1;
      return cardinality(v_ids);
    end if;
  elsif s.pass_after is not null then
    update public.quality_settings set pass_after = null, pass_done_at = now(), stopped_at = null, stopped_note = null where id = 1;
  end if;
  -- the pass is over: the timer goes, and the store's pages are refreshed once
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'iwc-quality-step';
  end if;
  if s.pass_after is not null then
    perform public._kick_listings_moved(s.pass_held || s.pass_back);
  end if;
  return 0;
end $$;

-- ------------------------------------------------------------------ 7. the admin's side
create function public.admin_quality_held(p_offset integer default 0, p_limit integer default 50) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'total', (select count(*) from public.products where held_for is not null and status in ('paused', 'draft')),
    'off_store', (select count(*) from public.products where held_at is not null and status = 'paused'),
    'stopped', (select stopped_note from public.quality_settings where id = 1),
    'rows', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', p.id, 'name', p.name, 'status', p.status, 'product_type', p.product_type, 'category', c.name,
               'price_cents', p.price_cents, 'held_for', to_jsonb(p.held_for), 'held_at', p.held_at,
               'variants', coalesce((select jsonb_agg(jsonb_build_object(
                                       'id', v.id, 'label', v.label, 'weight_g', v.weight_g, 'weight_source', v.weight_source,
                                       'weight_note', v.weight_note, 'price_cents', coalesce(v.price_cents, p.price_cents),
                                       'shop_price_paise', v.shop_price_paise) order by v.sort_order, v.label)
                                from public.product_variants v where v.product_id = p.id and v.is_active), '[]'::jsonb))
               order by p.held_at desc nulls last, p.id)
        from (select * from public.products
               where held_for is not null and status in ('paused', 'draft')
               order by held_at desc nulls last, id
               offset greatest(p_offset, 0) limit least(greatest(p_limit, 0), 200)) p
        join public.categories c on c.id = p.category_id), '[]'::jsonb));
end $$;
revoke all on function public.admin_quality_held(integer, integer) from public, anon;
grant execute on function public.admin_quality_held(integer, integer) to authenticated;

-- "It is right": back on the store, until its words or weights change. A shop's name has to be taken out instead.
create function public.admin_quality_approve(p_ids uuid[]) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.products;
  v_live uuid[] := '{}';
  v_refused text[] := '{}';
begin
  if not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  if coalesce(cardinality(p_ids), 0) not between 1 and 200 then
    raise exception 'ids_invalid' using errcode = 'P0001';
  end if;
  for p in select * from public.products where id = any (p_ids) and held_for is not null and status in ('paused', 'draft') loop
    begin
      insert into public.product_checks (product_id) values (p.id) on conflict do nothing;
      update public.products x set quality_ok = public._quality_print(p, public._listing_problems(p)) where x.id = p.id;
      update public.products x set status = 'live', published_at = coalesce(x.published_at, now()) where x.id = p.id;
      v_live := v_live || p.id;
    exception when check_violation then
      v_refused := v_refused || left(sqlerrm, 200);
    end;
  end loop;
  return jsonb_build_object('live', to_jsonb(v_live), 'refused', to_jsonb(v_refused));
end $$;
revoke all on function public.admin_quality_approve(uuid[]) from public, anon;
grant execute on function public.admin_quality_approve(uuid[]) to authenticated;

-- Everything internal stays internal: no caller but the functions above.
do $$
declare
  f text;
begin
  foreach f in array array['_judge_listings(uuid[], integer)', '_judge_after_options()', '_judge_after_words()',
                           '_quality_start()', '_quality_step(integer)', '_refresh_quality_bands()', '_kick_listings_moved(uuid[])', '_listings_moved(uuid[])',
                           '_listing_problems(public.products)', '_standing_problems(public.products)',
                           '_quality_print(public.products, text[])', '_tidy_listing_name()', '_tidy_name(text, boolean)',
                           '_nutrient_re(text)', '_without_nutrients(text)', '_nutrient_grams(text)', '_unit_grams(numeric, text)',
                           '_words_grams(text)', '_name_weight(text)', '_is_meat(text, text)', '_problem_words(text[])'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
end $$;

-- ------------------------------------------------------------------ 8. today's listings
-- The names the repair is certain about, then the first pass (the timer, 1,000 a minute).
update public.products set name = name
 where status <> 'archived' and public._tidy_name(name, product_type = 'food') is distinct from name;
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('iwc-quality', '20 4 * * *', 'select public._quality_start()');
  end if;
  perform public._quality_start();
end $$;

notify pgrst, 'reload schema';
