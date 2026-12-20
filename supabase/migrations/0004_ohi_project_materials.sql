-- OHI 0004: project stage per client (set by OHI, seen by the client as a timeline) and the
-- materials the client sends us (logo, photos, texts, business details), with private file storage.
begin;

-- ------------------------------------------------------------ project stage
alter table public.orgs add column if not exists stage text not null default 'nou'
  check (stage in ('nou', 'discutie', 'constructie', 'verificare', 'live'));
alter table public.orgs add column if not exists stage_at timestamptz not null default now();
-- clients read it with their business; only our server changes it (no column grant)

create or replace function public.admin_set_stage(p_user uuid, p_org uuid, p_stage text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.admin_is_staff(p_user) then raise exception 'not staff' using errcode = '42501'; end if;
  if p_stage not in ('nou', 'discutie', 'constructie', 'verificare', 'live') then raise exception 'stage' using errcode = '23514'; end if;
  update public.orgs set stage = p_stage, stage_at = now() where id = p_org;
  if not found then raise exception 'no such client' using errcode = 'P0002'; end if;
  insert into public.audit_log (org_id, actor, action, target) values (p_org, p_user, 'admin.stage', p_stage);
end $$;
revoke all on function public.admin_set_stage(uuid, uuid, text) from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then
  grant execute on function public.admin_set_stage(uuid, uuid, text) to service_role; end if; end $$;

-- ------------------------------------------------------------ materials from the client
create table if not exists public.materials (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.orgs (id) on delete cascade,
  kind        text not null check (kind in ('logo', 'poze', 'texte', 'date', 'altele')),
  name        text not null default '' check (char_length(name) <= 200),
  path        text check (path is null or (char_length(path) <= 400 and path like (org_id::text || '/%'))),
  body        text check (body is null or char_length(body) <= 8000),
  size        integer check (size is null or size between 0 and 10485760),
  created_by  uuid default auth.uid() references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  check (path is not null or body is not null)
);
create index if not exists materials_org on public.materials (org_id, created_at desc);
alter table public.materials enable row level security;

create policy materials_read on public.materials for select to authenticated
  using (private.has_role(org_id, 'viewer'));
create policy materials_add on public.materials for insert to authenticated
  with check (private.has_role(org_id, 'editor') and created_by = (select auth.uid()));
create policy materials_edit on public.materials for update to authenticated
  using (private.has_role(org_id, 'editor')) with check (private.has_role(org_id, 'editor'));
create policy materials_del on public.materials for delete to authenticated
  using (private.has_role(org_id, 'editor'));
grant select, insert, delete on public.materials to authenticated;
grant update (name, body) on public.materials to authenticated;

-- at most 200 items per business, so nobody can fill the storage
create or replace function private.materials_cap() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.materials where org_id = new.org_id) >= 200 then
    raise exception 'too many materials' using errcode = '54000'; end if;
  return new;
end $$;
revoke all on function private.materials_cap() from public, anon, authenticated;
create trigger materials_cap before insert on public.materials for each row execute function private.materials_cap();

-- admin: what each client has sent
create or replace function public.admin_materials(p_user uuid, p_org uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.admin_is_staff(p_user) then raise exception 'not staff' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'name', name, 'path', path, 'body', body, 'size', size, 'created_at', created_at) order by created_at desc)
    from public.materials where org_id = p_org), '[]'::jsonb);
end $$;
revoke all on function public.admin_materials(uuid, uuid) from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then
  grant execute on function public.admin_materials(uuid, uuid) to service_role; end if; end $$;

-- the admin client list also shows the stage and how many materials arrived
create or replace function public.admin_clients(p_user uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.admin_is_staff(p_user) then raise exception 'not staff' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(c order by c->>'created_at' desc) from (
    select jsonb_build_object(
      'id', o.id, 'name', o.name, 'plan', o.plan, 'billing', o.billing, 'build_mode', o.build_mode,
      'plan_started_at', o.plan_started_at, 'delivery_due', o.delivery_due, 'created_at', o.created_at,
      'stage', o.stage, 'stage_at', o.stage_at,
      'materials', (select count(*) from public.materials x where x.org_id = o.id),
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

-- ------------------------------------------------------------ private file storage (Supabase Storage)
-- Files live under "<org id>/..." in the private bucket "materials". A member of the business can read;
-- editors and up can upload and delete. Our server reads with the service role (admin page).
create or replace function private.org_of_path(p text) returns uuid language plpgsql immutable set search_path = '' as $$
begin return split_part(p, '/', 1)::uuid; exception when others then return null; end $$;
revoke all on function private.org_of_path(text) from public, anon;
grant execute on function private.org_of_path(text) to authenticated;

do $$ begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('materials', 'materials', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'])
    on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
    execute $p$create policy materials_files_read on storage.objects for select to authenticated
      using (bucket_id = 'materials' and private.has_role(private.org_of_path(name), 'viewer'))$p$;
    execute $p$create policy materials_files_add on storage.objects for insert to authenticated
      with check (bucket_id = 'materials' and private.has_role(private.org_of_path(name), 'editor'))$p$;
    execute $p$create policy materials_files_del on storage.objects for delete to authenticated
      using (bucket_id = 'materials' and private.has_role(private.org_of_path(name), 'editor'))$p$;
  end if;
end $$;

commit;
