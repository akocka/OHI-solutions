-- 0005 checks: custom site address is set only by OHI staff, read by the client, and must be https.
\set ON_ERROR_STOP 0
create or replace function pg_temp.ok(c boolean, t text) returns void language plpgsql as $$
begin if c then raise notice 'PASS %', t; else raise notice 'FAIL %', t; end if; end $$;
insert into auth.users (id, email) values ('ffffffff-0000-0000-0000-000000000006','f@test.ro'),('99999999-0000-0000-0000-000000000009','staff@test.ro') on conflict do nothing;
insert into private.staff (user_id) values ('99999999-0000-0000-0000-000000000009') on conflict do nothing;
set role authenticated; select set_config('request.jwt.claim.sub','ffffffff-0000-0000-0000-000000000006',false);
select public.create_business('[test] Firma F','salon','test-firma-f');
do $$ declare d uuid; ok boolean; begin
  select id into d from public.orgs where name='[test] Firma F';
  begin update public.sites set custom_url='https://evil.example' where org_id=d; ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'client cannot set the custom site address');
  begin perform public.admin_set_custom_url('ffffffff-0000-0000-0000-000000000006', d, 'https://x.ro'); ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'client cannot call the admin function');
end $$;
reset role;
do $$ declare d uuid; ok boolean; begin
  select id into d from public.orgs where name='[test] Firma F';
  begin perform public.admin_set_custom_url('ffffffff-0000-0000-0000-000000000006', d, 'https://x.ro'); ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'non-staff user refused even through the server');
  perform public.admin_set_custom_url('99999999-0000-0000-0000-000000000009', d, '  https://firma-f.ro/  ');
  perform pg_temp.ok((select custom_url from public.sites where org_id=d)='https://firma-f.ro/','staff sets the address (trimmed)');
  begin perform public.admin_set_custom_url('99999999-0000-0000-0000-000000000009', d, 'javascript:alert(1)'); ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'non-https address refused');
  begin perform public.admin_set_custom_url('99999999-0000-0000-0000-000000000009', d, 'http://firma-f.ro'); ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'plain http refused');
  perform pg_temp.ok((select s->>'custom_url' from jsonb_array_elements(public.admin_clients('99999999-0000-0000-0000-000000000009')) c, jsonb_array_elements(c->'sites') s where c->>'id'=d::text)='https://firma-f.ro/','admin list shows the address');
  perform public.admin_set_custom_url('99999999-0000-0000-0000-000000000009', d, '');
  perform pg_temp.ok((select custom_url from public.sites where org_id=d) is null,'empty value clears it');
  perform public.admin_set_custom_url('99999999-0000-0000-0000-000000000009', d, 'https://firma-f.ro');
end $$;
set role authenticated; select set_config('request.jwt.claim.sub','ffffffff-0000-0000-0000-000000000006',false);
do $$ begin
  perform pg_temp.ok((select custom_url from public.sites limit 1)='https://firma-f.ro','client reads own custom address');
end $$;
reset role;
