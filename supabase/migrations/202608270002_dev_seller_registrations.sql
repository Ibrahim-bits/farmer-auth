create table if not exists public.dev_seller_registrations (
  id uuid primary key default gen_random_uuid(),
  mobile_e164 text not null,
  otp_verified boolean not null default false,
  seller_photo_path text,
  cnic_front_path text,
  cnic_back_path text,
  full_name text,
  cnic_number text,
  date_of_birth date,
  issue_date date,
  expiry_date date,
  gender text,
  address text,
  ocr_status text not null default 'pending' check (ocr_status in ('pending','extracted','missing','uncertain','invalid','failed')),
  identity_verified boolean not null default false,
  registration_status text not null default 'draft' check (registration_status in ('draft','complete')),
  password_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists dev_seller_registrations_mobile_idx on public.dev_seller_registrations (mobile_e164);
alter table public.dev_seller_registrations enable row level security;
revoke all on public.dev_seller_registrations from anon, authenticated;
create or replace function public.touch_dev_seller_registration() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists dev_seller_registrations_touch on public.dev_seller_registrations;
create trigger dev_seller_registrations_touch before update on public.dev_seller_registrations for each row execute function public.touch_dev_seller_registration();
