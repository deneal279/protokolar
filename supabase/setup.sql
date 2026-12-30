-- =====================================================================
-- CELÁ DATABÁZE NAJEDNOU – jen pro NOVÝ (prázdný) projekt Supabase.
-- Supabase → SQL Editor → New query → vložit celý soubor → Run.
-- Soubor se generuje příkazem `npm run db:bundle`, neupravujte ho ručně.
-- Obsahuje: 0001_zaklad.sql, 0002_protokoly.sql, 0003_platby.sql, 0004_pripominky.sql, 0005_tym.sql, 0006_pred_spustenim.sql
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0001_zaklad.sql
-- ---------------------------------------------------------------------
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

-- ---------------------------------------------------------------------
-- 0002_protokoly.sql
-- ---------------------------------------------------------------------
-- =====================================================================
-- 0002 Protokoly: klienti, objekty, zařízení, zakázky, protokoly,
-- položky, fotky, podpisy, připomínky, AI spotřeba, auditní stopa, úložiště
-- =====================================================================

-- Pořadové číslo protokolu v rámci organizace
alter table public.organizations add column protocol_seq int not null default 0;

-- ---------------------------------------------------------------------
-- Klienti
-- ---------------------------------------------------------------------
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  kind text not null default 'company' check (kind in ('company', 'person')),
  name text not null,
  ico text,
  dic text,
  contact_person text,
  email text,
  phone text,
  street text,
  city text,
  zip text,
  note text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, org_id)
);
create index clients_org_idx on public.clients(org_id, name);

-- ---------------------------------------------------------------------
-- Objekty (adresy/místa u klienta)
-- ---------------------------------------------------------------------
create table public.sites (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  client_id uuid not null,
  name text not null,
  street text,
  city text,
  zip text,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, org_id),
  foreign key (client_id, org_id) references public.clients(id, org_id) on delete cascade
);
create index sites_client_idx on public.sites(client_id);

-- ---------------------------------------------------------------------
-- Zařízení u objektu (hasicí přístroje, kotle, spalinové cesty, místnosti…)
-- data = parametry podle šablony (výrobce, typ, výr. číslo, …)
-- ---------------------------------------------------------------------
create table public.equipment (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  site_id uuid not null,
  template text not null,
  kind text,
  inventory_no text,
  location text,
  data jsonb not null default '{}'::jsonb,
  active boolean not null default true,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, org_id),
  foreign key (site_id, org_id) references public.sites(id, org_id) on delete cascade
);
create index equipment_site_idx on public.equipment(site_id, template, position);

-- ---------------------------------------------------------------------
-- Zakázky (plánovač)
-- ---------------------------------------------------------------------
create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  client_id uuid,
  site_id uuid,
  template text not null,
  scheduled_at timestamptz not null,
  duration_minutes int,
  assigned_to uuid references auth.users(id) on delete set null,
  status text not null default 'planned' check (status in ('planned', 'done', 'canceled')),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, org_id),
  foreign key (client_id, org_id) references public.clients(id, org_id) on delete cascade,
  foreign key (site_id, org_id) references public.sites(id, org_id) on delete cascade
);
create index jobs_org_date_idx on public.jobs(org_id, scheduled_at);

-- ---------------------------------------------------------------------
-- Protokoly
-- ---------------------------------------------------------------------
create table public.protocols (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  template text not null,
  status text not null default 'draft' check (status in ('draft', 'signed', 'sent')),
  number text,
  client_id uuid,
  site_id uuid,
  job_id uuid,
  technician_id uuid references auth.users(id) on delete set null,
  -- Údaje formuláře (podle šablony)
  data jsonb not null default '{}'::jsonb,
  -- AI metadata k polím: { pole: { confidence, source, confirmed } }
  ai_meta jsonb not null default '{}'::jsonb,
  -- Snímek údajů firmy, technika, klienta a objektu v okamžiku podpisu
  snapshot jsonb,
  inspection_date date not null default current_date,
  next_due_date date,
  customer_absent boolean not null default false,
  customer_absent_note text,
  version int not null default 1,
  previous_id uuid references public.protocols(id) on delete set null,
  pdf_path text,
  signed_at timestamptz,
  sent_at timestamptz,
  sent_to text,
  is_demo boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, org_id),
  foreign key (client_id, org_id) references public.clients(id, org_id) on delete set null (client_id),
  foreign key (site_id, org_id) references public.sites(id, org_id) on delete set null (site_id),
  foreign key (job_id, org_id) references public.jobs(id, org_id) on delete set null (job_id)
);
create index protocols_org_idx on public.protocols(org_id, created_at desc);
create index protocols_site_idx on public.protocols(site_id, created_at desc);
create index protocols_due_idx on public.protocols(org_id, next_due_date);

