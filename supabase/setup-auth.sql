create table if not exists public.helptec_user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('employee', 'owner')),
  created_at timestamptz not null default now()
);

alter table public.helptec_user_roles enable row level security;

revoke all on table public.helptec_user_roles from anon, authenticated;
grant select on table public.helptec_user_roles to authenticated;

drop policy if exists "Users can read their own Help-Tec role"
  on public.helptec_user_roles;

create policy "Users can read their own Help-Tec role"
  on public.helptec_user_roles
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Run in the Supabase SQL Editor after creating the account.
-- Replace the email, and use 'employee' or 'owner' as the role.
-- insert into public.helptec_user_roles (user_id, role)
-- select id, 'owner' from auth.users
-- where lower(email) = lower('OWNER_EMAIL_HERE')
-- on conflict (user_id) do update set role = excluded.role;
