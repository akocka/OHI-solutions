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

commit;