-- Položky protokolu (např. jednotlivé hasicí přístroje a výsledek kontroly)
create table public.protocol_items (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  protocol_id uuid not null,
  equipment_id uuid,
  position int not null default 0,
  -- Výsledek: ok / defect (závada) / retired (vyřazen) / missing (nenalezen)
  result text check (result in ('ok', 'defect', 'retired', 'missing')),
  -- Kopie údajů zařízení v době kontroly
  data jsonb not null default '{}'::jsonb,
  ai_meta jsonb not null default '{}'::jsonb,
  -- Závady: [{ code, label, description, measure, deadline }]
  defects jsonb not null default '[]'::jsonb,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, org_id),
  foreign key (protocol_id, org_id) references public.protocols(id, org_id) on delete cascade,
  foreign key (equipment_id, org_id) references public.equipment(id, org_id) on delete set null (equipment_id)
);
create index protocol_items_protocol_idx on public.protocol_items(protocol_id, position);

-- Fotky (soubory v úložišti „files“, cesta začíná ID organizace)
create table public.photos (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  protocol_id uuid,
  item_id uuid,
  path text not null,
  caption text,
  kind text not null default 'general',
  width int,
  height int,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (protocol_id, org_id) references public.protocols(id, org_id) on delete cascade,
  foreign key (item_id, org_id) references public.protocol_items(id, org_id) on delete cascade,
  check (path like org_id::text || '/%')
);
create index photos_protocol_idx on public.photos(protocol_id, created_at);

-- Podpisy
create table public.signatures (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  protocol_id uuid not null,
  role text not null check (role in ('technician', 'customer', 'other')),
  name text,
  path text not null,
  signed_at timestamptz not null default now(),
  foreign key (protocol_id, org_id) references public.protocols(id, org_id) on delete cascade,
  unique (protocol_id, role),
  check (path like org_id::text || '/%')
);

-- Připomínky dalších kontrol (logika ve fázi 6)
create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  protocol_id uuid,
  client_id uuid,
  site_id uuid,
  template text not null,
  due_date date not null,
  remind_at date not null,
  recipient text not null check (recipient in ('client', 'technician')),
  status text not null default 'pending' check (status in ('pending', 'sent', 'canceled', 'done')),
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (protocol_id, org_id) references public.protocols(id, org_id) on delete cascade,
  foreign key (client_id, org_id) references public.clients(id, org_id) on delete cascade,
  foreign key (site_id, org_id) references public.sites(id, org_id) on delete cascade
);
create index reminders_due_idx on public.reminders(status, remind_at);

-- Spotřeba AI (zapisuje jen server)
create table public.ai_usage (
  id bigint generated always as identity primary key,
  org_id uuid not null references public.organizations(id) on delete cascade,
  protocol_id uuid references public.protocols(id) on delete set null,
  user_id uuid references auth.users(id) on delete set null,
  purpose text not null,
  model text not null,
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  cache_read_tokens int not null default 0,
  cache_write_tokens int not null default 0,
  cost_usd numeric(10, 5) not null default 0,
  ok boolean not null default true,
  error text,
  created_at timestamptz not null default now()
);
create index ai_usage_org_idx on public.ai_usage(org_id, created_at desc);

