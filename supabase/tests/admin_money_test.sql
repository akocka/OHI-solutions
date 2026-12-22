-- 0006 checks: payments and tasks are OHI-staff only; the overview adds up correctly.
\set ON_ERROR_STOP 0
create or replace function pg_temp.ok(c boolean, t text) returns void language plpgsql as $$
begin if c then raise notice 'PASS %', t; else raise notice 'FAIL %', t; end if; end $$;
insert into auth.users (id, email) values ('aaaaaaaa-0000-0000-0000-00000000000a','money-client@test.ro'),('bbbbbbbb-0000-0000-0000-00000000000b','money-staff@test.ro') on conflict do nothing;
insert into private.staff (user_id) values ('bbbbbbbb-0000-0000-0000-00000000000b') on conflict do nothing;
set role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000000a',false);
select public.create_business('[test] Bani SRL','salon','test-bani');
do $$ declare ok boolean; begin
  begin perform 1 from public.payments limit 1; ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'client cannot read payments');
  begin insert into public.payments (org_id, amount, period) select id, 1, date_trunc('month',current_date)::date from public.orgs limit 1; ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'client cannot add a payment');
  begin perform 1 from public.admin_tasks limit 1; ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'client cannot read tasks');
  begin perform public.admin_overview('aaaaaaaa-0000-0000-0000-00000000000a'); ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'client cannot call the overview');
end $$;
reset role;
do $$ declare o uuid; s uuid := 'bbbbbbbb-0000-0000-0000-00000000000b'; c uuid := 'aaaaaaaa-0000-0000-0000-00000000000a'; ov jsonb; p uuid; t uuid; ok boolean;
begin
  select id into o from public.orgs where name='[test] Bani SRL';
  begin perform public.admin_overview(c); ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'non-staff refused through the server too');
  update public.orgs set plan='pro', billing='pending', delivery_due=now()+interval '3 days', stage='constructie' where id=o;
  ov := public.admin_overview(s);
  perform pg_temp.ok(not exists (select 1 from jsonb_array_elements(ov->'unpaid') x where (x->>'id')::uuid=o),'pending client is not in unpaid list');
  perform pg_temp.ok(exists (select 1 from jsonb_array_elements(ov->'deliveries') x where (x->>'id')::uuid=o),'delivery shows in overview');
  p := public.admin_payment_add(s, o, 345, current_date, current_date, 'transfer', ' ianuarie ');
  perform pg_temp.ok((select billing from public.orgs where id=o)='active','payment makes the client active');
  perform pg_temp.ok((select period from public.payments where id=p)=date_trunc('month',current_date)::date,'period is the first of the month');
  perform pg_temp.ok((select note from public.payments where id=p)='ianuarie','note trimmed');
  ov := public.admin_overview(s);
  perform pg_temp.ok((ov->>'collected')::numeric >= 345,'collected this month includes the payment');
  perform pg_temp.ok((ov->>'mrr')::numeric >= 345,'monthly recurring income counts the active Pro client');
  perform pg_temp.ok(not exists (select 1 from jsonb_array_elements(ov->'unpaid') x where (x->>'id')::uuid=o),'paid client is not unpaid');
  perform pg_temp.ok(jsonb_array_length(ov->'months')=6,'six months of income');
  begin perform public.admin_payment_add(s, o, -5, current_date, current_date, 'transfer', null); ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'negative amount refused');
  begin perform public.admin_payment_add(s, o, 10, current_date, current_date, 'bitcoin', null); ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'unknown payment method refused');
  perform pg_temp.ok(jsonb_array_length(public.admin_payments(s,o))=1,'payment list for the client');
  perform public.admin_payment_delete(s,p);
  ov := public.admin_overview(s);
  perform pg_temp.ok(exists (select 1 from jsonb_array_elements(ov->'unpaid') x where (x->>'id')::uuid=o),'after deleting the payment the active client is unpaid');
  t := public.admin_task_save(s, null, o, '  Sună clientul  ', current_date + 1, null);
  ov := public.admin_overview(s);
  perform pg_temp.ok(exists (select 1 from jsonb_array_elements(ov->'tasks') x where (x->>'id')::uuid=t and x->>'title'='Sună clientul' and x->>'name'='[test] Bani SRL'),'task shows with client name');
  perform public.admin_task_save(s, t, null, null, current_date + 1, true);
  perform pg_temp.ok((select done and done_at is not null from public.admin_tasks where id=t),'task marked done');
  ov := public.admin_overview(s);
  perform pg_temp.ok(not exists (select 1 from jsonb_array_elements(ov->'tasks') x where (x->>'id')::uuid=t),'done task leaves the list');
  begin perform public.admin_task_save(s, null, null, '   ', null, null); ok:=false; exception when others then ok:=true; end;
  perform pg_temp.ok(ok,'empty task title refused');
  perform public.admin_task_delete(s,t);
  perform pg_temp.ok(not exists (select 1 from public.admin_tasks where id=t),'task deleted');
end $$;
