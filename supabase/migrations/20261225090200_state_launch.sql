-- D-240 (founder, 2026-12-24, "State by state"): the state that opens next, and who wants to hear of a state's opening.
--
--  1. state_launch: one row: the state, its hour, and whether the site shows it. Off until an admin approves its words
--     (D-019), so this migration changes no page.
--  2. state_waitlist: an email and a state, given to hear of that state's opening and used for nothing else. Written only
--     through the website's rate-limited route; a link in the email and a button in Admin remove it; sign-ups are deleted
--     60 days after their email was sent (its way out must keep working for at least 30).
--  3. The opening's email: an admin queues it in batches, to who asked and, once a state and only when told to, to every past
--     customer too (founder, D-241); whoever takes the way out is in email_optouts and never gets one again; the outbox sends it. It needs the postal address US law asks of a
--     commercial email (CAN-SPAM), so without one in Settings nothing is queued.
-- What it costs: two small tables; one more cached read a day (store_launch, a few hundred bytes).

create table public.state_launch (
  id smallint primary key default 1 check (id = 1),
  region_id uuid references public.regions(id) on delete set null,
  opens_at timestamptz,
  shown boolean not null default false,
  words_approved_at timestamptz,
  updated_at timestamptz not null default now(),
  check (not shown or (region_id is not null and opens_at is not null and words_approved_at is not null))
);
insert into public.state_launch (id) values (1);
create trigger state_launch_set_updated_at before update on public.state_launch for each row execute function public.set_updated_at();
alter table public.state_launch enable row level security;
create policy admin_all on public.state_launch to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
revoke all on public.state_launch from anon, authenticated;
grant select, update on public.state_launch to authenticated;
grant all on public.state_launch to service_role;

create table public.state_waitlist (
  id uuid primary key default gen_random_uuid(),
  region_id uuid not null references public.regions(id) on delete cascade,
  email text not null check (email = lower(btrim(email)) and length(email) between 5 and 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  source text not null default 'asked' check (source in ('asked', 'customer')),   -- customer: added by an admin (D-241)
  consent text check (length(consent) between 5 and 300),   -- the words they agreed to
  leave_token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  emailed_at timestamptz,
  unique (region_id, email),
  check (source = 'customer' or consent is not null)
);
comment on table public.state_waitlist is 'D-240: who asked to hear when a state opens; for that one email only';
create index state_waitlist_emailed_idx on public.state_waitlist (emailed_at) where emailed_at is not null;
alter table public.state_waitlist enable row level security;
create policy admin_read on public.state_waitlist for select to authenticated using ((select public.is_admin()));
create policy admin_delete on public.state_waitlist for delete to authenticated using ((select public.is_admin()));
revoke all on public.state_waitlist from anon, authenticated;
grant select, delete on public.state_waitlist to authenticated;
grant all on public.state_waitlist to service_role;

create table public.email_optouts (
  email text primary key check (email = lower(btrim(email))),
  created_at timestamptz not null default now()
);
comment on table public.email_optouts is 'D-241: asked for no more emails about states opening. Kept, so nobody is added again';
alter table public.email_optouts enable row level security;
create policy admin_all on public.email_optouts to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
revoke all on public.email_optouts from anon, authenticated;
grant select, insert on public.email_optouts to authenticated;
grant all on public.email_optouts to service_role;

alter table public.regions add column customers_told_at timestamptz;
comment on column public.regions.customers_told_at is 'D-241: when past customers were added to this state''s email; once a state';

insert into public.business_details (key, label, value, is_placeholder, group_name, sort_order)
values ('postal_address', 'Postal address in the emails about a state''s opening (US law asks for one; a PO box is enough)',
        'TO FILL', true, 'Emails', 900)
on conflict (key) do nothing;

-- What customers' pages need to know: the closed states, and the launch while it is shown.
create function public.store_launch() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'closed', coalesce((select jsonb_agg(r.slug order by r.slug) from public.regions r where r.closed_at is not null), '[]'::jsonb),
    'launch', (select jsonb_build_object('slug', r.slug, 'name', r.name, 'opens_at', l.opens_at,
                                         'open', r.closed_at is null and r.is_live)
                 from public.state_launch l join public.regions r on r.id = l.region_id
                where l.id = 1 and l.shown and (r.closed_at is not null or r.is_live)));
$$;
revoke all on function public.store_launch() from public;
grant execute on function public.store_launch() to anon, authenticated, service_role;

