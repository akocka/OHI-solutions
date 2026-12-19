-- OHI 0003: OHI staff (admin) list, the new plans (Basic / Pro / Ultra) with payment status and
-- delivery deadline per client, private admin notes, and phone-alert subscriptions for staff.
-- Everything admin-side is read and written only by our server (service role) after it checks
-- that the caller is in private.staff. Clients' own rights do not change.
begin;

-- ------------------------------------------------------------ staff (OHI team). Server-only.
create table if not exists private.staff (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  added_at  timestamptz not null default now()
);

-- ------------------------------------------------------------ plans on the client business
alter table public.orgs drop constraint if exists orgs_plan_check;
update public.orgs set plan = case plan when 'start' then 'basic' when 'agency' then 'ultra' else plan end;
alter table public.orgs add constraint orgs_plan_check check (plan in ('trial', 'basic', 'pro', 'ultra'));

alter table public.orgs add column if not exists billing  text not null default 'none'
  check (billing in ('none', 'pending', 'active', 'past_due', 'cancelled'));
alter table public.orgs add column if not exists plan_started_at timestamptz;
alter table public.orgs add column if not exists delivery_due    timestamptz;
alter table public.orgs add column if not exists build_mode      text not null default 'self'
  check (build_mode in ('self', 'ohi'));                -- "fac singur" or "îl faceți voi"
-- clients can read these (they are their own plan facts) but cannot change them: the only
-- column grant on orgs stays update (name). Plan, billing and dates are set by the server.

-- the client says how they want it built, once, from the sign-up flow (own business, owner only)
create or replace function public.set_build_mode(p_org uuid, p_mode text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_mode not in ('self', 'ohi') then raise exception 'unknown mode' using errcode = '23514'; end if;
  if not private.has_role(p_org, 'owner') then raise exception 'not allowed' using errcode = '42501'; end if;
  update public.orgs set build_mode = p_mode where id = p_org;
end $$;
revoke all on function public.set_build_mode(uuid, text) from public, anon;
grant execute on function public.set_build_mode(uuid, text) to authenticated;

-- ------------------------------------------------------------ admin-only facts per client. Server-only.
create table if not exists private.client_admin (
  org_id       uuid primary key references public.orgs (id) on delete cascade,
  note         text check (char_length(note) <= 4000),
  notified_at  timestamptz,                              -- we already sent the "new client" alert
  updated_at   timestamptz not null default now()
);

-- ------------------------------------------------------------ staff phone alerts (Web Push). Server-only.
create table if not exists private.push_subs (
  endpoint    text primary key check (char_length(endpoint) <= 800 and endpoint like 'https://%'),
  user_id     uuid not null references auth.users (id) on delete cascade,
  p256dh      text not null check (char_length(p256dh) <= 200),
  auth        text not null check (char_length(auth) <= 100),
  created_at  timestamptz not null default now()
);

-- nobody but the server touches the private tables
revoke all on private.staff, private.client_admin, private.push_subs from anon, authenticated, public;

-- admin actions on a client are written to the audit log
create or replace function private.audit_org() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.audit_log (org_id, actor, action, target)
  values (new.id, auth.uid(), 'orgs.update', new.plan || '/' || new.billing || '/' || new.build_mode);
  return null;
end $$;
revoke all on function private.audit_org() from public, anon, authenticated;
create trigger orgs_audit after update of plan, billing, plan_started_at, delivery_due, build_mode on public.orgs
  for each row execute function private.audit_org();

-- ------------------------------------------------------------ server-only entry points for /admin
-- Our API calls these with the service role after it has checked the caller's sign-in token.
-- Each one checks again that the caller user is OHI staff. Nobody else can execute them.
create or replace function public.admin_is_staff(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.staff where user_id = p_user);
$$;

create or replace function public.admin_clients(p_user uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.admin_is_staff(p_user) then raise exception 'not staff' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(c order by c->>'created_at' desc) from (
    select jsonb_build_object(
      'id', o.id, 'name', o.name, 'plan', o.plan, 'billing', o.billing, 'build_mode', o.build_mode,
      'plan_started_at', o.plan_started_at, 'delivery_due', o.delivery_due, 'created_at', o.created_at,
      'owner_email', (select u.email from public.memberships m join auth.users u on u.id = m.user_id
                      where m.org_id = o.id and m.role = 'owner' limit 1),
      'sites', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'slug', s.slug, 'name', s.name, 'status', s.status, 'kind', s.kind)), '[]'::jsonb)
                from public.sites s where s.org_id = o.id),
      'open_tickets', (select count(*) from public.tickets t where t.org_id = o.id and t.status <> 'closed'),
      'leads_30d', (select count(*) from public.leads l join public.sites s on s.id = l.site_id
                    where s.org_id = o.id and l.created_at > now() - interval '30 days'),
      'note', (select a.note from private.client_admin a where a.org_id = o.id)
    ) c from public.orgs o
    where not exists (select 1 from public.memberships m join private.staff st on st.user_id = m.user_id where m.org_id = o.id)
  ) x), '[]'::jsonb);