-- Auditní stopa (zapisují triggery / server)
create table public.audit_log (
  id bigint generated always as identity primary key,
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid,
  action text not null,
  entity text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_org_idx on public.audit_log(org_id, created_at desc);

-- ---------------------------------------------------------------------
-- updated_at
-- ---------------------------------------------------------------------
create trigger clients_touch before update on public.clients for each row execute function public.touch_updated_at();
create trigger sites_touch before update on public.sites for each row execute function public.touch_updated_at();
create trigger equipment_touch before update on public.equipment for each row execute function public.touch_updated_at();
create trigger jobs_touch before update on public.jobs for each row execute function public.touch_updated_at();
create trigger protocols_touch before update on public.protocols for each row execute function public.touch_updated_at();
create trigger protocol_items_touch before update on public.protocol_items for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Číslo protokolu: ROK/0001 v rámci organizace
-- ---------------------------------------------------------------------
create or replace function public.assign_protocol_number()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_seq int;
begin
  -- Oprava (nová verze) přebírá číslo původního protokolu
  if new.previous_id is not null then
    select number into new.number from public.protocols
      where id = new.previous_id and org_id = new.org_id;
  end if;
  if new.number is null then
    update public.organizations set protocol_seq = protocol_seq + 1
      where id = new.org_id returning protocol_seq into v_seq;
    new.number := to_char(now(), 'YYYY') || '/' || lpad(v_seq::text, 4, '0');
  end if;
  return new;
end;
$$;
create trigger protocols_number before insert on public.protocols
  for each row execute function public.assign_protocol_number();

-- ---------------------------------------------------------------------
-- Zamčení podepsaného protokolu (auditní stopa): po podpisu lze měnit jen
-- stav odeslání a cestu k PDF. Oprava = nová verze (previous_id).
-- ---------------------------------------------------------------------
create or replace function public.protect_signed_protocol()
returns trigger language plpgsql as $$
declare
  allowed text[] := array['status', 'sent_at', 'sent_to', 'pdf_path', 'updated_at', 'next_due_date'];
begin
  if tg_op = 'DELETE' then
    -- Systémové mazání (smazání celé organizace serverem) je povolené.
    if current_user in ('service_role', 'postgres', 'supabase_admin') then
      return old;
    end if;
    if old.status <> 'draft' then
      raise exception 'Podepsaný protokol nelze smazat.' using errcode = 'check_violation';
    end if;
    return old;
  end if;
  if old.status <> 'draft' then
    if (to_jsonb(new) - allowed) is distinct from (to_jsonb(old) - allowed) then
      raise exception 'Podepsaný protokol nelze měnit. Vytvořte opravu jako novou verzi.'
        using errcode = 'check_violation';
    end if;
    if new.status = 'draft' then
      raise exception 'Podepsaný protokol nelze vrátit do rozpracovaných.' using errcode = 'check_violation';
    end if;
  end if;
  return new;
end;
$$;
create trigger protocols_protect before update or delete on public.protocols
  for each row execute function public.protect_signed_protocol();

-- Položky, fotky a podpisy podepsaného protokolu jsou také zamčené
create or replace function public.protect_protocol_children()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_pid uuid := coalesce(case when tg_op = 'DELETE' then old.protocol_id else new.protocol_id end, null);
  v_status text;
begin
  if v_pid is null then
    return coalesce(new, old);
  end if;
  select status into v_status from public.protocols where id = v_pid;
  -- Výjimka: při mazání celého protokolu (kaskáda) už rodič neexistuje
  if v_status is not null and v_status <> 'draft' then
    -- Podpisy se zapisují ve stejné transakci těsně před přepnutím na „signed“,
    -- takže zamykáme jen protokoly, které už podepsané jsou.
    raise exception 'Podepsaný protokol nelze měnit.' using errcode = 'check_violation';
  end if;
  return coalesce(new, old);
end;
$$;
create trigger protocol_items_protect before insert or update or delete on public.protocol_items
  for each row execute function public.protect_protocol_children();
create trigger photos_protect before insert or update or delete on public.photos
  for each row execute function public.protect_protocol_children();
create trigger signatures_protect before insert or update or delete on public.signatures
  for each row execute function public.protect_protocol_children();

-- Audit: změny stavu protokolu
create or replace function public.audit_protocol()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.audit_log(org_id, user_id, action, entity, entity_id, details)
    values (new.org_id, auth.uid(), 'created', 'protocol', new.id,
            jsonb_build_object('number', new.number, 'template', new.template, 'previous_id', new.previous_id));
  elsif new.status is distinct from old.status then
    insert into public.audit_log(org_id, user_id, action, entity, entity_id, details)
    values (new.org_id, auth.uid(), new.status, 'protocol', new.id,
            jsonb_build_object('number', new.number, 'sent_to', new.sent_to));
  end if;
  return new;
end;
$$;
create trigger protocols_audit after insert or update on public.protocols
  for each row execute function public.audit_protocol();

-- ---------------------------------------------------------------------
-- RLS: vše jen v rámci mé organizace
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['clients', 'sites', 'equipment', 'jobs', 'protocols', 'protocol_items',
                           'photos', 'signatures', 'reminders']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.is_org_member(org_id))', t || '_select', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.is_org_member(org_id))', t || '_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.is_org_member(org_id)) with check (public.is_org_member(org_id))', t || '_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using (public.is_org_member(org_id))', t || '_delete', t);
  end loop;
