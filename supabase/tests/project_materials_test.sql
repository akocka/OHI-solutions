-- 0004 checks: stage readable but not changeable by clients; materials isolated per business; admin functions server-only.
\set ON_ERROR_STOP 0
create or replace function pg_temp.ok(c boolean, t text) returns void language plpgsql as $$
begin if c then raise notice 'PASS %', t; else raise notice 'FAIL %', t; end if; end $$;
insert into auth.users (id, email) values ('dddddddd-0000-0000-0000-000000000004','d@test.ro'),('eeeeeeee-0000-0000-0000-000000000005','e@test.ro') on conflict do nothing;
set role authenticated; select set_config('request.jwt.claim.sub','dddddddd-0000-0000-0000-000000000004',false);
select public.create_business('[test] Firma D','salon','test-firma-d');
reset role; set role authenticated; select set_config('request.jwt.claim.sub','eeeeeeee-0000-0000-0000-000000000005',false);
select public.create_business('[test] Firma E','atelier','test-firma-e');
reset role;
set role authenticated; select set_config('request.jwt.claim.sub','dddddddd-0000-0000-0000-000000000004',false);
do $$ declare d uuid; ok boolean; n int; begin
  select id into d from public.orgs where name='[test] Firma D';
  perform pg_temp.ok((select stage from public.orgs where id=d)='nou','new business starts at stage "nou" and the client can read it');
  begin update public.orgs set stage='live' where id=d; ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'client cannot change own stage');
  insert into public.materials (org_id, kind, name, body) values (d,'texte','Despre noi','Facem tuns și vopsit.');
  insert into public.materials (org_id, kind, name, path, size) values (d,'logo','logo.png', d::text || '/logo.png', 1000);
  perform pg_temp.ok((select count(*) from public.materials where org_id=d)=2,'client adds text and file records');
  begin insert into public.materials (org_id, kind, name, path) values (d,'poze','x.jpg','other-org/x.jpg'); ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'file path must be inside the own business folder');
  begin insert into public.materials (org_id, kind, name) values (d,'poze','gol'); ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'empty material refused');
  begin perform public.admin_materials('dddddddd-0000-0000-0000-000000000004', d); ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'clients cannot call admin materials');
  begin perform public.admin_set_stage('dddddddd-0000-0000-0000-000000000004', d, 'live'); ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'clients cannot call admin stage');
end $$;
reset role;
set role authenticated; select set_config('request.jwt.claim.sub','eeeeeeee-0000-0000-0000-000000000005',false);
do $$ declare d uuid; ok boolean; begin
  select id into d from public.orgs where name='[test] Firma D';
  perform pg_temp.ok(d is null,'other client cannot see business D');
  perform pg_temp.ok((select count(*) from public.materials)=0,'other client sees none of D''s materials');
  select o.id into d from public.orgs o where o.name='[test] Firma E';
  begin insert into public.materials (org_id, kind, name, body) values ((select id from public.orgs where name='[test] Firma D' union select '00000000-0000-0000-0000-000000000000'::uuid limit 1),'texte','x','y'); ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'cannot add materials to another business');
end $$;
reset role;
do $$ declare d uuid; begin
  select id into d from public.orgs where name='[test] Firma D';
  insert into private.staff values ('cccccccc-0000-0000-0000-000000000003') on conflict do nothing;
  perform public.admin_set_stage('cccccccc-0000-0000-0000-000000000003', d, 'constructie');
  perform pg_temp.ok((select stage from public.orgs where id=d)='constructie','staff moves the stage');
  perform pg_temp.ok(jsonb_array_length(public.admin_materials('cccccccc-0000-0000-0000-000000000003', d))=2,'staff sees the client''s materials');
  perform pg_temp.ok((select (c->>'materials')::int from jsonb_array_elements(public.admin_clients('cccccccc-0000-0000-0000-000000000003')) c where c->>'name'='[test] Firma D')=2,'admin list counts materials');
  perform pg_temp.ok(private.org_of_path('nonsense/x') is null and private.org_of_path(d::text||'/a.png')=d,'file paths map to the right business');
end $$;
