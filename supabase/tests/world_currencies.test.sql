-- D-255: each country's own currency, and the daily check that keeps every rate.
begin;
select tests.setup();

-- what the store hands a shopper's browser
set local role anon;
select tests.assert(
  (select m ->> 'currency' = 'PHP' and m ->> 'prefix' = '₱' and (m ->> 'digits')::int = 2 and (m ->> 'rate')::numeric between 40 and 90
   from public.store_country_money('ph') m),
  'the Philippines sees pesos');
select tests.assert(public.store_country_money('us') is null and public.store_country_money('ec') is null,
  'the US and a country that uses the dollar see US dollars');
select tests.assert(public.store_country_money('bw') is null and public.store_country_money('tm') is null,
  'a country whose rate cannot be trusted sees US dollars');
select tests.assert(public.store_country_money('kr') is null and public.store_country_money('zz') is null,
  'a closed or unknown country has none');
select tests.assert(
  (select count(*) = 1 from jsonb_array_elements(public.store_countries()) c where c ->> 'code' = 'ph' and c ->> 'prefix' = '₱'),
  'the list says what stands before a country''s prices');
reset role;

select tests.assert(
  (select count(*) = 215 and count(c.currency) = 196 from public.ship_countries c where c.open and c.inr_per_kg is not null),
  '196 of the 215 open countries have their own currency');
select tests.assert(
  not exists (select 1 from public.fx_rates f where not exists (select 1 from public.ship_countries c where c.currency = f.currency and c.open)),
  'every rate kept is some open country''s');

-- the daily check
select tests.assert_fails($$select public.set_fx_rates('{"PHP": 60}')$$, 'admin_only', 'only the admin or the server writes rates');
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
update public.fx_rates set per_usd = 60, rate_at = now() - interval '1 day', held = null, held_at = null where currency in ('PHP', 'EUR', 'JPY', 'KES');
select tests.assert(
  (select (x ->> 'set')::int = 1 and x -> 'held' = '["EUR"]' and x -> 'missing' @> '["JPY", "KES"]' and not x -> 'missing' @> '["PHP"]'
   from public.set_fx_rates('{"PHP": 61.5, "EUR": 90, "JPY": "broken", "KES": -4, "XXX": 5}') x),
  'a good rate is written, a jump held, a broken or missing one reported, an unknown one ignored');
select tests.assert(
  (select per_usd = 61.5 and held is null and rate_at = now() from public.fx_rates where currency = 'PHP')
  and (select per_usd = 60 and held = 90 and rate_at < now() from public.fx_rates where currency = 'EUR')
  and (select bool_and(per_usd = 60 and held is null) from public.fx_rates where currency in ('JPY', 'KES')),
  'and only the good one moved');
update public.fx_rates set rate_at = now() - interval '8 days' where currency = 'EUR';
select tests.assert(public.store_country_money('de') is null, 'a rate a week old is not shown: US dollars again');
select tests.assert((select (x ->> 'set')::int = 1 from public.set_fx_rates('{"EUR": 90}') x), 'and the next answer is then taken');
select tests.assert((select (m ->> 'rate')::numeric = 90 from public.store_country_money('de') m), 'and shown');
select public.set_fx_rates(jsonb_build_object('CAD', (select round(per_usd * 1.01, 4) from public.fx_rates where currency = 'CAD')));
select tests.assert(
  (select s.fx_usd_cad = round(f.per_usd, 4) from public.pricing_settings s, public.fx_rates f where s.id = 1 and f.currency = 'CAD'),
  'an app that still reads store_policy().fx gets the day''s rate');
rollback;
