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