end $$;

-- Spotřebu AI a audit smí jen číst (zapisuje server / triggery)
alter table public.ai_usage enable row level security;
alter table public.audit_log enable row level security;
create policy ai_usage_select on public.ai_usage for select to authenticated using (public.is_org_owner(org_id));
create policy audit_log_select on public.audit_log for select to authenticated using (public.is_org_member(org_id));
revoke insert, update, delete on public.ai_usage, public.audit_log from authenticated, anon;

-- Stav protokolu (podpis / odeslání) mění jen server – uživatel jen rozpracovaný obsah.
revoke update on public.protocols from authenticated;
grant update (client_id, site_id, job_id, data, ai_meta, inspection_date, next_due_date,
              customer_absent, customer_absent_note) on public.protocols to authenticated;
revoke insert on public.protocols from authenticated;
grant insert (org_id, template, client_id, site_id, job_id, technician_id, data, ai_meta,
              inspection_date, next_due_date, previous_id, version, created_by) on public.protocols to authenticated;

-- ---------------------------------------------------------------------
-- Úložiště souborů: soukromý bucket „files“, cesta = <org_id>/...
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('files', 'files', false, 15728640,
        array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

create or replace function public.storage_org(p_name text)
returns uuid language plpgsql immutable as $$
begin
  return split_part(p_name, '/', 1)::uuid;
exception when others then
  return null;
end;
$$;

create policy files_select on storage.objects for select to authenticated
  using (bucket_id = 'files' and public.is_org_member(public.storage_org(name)));
create policy files_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'files' and public.is_org_member(public.storage_org(name)));
create policy files_update on storage.objects for update to authenticated
  using (bucket_id = 'files' and public.is_org_member(public.storage_org(name)));
create policy files_delete on storage.objects for delete to authenticated
  using (bucket_id = 'files' and public.is_org_member(public.storage_org(name))
         and name not like '%/pdf/%');

-- ---------------------------------------------------------------------
-- 0003_platby.sql
-- ---------------------------------------------------------------------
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

-- ---------------------------------------------------------------------
-- 0004_pripominky.sql
-- ---------------------------------------------------------------------
-- Fáze 6: připomínky dalších kontrol a plánovač zakázek

-- Klient si může připomínky odhlásit (odkaz v e-mailu) nebo je technik vypne ručně.
alter table public.clients add column if not exists reminders_opt_out boolean not null default false;

-- Připomínky zakládá a odesílá jen server (aby nešlo rozesílat e-maily na libovolné adresy).
revoke insert, update, delete on public.reminders from authenticated, anon;
create unique index if not exists reminders_protocol_recipient_uidx
  on public.reminders(protocol_id, recipient) where protocol_id is not null;
create index if not exists reminders_site_idx on public.reminders(site_id, template, status);

-- Zakázky: kdy jsme zákazníkovi poslali termín, a vazba na vzniklý protokol.
alter table public.jobs add column if not exists client_notified_at timestamptz;
create index if not exists jobs_site_idx on public.jobs(site_id, template, status);

-- ---------------------------------------------------------------------
-- 0005_tym.sql
-- ---------------------------------------------------------------------
-- Fáze 7: tým – pozvánky kolegů, místa v tarifu, ochrana posledního majitele

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  email text not null check (position('@' in email) > 1),
  role text not null default 'technician' check (role in ('owner', 'technician')),
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '14 days'),
  accepted_at timestamptz
);
create unique index invitations_pending_uidx on public.invitations(org_id, lower(email)) where accepted_at is null;
alter table public.invitations enable row level security;
create policy invitations_select on public.invitations for select to authenticated using (public.is_org_member(org_id));
-- Pozvánky zakládá jen server (kontroluje počet míst v tarifu).
revoke insert, update, delete on public.invitations from authenticated, anon;

