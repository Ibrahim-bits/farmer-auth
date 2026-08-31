create table if not exists public.dev_login_sessions (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  registration_id uuid not null references public.dev_seller_registrations(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'face_verified', 'failed', 'expired')),
  attempt_count integer not null default 0 check (attempt_count >= 0),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  face_verified_at timestamptz
);
create index if not exists dev_login_sessions_token_hash_idx on public.dev_login_sessions (token_hash);
create index if not exists dev_login_sessions_registration_idx on public.dev_login_sessions (registration_id);
alter table public.dev_login_sessions enable row level security;
revoke all on public.dev_login_sessions from anon, authenticated;
