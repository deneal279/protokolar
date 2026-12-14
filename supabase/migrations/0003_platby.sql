-- =====================================================================
-- 0003 Platby: kredity za jednorázové protokoly, zpracované události Stripe
-- =====================================================================

-- Zakoupené jednorázové protokoly (149 Kč/ks nebo balíček 5 ks na 12 měsíců)
create table public.protocol_credits (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  quantity int not null check (quantity > 0),
  remaining int not null check (remaining >= 0),
  expires_at timestamptz not null,
  stripe_session_id text unique,
  amount_czk int,
  created_at timestamptz not null default now(),
  check (remaining <= quantity)
);
create index protocol_credits_org_idx on public.protocol_credits(org_id, expires_at);

alter table public.protocol_credits enable row level security;
create policy "credits_select" on public.protocol_credits
  for select to authenticated using (public.is_org_member(org_id));
-- Zápis jen server (service role) – uživatel nemá insert/update/delete
revoke insert, update, delete on public.protocol_credits from authenticated, anon;

-- Který kredit zaplatil protokol (nastavuje jen server při podpisu)
alter table public.protocols add column credit_id uuid references public.protocol_credits(id) on delete set null;

-- Zpracované události Stripe (aby se platba nezapočítala dvakrát)
create table public.stripe_events (
  id text primary key,
  type text not null,
  created_at timestamptz not null default now()
);
alter table public.stripe_events enable row level security;
revoke all on public.stripe_events from authenticated, anon;

-- Počet platných zbývajících kreditů organizace
create or replace function public.credits_available(p_org uuid)
returns int language sql stable security definer set search_path = public as $$
  select coalesce(sum(remaining), 0)::int from public.protocol_credits
  where org_id = p_org and expires_at > now() and public.is_org_member(p_org)
$$;
grant execute on function public.credits_available(uuid) to authenticated;

-- Odečte 1 kredit (nejdřív ten, který vyprší nejdřív). Vrací id kreditu, nebo null.
-- Volá jen server (service role) při podpisu protokolu.
create or replace function public.consume_protocol_credit(p_org uuid, p_protocol uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  select id into v_id from public.protocol_credits
    where org_id = p_org and remaining > 0 and expires_at > now()
    order by expires_at
    limit 1
    for update skip locked;
  if v_id is null then return null; end if;
  update public.protocol_credits set remaining = remaining - 1 where id = v_id;
  update public.protocols set credit_id = v_id where id = p_protocol and org_id = p_org;
  return v_id;
end;
$$;
revoke execute on function public.consume_protocol_credit(uuid, uuid) from public, authenticated, anon;