-- The website's route only (service role). True also for an email already there, so nobody learns whose is; false when the
-- state is not closed (nothing to wait for).
create function public.join_state_waitlist(p_region_slug text, p_email text, p_consent text) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_region uuid := (select id from public.regions where slug = p_region_slug and closed_at is not null);
begin
  if v_region is null then
    return false;
  end if;
  delete from public.email_optouts where email = lower(btrim(p_email));   -- they ask again themselves
  insert into public.state_waitlist (region_id, email, consent)
  values (v_region, lower(btrim(p_email)), p_consent)
  on conflict (region_id, email) do nothing;
  return true;
end $$;

create function public.leave_state_waitlist(p_token uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_email text := (select w.email from public.state_waitlist w where w.leave_token = p_token);
begin
  if v_email is null then return; end if;
  insert into public.email_optouts (email) values (v_email) on conflict do nothing;
  delete from public.state_waitlist where email = v_email;
end $$;

-- Every email of a paid order, once, without who opted out.
create function public._past_customers() returns table (email text)
language sql stable security definer set search_path = public, pg_temp as $$
  select distinct lower(btrim(o.email)) from public.orders o
   where o.payment_status in ('paid', 'partially_refunded', 'refunded') and o.email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
     and not exists (select 1 from public.email_optouts x where x.email = lower(btrim(o.email)));
$$;
revoke all on function public._past_customers() from public, anon, authenticated;
revoke all on function public.join_state_waitlist(text, text, text), public.leave_state_waitlist(uuid) from public, anon, authenticated;
grant execute on function public.join_state_waitlist(text, text, text), public.leave_state_waitlist(uuid) to service_role;

-- Queues "<State> is open" for everyone who asked and has not had it, p_limit a call; the page calls again until left is 0.
-- p_customers: every past customer is added first, once a state (D-241).
create function public.admin_email_state_open(p_region uuid, p_limit integer default 200, p_customers boolean default false) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_slug text;
  v_n integer;
begin
  if not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  select slug into v_slug from public.regions where id = p_region and is_live and closed_at is null;
  if not found then
    raise exception 'state_not_open' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.business_details where key = 'postal_address' and not is_placeholder
                  and btrim(value) <> '' and value !~* '^to fill') then
    raise exception 'postal_address_missing' using errcode = 'P0001';
  end if;
  if p_customers then
    update public.regions set customers_told_at = now() where id = p_region and customers_told_at is null;
    if found then
      insert into public.state_waitlist (region_id, email, source) select p_region, c.email, 'customer' from public._past_customers() c
      on conflict (region_id, email) do nothing;
    end if;
  end if;
  with due as (
    select id from public.state_waitlist where region_id = p_region and emailed_at is null
     order by created_at limit least(greatest(coalesce(p_limit, 200), 1), 500) for update skip locked),
  told as (update public.state_waitlist w set emailed_at = now() from due where w.id = due.id returning w.email, w.leave_token, w.source)
  insert into public.email_outbox (kind, recipient, payload)
  select 'state_open', told.email, jsonb_build_object('state', v_slug, 'leave', told.leave_token, 'customer', told.source = 'customer') from told;
  get diagnostics v_n = row_count;
  return jsonb_build_object('queued', v_n, 'left',
    (select count(*) from public.state_waitlist where region_id = p_region and emailed_at is null));
end $$;

create function public.admin_waitlist_counts() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  return coalesce((select jsonb_object_agg(region_id, jsonb_build_object('waiting', waiting, 'told', told))
                     from (select region_id, count(*) filter (where emailed_at is null) as waiting, count(emailed_at) as told
                             from public.state_waitlist group by region_id) x), '{}'::jsonb);
end $$;
create function public.admin_past_customers() returns integer
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  return (select count(*) from public._past_customers());
end $$;
revoke all on function public.admin_email_state_open(uuid, integer, boolean), public.admin_waitlist_counts(), public.admin_past_customers() from public, anon;
grant execute on function public.admin_email_state_open(uuid, integer, boolean), public.admin_waitlist_counts(), public.admin_past_customers() to authenticated;

create function public._tidy_waitlist() returns void
language sql security definer set search_path = public, pg_temp as $$
  delete from public.state_waitlist where emailed_at < now() - interval '60 days' and source = 'asked';
$$;
revoke all on function public._tidy_waitlist() from public, anon, authenticated;
do $$
begin
  if to_regclass('cron.job') is not null then
    perform cron.schedule('iwc-waitlist-tidy', '47 8 * * *', 'select public._tidy_waitlist()');
  end if;
end $$;

notify pgrst, 'reload schema';