-- Členy přidává jen server / registrace z pozvánky (kvůli počtu míst). Majitel smí měnit roli a odebírat.
revoke insert, update on public.memberships from authenticated, anon;
grant update (role) on public.memberships to authenticated;

-- Firma musí mít vždy aspoň jednoho majitele.
create or replace function public.keep_one_owner()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.role = 'owner' and (tg_op = 'DELETE' or new.role <> 'owner') then
    -- mazání celé firmy nebo uživatele (kaskáda) nechat projít
    if not exists (select 1 from public.organizations where id = old.org_id) then return coalesce(new, old); end if;
    if not exists (select 1 from auth.users where id = old.user_id) then return coalesce(new, old); end if;
    if not exists (select 1 from public.memberships where org_id = old.org_id and role = 'owner' and user_id <> old.user_id) then
      raise exception 'Firma musí mít alespoň jednoho majitele.';
    end if;
  end if;
  return coalesce(new, old);
end;
$$;
create trigger memberships_keep_owner before update or delete on public.memberships
  for each row execute function public.keep_one_owner();

-- Registrace: pokud na e-mail čeká pozvánka, nový uživatel se přidá do firmy (nezakládá si vlastní).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
  v_name text;
  v_inv public.invitations%rowtype;
begin
  select * into v_inv from public.invitations
   where lower(email) = lower(new.email) and accepted_at is null and expires_at > now()
   order by created_at desc limit 1;

  if found then
    v_org := v_inv.org_id;
    insert into public.memberships (org_id, user_id, role) values (v_org, new.id, v_inv.role);
    update public.invitations set accepted_at = now() where id = v_inv.id;
  else
    v_name := coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'company_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      'Moje firma'
    );
    insert into public.organizations (name, email, trial_ends_at)
    values (v_name, new.email, now() + interval '14 days')
    returning id into v_org;
    insert into public.memberships (org_id, user_id, role) values (v_org, new.id, 'owner');
  end if;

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

-- ---------------------------------------------------------------------
-- 0006_pred_spustenim.sql
-- ---------------------------------------------------------------------
-- Před spuštěním: neměnné soubory podepsaných protokolů, mazání účtů, hlídání chyb

-- ---------------------------------------------------------------------
-- 1) Soubory podepsaných protokolů nejde přepsat ani smazat
-- ---------------------------------------------------------------------
-- Je soubor součástí podepsaného protokolu (fotka nebo podpis)?
create or replace function public.file_is_locked(p_name text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.photos f join public.protocols p on p.id = f.protocol_id
                 where f.path = p_name and p.status <> 'draft')
      or exists (select 1 from public.signatures s join public.protocols p on p.id = s.protocol_id
                 where s.path = p_name and p.status <> 'draft')
$$;
revoke execute on function public.file_is_locked(text) from public, anon;
grant execute on function public.file_is_locked(text) to authenticated;

-- Přepisování souborů aplikace nepotřebuje (každý soubor má vlastní název).
drop policy if exists files_update on storage.objects;
-- Složku pdf/ plní jen server.
drop policy if exists files_insert on storage.objects;
create policy files_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'files' and public.is_org_member(public.storage_org(name)) and name not like '%/pdf/%');
drop policy if exists files_delete on storage.objects;
create policy files_delete on storage.objects for delete to authenticated
  using (bucket_id = 'files' and public.is_org_member(public.storage_org(name))
         and name not like '%/pdf/%' and not public.file_is_locked(name));

-- ---------------------------------------------------------------------
-- 2) Smazání firmy, uživatele nebo klienta nesmí narazit na zámek protokolu.
--    Databáze přitom sama maže návazné řádky nebo ruší odkazy (vnořený trigger = hloubka > 1).
--    Přímou změnu od uživatele (hloubka 1) dál blokujeme.
-- ---------------------------------------------------------------------
create or replace function public.protect_signed_protocol()
returns trigger language plpgsql as $$
declare
  allowed text[] := array['status', 'sent_at', 'sent_to', 'pdf_path', 'updated_at', 'next_due_date'];
  links text[] := array['client_id', 'site_id', 'job_id', 'technician_id', 'created_by', 'previous_id', 'credit_id'];
