-- Cloud Sync Hub schema: Intervals.icu, Wahoo Cloud, Garmin Connect & Wellness telemetry
alter table public.ride_activities drop constraint if exists ride_activities_source_check;
alter table public.ride_activities
  add constraint ride_activities_source_check
  check (source in ('fit_file', 'tcx_file', 'gpx_file', 'intervals', 'wahoo', 'garmin', 'manual'));

create unique index if not exists ride_activities_user_src_ext_uq
  on public.ride_activities (user_id, source, external_id);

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

alter table public.wellness_logs enable row level security;

drop policy if exists "wellness_logs_owner_all" on public.wellness_logs;
create policy "wellness_logs_owner_all" on public.wellness_logs
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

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

alter table public.provider_connections enable row level security;
revoke all on table public.provider_connections from anon, authenticated;
