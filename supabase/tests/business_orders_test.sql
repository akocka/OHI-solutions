-- 0002 checks: business creation, quotes/orders by type, orders isolation. Run after isolation_test.sql.
\set ON_ERROR_STOP on
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000d1', 'dan@example.test');
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d1', false);
select public.create_business('Atelier Dan', 'atelier', 'atelier-dan') as site_d \gset
select public.create_business('Pensiunea Dan', 'pensiune', 'pensiunea-dan') as site_p \gset
select t.ok((select kinds from public.sites where id = :'site_d') = array['quotes','orders'], 'workshop gets quotes and orders');
select t.ok((select kinds from public.sites where id = :'site_p') = array['quotes'], 'guesthouse gets quotes only');
select t.ok((select count(*) from public.memberships where user_id = '00000000-0000-0000-0000-0000000000d1' and role = 'owner') = 2, 'creator owns both businesses');
select t.ok(t.blocked($$select public.create_business('X', 'casino', 'x-casino')$$), 'unknown business type refused');
select t.ok(t.blocked($$insert into public.orders (site_id, items, total_cents) values ('$$ || :'site_d' || $$', '[{"n":"x","q":1,"p":1}]', 1)$$), 'owners cannot invent orders (server only)');
reset role;
insert into public.orders (site_id, name, items, total_cents) values
  (:'site_d', 'Client Dan', '[{"n":"Masă","q":1,"p":145000}]', 145000),
  ('10000000-0000-0000-0000-00000000000a', 'Client Ana', '[{"n":"Voucher","q":1,"p":18000}]', 18000);
set role anon;
select t.ok(t.blocked('select 1 from public.orders'), 'anon cannot read orders');
select t.ok(t.blocked($$select public.create_business('Spam', 'firma', 'spam-co')$$), 'anon cannot create businesses');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d1', false);
select t.ok(t.n('select * from public.orders') = 1, 'Dan sees only his orders');
select t.ok(not t.blocked($$update public.orders set status = 'ready' where name = 'Client Dan'$$), 'Dan can move his order along');
select t.ok(t.blocked($$update public.orders set total_cents = 1 where name = 'Client Dan'$$), 'order totals cannot be changed');
select t.ok(t.blocked($$update public.orders set status = 'cancelled' where name = 'Client Ana'$$), 'Dan cannot touch Ana''s orders');
select t.ok(t.blocked($$update public.orders set status = 'shipped' where name = 'Client Dan'$$), 'only known order statuses');
select t.ok(not t.blocked($$update public.sites set kinds = '{orders}' where id = '$$ || :'site_p' || $$'$$), 'owner can switch on orders');
select t.ok(t.blocked($$update public.sites set kinds = '{refunds}' where id = '$$ || :'site_p' || $$'$$), 'only quotes/orders allowed');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
select t.ok(t.blocked($$update public.orders set status = 'ready'$$), 'viewer cannot change orders');
select t.ok(t.blocked($$update public.leads set status = 'quoted'$$), 'viewer cannot change leads');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select t.ok(t.n('select * from public.orders') = 1, 'Ana sees her order');
reset role;
insert into public.leads (site_id, name, phone) values ('10000000-0000-0000-0000-00000000000a', 'Client Nota', '0700000009');
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select t.ok(not t.blocked($$update public.leads set note = 'A sunat, vine vineri' where name = 'Client Nota'$$), 'owner can keep notes');
select t.ok(not t.blocked($$update public.leads set status = 'quoted' where name = 'Client Nota'$$), 'owner can mark an offer as sent');
reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000e1', 'eva@example.test');
insert into public.memberships (org_id, user_id, role) select org_id, '00000000-0000-0000-0000-0000000000e1', 'editor' from public.sites where slug = 'atelier-dan';
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d1', false);
select t.ok(not t.blocked($$update public.memberships set role = 'admin' where user_id = '00000000-0000-0000-0000-0000000000e1'$$), 'owner can promote an editor');
select t.ok(t.blocked($$update public.memberships set role = 'owner' where user_id = '00000000-0000-0000-0000-0000000000e1'$$), 'nobody becomes owner this way');
select t.ok(t.blocked($$update public.memberships set role = 'viewer' where user_id = '00000000-0000-0000-0000-0000000000d1'$$), 'the owner cannot be demoted');
select t.ok(not t.blocked($$update public.memberships set role = 'editor' where user_id = '00000000-0000-0000-0000-0000000000e1'$$), 'owner can set an admin back to editor');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e1', false);
select t.ok(t.blocked($$update public.memberships set role = 'admin' where user_id = '00000000-0000-0000-0000-0000000000e1'$$), 'an editor cannot promote himself');
select t.ok(t.blocked($$update public.memberships set role = 'editor' where user_id = '00000000-0000-0000-0000-00000000000c'$$), 'Dan''s team cannot touch Ana''s team');
reset role;
set role authenticated;
select t.ok(t.blocked($$select public.ohi_user_id('ana@example.test')$$), 'signed-in users cannot look up other accounts by e-mail');
reset role;
set role anon;
select t.ok(t.blocked($$select public.ohi_user_id('ana@example.test')$$), 'anon cannot look up accounts by e-mail');
reset role;
\echo 'ALL BUSINESS/ORDER TESTS PASSED'
