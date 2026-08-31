-- FarmerAuth Phase 3: normalized seller profile and private identity storage.
-- Apply with the Supabase CLI or SQL editor after reviewing for the target project.

create extension if not exists pgcrypto;

create table if not exists public.seller_profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users (id) on delete cascade,
  mobile_e164 text not null unique,
  full_name text not null,
  father_name text,
  cnic_number text not null unique,
  date_of_birth date,
  gender text,
  address text,
  seller_photo_path text,
  cnic_front_path text,
  cnic_back_path text,
  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'verified', 'active', 'rejected', 'suspended')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint seller_profile_identity_paths_owner check (
    (seller_photo_path is null or split_part(seller_photo_path, '/', 1) = auth_user_id::text)
    and (cnic_front_path is null or split_part(cnic_front_path, '/', 1) = auth_user_id::text)
    and (cnic_back_path is null or split_part(cnic_back_path, '/', 1) = auth_user_id::text)
  )
);

comment on table public.seller_profiles is 'Private seller identity profile; verification is controlled by trusted backend workflows.';
comment on column public.seller_profiles.cnic_number is 'Sensitive CNIC value; never expose through public APIs or logs.';
comment on column public.seller_profiles.seller_photo_path is 'Private Storage object path, not a public URL.';

create index if not exists seller_profiles_auth_user_id_idx on public.seller_profiles (auth_user_id);

create or replace function public.set_seller_profile_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists seller_profiles_set_updated_at on public.seller_profiles;
create trigger seller_profiles_set_updated_at
before update on public.seller_profiles
for each row execute function public.set_seller_profile_updated_at();

-- Client updates may edit profile fields, but can never promote/reject/suspend
-- an identity or replace the Auth identity that owns the row.
create or replace function public.protect_seller_verification_fields()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.auth_user_id = old.auth_user_id;
  new.mobile_e164 = old.mobile_e164;
  new.verification_status = old.verification_status;
  return new;
end;
$$;

drop trigger if exists seller_profiles_protect_verification on public.seller_profiles;
create trigger seller_profiles_protect_verification
before update on public.seller_profiles
for each row execute function public.protect_seller_verification_fields();

alter table public.seller_profiles enable row level security;

drop policy if exists "seller_profiles_select_own" on public.seller_profiles;
create policy "seller_profiles_select_own"
on public.seller_profiles for select to authenticated
using ((select auth.uid()) = auth_user_id);

drop policy if exists "seller_profiles_insert_own" on public.seller_profiles;
create policy "seller_profiles_insert_own"
on public.seller_profiles for insert to authenticated
with check ((select auth.uid()) = auth_user_id and verification_status = 'pending');

drop policy if exists "seller_profiles_update_own" on public.seller_profiles;
create policy "seller_profiles_update_own"
on public.seller_profiles for update to authenticated
using ((select auth.uid()) = auth_user_id)
with check ((select auth.uid()) = auth_user_id);

-- No DELETE policy: profile deletion is an administrative/backend workflow.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('seller-documents', 'seller-documents', false, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('seller-faces', 'seller-faces', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Every object path must begin with the authenticated user's UUID. Buckets
-- remain private, so downloads also require the SELECT policy below or a
-- server-created short-lived signed URL.
drop policy if exists "seller_identity_objects_select_own" on storage.objects;
create policy "seller_identity_objects_select_own"
on storage.objects for select to authenticated
using (
  bucket_id in ('seller-documents', 'seller-faces')
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

drop policy if exists "seller_identity_objects_insert_own" on storage.objects;
create policy "seller_identity_objects_insert_own"
on storage.objects for insert to authenticated
with check (
  bucket_id in ('seller-documents', 'seller-faces')
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

drop policy if exists "seller_identity_objects_update_own" on storage.objects;
create policy "seller_identity_objects_update_own"
on storage.objects for update to authenticated
using (
  bucket_id in ('seller-documents', 'seller-faces')
  and (storage.foldername(name))[1] = (select auth.uid()::text)
)
with check (
  bucket_id in ('seller-documents', 'seller-faces')
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

drop policy if exists "seller_identity_objects_delete_own" on storage.objects;
create policy "seller_identity_objects_delete_own"
on storage.objects for delete to authenticated
using (
  bucket_id in ('seller-documents', 'seller-faces')
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);