begin
  if tg_op = 'DELETE' then
    if pg_trigger_depth() > 1 or current_user in ('service_role', 'postgres', 'supabase_admin') then
      return old;
    end if;
    if old.status <> 'draft' then
      raise exception 'Podepsaný protokol nelze smazat.' using errcode = 'check_violation';
    end if;
    return old;
  end if;
  if old.status <> 'draft' then
    if pg_trigger_depth() > 1 then allowed := allowed || links; end if;
    if (to_jsonb(new) - allowed) is distinct from (to_jsonb(old) - allowed) then
      raise exception 'Podepsaný protokol nelze měnit. Vytvořte opravu jako novou verzi.'
        using errcode = 'check_violation';
    end if;
    if new.status = 'draft' then
      raise exception 'Podepsaný protokol nelze vrátit do rozpracovaných.' using errcode = 'check_violation';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.protect_protocol_children()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_pid uuid := case when tg_op = 'DELETE' then old.protocol_id else new.protocol_id end;
begin
  if pg_trigger_depth() > 1 then return coalesce(new, old); end if;
  if exists (select 1 from public.protocols where id = v_pid and status <> 'draft')
     or (tg_op = 'UPDATE' and exists (select 1 from public.protocols where id = old.protocol_id and status <> 'draft')) then
    raise exception 'Podepsaný protokol nelze měnit.' using errcode = 'check_violation';
  end if;
  return coalesce(new, old);
end;
$$;

-- Číslo protokolu podle českého roku (ne podle UTC – o půlnoci na Nový rok).
create or replace function public.assign_protocol_number()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_seq int;
begin
  if new.previous_id is not null then
    select number into new.number from public.protocols
      where id = new.previous_id and org_id = new.org_id;
  end if;
  if new.number is null then
    update public.organizations set protocol_seq = protocol_seq + 1
      where id = new.org_id returning protocol_seq into v_seq;
    new.number := to_char(now() at time zone 'Europe/Prague', 'YYYY') || '/' || lpad(v_seq::text, 4, '0');
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- 3) Smazání dat 24 měsíců po konci předplatného: kdy jsme na to upozornili
-- ---------------------------------------------------------------------
alter table public.organizations add column if not exists deletion_warned_at timestamptz;

-- ---------------------------------------------------------------------
-- 4) Hlídání chyb a pravidelných úloh (vidí jen server)
-- ---------------------------------------------------------------------
create table if not exists public.app_errors (
  key text primary key,
  source text not null,
  message text not null,
  count int not null default 1,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  notified_at timestamptz
);
create table if not exists public.job_runs (
  job text primary key,
  last_ok_at timestamptz,
  report jsonb not null default '{}'::jsonb
);
alter table public.app_errors enable row level security;
alter table public.job_runs enable row level security;
revoke all on public.app_errors, public.job_runs from authenticated, anon;

-- Zapíše chybu a řekne, jestli o ní teď poslat e-mail (o stejné chybě nejvýš jednou za 6 hodin).
create or replace function public.log_app_error(p_key text, p_source text, p_message text)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_notify boolean;
begin
  insert into public.app_errors as e (key, source, message) values (p_key, p_source, p_message)
  on conflict (key) do update set count = e.count + 1, last_at = now(), message = excluded.message;
  update public.app_errors set notified_at = now()
    where key = p_key and (notified_at is null or notified_at < now() - interval '6 hours')
    returning true into v_notify;
  return coalesce(v_notify, false);
end;
$$;
revoke execute on function public.log_app_error(text, text, text) from public, authenticated, anon;
grant execute on function public.log_app_error(text, text, text) to service_role;

-- ---------------------------------------------------------------------
-- Vazba členství → profil. Bez ní API neumí vypsat jména členů firmy.
-- Odložená kontrola: při registraci vzniká členství dřív než profil.
-- ---------------------------------------------------------------------
alter table public.memberships
  add constraint memberships_profile_fkey foreign key (user_id) references public.profiles(id)
  on delete cascade deferrable initially deferred;
