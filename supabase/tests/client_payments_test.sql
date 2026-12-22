-- 0007 checks: a client admin sees their own payments (no note); others see nothing.
\set ON_ERROR_STOP 0
create or replace function pg_temp.ok(c boolean, t text) returns void language plpgsql as $$
begin if c then raise notice 'PASS %', t; else raise notice 'FAIL %', t; end if; end $$;
insert into auth.users (id, email) values ('cccccccc-0000-0000-0000-00000000000c','pay-owner@test.ro'),('dddddddd-0000-0000-0000-00000000000d','pay-other@test.ro') on conflict do nothing;
set role authenticated; select set_config('request.jwt.claim.sub','cccccccc-0000-0000-0000-00000000000c',false);
select public.create_business('[test] Plăți SRL','salon','test-plati');
select set_config('request.jwt.claim.sub','dddddddd-0000-0000-0000-00000000000d',false);
select public.create_business('[test] Alt SRL','salon','test-alt');
reset role;
insert into public.payments (org_id, amount, period, method, note) select id, 155, date_trunc('month',current_date)::date, 'transfer', 'secret intern' from public.orgs where name='[test] Plăți SRL';
set role authenticated;
do $$ declare o uuid; n int; j jsonb; ok boolean; begin
  perform set_config('request.jwt.claim.sub','cccccccc-0000-0000-0000-00000000000c',false);
  select id into o from public.orgs where name='[test] Plăți SRL';
  perform pg_temp.ok(o is not null,'owner finds the business');
  select count(*), jsonb_agg(to_jsonb(x)) into n, j from public.my_payments(o) x;
  perform pg_temp.ok(n=1,'owner sees own payment');
  perform pg_temp.ok(not (j::text like '%secret%'),'internal note not shown');
  perform set_config('request.jwt.claim.sub','dddddddd-0000-0000-0000-00000000000d',false);
  select count(*) into n from public.my_payments(o);
  perform pg_temp.ok(n=0,'another business sees nothing');
  begin perform 1 from public.payments limit 1; ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'table itself still closed');
end $$;
reset role;
set role anon;
do $$ declare ok boolean; begin
  begin perform public.my_payments(gen_random_uuid()); ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'anonymous cannot call');
end $$;
reset role;
