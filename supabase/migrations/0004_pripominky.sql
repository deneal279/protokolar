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
