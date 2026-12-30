-- D-255 (founder 2026-12-30): every country IWC sells in sees prices in its own currency, and the daily rate check keeps
-- every rate up to date. Prices stay worked out and charged in US dollars; these are only the rates they are shown at.
-- Seeded with Frankfurter's rates of 2026-12-29/30 (central banks, blended; dated the day this runs), each compared that day with a second source.
-- Left in US dollars: countries that use the dollar, and five where the rate cannot be trusted yet: Botswana, Ghana and
-- Seychelles (the two sources differ by 2 to 3%), Eritrea and Turkmenistan (a fixed official rate).
-- Size: one table of 123 short rows, one short column on 246; a daily update of those rows; no page-cache writes (a
-- shopper's browser asks for its one rate, kept by the CDN an hour, so a new rate never rebuilds a page).

create table public.fx_rates (
  currency text primary key check (currency ~ '^[A-Z]{3}$'),
  prefix text not null check (length(prefix) between 1 and 6),        -- what stands before the figure: ₱, €, KES
  digits smallint not null default 2 check (digits in (0, 2, 3)),      -- decimals shown; none where a unit is under a US cent
  per_usd numeric(16, 6) not null check (per_usd > 0),
  rate_at timestamptz not null default now(),
  held numeric(16, 6),                                                 -- a rate refused for jumping, shown to the admin
  held_at timestamptz
);
comment on table public.fx_rates is
  'D-255: units of each currency per US dollar, for the prices shown abroad. Written daily by set_fx_rates. Display only.';
alter table public.fx_rates enable row level security;
create policy admin_read on public.fx_rates for select to authenticated using ((select public.is_admin()));
revoke all on public.fx_rates from anon, authenticated;
grant select on public.fx_rates to authenticated, service_role;  -- RLS: the admin

insert into public.fx_rates (currency, prefix, digits, per_usd) values
  ('AED', 'AED', 2, 3.6725),
  ('ALL', 'ALL', 0, 83.68),
  ('AMD', 'AMD', 0, 356.64),
  ('AOA', 'AOA', 0, 918.56),
  ('ARS', 'ARS', 0, 1629.23),
  ('AUD', 'A$', 2, 1.5374),
  ('AWG', 'AWG', 2, 1.791),
  ('AZN', 'AZN', 2, 1.7001),
  ('BAM', 'BAM', 2, 1.8348),
  ('BBD', 'BBD', 2, 2),
  ('BDT', 'BDT', 0, 125.29),
  ('BHD', 'BHD', 3, 0.376),
  ('BIF', 'BIF', 0, 3017.03),
  ('BMD', 'BMD', 2, 1),
  ('BND', 'BND', 2, 1.3002),
  ('BOB', 'BOB', 2, 11.6864),
  ('BRL', 'R$', 2, 5.6782),
  ('BSD', 'BSD', 2, 1),
  ('BTN', 'BTN', 2, 93.48),
  ('BZD', 'BZD', 2, 2),
  ('CAD', 'CA$', 2, 1.4387),
  ('CHF', 'CHF', 2, 0.86638),
  ('CLP', 'CLP', 0, 1022.77),
  ('CNY', 'CN¥', 2, 6.6709),
  ('COP', 'COP', 0, 3416.59),
  ('CRC', 'CRC', 0, 446.43),
  ('CVE', 'CVE', 0, 103.44),
  ('CZK', 'CZK', 2, 23.012),
  ('DJF', 'DJF', 0, 177.72),
  ('DKK', 'DKK', 2, 7.0142),
  ('DOP', 'DOP', 2, 61.534),
  ('DZD', 'DZD', 0, 140.32),
  ('EGP', 'EGP', 2, 53.808),
  ('ETB', 'ETB', 0, 161.85),
  ('EUR', '€', 2, 0.93814),
  ('FJD', 'FJD', 2, 2.3221),
  ('FKP', 'FKP', 2, 0.78255),
  ('GBP', '£', 2, 0.78319),
  ('GEL', 'GEL', 2, 2.5852),
  ('GIP', 'GIP', 2, 0.79133),
  ('GMD', 'GMD', 2, 74.065),
  ('GNF', 'GNF', 0, 8979),
  ('GTQ', 'GTQ', 2, 7.6641),
  ('GYD', 'GYD', 0, 211.17),
  ('HKD', 'HK$', 2, 7.8441),
  ('HNL', 'HNL', 2, 26.846),
  ('HUF', 'HUF', 0, 342.66),
  ('IDR', 'IDR', 0, 18458),
  ('ILS', '₪', 2, 3.321),
  ('ISK', 'ISK', 0, 127.1),
  ('JMD', 'JMD', 0, 157.73),
  ('JOD', 'JOD', 3, 0.709),
  ('JPY', '¥', 0, 162.71),
  ('KES', 'KES', 0, 129.89),
  ('KGS', 'KGS', 2, 87.48),
  ('KHR', 'KHR', 0, 4084.66),
  ('KMF', 'KMF', 0, 461.53),
  ('KWD', 'KWD', 3, 0.31142),
  ('KYD', 'KYD', 2, 0.83698),
  ('KZT', 'KZT', 0, 453.31),
  ('LAK', 'LAK', 0, 22509),
  ('LKR', 'LKR', 0, 333.91),
  ('LRD', 'LRD', 0, 161.17),
  ('LSL', 'LSL', 2, 17.8449),
  ('MAD', 'MAD', 2, 10.287),
  ('MDL', 'MDL', 2, 18.7576),
  ('MGA', 'MGA', 0, 4619.1),
  ('MKD', 'MKD', 2, 57.785),
  ('MNT', 'MNT', 0, 3626.22),
  ('MOP', 'MOP', 2, 8.0794),
  ('MRU', 'MRU', 2, 40.949),
  ('MUR', 'MUR', 2, 47.451),
  ('MVR', 'MVR', 2, 15.4079),
  ('MWK', 'MWK', 0, 1734.05),
  ('MXN', 'MX$', 2, 19.901),
  ('MYR', 'MYR', 2, 4.1599),
  ('MZN', 'MZN', 2, 63.801),
  ('NAD', 'NAD', 2, 17.8449),
  ('NGN', 'NGN', 0, 1393.75),
  ('NOK', 'NOK', 2, 9.9783),
  ('NPR', 'NPR', 0, 149.75),
  ('NZD', 'NZ$', 2, 1.8611),
  ('OMR', 'OMR', 3, 0.3845),
  ('PEN', 'PEN', 2, 3.5004),
  ('PGK', 'PGK', 2, 4.5276),
  ('PHP', '₱', 2, 64.265),
  ('PLN', 'PLN', 2, 4.1615),
  ('PYG', 'PYG', 0, 6245),
  ('QAR', 'QAR', 2, 3.64),
  ('RON', 'RON', 2, 5.0203),
  ('RSD', 'RSD', 0, 110.26),
  ('RWF', 'RWF', 0, 1479.31),
  ('SAR', 'SAR', 2, 3.75),
  ('SBD', 'SBD', 2, 8.137),
  ('SEK', 'SEK', 2, 10.5387),
  ('SGD', 'S$', 2, 1.3002),
  ('SHP', 'SHP', 2, 0.78255),
  ('SLE', 'SLE', 2, 23.575),
  ('SRD', 'SRD', 2, 37.396),
  ('STN', 'STN', 2, 22.984),
  ('SZL', 'SZL', 2, 17.8449),
  ('THB', 'THB', 2, 33.987),
  ('TJS', 'TJS', 2, 9.2388),
  ('TND', 'TND', 3, 3.1298),
  ('TOP', 'TOP', 2, 2.4653),
  ('TRY', 'TRY', 2, 51.682),
  ('TTD', 'TTD', 2, 6.7677),
  ('TWD', 'NT$', 2, 33.031),
  ('TZS', 'TZS', 0, 2804.27),
  ('UAH', 'UAH', 2, 45.123),
  ('UGX', 'UGX', 0, 4320.65),
  ('UYU', 'UYU', 2, 41.389),
  ('UZS', 'UZS', 0, 12178),
  ('VND', '₫', 0, 25993),
  ('VUV', 'VUV', 0, 122.39),
  ('WST', 'WST', 2, 2.8468),
  ('XAF', 'FCFA', 0, 615.38),
  ('XCD', 'EC$', 2, 2.7),
  ('XCG', 'XCG', 2, 1.8021),
  ('XOF', 'F CFA', 0, 615.38),
  ('XPF', 'CFPF', 0, 112.13),
  ('ZAR', 'ZAR', 2, 17.8449),
  ('ZMW', 'ZMW', 2, 22.795);

alter table public.ship_countries add column currency text references public.fx_rates (currency);
comment on column public.ship_countries.currency is
  'D-255: the currency its shoppers see prices in; null = US dollars (it uses them, or its rate cannot be trusted).';

update public.ship_countries c set currency = v.currency
  from (values
  ('AED', 'AE'),
  ('ALL', 'AL'),
  ('AMD', 'AM'),
  ('AOA', 'AO'),
  ('ARS', 'AR'),
  ('AUD', 'AU CX CC KI NR NF TV'),
  ('AWG', 'AW'),
  ('AZN', 'AZ'),
  ('BAM', 'BA'),
  ('BBD', 'BB'),
  ('BDT', 'BD'),
  ('BHD', 'BH'),
  ('BIF', 'BI'),
  ('BMD', 'BM'),
  ('BND', 'BN'),
  ('BOB', 'BO'),
  ('BRL', 'BR'),
  ('BSD', 'BS'),
  ('BTN', 'BT'),
  ('BZD', 'BZ'),
  ('CAD', 'CA'),
  ('CHF', 'LI CH'),
  ('CLP', 'CL'),
  ('CNY', 'CN'),
  ('COP', 'CO'),
  ('CRC', 'CR'),
  ('CVE', 'CV'),
  ('CZK', 'CZ'),
  ('DJF', 'DJ'),
  ('DKK', 'DK FO GL'),
  ('DOP', 'DO'),
  ('DZD', 'DZ'),
  ('EGP', 'EG'),
  ('ETB', 'ET'),
  ('EUR', 'AX AD AT BE BG HR CY EE FI FR GF DE GR GP IE IT XK LV LT LU MT MQ YT MC ME NL PT RE PM BL MF SM SK SI ES VA'),
  ('FJD', 'FJ'),
  ('FKP', 'FK'),
  ('GBP', 'GG JE IM GB'),
  ('GEL', 'GE'),
  ('GIP', 'GI'),
  ('GMD', 'GM'),
  ('GNF', 'GN'),
  ('GTQ', 'GT'),
  ('GYD', 'GY'),
  ('HKD', 'HK'),
  ('HNL', 'HN'),
  ('HUF', 'HU'),
  ('IDR', 'ID'),
  ('ILS', 'IL'),
  ('ISK', 'IS'),
  ('JMD', 'JM'),
  ('JOD', 'JO'),
  ('JPY', 'JP'),
  ('KES', 'KE'),
  ('KGS', 'KG'),
  ('KHR', 'KH'),
  ('KMF', 'KM'),
  ('KWD', 'KW'),
  ('KYD', 'KY'),
  ('KZT', 'KZ'),
  ('LAK', 'LA'),
  ('LKR', 'LK'),
  ('LRD', 'LR'),
  ('LSL', 'LS'),
  ('MAD', 'MA EH'),
  ('MDL', 'MD'),
  ('MGA', 'MG'),
  ('MKD', 'MK'),
  ('MNT', 'MN'),
  ('MOP', 'MO'),
  ('MRU', 'MR'),
  ('MUR', 'MU'),
  ('MVR', 'MV'),
  ('MWK', 'MW'),
  ('MXN', 'MX'),
  ('MYR', 'MY'),
  ('MZN', 'MZ'),
  ('NAD', 'NA'),
  ('NGN', 'NG'),
  ('NOK', 'NO SJ'),
  ('NPR', 'NP'),
  ('NZD', 'CK NZ NU PN TK'),
  ('OMR', 'OM'),
  ('PEN', 'PE'),
  ('PGK', 'PG'),
  ('PHP', 'PH'),
  ('PLN', 'PL'),
  ('PYG', 'PY'),
  ('QAR', 'QA'),
  ('RON', 'RO'),
  ('RSD', 'RS'),
  ('RWF', 'RW'),
  ('SAR', 'SA'),
  ('SBD', 'SB'),
  ('SEK', 'SE'),
  ('SGD', 'SG'),
  ('SHP', 'SH'),
  ('SLE', 'SL'),
  ('SRD', 'SR'),
  ('STN', 'ST'),
  ('SZL', 'SZ'),
  ('THB', 'TH'),
  ('TJS', 'TJ'),
  ('TND', 'TN'),
  ('TOP', 'TO'),
  ('TRY', 'TR'),
  ('TTD', 'TT'),
  ('TWD', 'TW'),
  ('TZS', 'TZ'),
  ('UAH', 'UA'),
  ('UGX', 'UG'),
  ('UYU', 'UY'),
  ('UZS', 'UZ'),
  ('VND', 'VN'),
  ('VUV', 'VU'),
  ('WST', 'WS'),
  ('XAF', 'CM TD CG GQ GA'),
  ('XCD', 'AI AG DM GD MS KN LC VC'),
  ('XCG', 'CW SX'),
  ('XOF', 'BJ BF CI GW NE SN TG'),
  ('XPF', 'PF NC WF'),
  ('ZAR', 'ZA'),
  ('ZMW', 'ZM')
  ) v (currency, countries)
 where c.iso2 = any (string_to_array(v.countries, ' '));

-- A rate nobody refreshed for a week is not shown: that country sees US dollars until the check answers again.
create function public._fx_fresh(p_at timestamptz) returns boolean
language sql stable set search_path = public, pg_temp as $$
  select p_at > now() - interval '7 days';
$$;

-- The one rate a shopper's browser needs; null = US dollars there (or IWC does not sell there).
create function public.store_country_money(p_country text) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('currency', f.currency, 'prefix', f.prefix, 'digits', f.digits, 'rate', f.per_usd)
  from public.ship_countries c join public.fx_rates f on f.currency = c.currency
  where c.iso2 = upper(p_country) and c.open and c.inr_per_kg is not null and public._fx_fresh(f.rate_at);
$$;

-- As 20261129090000, plus what stands before its prices (null = US dollars), for Profile's list.
create or replace function public.store_countries() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('code', lower(c.iso2), 'name', c.name, 'prefix', f.prefix) order by c.name), '[]'::jsonb)
  from public.ship_countries c
  left join public.fx_rates f on f.currency = c.currency and public._fx_fresh(f.rate_at)
  where c.open and c.inr_per_kg is not null;
