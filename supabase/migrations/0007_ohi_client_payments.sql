-- 0007: a client's own payment history, read-only, for "Plan și facturi".
-- Only the business's owner/admins see it, and only amount, month, date and method (OHI's internal note is left out).
create or replace function public.my_payments(p_org uuid)
returns table (amount numeric, period date, paid_on date, method text)
language sql stable security definer set search_path = '' as $$
  select p.amount, p.period, p.paid_on, p.method
  from public.payments p
  where p.org_id = p_org and private.has_role(p_org, 'admin')
  order by p.period desc, p.paid_on desc
  limit 36
$$;
revoke all on function public.my_payments(uuid) from public, anon;
grant execute on function public.my_payments(uuid) to authenticated;
