-- Tým: pozvánky, členství, poslední majitel
reset role;
select org_id as a_org from public.memberships where user_id = '11111111-1111-1111-1111-111111111111' \gset
select set_config('test.a_org', :'a_org', false) \gset
-- Server pozve technika do firmy A
insert into public.invitations (org_id, email, role, invited_by)
  values (current_setting('test.a_org')::uuid, 'Technik@Test.cz', 'technician', '11111111-1111-1111-1111-111111111111');
-- Technik se zaregistruje → připojí se do A, nezaloží vlastní firmu
insert into auth.users (id, email, raw_user_meta_data) values ('33333333-3333-3333-3333-333333333333', 'technik@test.cz', '{"full_name":"Tomáš T"}');
do $$ begin
  assert (select org_id from public.memberships where user_id = '33333333-3333-3333-3333-333333333333') = current_setting('test.a_org')::uuid, 'technik je v A';
  assert (select role from public.memberships where user_id = '33333333-3333-3333-3333-333333333333') = 'technician';
  assert (select count(*) from public.organizations) = 2, 'nevznikla nová firma';
  assert (select accepted_at is not null from public.invitations where lower(email) = 'technik@test.cz'), 'pozvánka přijata';
  assert (select current_org_id from public.profiles where id = '33333333-3333-3333-3333-333333333333') = current_setting('test.a_org')::uuid;
end $$;

set role authenticated;
-- Technik vidí kolegy, ale nesmí nikoho přidat ani si změnit roli
select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false) \gset
do $$ begin
  assert (select count(*) from public.memberships) = 2, 'technik vidí 2 členy A';
  begin
    insert into public.memberships (org_id, user_id, role) values (current_setting('test.a_org')::uuid, '22222222-2222-2222-2222-222222222222', 'owner');
    raise exception 'CHYBA: technik přidal člena';
  exception when insufficient_privilege then null; end;
  update public.memberships set role = 'owner' where user_id = '33333333-3333-3333-3333-333333333333';
  assert (select role from public.memberships where user_id = '33333333-3333-3333-3333-333333333333') = 'technician', 'technik si roli nezměnil (RLS)';
  begin
    insert into public.invitations (org_id, email) values (current_setting('test.a_org')::uuid, 'x@y.cz');
    raise exception 'CHYBA: uživatel založil pozvánku';
  exception when insufficient_privilege then null; end;
end $$;

-- Majitel nesmí přidat člena napřímo (jen přes server), může změnit roli; posledního majitele neodebere
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false) \gset
do $$ begin
  begin
    insert into public.memberships (org_id, user_id, role) values (current_setting('test.a_org')::uuid, '22222222-2222-2222-2222-222222222222', 'technician');
    raise exception 'CHYBA: majitel obešel počet míst';
  exception when insufficient_privilege then null; end;
  begin
    update public.memberships set role = 'technician' where user_id = '11111111-1111-1111-1111-111111111111';
    raise exception 'CHYBA: odebrán poslední majitel';
  exception when raise_exception then null; end;
  update public.memberships set role = 'owner' where user_id = '33333333-3333-3333-3333-333333333333';
  update public.memberships set role = 'technician' where user_id = '11111111-1111-1111-1111-111111111111';
  assert (select count(*) from public.memberships where role = 'owner') = 1, 'jeden majitel';
end $$;
reset role;
-- vrátit pro další testy
update public.memberships set role = 'owner' where user_id = '11111111-1111-1111-1111-111111111111';
update public.memberships set role = 'technician' where user_id = '33333333-3333-3333-3333-333333333333';
