-- ShareKey Initial Database Schema & Row Level Security (RLS)
-- Generated for Supabase Postgres

create extension if not exists "pgcrypto";

-- ============================================================================
-- ENUMS
-- ============================================================================
do $$ begin
  create type public.group_role as enum ('admin', 'holder', 'viewer');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.access_mode as enum ('view_only', 'view_and_copy', 'custom');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.sharing_status as enum ('active', 'inactive', 'pending', 'unavailable');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.avatar_tone as enum ('blue', 'emerald', 'indigo', 'amber', 'slate');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.group_icon_key as enum ('briefcase', 'megaphone', 'headset', 'truck', 'palette', 'users');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.group_activity_type as enum ('created', 'joined', 'sharing_on', 'sharing_off', 'copied', 'admin_change');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.notification_category as enum ('group', 'security', 'general');
exception when duplicate_object then null; end $$;

-- ============================================================================
-- TABLES
-- ============================================================================

-- 1. Profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  username text unique not null,
  mobile text not null default '',
  email text not null default '',
  avatar_tone public.avatar_tone not null default 'blue',
  biometrics_enabled boolean not null default false,
  hide_notif_previews boolean not null default true,
  registered_numbers jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Groups
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  avatar_tone public.avatar_tone not null default 'blue',
  avatar_icon public.group_icon_key not null default 'users',
  access_mode public.access_mode not null default 'view_and_copy',
  custom_options jsonb not null default '{"otpHistory": true, "senderDetails": true, "groupActivity": true}'::jsonb,
  otp_expiry_minutes integer not null default 2 check (otp_expiry_minutes > 0 and otp_expiry_minutes <= 60),
  invite_code text unique not null default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  holder_sharing_enabled boolean not null default true,
  holder_masked_number text,
  portal_tag text,
  allowed_senders text[] not null default '{}',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Group Members
create table if not exists public.group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.group_role not null default 'viewer',
  sharing_status public.sharing_status,
  joined_at timestamptz not null default now(),
  unique (group_id, user_id)
);

-- 4. OTP Messages
create table if not exists public.otp_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  holder_id uuid references public.profiles(id) on delete set null,
  holder_name text not null,
  sender_label text not null,
  masked_value text not null default '••• •••',
  code_value text not null,
  copied_by text,
  copied_by_user_id uuid references public.profiles(id) on delete set null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- 5. Group Activity Events
create table if not exists public.group_activity_events (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  type public.group_activity_type not null,
  text text not null,
  created_at timestamptz not null default now()
);

-- 6. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category public.notification_category not null default 'general',
  title text not null,
  preview text not null default '',
  unread boolean not null default true,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- INDEXES
-- ============================================================================
create index if not exists idx_profiles_username on public.profiles (lower(username));
create index if not exists idx_group_members_user_id on public.group_members (user_id);
create index if not exists idx_group_members_group_id on public.group_members (group_id);
create index if not exists idx_otp_messages_group_created on public.otp_messages (group_id, created_at desc);
create index if not exists idx_activity_group_created on public.group_activity_events (group_id, created_at desc);
create index if not exists idx_notifications_user_created on public.notifications (user_id, created_at desc);

-- ============================================================================
-- TRIGGERS (updated_at + auto-create profile on auth signup)
-- ============================================================================
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_groups_updated_at on public.groups;
create trigger trg_groups_updated_at
  before update on public.groups
  for each row execute function public.handle_updated_at();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  base_username text;
begin
  base_username := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    'user_' || substr(replace(new.id::text, '-', ''), 1, 8)
  );
  insert into public.profiles (id, display_name, username, email, mobile)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', ''),
    lower(base_username),
    coalesce(new.email, ''),
    coalesce(new.phone, new.raw_user_meta_data ->> 'mobile', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.otp_messages enable row level security;
alter table public.group_activity_events enable row level security;
alter table public.notifications enable row level security;

-- Helper function to check membership without recursive RLS
create or replace function public.is_group_member(target_group_id uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.group_members
    where group_id = target_group_id and user_id = auth.uid()
  );
$$;

create or replace function public.is_group_admin_or_holder(target_group_id uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.group_members
    where group_id = target_group_id
      and user_id = auth.uid()
      and role in ('admin', 'holder')
  );
$$;

-- Profiles policies
drop policy if exists "Users can view profiles" on public.profiles;
create policy "Users can view profiles"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Groups policies
drop policy if exists "Members can view their groups" on public.groups;
create policy "Members can view their groups"
  on public.groups for select
  to authenticated
  using (public.is_group_member(id));

drop policy if exists "Authenticated users can create groups" on public.groups;
create policy "Authenticated users can create groups"
  on public.groups for insert
  to authenticated
  with check (created_by = auth.uid());

drop policy if exists "Admins and holders can update group" on public.groups;
create policy "Admins and holders can update group"
  on public.groups for update
  to authenticated
  using (public.is_group_admin_or_holder(id));

-- Group members policies
drop policy if exists "Members can view group membership" on public.group_members;
create policy "Members can view group membership"
  on public.group_members for select
  to authenticated
  using (public.is_group_member(group_id));

drop policy if exists "Admins and holders can manage members" on public.group_members;
create policy "Admins and holders can manage members"
  on public.group_members for all
  to authenticated
  using (public.is_group_admin_or_holder(group_id));

-- OTP messages policies
drop policy if exists "Members can view group OTPs" on public.otp_messages;
create policy "Members can view group OTPs"
  on public.otp_messages for select
  to authenticated
  using (public.is_group_member(group_id));

drop policy if exists "Holders can insert OTPs" on public.otp_messages;
create policy "Holders can insert OTPs"
  on public.otp_messages for insert
  to authenticated
  with check (public.is_group_admin_or_holder(group_id));

drop policy if exists "Members can mark OTP copied" on public.otp_messages;
create policy "Members can mark OTP copied"
  on public.otp_messages for update
  to authenticated
  using (public.is_group_member(group_id));

-- Activity events policies
drop policy if exists "Members can view group activity" on public.group_activity_events;
create policy "Members can view group activity"
  on public.group_activity_events for select
  to authenticated
  using (public.is_group_member(group_id));

drop policy if exists "Members can log group activity" on public.group_activity_events;
create policy "Members can log group activity"
  on public.group_activity_events for insert
  to authenticated
  with check (public.is_group_member(group_id));

-- Notifications policies
drop policy if exists "Users can view own notifications" on public.notifications;
create policy "Users can view own notifications"
  on public.notifications for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Users can update own notifications" on public.notifications;
create policy "Users can update own notifications"
  on public.notifications for update
  to authenticated
  using (user_id = auth.uid());
