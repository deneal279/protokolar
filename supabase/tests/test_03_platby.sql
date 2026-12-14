-- Kredity a platby
reset role;
select org_id as a_org from public.memberships where user_id = '11111111-1111-1111-1111-111111111111' \gset
select org_id as b_org from public.memberships where user_id = '22222222-2222-2222-2222-222222222222' \gset
select set_config('test.a_org', :'a_org', false), set_config('test.b_org', :'b_org', false) \gset

-- Server (bez role) přidá A balíček 5 ks a jeden prošlý kredit
insert into public.protocol_credits (org_id, quantity, remaining, expires_at) values
  (current_setting('test.a_org')::uuid, 5, 5, now() + interval '12 months'),
  (current_setting('test.a_org')::uuid, 1, 1, now() - interval '1 day');
insert into public.protocols (id, org_id, template) values ('cccccccc-0000-0000-0000-000000000001', current_setting('test.a_org')::uuid, 'kotle');

set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false) \gset
do $$ begin
  assert public.credits_available(current_setting('test.a_org')::uuid) = 5, 'A má 5 platných kreditů';
  assert public.credits_available(current_setting('test.b_org')::uuid) = 0, 'cizí organizace = 0';
  assert (select count(*) from public.protocol_credits) = 2, 'A vidí své kredity';
end $$;
-- Uživatel si kredity přidat ani odečíst nesmí
do $$ begin
  begin
    insert into public.protocol_credits (org_id, quantity, remaining, expires_at) values (current_setting('test.a_org')::uuid, 99, 99, now() + interval '1 year');
    raise exception 'CHYBA: uživatel si přidal kredity';
  exception when insufficient_privilege then null; end;
  begin
    perform public.consume_protocol_credit(current_setting('test.a_org')::uuid, 'cccccccc-0000-0000-0000-000000000001');
    raise exception 'CHYBA: uživatel volá odečtení kreditu';
  exception when insufficient_privilege then null; end;
  begin
    update public.protocols set credit_id = null where id = 'cccccccc-0000-0000-0000-000000000001';
    raise exception 'CHYBA: uživatel mění credit_id';
  exception when insufficient_privilege then null; end;
end $$;
-- Do stripe_events uživatel nevidí
do $$ begin
  begin
    perform 1 from public.stripe_events;
    raise exception 'CHYBA: stripe_events čitelné';
  exception when insufficient_privilege then null; end;
end $$;

-- Server odečte kredit
reset role;
do $$ declare v uuid; begin
  v := public.consume_protocol_credit(current_setting('test.a_org')::uuid, 'cccccccc-0000-0000-0000-000000000001');
  assert v is not null, 'kredit odečten';
  assert (select remaining from public.protocol_credits where id = v) = 4, 'zbývá 4';
  assert (select credit_id from public.protocols where id = 'cccccccc-0000-0000-0000-000000000001') = v, 'protokol má kredit';
  assert public.consume_protocol_credit(current_setting('test.b_org')::uuid, 'cccccccc-0000-0000-0000-000000000001') is null, 'B nemá kredity';
end $$;
