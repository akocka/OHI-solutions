-- OHI 0002: business type on each site (decides quotes / orders), a "quoted" step for leads,
-- orders from the site shop, and one call that creates a business (organisation + its site).
begin;

-- business type chosen at sign-up (template id) and what the Requests page shows
alter table public.sites add column if not exists kind  text not null default 'firma'
  check (kind in ('salon', 'pensiune', 'restaurant', 'auto', 'atelier', 'magazin', 'firma'));
alter table public.sites add column if not exists kinds text[] not null default '{quotes,orders}'
  check (kinds <@ array['quotes', 'orders']::text[] and cardinality(kinds) between 1 and 2);

create or replace function private.default_kinds(p_kind text) returns text[] language sql immutable set search_path = '' as $$
  select case when p_kind in ('pensiune', 'auto') then array['quotes']
              when p_kind = 'magazin' then array['orders']
              else array['quotes', 'orders'] end;
$$;

-- leads: add the "offer sent" step between contacted and won
alter table public.leads drop constraint if exists leads_status_check;
alter table public.leads add constraint leads_status_check check (status in ('new', 'contacted', 'quoted', 'won', 'lost'));

-- private notes on a lead (who called, what was agreed)
alter table public.leads add column if not exists note text check (char_length(note) <= 4000);
grant update (note) on public.leads to authenticated;

-- admins can change a teammate's role, but nobody can make or unmake an owner this way
grant update (role) on public.memberships to authenticated;
create policy mem_role on public.memberships for update to authenticated
  using (role <> 'owner' and private.has_role(org_id, 'admin')) with check (role <> 'owner' and private.has_role(org_id, 'admin'));

-- orders placed on a client's site. Written only by the server (public endpoint, after checks).
create table if not exists public.orders (
  id           uuid primary key default gen_random_uuid(),
  site_id      uuid not null references public.sites (id) on delete cascade,
  number       bigint generated always as identity,
  name         text check (char_length(name) <= 120),
  phone        text check (char_length(phone) <= 40),
  email        text check (char_length(email) <= 200),
  items        jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 50 and pg_column_size(items) < 20000),
  total_cents  integer not null check (total_cents >= 0),
  currency     text not null default 'RON' check (currency in ('RON', 'EUR')),
  payment      text check (char_length(payment) <= 60),
  delivery     text check (char_length(delivery) <= 120),
  address      text check (char_length(address) <= 300),
  note         text check (char_length(note) <= 2000),
  status       text not null default 'new' check (status in ('new', 'in_progress', 'ready', 'delivered', 'cancelled')),
  created_at   timestamptz not null default now()
);
create index if not exists orders_site_idx on public.orders (site_id, created_at desc);
create trigger orders_audit after update or delete on public.orders for each row execute function private.audit();

-- one call creates the business: organisation (caller = owner) + its site, with the right quotes/orders
create or replace function public.create_business(p_name text, p_kind text, p_slug text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare org uuid; sid uuid;
begin
  if p_kind not in ('salon', 'pensiune', 'restaurant', 'auto', 'atelier', 'magazin', 'firma') then
    raise exception 'unknown business type' using errcode = '23514';
  end if;
  org := public.create_org(p_name);              -- checks sign-in and the 5-business limit
  insert into public.sites (org_id, slug, name, kind, kinds) values (org, p_slug, p_name, p_kind, private.default_kinds(p_kind))
    returning id into sid;
  return sid;
end $$;

revoke all on function public.create_business(text, text, text) from public, anon;
revoke all on function private.default_kinds(text) from public, anon, authenticated;
grant execute on function public.create_business(text, text, text) to authenticated;

-- server-only lookup for team invites: is there already an account with this e-mail?
create or replace function public.ohi_user_id(p_email text) returns uuid language sql stable security definer set search_path = '' as $$
  select id from auth.users where lower(email) = lower(p_email) limit 1;
$$;
revoke all on function public.ohi_user_id(text) from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public.ohi_user_id(text) to service_role; end if; end $$;

revoke all on public.orders from anon, authenticated;
grant select on public.orders to authenticated;
grant update (status) on public.orders to authenticated;
grant delete on public.orders to authenticated;               -- GDPR erase requests
grant update (kinds) on public.sites to authenticated;        -- owners can switch quotes/orders on or off

alter table public.orders enable row level security;
create policy orders_read   on public.orders for select to authenticated using (private.site_role(site_id, 'viewer'));
create policy orders_status on public.orders for update to authenticated using (private.site_role(site_id, 'editor')) with check (private.site_role(site_id, 'editor'));
create policy orders_erase  on public.orders for delete to authenticated using (private.site_role(site_id, 'admin'));

commit;
