-- Dva uživatelé = dvě organizace. Každý smí vidět jen tu svou.
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'a@test.cz', '{"full_name":"Alois A","company_name":"Firma A"}'),
  ('22222222-2222-2222-2222-222222222222', 'b@test.cz', '{"full_name":"Bára B"}');

do $$ begin
  assert (select count(*) from public.organizations) = 2, 'mají vzniknout 2 organizace';
  assert (select count(*) from public.memberships where role = 'owner') = 2;
  assert (select name from public.organizations o join public.memberships m on m.org_id=o.id
          where m.user_id='11111111-1111-1111-1111-111111111111') = 'Firma A';
  assert (select trial_ends_at > now() + interval '13 days' from public.organizations limit 1);
end $$;

set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false) \gset
do $$ begin
  assert (select count(*) from public.organizations) = 1, 'A vidí jen svou organizaci';
  assert (select count(*) from public.profiles) = 1, 'A vidí jen svůj profil';
end $$;

-- A smí přejmenovat svou firmu
update public.organizations set name = 'Firma A s.r.o.';
-- A nesmí si sám změnit tarif
do $$ begin
  begin
    update public.organizations set plan = 'profi';
    raise exception 'CHYBA: uživatel změnil tarif';
  exception when insufficient_privilege then null;
  end;
end $$;
-- A nesmí upravit cizí organizaci (0 řádků)
do $$ declare n int; begin
  with u as (update public.organizations set name='hack' where name <> 'Firma A s.r.o.' returning 1)
  select count(*) into n from u;
  assert n = 0, 'A nesmí měnit cizí organizaci';
end $$;
-- A se nesmí přepnout do cizí organizace
reset role;
do $$ declare b_org uuid; begin
  select org_id into b_org from public.memberships where user_id='22222222-2222-2222-2222-222222222222';
  perform set_config('test.b_org', b_org::text, false);
end $$;
set role authenticated;
do $$ begin
  begin
    update public.profiles set current_org_id = current_setting('test.b_org')::uuid
     where id = auth.uid();
    raise exception 'CHYBA: přepnutí do cizí organizace prošlo';
  exception when raise_exception then
    if sqlerrm like 'CHYBA%' then raise; end if;
  end;
end $$;
-- A se nesmí vložit jako člen do cizí organizace
do $$ begin
  begin
    insert into public.memberships(org_id, user_id, role)
    values (current_setting('test.b_org')::uuid, auth.uid(), 'owner');
    raise exception 'CHYBA: vložení do cizí organizace prošlo';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
