-- 0006: OHI's own business tools in /admin: payments received, tasks, and one overview call.
-- These tables are for OHI staff only. No client can read or write them: RLS is on with no policies,
-- and they are reached only through the admin_* functions below, which the server calls with the
-- service role after checking that the caller is OHI staff.

create table if not exists public.payments (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.orgs (id) on delete cascade,
  amount      numeric(10,2) not null check (amount > 0 and amount < 1000000),
  paid_on     date not null default current_date,
  period      date not null check (extract(day from period) = 1),          -- the month this payment covers
  method      text not null default 'transfer' check (method in ('transfer', 'cash', 'card', 'other')),
  note        text check (note is null or char_length(note) <= 500),
  created_by  uuid,
  created_at  timestamptz not null default now()
);
create index if not exists payments_org_period on public.payments (org_id, period);
alter table public.payments enable row level security;
revoke all on public.payments from public, anon, authenticated;

create table if not exists public.admin_tasks (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid references public.orgs (id) on delete cascade,             -- optional: a task about one client
  title       text not null check (char_length(title) between 1 and 300),
  due         date,
  done        boolean not null default false,
  done_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists admin_tasks_open on public.admin_tasks (done, due);
alter table public.admin_tasks enable row level security;
revoke all on public.admin_tasks from public, anon, authenticated;

-- monthly price of each plan, in lei (the same numbers as on the site)
create or replace function private.plan_price(p text) returns numeric language sql immutable set search_path = '' as $$
  select case p when 'basic' then 155 when 'pro' then 345 when 'ultra' then 1160 else 0 end::numeric $$;

-- client businesses only (businesses that OHI staff belong to are left out, as in admin_clients)
create or replace function private.client_orgs() returns setof public.orgs language sql stable security definer set search_path = '' as $$
  select o.* from public.orgs o
  where not exists (select 1 from public.memberships m join private.staff st on st.user_id = m.user_id where m.org_id = o.id) $$;
revoke all on function private.client_orgs() from public, anon, authenticated;

create or replace function public.admin_overview(p_user uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare m date := date_trunc('month', current_date)::date;
begin
  if not public.admin_is_staff(p_user) then raise exception 'not staff' using errcode = '42501'; end if;
  return jsonb_build_object(
    'month', m,
    'clients', (select count(*) from private.client_orgs()),
    'by_plan', (select coalesce(jsonb_object_agg(plan, n), '{}'::jsonb) from (select plan, count(*) n from private.client_orgs() group by plan) x),
    'new_7d', (select count(*) from private.client_orgs() o where o.created_at > now() - interval '7 days'),
    'mrr', (select coalesce(sum(private.plan_price(o.plan)), 0) from private.client_orgs() o where o.billing = 'active'),
    'collected', (select coalesce(sum(p.amount), 0) from public.payments p where p.period = m),
    'unpaid', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'name', o.name, 'plan', o.plan, 'amount', private.plan_price(o.plan), 'billing', o.billing) order by o.name), '[]'::jsonb)
               from private.client_orgs() o
               where o.billing in ('active', 'past_due') and private.plan_price(o.plan) > 0
                 and not exists (select 1 from public.payments p where p.org_id = o.id and p.period = m)),
    'deliveries', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'name', o.name, 'due', o.delivery_due, 'stage', o.stage) order by o.delivery_due), '[]'::jsonb)
                   from private.client_orgs() o where o.delivery_due is not null and coalesce(o.stage, 'nou') <> 'live'),
    'requests', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'org', o.id, 'name', o.name, 'subject', t.subject, 'at', t.created_at) order by t.created_at), '[]'::jsonb)
                 from public.tickets t join public.orgs o on o.id = t.org_id
                 where t.status <> 'closed' and (t.subject like 'Publicare site:%' or t.subject like 'Modificare site:%')),
    'open_tickets', (select count(*) from public.tickets t where t.status <> 'closed'),
    'leads_30d', (select count(*) from public.leads l where l.created_at > now() - interval '30 days'),
    'tasks', (select coalesce(jsonb_agg(jsonb_build_object('id', k.id, 'title', k.title, 'due', k.due, 'org', k.org_id, 'name', o.name) order by k.due nulls last, k.created_at), '[]'::jsonb)
              from public.admin_tasks k left join public.orgs o on o.id = k.org_id where not k.done),
    'months', (select coalesce(jsonb_agg(jsonb_build_object('month', g.mo, 'sum', coalesce(s.total, 0)) order by g.mo), '[]'::jsonb)
               from generate_series(m - interval '5 months', m, interval '1 month') as g(mo)
               left join (select period, sum(amount) total from public.payments group by period) s on s.period = g.mo::date)
  );
end $$;

create or replace function public.admin_payments(p_user uuid, p_org uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.admin_is_staff(p_user) then raise exception 'not staff' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'amount', amount, 'paid_on', paid_on, 'period', period, 'method', method, 'note', note) order by period desc, paid_on desc)
                   from public.payments where org_id = p_org), '[]'::jsonb);
end $$;

create or replace function public.admin_payment_add(p_user uuid, p_org uuid, p_amount numeric, p_paid_on date, p_period date, p_method text, p_note text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if not public.admin_is_staff(p_user) then raise exception 'not staff' using errcode = '42501'; end if;
  insert into public.payments (org_id, amount, paid_on, period, method, note, created_by)
  values (p_org, p_amount, coalesce(p_paid_on, current_date), date_trunc('month', coalesce(p_period, current_date))::date,
          coalesce(nullif(p_method, ''), 'transfer'), nullif(btrim(coalesce(p_note, '')), ''), p_user)
  returning id into v;
  -- a client who pays is an active client
  update public.orgs set billing = 'active' where id = p_org and billing in ('none', 'pending', 'past_due');
  return v;
end $$;

create or replace function public.admin_payment_delete(p_user uuid, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.admin_is_staff(p_user) then raise exception 'not staff' using errcode = '42501'; end if;
  delete from public.payments where id = p_id;
end $$;

create or replace function public.admin_task_save(p_user uuid, p_id uuid, p_org uuid, p_title text, p_due date, p_done boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if not public.admin_is_staff(p_user) then raise exception 'not staff' using errcode = '42501'; end if;
  if p_id is null then
    insert into public.admin_tasks (org_id, title, due) values (p_org, btrim(p_title), p_due) returning id into v;
  else
    update public.admin_tasks set title = coalesce(nullif(btrim(coalesce(p_title, '')), ''), title), due = p_due,
           done = coalesce(p_done, done), done_at = case when coalesce(p_done, done) then coalesce(done_at, now()) else null end
     where id = p_id returning id into v;
  end if;
  return v;
end $$;

create or replace function public.admin_task_delete(p_user uuid, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.admin_is_staff(p_user) then raise exception 'not staff' using errcode = '42501'; end if;
  delete from public.admin_tasks where id = p_id;
end $$;

do $$ declare f text; begin
  foreach f in array array['admin_overview(uuid)', 'admin_payments(uuid, uuid)', 'admin_payment_add(uuid, uuid, numeric, date, date, text, text)',
                           'admin_payment_delete(uuid, uuid)', 'admin_task_save(uuid, uuid, uuid, text, date, boolean)', 'admin_task_delete(uuid, uuid)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
    if exists (select 1 from pg_roles where rolname = 'service_role') then execute 'grant execute on function public.' || f || ' to service_role'; end if;
  end loop;
end $$;
revoke all on function private.plan_price(text) from public, anon, authenticated;
