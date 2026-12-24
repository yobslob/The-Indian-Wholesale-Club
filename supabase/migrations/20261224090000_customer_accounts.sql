-- =============================================================================
-- D-234: the website makes and sends every sign-in code itself (POST /api/auth/code), so a customer's way in no longer
-- hangs on settings that live only in the Supabase dashboard (its mail server, its templates, its code length, its
-- redirect list). It must know first whether an address has an account, and whether that account ever confirmed it.
-- Server only. One indexed read; no new storage.
-- =============================================================================

create function public.auth_email_state(p_email text)
returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(
    (select jsonb_build_object('user_id', u.id, 'confirmed', u.email_confirmed_at is not null)
       from auth.users u
      where u.email = lower(btrim(p_email)) and u.deleted_at is null and not coalesce(u.is_sso_user, false)
      order by u.created_at limit 1),
    jsonb_build_object('user_id', null, 'confirmed', false));
$$;
revoke all on function public.auth_email_state(text) from public, anon, authenticated;
grant execute on function public.auth_email_state(text) to service_role;

-- -----------------------------------------------------------------------------
-- An order placed without an account joins the account its email opens later. The sign-up card promises "see every order
-- in one place", and a customer who had checked out as a guest found "No orders yet". Only once the address is confirmed
-- (its owner has read an email sent there), so nobody can collect another person's orders by typing their address.
-- It runs at each sign-in too, for an order placed signed out in between. A failure here never stops a sign-in.
-- -----------------------------------------------------------------------------
create index orders_guest_email_idx on public.orders (lower(email)) where user_id is null;

create function public._claim_guest_orders(p_user uuid, p_email text)
returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_count integer;
begin
  update public.orders set user_id = p_user
   where user_id is null and lower(email) = lower(p_email) and exists (select 1 from public.profiles where id = p_user);
  get diagnostics v_count = row_count;
  return v_count;
end $$;

create function public._orders_join_account() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.email is not null and new.email_confirmed_at is not null then
    begin
      perform public._claim_guest_orders(new.id, new.email);
    exception when others then
      raise warning 'orders_join_account: %', sqlerrm;
    end;
  end if;
  return null;
end $$;
revoke all on function public._claim_guest_orders(uuid, text), public._orders_join_account() from public, anon, authenticated;

create trigger orders_join_account after update of email_confirmed_at, last_sign_in_at on auth.users
  for each row execute function public._orders_join_account();

-- the accounts there are already
select public._claim_guest_orders(u.id, u.email) from auth.users u where u.email_confirmed_at is not null;

notify pgrst, 'reload schema';
