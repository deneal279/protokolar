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
