-- Soubory podepsaných protokolů, mazání účtů, hlídání chyb
reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('66666666-6666-6666-6666-666666666666', 'maz@x.cz', '{"company_name":"Mazaná"}'),
 ('66666666-6666-6666-6666-666666666667', 'kolega@x.cz', '{"company_name":"Kolega"}');
select org_id as o from public.memberships where user_id = '66666666-6666-6666-6666-666666666666' \gset
select set_config('test.o', :'o', false) \gset
insert into public.memberships (org_id, user_id, role) values (:'o', '66666666-6666-6666-6666-666666666667', 'technician');
insert into public.clients (id, org_id, name) values ('66660000-0000-0000-0000-000000000001', :'o', 'K');
insert into public.sites (id, org_id, client_id, name) values ('66660000-0000-0000-0000-000000000002', :'o', '66660000-0000-0000-0000-000000000001', 'S');
insert into public.equipment (id, org_id, site_id, template) values ('66660000-0000-0000-0000-000000000003', :'o', '66660000-0000-0000-0000-000000000002', 'kotle');
insert into public.protocols (id, org_id, template, client_id, site_id, technician_id, created_by) values
 ('66660000-0000-0000-0000-000000000004', :'o', 'kotle', '66660000-0000-0000-0000-000000000001', '66660000-0000-0000-0000-000000000002', '66666666-6666-6666-6666-666666666667', '66666666-6666-6666-6666-666666666667');
insert into public.protocol_items (id, org_id, protocol_id, equipment_id) values ('66660000-0000-0000-0000-000000000005', :'o', '66660000-0000-0000-0000-000000000004', '66660000-0000-0000-0000-000000000003');
insert into public.photos (org_id, protocol_id, item_id, path, created_by) values (:'o', '66660000-0000-0000-0000-000000000004', '66660000-0000-0000-0000-000000000005', :'o' || '/photos/a.jpg', '66666666-6666-6666-6666-666666666667');
insert into public.signatures (org_id, protocol_id, role, path) values (:'o', '66660000-0000-0000-0000-000000000004', 'technician', :'o' || '/signatures/a.png');
insert into storage.objects (bucket_id, name) values ('files', :'o' || '/pdf/a.pdf'), ('files', :'o' || '/photos/a.jpg'), ('files', :'o' || '/signatures/a.png'), ('files', :'o' || '/photos/volna.jpg');
update public.protocols set status = 'signed' where id = '66660000-0000-0000-0000-000000000004';

set role authenticated;
select set_config('request.jwt.claim.sub', '66666666-6666-6666-6666-666666666666', false) \gset
do $$ declare n int; o text := current_setting('test.o'); begin
  update storage.objects set name = name where name like o || '/%'; get diagnostics n = row_count;
  assert n = 0, 'soubory nejde přepsat';
  delete from storage.objects where name like o || '/%'; get diagnostics n = row_count;
  assert n = 1, 'smazat jde jen volná fotka';
  begin
    insert into storage.objects (bucket_id, name) values ('files', o || '/pdf/podvrh.pdf');
    raise exception 'CHYBA: uživatel nahrál do pdf/';
  exception when insufficient_privilege then null; end;
  insert into storage.objects (bucket_id, name) values ('files', o || '/photos/nova.jpg');
  begin
    delete from public.photos where path like '%a.jpg';
    raise exception 'CHYBA: fotka podepsaného protokolu smazána';
  exception when check_violation then null; end;
  begin
    update public.protocols set client_id = null where id = '66660000-0000-0000-0000-000000000004';
    raise exception 'CHYBA: přímá změna podepsaného protokolu';
  exception when check_violation then null; end;
  begin
    perform public.log_app_error('a', 'b', 'c');
    raise exception 'CHYBA: uživatel zapsal chybu';
  exception when insufficient_privilege then null; end;
end $$;

reset role;
-- Smazání zařízení, klienta a kolegy projde, protokol zůstane
delete from public.equipment where id = '66660000-0000-0000-0000-000000000003';
delete from public.clients where id = '66660000-0000-0000-0000-000000000001';
delete from auth.users where id = '66666666-6666-6666-6666-666666666667';
do $$ begin
  assert (select technician_id is null and client_id is null and site_id is null and status = 'signed' from public.protocols where id = '66660000-0000-0000-0000-000000000004'), 'protokol zůstal bez odkazů';
  assert public.log_app_error('k', 's', 'm'), 'první chyba → e-mail';
  assert not public.log_app_error('k', 's', 'm'), 'opakovaná chyba → bez e-mailu';
  assert (select count = 2 from public.app_errors where key = 'k'), 'počítadlo';
end $$;
-- Smazání celé firmy i s podepsaným protokolem
delete from public.organizations where id = :'o';
do $$ begin
  assert not exists (select 1 from public.protocols where id = '66660000-0000-0000-0000-000000000004'), 'firma smazána i s protokoly';
end $$;
