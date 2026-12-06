import type { SupabaseClient } from '@supabase/supabase-js';
import type { NormalizedRideRow, NormalizedWellnessRow } from './providerPayloads.js';

export function dateDaysAgoIso(days: number): string {
  const dt = new Date(Date.now() - days * 86_400_000);
  return dt.toISOString().slice(0, 10);
}

export function getAppBaseUrl(): string {
  return (process.env.APP_BASE_URL || '').replace(/\/+$/, '');
}

export async function fetchLatestUserFtp(
  admin: SupabaseClient,
  userId: string,
): Promise<number> {
  const { data } = await admin
    .from('ftp_logs')
    .select('ftp_watts')
    .eq('user_id', userId)
    .order('log_date', { ascending: false })
    .limit(1)
    .maybeSingle();
  const ftp = Number(data?.ftp_watts);
  return Number.isFinite(ftp) && ftp >= 40 ? ftp : 200;
}

export async function upsertProviderActivities(
  admin: SupabaseClient,
  userId: string,
  rows: NormalizedRideRow[],
): Promise<number> {
  if (rows.length === 0) return 0;
  const payload = rows.map((r) => ({
    user_id: userId,
    source: r.source,
    external_id: r.external_id,
    name: r.name,
    start_time_iso: r.start_time_iso,
    workout_date: r.workout_date,
    is_indoor: r.is_indoor,
    duration_sec: r.duration_sec,
    moving_sec: r.moving_sec,
    distance_km: r.distance_km,
    elevation_gain_m: r.elevation_gain_m,
    avg_watts: r.avg_watts,
    normalized_power: r.normalized_power,
    max_watts: r.max_watts,
    has_power_meter: r.has_power_meter,
    kilojoules: r.kilojoules,
    avg_hr: r.avg_hr,
    max_hr: r.max_hr,
    avg_cadence: r.avg_cadence,
    tss: r.tss,
    tss_source: r.tss_source,
    intensity_factor: r.intensity_factor,
    variability_index: r.variability_index,
    efficiency_factor: r.efficiency_factor,
    aerobic_decoupling_pct: r.aerobic_decoupling_pct,
  }));
  const { error } = await admin
    .from('ride_activities')
    .upsert(payload, { onConflict: 'user_id,source,external_id' });
  if (error) throw error;
  return payload.length;
}

export async function upsertProviderWellness(
  admin: SupabaseClient,
  userId: string,
  rows: NormalizedWellnessRow[],
): Promise<number> {
  if (rows.length === 0) return 0;
  // Merge multiple records for the same date (e.g. Garmin dailies + hrv + sleeps) before upsert
  const byDate = new Map<string, NormalizedWellnessRow>();
  for (const r of rows) {
    const prev = byDate.get(r.log_date);
    byDate.set(r.log_date, {
      log_date: r.log_date,
      resting_hr: r.resting_hr ?? prev?.resting_hr ?? null,
      hrv_rmssd: r.hrv_rmssd ?? prev?.hrv_rmssd ?? null,
      sleep_sec: r.sleep_sec ?? prev?.sleep_sec ?? null,
      sleep_score: r.sleep_score ?? prev?.sleep_score ?? null,
      readiness_score: r.readiness_score ?? prev?.readiness_score ?? null,
      source: r.source,
    });
  }
  const payload = Array.from(byDate.values()).map((r) => ({
    user_id: userId,
    log_date: r.log_date,
    resting_hr: r.resting_hr,
    hrv_rmssd: r.hrv_rmssd,
    sleep_sec: r.sleep_sec,
    sleep_score: r.sleep_score,
    readiness_score: r.readiness_score,
    source: r.source,
    updated_at: new Date().toISOString(),
  }));
  const { error } = await admin
    .from('wellness_logs')
    .upsert(payload, { onConflict: 'user_id,log_date' });
  if (error) throw error;
  return payload.length;
}
