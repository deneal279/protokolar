-- Připomínky: uživatel je jen čte, zapisuje server
reset role;
select org_id as a_org from public.memberships where user_id = '11111111-1111-1111-1111-111111111111' \gset
select set_config('test.a_org', :'a_org', false) \gset
insert into public.clients (id, org_id, name, email) values ('dddddddd-0000-0000-0000-000000000001', current_setting('test.a_org')::uuid, 'Klient P', 'k@example.com');
insert into public.reminders (org_id, client_id, template, due_date, remind_at, recipient)
  values (current_setting('test.a_org')::uuid, 'dddddddd-0000-0000-0000-000000000001', 'kotle', current_date + 30, current_date, 'client');

set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false) \gset
do $$ begin
  assert (select count(*) from public.reminders) = 1, 'A vidí svou připomínku';
  begin
    insert into public.reminders (org_id, template, due_date, remind_at, recipient)
      values (current_setting('test.a_org')::uuid, 'kotle', current_date, current_date, 'client');
    raise exception 'CHYBA: uživatel založil připomínku';
  exception when insufficient_privilege then null; end;
  begin
    update public.reminders set status = 'sent';
    raise exception 'CHYBA: uživatel změnil připomínku';
  exception when insufficient_privilege then null; end;
  -- odhlášení připomínek u klienta smí nastavit technik
  update public.clients set reminders_opt_out = true where id = 'dddddddd-0000-0000-0000-000000000001';
  assert (select reminders_opt_out from public.clients where id = 'dddddddd-0000-0000-0000-000000000001'), 'opt-out uložen';
end $$;

-- Cizí uživatel připomínku nevidí
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false) \gset
do $$ begin
  assert (select count(*) from public.reminders) = 0, 'B nevidí připomínky A';
end $$;
reset role;
