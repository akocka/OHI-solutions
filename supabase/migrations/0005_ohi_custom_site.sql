-- 0005: Ultra sites are coded by OHI, not built in the editor. OHI stores the address of that site
-- here; the client can read it (to see and preview their site) but cannot change it.
alter table public.sites add column if not exists custom_url text;
do $$ begin
  alter table public.sites add constraint sites_custom_url_ok
    check (custom_url is null or (length(custom_url) <= 300 and custom_url ~ '^https://[A-Za-z0-9.-]+(:[0-9]+)?(/[^\s<>"'']*)?$'));
exception when duplicate_object then null; end $$;
-- clients already may update only (name, draft) on sites, so custom_url stays OHI-only.

create or replace function public.admin_set_custom_url(p_user uuid, p_org uuid, p_url text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.admin_is_staff(p_user) then raise exception 'not staff' using errcode = '42501'; end if;
  update public.sites set custom_url = nullif(btrim(coalesce(p_url, '')), '') where org_id = p_org;
end $$;
revoke all on function public.admin_set_custom_url(uuid, uuid, text) from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then
  grant execute on function public.admin_set_custom_url(uuid, uuid, text) to service_role; end if; end $$;

-- the admin client list also returns each site's custom address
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
      'sites', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'slug', s.slug, 'name', s.name, 'status', s.status, 'kind', s.kind, 'custom_url', s.custom_url)), '[]'::jsonb)
                from public.sites s where s.org_id = o.id),
      'open_tickets', (select count(*) from public.tickets t where t.org_id = o.id and t.status <> 'closed'),
      'leads_30d', (select count(*) from public.leads l join public.sites s on s.id = l.site_id
                    where s.org_id = o.id and l.created_at > now() - interval '30 days'),
      'note', (select a.note from private.client_admin a where a.org_id = o.id)
    ) c from public.orgs o
    where not exists (select 1 from public.memberships m join private.staff st on st.user_id = m.user_id where m.org_id = o.id)
  ) x), '[]'::jsonb);
end $$;
