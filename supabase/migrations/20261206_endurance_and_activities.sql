-- Add endurance_build_12w cycle type and user-owned ride_activities table (.FIT / .TCX / .GPX only)
alter table public.cycles drop constraint if exists cycles_type_check;
alter table public.cycles
  add constraint cycles_type_check
  check (type in ('base_cut_16w', 'cut_8w', 'cut_12w', 'maintenance_4w', 'performance_12w', 'endurance_build_12w'));

create table if not exists public.ride_activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  source text not null check (source in ('fit_file', 'tcx_file', 'gpx_file', 'manual')),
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

alter table public.ride_activities enable row level security;

drop policy if exists "ride_activities_owner_all" on public.ride_activities;
create policy "ride_activities_owner_all" on public.ride_activities
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
