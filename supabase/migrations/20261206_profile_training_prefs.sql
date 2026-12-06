-- Add structured training preferences JSONB column for WattFlow Phase 1
alter table public.profiles
  add column if not exists training_prefs_json jsonb not null default '{}'::jsonb;
