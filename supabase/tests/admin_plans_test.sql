-- 0003 checks: clients cannot touch staff/admin tables or change their plan; set_build_mode works for owners only.
\set ON_ERROR_STOP 0
create or replace function pg_temp.ok(c boolean, t text) returns void language plpgsql as $$
begin if c then raise notice 'PASS %', t; else raise notice 'FAIL %', t; end if; end $$;
-- two users, each owner of a business
insert into auth.users (id, email) values ('aaaaaaaa-0000-0000-0000-000000000001','a@test.ro'),('bbbbbbbb-0000-0000-0000-000000000002','b@test.ro') on conflict do nothing;
set role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-000000000001',false);
select public.create_business('[test] Firma A','salon','test-firma-a');
reset role; set role authenticated; select set_config('request.jwt.claim.sub','bbbbbbbb-0000-0000-0000-000000000002',false);
select public.create_business('[test] Firma B','atelier','test-firma-b');
reset role;
do $$ declare a uuid; b uuid; n int; begin
  select id into a from public.orgs where name='[test] Firma A'; select id into b from public.orgs where name='[test] Firma B';
  perform pg_temp.ok((select plan from public.orgs where id=a)='trial','new business starts on trial');
  perform pg_temp.ok((select billing from public.orgs where id=a)='none','new business has billing none');
end $$;
-- A tries things
set role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-000000000001',false);
do $$ declare a uuid; b uuid; ok boolean; begin
  select id into a from public.orgs where name='[test] Firma A';
  begin update public.orgs set plan='ultra' where id=a; ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'client cannot change own plan');
  begin update public.orgs set billing='active' where id=a; ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'client cannot mark self as paid');
  begin perform count(*) from private.staff; ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'client cannot read staff list');
  begin insert into private.staff values ('aaaaaaaa-0000-0000-0000-000000000001'); ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'client cannot add self to staff');
  begin perform count(*) from private.client_admin; ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'client cannot read admin notes');
  begin perform count(*) from private.push_subs; ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'client cannot read push subscriptions');
  perform public.set_build_mode(a,'ohi');
  perform pg_temp.ok((select build_mode from public.orgs where id=a)='ohi','owner can choose "îl faceți voi"');
  select id into b from public.orgs where name='[test] Firma B';
  perform pg_temp.ok(b is null,'client cannot see another business');
end $$;
do $$ declare ok boolean; begin
  begin perform public.set_build_mode((select id from public.orgs limit 1),'x'); ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'unknown build mode is refused');
end $$;
reset role;
do $$ declare b uuid; ok boolean; begin
  select id into b from public.orgs where name='[test] Firma B';
  set local role authenticated; perform set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-000000000001',true);
  begin perform public.set_build_mode(b,'ohi'); ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'client cannot set build mode on another business');
end $$;
reset role;
do $$ declare a uuid; begin
  select id into a from public.orgs where name='[test] Firma A';
  update public.orgs set plan='pro', billing='active', plan_started_at=now(), delivery_due=now()+interval '8 days' where id=a;
  perform pg_temp.ok((select count(*) from public.audit_log where org_id=a and action='orgs.update')>=1,'plan change by server is audited');
  begin update public.orgs set plan='agency' where id=a; perform pg_temp.ok(false,'old plan names refused');
  exception when others then perform pg_temp.ok(true,'old plan names refused'); end;
end $$;