end $$;

create or replace function public.admin_update_client(p_user uuid, p_org uuid, p_plan text, p_billing text,
  p_started timestamptz, p_due timestamptz, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.admin_is_staff(p_user) then raise exception 'not staff' using errcode = '42501'; end if;
  update public.orgs set plan = coalesce(p_plan, plan), billing = coalesce(p_billing, billing),
         plan_started_at = coalesce(p_started, plan_started_at), delivery_due = coalesce(p_due, delivery_due)
   where id = p_org;
  if not found then raise exception 'no such client' using errcode = 'P0002'; end if;
  if p_note is not null then
    insert into private.client_admin (org_id, note) values (p_org, p_note)
      on conflict (org_id) do update set note = excluded.note, updated_at = now();
  end if;
  insert into public.audit_log (org_id, actor, action, target) values (p_org, p_user, 'admin.update', coalesce(p_plan, '') || '/' || coalesce(p_billing, ''));
end $$;

-- new-client alerts: which businesses have not been announced yet (and mark them as announced)
create or replace function public.admin_take_new_clients() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  with fresh as (
    select o.id, o.name, o.build_mode, o.created_at from public.orgs o
    where o.created_at > now() - interval '2 days'
      and not exists (select 1 from private.client_admin a where a.org_id = o.id and a.notified_at is not null)
      and not exists (select 1 from public.memberships m join private.staff st on st.user_id = m.user_id where m.org_id = o.id)
  ), mark as (
    insert into private.client_admin (org_id, notified_at) select id, now() from fresh
      on conflict (org_id) do update set notified_at = now()
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'build_mode', build_mode, 'created_at', created_at)), '[]'::jsonb) into r from fresh;
  return r;
end $$;

create or replace function public.admin_push_save(p_user uuid, p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.admin_is_staff(p_user) then raise exception 'not staff' using errcode = '42501'; end if;
  insert into private.push_subs (endpoint, user_id, p256dh, auth) values (p_endpoint, p_user, p_p256dh, p_auth)
    on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth;
end $$;

create or replace function public.admin_push_list() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('endpoint', endpoint, 'p256dh', p256dh, 'auth', auth)), '[]'::jsonb) from private.push_subs;
$$;

create or replace function public.admin_push_drop(p_endpoint text) returns void
language sql security definer set search_path = '' as $$ delete from private.push_subs where endpoint = p_endpoint; $$;

do $$ declare f text; begin
  foreach f in array array['public.admin_is_staff(uuid)','public.admin_clients(uuid)',
    'public.admin_update_client(uuid,uuid,text,text,timestamptz,timestamptz,text)','public.admin_take_new_clients()',
    'public.admin_push_save(uuid,text,text,text)','public.admin_push_list()','public.admin_push_drop(text)'] loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated';
    if exists (select 1 from pg_roles where rolname = 'service_role') then execute 'grant execute on function ' || f || ' to service_role'; end if;
  end loop;
end $$;

commit;
