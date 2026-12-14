-- Uživatelé A a B (vzniknou z testu 01) – každý má svou organizaci.
reset role;
select org_id as a_org from public.memberships where user_id = '11111111-1111-1111-1111-111111111111' \gset
select org_id as b_org from public.memberships where user_id = '22222222-2222-2222-2222-222222222222' \gset
select set_config('test.a_org', :'a_org', false), set_config('test.b_org', :'b_org', false) \gset

-- B si založí klienta
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false) \gset
insert into public.clients (org_id, name) values (current_setting('test.b_org')::uuid, 'Klient B') ;

-- A pracuje ve své organizaci
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false) \gset
insert into public.clients (id, org_id, name) values ('aaaaaaaa-0000-0000-0000-000000000001', current_setting('test.a_org')::uuid, 'Klient A');
insert into public.sites (id, org_id, client_id, name) values ('aaaaaaaa-0000-0000-0000-000000000002', current_setting('test.a_org')::uuid, 'aaaaaaaa-0000-0000-0000-000000000001', 'Provozovna');
insert into public.equipment (org_id, site_id, template, data) values (current_setting('test.a_org')::uuid, 'aaaaaaaa-0000-0000-0000-000000000002', 'hasicske-pristroje', '{"typ":"P6"}');
insert into public.protocols (org_id, template, client_id, site_id) values (current_setting('test.a_org')::uuid, 'hasicske-pristroje', 'aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000002');
insert into public.protocols (org_id, template) values (current_setting('test.a_org')::uuid, 'kotle');

do $$ begin
  assert (select count(*) from public.clients) = 1, 'A vidí jen svého klienta';
  assert (select number from public.protocols where template='hasicske-pristroje') = to_char(now(),'YYYY') || '/0001', 'číslo protokolu';
  assert (select number from public.protocols where template='kotle') = to_char(now(),'YYYY') || '/0002', 'číslo protokolu 2';
end $$;

-- Oprava (nová verze) přebírá číslo původního protokolu
insert into public.protocols (org_id, template, previous_id, version)
  select org_id, 'kotle', id, 2 from public.protocols where template='kotle';
do $$ begin
  assert (select count(*) from public.protocols where template='kotle' and number = to_char(now(),'YYYY') || '/0002') = 2, 'verze má stejné číslo';
end $$;
delete from public.protocols where version = 2;

-- A nesmí vložit data do cizí organizace
do $$ begin
  begin
    insert into public.clients (org_id, name) values (current_setting('test.b_org')::uuid, 'hack');
    raise exception 'CHYBA: vložení klienta do cizí organizace';
  exception when insufficient_privilege then null; end;
end $$;

-- A nesmí navázat objekt na cizího klienta (složený cizí klíč)
reset role;
select set_config('test.b_client', id::text, false) from public.clients where name = 'Klient B' \gset
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false) \gset
do $$ begin
  begin
    insert into public.sites (org_id, client_id, name)
    values (current_setting('test.a_org')::uuid, (select '00000000-0000-0000-0000-000000000000'::uuid), 'x');
    raise exception 'CHYBA: objekt s neexistujícím klientem';
  exception when foreign_key_violation then null; end;
end $$;
do $$ begin
  begin
    insert into public.sites (org_id, client_id, name)
    values (current_setting('test.a_org')::uuid, current_setting('test.b_client')::uuid, 'x');
    raise exception 'CHYBA: objekt navázaný na cizího klienta';
  exception when foreign_key_violation then null; end;
end $$;

-- A nesmí sám podepsat (změnit stav)
do $$ begin
  begin
    update public.protocols set status = 'signed';
    raise exception 'CHYBA: uživatel změnil stav protokolu';
  exception when insufficient_privilege then null; end;
end $$;
-- Rozpracovaný protokol A upravit smí
update public.protocols set data = '{"poznamka":"ok"}' where template = 'kotle';

-- Server podepíše protokol → potom je zamčený
reset role;
update public.protocols set status = 'signed', signed_at = now() where template = 'hasicske-pristroje';
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false) \gset
do $$ begin
  begin
    update public.protocols set data = '{"zmena":1}' where template = 'hasicske-pristroje';
    raise exception 'CHYBA: podepsaný protokol šel změnit';
  exception when check_violation then null; end;
  begin
    delete from public.protocols where template = 'hasicske-pristroje';
    raise exception 'CHYBA: podepsaný protokol šel smazat';
  exception when check_violation then null; end;
  begin
    insert into public.protocol_items (org_id, protocol_id)
    select org_id, id from public.protocols where template = 'hasicske-pristroje';
    raise exception 'CHYBA: položka do podepsaného protokolu';
  exception when check_violation then null; end;
end $$;

-- B nevidí nic z A
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false) \gset
do $$ begin
  assert (select count(*) from public.protocols) = 0, 'B nevidí protokoly A';
  assert (select count(*) from public.sites) = 0, 'B nevidí objekty A';
  assert (select count(*) from public.equipment) = 0, 'B nevidí zařízení A';
end $$;

-- Úložiště: A smí soubor jen pod svou organizací
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false) \gset
insert into storage.objects (bucket_id, name) values ('files', current_setting('test.a_org') || '/photos/1.jpg');
do $$ begin
  begin
    insert into storage.objects (bucket_id, name) values ('files', current_setting('test.b_org') || '/photos/x.jpg');
    raise exception 'CHYBA: soubor do cizí organizace';
  exception when insufficient_privilege then null; end;
  begin
    insert into storage.objects (bucket_id, name) values ('files', 'neplatne/x.jpg');
    raise exception 'CHYBA: soubor mimo organizaci';
  exception when insufficient_privilege then null; end;
end $$;
-- Fotka s cestou mimo organizaci je odmítnuta
do $$ begin
  begin
    insert into public.photos (org_id, path) values (current_setting('test.a_org')::uuid, current_setting('test.b_org') || '/x.jpg');
    raise exception 'CHYBA: fotka s cizí cestou';
  exception when check_violation then null; end;
end $$;
-- Spotřebu AI uživatel zapisovat nesmí
do $$ begin
  begin
    insert into public.ai_usage (org_id, purpose, model) values (current_setting('test.a_org')::uuid, 'x', 'y');
    raise exception 'CHYBA: zápis ai_usage';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
-- Audit zaznamenal vytvoření a podpis
do $$ begin
  assert (select count(*) from public.audit_log where action = 'signed') = 1, 'audit podpisu';
end $$;
