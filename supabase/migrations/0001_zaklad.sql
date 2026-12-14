-- =====================================================================
-- 0001 Základ: organizace, členství, profily, registrace, RLS
-- Spouští se v Supabase → SQL Editor (nebo `supabase db push`).
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Organizace (firma technika). Jedna organizace = jeden zákazník/tarif.
-- ---------------------------------------------------------------------
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Moje firma',
  ico text,
  dic text,
  street text,
  city text,
  zip text,
  phone text,
  email text,
  web text,
  logo_path text,
  -- Obory, které organizace používá (slugy šablon).
  templates text[] not null default '{}',
  -- Nastavení vzhledu PDF a e-mailů (barva, patička, texty).
  pdf_settings jsonb not null default '{}'::jsonb,
  email_settings jsonb not null default '{}'::jsonb,

  -- --- Fakturace / tarif (mění jen server, ne uživatel) ---
  plan text not null default 'trial'
    check (plan in ('trial', 'single', 'start', 'profi', 'team')),
  billing_interval text check (billing_interval in ('month', 'year')),
  subscription_status text not null default 'trialing'
    check (subscription_status in ('trialing', 'active', 'past_due', 'canceled', 'read_only')),
  trial_ends_at timestamptz not null default (now() + interval '14 days'),
  current_period_end timestamptz,
  past_due_since timestamptz,
  seats int not null default 1,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,

  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Členství uživatele v organizaci + role
-- ---------------------------------------------------------------------
create table public.memberships (
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'technician' check (role in ('owner', 'technician')),
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index memberships_user_idx on public.memberships(user_id);

-- ---------------------------------------------------------------------
-- Profil uživatele (technika)
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  phone text,
  -- Číslo osvědčení / oprávnění (obecné) + případně podle oboru { "hasicske-pristroje": "..." }
  certificate_number text,
  certificates jsonb not null default '{}'::jsonb,
  signature_path text,
  stamp_path text,
  current_org_id uuid references public.organizations(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Pomocné funkce pro RLS (security definer = obejdou RLS uvnitř, aby
-- nevznikla nekonečná rekurze). Vrací jen ano/ne pro aktuálního uživatele.
-- ---------------------------------------------------------------------
create or replace function public.is_org_member(p_org uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.memberships m
    where m.org_id = p_org and m.user_id = auth.uid()
  );
$$;

create or replace function public.is_org_owner(p_org uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.memberships m
    where m.org_id = p_org and m.user_id = auth.uid() and m.role = 'owner'
  );
$$;

-- Automatická aktualizace updated_at
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger organizations_touch before update on public.organizations
  for each row execute function public.touch_updated_at();
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Registrace: po vytvoření uživatele založ profil, organizaci a členství
-- (majitel) a spusť zkušební dobu.
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
  v_name text;
begin
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'company_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    'Moje firma'
  );

  insert into public.organizations (name, email, trial_ends_at)
  values (v_name, new.email, now() + interval '14 days')
  returning id into v_org;

  insert into public.memberships (org_id, user_id, role)
  values (v_org, new.id, 'owner');

  insert into public.profiles (id, email, full_name, current_org_id)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    v_org
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.organizations enable row level security;
alter table public.memberships enable row level security;
alter table public.profiles enable row level security;

-- Organizace: číst smí členové, upravovat jen majitel (a jen povolené sloupce).
create policy "org_select_members" on public.organizations
  for select to authenticated using (public.is_org_member(id));
create policy "org_update_owner" on public.organizations
  for update to authenticated using (public.is_org_owner(id)) with check (public.is_org_owner(id));

-- Fakturační sloupce nesmí uživatel měnit – jen server (service role).
revoke insert, update, delete on public.organizations from authenticated, anon;
grant update (name, ico, dic, street, city, zip, phone, email, web, logo_path,
              templates, pdf_settings, email_settings, onboarding_completed_at)
  on public.organizations to authenticated;

-- Členství: vidím členy svých organizací, spravuje je majitel.
create policy "memberships_select" on public.memberships
  for select to authenticated using (public.is_org_member(org_id));
create policy "memberships_owner_write" on public.memberships
  for all to authenticated using (public.is_org_owner(org_id)) with check (public.is_org_owner(org_id));

-- Profily: svůj profil + profily kolegů z mé organizace (jen čtení).
create policy "profiles_select" on public.profiles
  for select to authenticated using (
    id = auth.uid()
    or exists (
      select 1 from public.memberships m
      where m.user_id = profiles.id and public.is_org_member(m.org_id)
    )
  );
create policy "profiles_update_self" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Přepnutí aktuální organizace jen na takovou, kde jsem členem.
create or replace function public.check_profile_org()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.current_org_id is not null
     and new.current_org_id is distinct from old.current_org_id
     and not exists (select 1 from public.memberships
                     where org_id = new.current_org_id and user_id = new.id) then
    raise exception 'Nejste členem této organizace.';
  end if;
  return new;
end;
$$;
create trigger profiles_check_org before update on public.profiles
  for each row execute function public.check_profile_org();
