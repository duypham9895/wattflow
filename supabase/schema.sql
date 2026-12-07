-- WattFlow Multi-User PostgreSQL Schema & Row Level Security (Supabase)
-- Run this script once in Supabase SQL Editor.

create extension if not exists pgcrypto;

-- 1. User profiles
create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text,
  gender text not null default 'male' check (gender in ('male', 'female')),
  height_cm integer not null default 175 check (height_cm between 100 and 240),
  birth_year integer not null default 1999 check (birth_year between 1930 and 2020),
  max_hr integer not null default 191 check (max_hr between 110 and 235),
  sensor_tier text not null default 'power' check (sensor_tier in ('rpe', 'hr', 'power')),
  ride_mode text not null default 'hybrid' check (ride_mode in ('indoor', 'outdoor', 'hybrid')),
  indoor_app text not null default 'MyWhoosh',
  bike_info text not null default '',
  trainer_info text not null default '',
  computer_info text not null default '',
  weekly_days_json jsonb not null default '[1,2,4,6,7]'::jsonb,
  cluster_hybrid boolean not null default true,
  training_prefs_json jsonb not null default '{}'::jsonb,
  preferred_lang text not null default 'vi' check (preferred_lang in ('vi', 'en')),
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Training cycles (seasons)
create table if not exists public.cycles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name_vi text not null,
  name_en text not null,
  type text not null check (type in ('base_cut_16w', 'cut_8w', 'cut_12w', 'maintenance_4w', 'performance_12w', 'endurance_build_12w', 'time_crunched_8w', 'climbing_8w', 'group_ride_8w', 'return_to_ride_4w')),
  start_date date not null,
  total_weeks integer not null default 16 check (total_weeks between 1 and 52),
  is_repeating boolean not null default false,
  start_weight numeric(5,1) not null,
  target_weight numeric(5,1) not null,
  status text not null default 'active' check (status in ('active', 'completed', 'archived')),
  custom_swaps_json jsonb not null default '{"swappedPairs":[],"rainOverrides":{}}'::jsonb,
  summary_json jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists cycles_user_status_idx on public.cycles (user_id, status);

-- 3. Workout logs (with Strava deduplication)
create table if not exists public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  cycle_id uuid not null references public.cycles (id) on delete cascade,
  workout_date date not null,
  completed boolean not null default false,
  rpe smallint check (rpe is null or rpe between 1 and 10),
  notes text,
  strava_activity_id bigint unique,
  duration_min integer,
  distance_km numeric(6,2),
  avg_hr integer,
  avg_watts integer,
  calories integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, cycle_id, workout_date)
);

create index if not exists workout_logs_user_date_idx on public.workout_logs (user_id, workout_date);

-- 4. Weight logs
create table if not exists public.weight_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  log_date date not null,
  weight_kg numeric(5,1) not null check (weight_kg between 30 and 250),
  created_at timestamptz not null default now(),
  unique (user_id, log_date)
);

-- 5. FTP logs
create table if not exists public.ftp_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  log_date date not null,
  ftp_watts integer not null check (ftp_watts between 40 and 700),
  created_at timestamptz not null default now()
);

create index if not exists ftp_logs_user_date_idx on public.ftp_logs (user_id, log_date);

-- 6. Strava OAuth tokens (Server-only access via service role)
create table if not exists public.strava_connections (
  user_id uuid primary key references auth.users (id) on delete cascade,
  strava_athlete_id bigint not null,
  access_token text not null,
  refresh_token text not null,
  expires_at bigint not null,
  last_synced_at timestamptz,
  updated_at timestamptz not null default now()
);

-- 7. User-uploaded & non-Strava cloud ride telemetry (excludes Strava per Strava API Policy §5.5)
create table if not exists public.ride_activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  source text not null check (source in ('fit_file', 'tcx_file', 'gpx_file', 'intervals', 'wahoo', 'garmin', 'manual')),
  external_id text,
  name text not null,
  start_time_iso timestamptz not null,
  workout_date date not null,
  is_indoor boolean not null default false,
  duration_sec integer not null,
  moving_sec integer not null,
  distance_km numeric(6,2),
  elevation_gain_m integer,
  avg_watts integer,
  normalized_power integer,
  max_watts integer,
  has_power_meter boolean not null default false,
  kilojoules integer,
  avg_hr integer,
  max_hr integer,
  avg_cadence integer,
  tss integer,
  tss_source text not null default 'estimated',
  intensity_factor numeric(4,2),
  variability_index numeric(4,2),
  efficiency_factor numeric(5,2),
  aerobic_decoupling_pct numeric(5,1),
  peaks_json jsonb,
  power_zone_sec_json jsonb,
  phys_zone_sec_json jsonb,
  created_at timestamptz not null default now()
);

create index if not exists ride_activities_user_date_idx on public.ride_activities (user_id, workout_date);
create unique index if not exists ride_activities_user_src_ext_uq
  on public.ride_activities (user_id, source, external_id);

-- 8. Daily recovery & wellness metrics (Intervals.icu / Garmin Connect / Wahoo)
create table if not exists public.wellness_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  log_date date not null,
  resting_hr integer,
  hrv_rmssd numeric(5,1),
  sleep_sec integer,
  sleep_score integer,
  readiness_score integer,
  source text not null default 'intervals',
  updated_at timestamptz not null default now(),
  unique (user_id, log_date)
);

-- 9. External cloud sync tokens (Server-only encrypted storage)
create table if not exists public.provider_connections (
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null check (provider in ('intervals', 'wahoo', 'garmin')),
  auth_mode text not null default 'oauth2' check (auth_mode in ('personal_token', 'oauth2')),
  external_athlete_id text,
  access_token_enc text not null,
  refresh_token_enc text,
  expires_at bigint,
  scopes text,
  last_synced_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, provider)
);

-- Enable Row Level Security on every table
alter table public.profiles enable row level security;
alter table public.cycles enable row level security;
alter table public.workout_logs enable row level security;
alter table public.weight_logs enable row level security;
alter table public.ftp_logs enable row level security;
alter table public.strava_connections enable row level security;
alter table public.ride_activities enable row level security;
alter table public.wellness_logs enable row level security;
alter table public.provider_connections enable row level security;

-- Lock server-only token tables completely from anon & authenticated client roles
revoke all on table public.strava_connections from anon, authenticated;
revoke all on table public.provider_connections from anon, authenticated;

-- Strict owner policies (auth.uid() = user_id)
drop policy if exists "profiles_owner_all" on public.profiles;
create policy "profiles_owner_all" on public.profiles
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "cycles_owner_all" on public.cycles;
create policy "cycles_owner_all" on public.cycles
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "workout_logs_owner_all" on public.workout_logs;
create policy "workout_logs_owner_all" on public.workout_logs
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "weight_logs_owner_all" on public.weight_logs;
create policy "weight_logs_owner_all" on public.weight_logs
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "ftp_logs_owner_all" on public.ftp_logs;
create policy "ftp_logs_owner_all" on public.ftp_logs
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "ride_activities_owner_all" on public.ride_activities;
create policy "ride_activities_owner_all" on public.ride_activities
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "wellness_logs_owner_all" on public.wellness_logs;
create policy "wellness_logs_owner_all" on public.wellness_logs
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
