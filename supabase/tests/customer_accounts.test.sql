-- D-234: whether an address has an account (server only), and guest orders joining the account once its email is confirmed.
begin;
select tests.setup();
insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('00000000-0000-4000-8000-0000000000a1', 'guest@iwc.test', '{"full_name":"Guest"}', 'authenticated', 'authenticated');
select tests.assert(public.auth_email_state(' GUEST@iwc.test ') = '{"user_id":"00000000-0000-4000-8000-0000000000a1","confirmed":false}'::jsonb,
  'an address signed up but never confirmed says so, however it is typed');
select tests.assert((public.auth_email_state('nobody@iwc.test') ->> 'user_id') is null, 'an address with no account has none');

insert into public.orders (id, order_number, email, user_id, subtotal_cents, total_cents, shipping_address)
values ('00000000-0000-4000-8000-0000000000b1', 'IWC-261224-00000000A1', 'Guest@iwc.test', null, 1000, 1000, '{}'),
       ('00000000-0000-4000-8000-0000000000b2', 'IWC-261224-00000000A2', 'other@iwc.test', null, 1000, 1000, '{}');
update auth.users set last_sign_in_at = now() where id = '00000000-0000-4000-8000-0000000000a1';
select tests.assert((select user_id is null from public.orders where id = '00000000-0000-4000-8000-0000000000b1'),
  'an unconfirmed account gets nobody''s orders');
update auth.users set email_confirmed_at = now() where id = '00000000-0000-4000-8000-0000000000a1';
select tests.assert((select user_id = '00000000-0000-4000-8000-0000000000a1' from public.orders where id = '00000000-0000-4000-8000-0000000000b1'),
  'confirming the email brings the guest order into the account');
select tests.assert((select user_id is null from public.orders where id = '00000000-0000-4000-8000-0000000000b2'),
  'another address''s order stays where it is');
update public.orders set email = 'guest@iwc.test' where id = '00000000-0000-4000-8000-0000000000b2';
update auth.users set last_sign_in_at = now() + interval '1 day' where id = '00000000-0000-4000-8000-0000000000a1';
select tests.assert((select user_id is not null from public.orders where id = '00000000-0000-4000-8000-0000000000b2'),
  'a later guest order joins at the next sign-in');

set local role anon;
select tests.assert_fails($$ select public.auth_email_state('guest@iwc.test') $$, '42501', 'a visitor cannot ask who has an account');
reset role;
rollback;