$$;

-- The daily check's answer, {"PHP": 64.26, …}: written by the website's timer route (service role) or the admin's Check
-- now. As set_send_home_rate: a rate 10% from one less than a week old is refused and kept in `held`, so one bad answer
-- never shows; a real move is taken once the last good rate is a week old. The others are still written.
create function public.set_fx_rates(p_rates jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_set text[];
  v_held text[];
  v_missing text[];
begin
  if coalesce(auth.role(), '') <> 'service_role' and not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rates) is distinct from 'object' then
    raise exception 'rates_invalid' using errcode = 'P0001';
  end if;

  with given as (
    select f.currency, round(a.rate, 6) as rate,
           public._fx_fresh(f.rate_at) and abs(a.rate - f.per_usd) / f.per_usd > 0.1 as jumped
      from public.fx_rates f
     cross join lateral (select case when jsonb_typeof(p_rates -> f.currency) = 'number'
                                     then (p_rates ->> f.currency)::numeric end as rate) a
     where a.rate between 0.000001 and 1000000000
  ), written as (
    update public.fx_rates f
       set per_usd = case when g.jumped then f.per_usd else g.rate end,
           rate_at = case when g.jumped then f.rate_at else now() end,
           held = case when g.jumped then g.rate end,
           held_at = case when g.jumped then now() end
      from given g
     where g.currency = f.currency
    returning f.currency, g.jumped
  )
  select array_agg(currency order by currency) filter (where not jumped), array_agg(currency order by currency) filter (where jumped)
    into v_set, v_held from written;
  select array_agg(f.currency order by f.currency) into v_missing from public.fx_rates f
   where not f.currency = any (coalesce(v_set, '{}') || coalesce(v_held, '{}'));

  -- TODO(D-255): drop with the columns when no installed app reads store_policy().fx
  update public.pricing_settings s
     set fx_usd_cad = (select per_usd from public.fx_rates where currency = 'CAD'),
         fx_usd_aud = (select per_usd from public.fx_rates where currency = 'AUD'),
         fx_usd_nzd = (select per_usd from public.fx_rates where currency = 'NZD'),
         fx_usd_sgd = (select per_usd from public.fx_rates where currency = 'SGD')
   where s.id = 1;

  return jsonb_build_object('set', coalesce(array_length(v_set, 1), 0), 'held', to_jsonb(coalesce(v_held, '{}')),
                            'missing', to_jsonb(coalesce(v_missing, '{}')));
end $$;

revoke all on function public._fx_fresh(timestamptz), public.store_country_money(text), public.set_fx_rates(jsonb)
  from public, anon, authenticated;
grant execute on function public.store_country_money(text) to anon, authenticated, service_role;
grant execute on function public.set_fx_rates(jsonb) to authenticated, service_role;  -- admin or the server

notify pgrst, 'reload schema';
