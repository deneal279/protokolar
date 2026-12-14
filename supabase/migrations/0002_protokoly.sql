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
