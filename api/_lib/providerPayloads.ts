export interface WorkoutBlockInput {
  kind: 'warmup' | 'steady' | 'work' | 'rest' | 'cooldown';
  durationSec: number;
  powerPctLow: number;
  powerPctHigh: number;
  cadenceRpm?: string;
}

export interface WorkoutPushInput {
  date: string;
  name: string;
  description: string;
  isIndoor: boolean;
  durationMin?: number;
  zwoXml?: string;
  blocks?: WorkoutBlockInput[];
}

export interface NormalizedRideRow {
  source: 'intervals' | 'wahoo' | 'garmin';
  external_id: string;
  name: string;
  start_time_iso: string;
  workout_date: string;
  is_indoor: boolean;
  duration_sec: number;
  moving_sec: number;
  distance_km: number | null;
  elevation_gain_m: number | null;
  avg_watts: number | null;
  normalized_power: number | null;
  max_watts: number | null;
  has_power_meter: boolean;
  kilojoules: number | null;
  avg_hr: number | null;
  max_hr: number | null;
  avg_cadence: number | null;
  tss: number | null;
  tss_source: 'power' | 'hr_trimp' | 'estimated';
  intensity_factor: number | null;
  variability_index: number | null;
  efficiency_factor: number | null;
  aerobic_decoupling_pct: number | null;
}

export interface NormalizedWellnessRow {
  log_date: string;
  resting_hr: number | null;
  hrv_rmssd: number | null;
  sleep_sec: number | null;
  sleep_score: number | null;
  readiness_score: number | null;
  source: 'intervals' | 'garmin';
}

const CYCLING_TYPES = new Set([
  'Ride',
  'VirtualRide',
  'GravelRide',
  'MountainBikeRide',
  'EBikeRide',
  'Velomobile',
]);

function roundOrNull(val: unknown, digits = 0): number | null {
  const n = Number(val);
  if (!Number.isFinite(n)) return null;
  if (digits === 0) return Math.round(n);
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

export function buildIntervalsBulkEventsPayload(
  cycleId: string,
  workouts: WorkoutPushInput[],
): Array<Record<string, unknown>> {
  return workouts.slice(0, 30).map((w) => ({
    category: 'WORKOUT',
    start_date_local: `${w.date}T00:00:00`,
    type: w.isIndoor ? 'VirtualRide' : 'Ride',
    name: w.name,
    description: w.description,
    external_id: `wattflow:${cycleId}:${w.date}`,
    ...(w.zwoXml
      ? {
          filename: `wattflow-${w.date}.zwo`,
          file_contents: w.zwoXml,
        }
      : {}),
  }));
}

export function normalizeIntervalsActivity(
  raw: Record<string, unknown>,
  defaultFtpWatts = 200,
): NormalizedRideRow | null {
  // Never re-store or forward Strava-sourced activities (Intervals.icu Dec 2024 & Strava §5.5 policy)
  const rawSource = String(raw.source || '').toUpperCase();
  if (rawSource === 'STRAVA') return null;

  const actType = String(raw.type || '');
  if (actType && !CYCLING_TYPES.has(actType)) return null;

  const id = raw.id != null ? String(raw.id) : '';
  const startLocal = String(raw.start_date_local || raw.start_date || '');
  const workoutDate = /^\d{4}-\d{2}-\d{2}/.test(startLocal) ? startLocal.slice(0, 10) : '';
  if (!id || !workoutDate) return null;

  const movingSec = Math.max(1, roundOrNull(raw.moving_time ?? raw.elapsed_time) ?? 0);
  const durationSec = Math.max(movingSec, roundOrNull(raw.elapsed_time ?? movingSec) ?? movingSec);
  const hasPowerMeter = raw.device_watts === true;

  const avgWatts = hasPowerMeter ? roundOrNull(raw.icu_average_watts ?? raw.average_watts) : null;
  const np = hasPowerMeter
    ? roundOrNull(raw.icu_weighted_avg_watts ?? raw.weighted_average_watts ?? avgWatts)
    : null;
  const maxWatts = hasPowerMeter ? roundOrNull(raw.max_watts) : null;
  const kj = hasPowerMeter ? roundOrNull(raw.icu_joules ? Number(raw.icu_joules) / 1000 : raw.kilojoules) : null;

  const ftp = roundOrNull(raw.icu_ftp) ?? defaultFtpWatts;
  const avgHr = roundOrNull(raw.average_heartrate);
  const maxHr = roundOrNull(raw.max_heartrate);
  const avgCadence = roundOrNull(raw.average_cadence);

  const rawIf = roundOrNull(raw.icu_intensity, 2);
  const computedIf =
    rawIf !== null
      ? rawIf > 2
        ? roundOrNull(rawIf / 100, 2)
        : rawIf
      : np && ftp > 0
        ? roundOrNull(np / ftp, 2)
        : null;

  const rawTss = roundOrNull(raw.icu_training_load);
  const computedTss =
    rawTss ??
    (hasPowerMeter && np && computedIf && ftp > 0
      ? Math.round(((movingSec * np * computedIf) / (ftp * 3600)) * 100)
      : null);

  const vi = hasPowerMeter && avgWatts && np && avgWatts > 0 ? roundOrNull(np / avgWatts, 2) : null;
  const ef =
    hasPowerMeter && np && avgHr && avgHr > 0 ? roundOrNull(np / avgHr, 2) : null;
  const decouple = roundOrNull(raw.decoupling, 1);

  return {
    source: 'intervals',
    external_id: `intervals:${id}`,
    name: String(raw.name || `Intervals ${actType || 'Ride'}`),
    start_time_iso: startLocal.length > 10 ? startLocal : `${workoutDate}T06:00:00Z`,
    workout_date: workoutDate,
    is_indoor: actType === 'VirtualRide' || Boolean(raw.trainer),
    duration_sec: durationSec,
    moving_sec: movingSec,
    distance_km: raw.distance ? roundOrNull(Number(raw.distance) / 1000, 2) : null,
    elevation_gain_m: roundOrNull(raw.total_elevation_gain),
    avg_watts: avgWatts,
    normalized_power: np,
    max_watts: maxWatts,
    has_power_meter: hasPowerMeter,
    kilojoules: kj,
    avg_hr: avgHr,
    max_hr: maxHr,
    avg_cadence: avgCadence,
    tss: computedTss,
    tss_source: hasPowerMeter && computedTss !== null ? 'power' : avgHr ? 'hr_trimp' : 'estimated',
    intensity_factor: computedIf,
    variability_index: vi,
    efficiency_factor: ef,
    aerobic_decoupling_pct: decouple,
  };
}

export function normalizeIntervalsWellness(raw: Record<string, unknown>): NormalizedWellnessRow | null {
  const dateStr = String(raw.id || raw.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const restingHr = roundOrNull(raw.restingHR);
  const hrv = roundOrNull(raw.hrv, 1);
  const sleepSec = roundOrNull(raw.sleepSecs);
  const sleepScore = roundOrNull(raw.sleepScore);
  const readiness = roundOrNull(raw.readiness);
  if (restingHr === null && hrv === null && sleepSec === null && sleepScore === null && readiness === null) {
    return null;
  }
  return {
    log_date: dateStr,
    resting_hr: restingHr,
    hrv_rmssd: hrv,
    sleep_sec: sleepSec,
    sleep_score: sleepScore,
    readiness_score: readiness,
    source: 'intervals',
  };
}

export function buildWahooPlanPayload(
  workout: WorkoutPushInput,
  ftpWatts = 200,
): Record<string, unknown> {
  const blocks = workout.blocks?.length
    ? workout.blocks
    : [
        {
          kind: 'steady' as const,
          durationSec: Math.max(600, (workout.durationMin ?? 45) * 60),
          powerPctLow: 60,
          powerPctHigh: 70,
        },
      ];
  return {
    name: workout.name,
    description: workout.description,
    external_id: `wattflow-${workout.date}`,
    scheduled_date: workout.date,
    workout_type_family_id: 1,
    steps: blocks.map((b, idx) => ({
      order: idx + 1,
      name: `${b.kind.toUpperCase()} ${idx + 1}`,
      duration_seconds: Math.max(15, Math.round(b.durationSec)),
      intensity_type: 'power',
      target_low: Math.max(40, Math.round((ftpWatts * b.powerPctLow) / 100)),
      target_high: Math.max(45, Math.round((ftpWatts * b.powerPctHigh) / 100)),
    })),
  };
}

export function normalizeWahooWorkout(
  raw: Record<string, unknown>,
  defaultFtpWatts = 200,
): NormalizedRideRow | null {
  const id = raw.id != null ? String(raw.id) : '';
  const starts = String(raw.starts || raw.created_at || '');
  const workoutDate = /^\d{4}-\d{2}-\d{2}/.test(starts) ? starts.slice(0, 10) : '';
  if (!id || !workoutDate) return null;

  const summary =
    raw.workout_summary && typeof raw.workout_summary === 'object'
      ? (raw.workout_summary as Record<string, unknown>)
      : {};
  const fallbackMinSec = raw.minutes != null ? Number(raw.minutes) * 60 : 0;
  const movingSec = Math.max(1, roundOrNull(summary.duration_active_accum ?? fallbackMinSec) ?? 0);
  const durationSec = Math.max(movingSec, roundOrNull(summary.duration_total_accum ?? movingSec) ?? movingSec);
  const avgWatts = roundOrNull(summary.power_avg);
  const np = roundOrNull(summary.power_bike_np_last ?? avgWatts);
  const hasPowerMeter = Boolean(avgWatts && avgWatts > 0);
  const avgHr = roundOrNull(summary.heart_rate_avg);
  const ifVal = hasPowerMeter && np && defaultFtpWatts > 0 ? roundOrNull(np / defaultFtpWatts, 2) : null;
  const tssVal =
    hasPowerMeter && np && ifVal && defaultFtpWatts > 0
      ? Math.round(((movingSec * np * ifVal) / (defaultFtpWatts * 3600)) * 100)
      : null;

  return {
    source: 'wahoo',
    external_id: `wahoo:${id}`,
    name: String(raw.name || 'Wahoo Cycling Ride'),
    start_time_iso: starts.length > 10 ? starts : `${workoutDate}T06:00:00Z`,
    workout_date: workoutDate,
    is_indoor: Number(raw.workout_type_id) === 12,
    duration_sec: durationSec,
    moving_sec: movingSec,
    distance_km: summary.distance_accum ? roundOrNull(Number(summary.distance_accum) / 1000, 2) : null,
    elevation_gain_m: roundOrNull(summary.ascent_accum),
    avg_watts: avgWatts,
    normalized_power: np,
    max_watts: null,
    has_power_meter: hasPowerMeter,
    kilojoules: roundOrNull(summary.calories_accum),
    avg_hr: avgHr,
    max_hr: roundOrNull(summary.heart_rate_max),
    avg_cadence: roundOrNull(summary.cadence_avg),
    tss: tssVal,
    tss_source: hasPowerMeter && tssVal !== null ? 'power' : avgHr ? 'hr_trimp' : 'estimated',
    intensity_factor: ifVal,
    variability_index: hasPowerMeter && avgWatts && np && avgWatts > 0 ? roundOrNull(np / avgWatts, 2) : null,
    efficiency_factor: hasPowerMeter && np && avgHr && avgHr > 0 ? roundOrNull(np / avgHr, 2) : null,
    aerobic_decoupling_pct: null,
  };
}

export function buildGarminWorkoutPayload(
  workout: WorkoutPushInput,
  ftpWatts = 200,
): Record<string, unknown> {
  const blocks = workout.blocks?.length
    ? workout.blocks
    : [
        {
          kind: 'steady' as const,
          durationSec: Math.max(600, (workout.durationMin ?? 45) * 60),
          powerPctLow: 60,
          powerPctHigh: 70,
        },
      ];
  const totalSec = blocks.reduce((sum, b) => sum + Math.max(15, Math.round(b.durationSec)), 0);
  return {
    workoutName: workout.name,
    description: workout.description,
    sport: 'CYCLING',
    estimatedDurationInSecs: totalSec,
    workoutProvider: 'WattFlow',
    workoutSourceId: `wattflow-${workout.date}`,
    workoutSegments: [
      {
        segmentOrder: 1,
        sport: 'CYCLING',
        steps: blocks.map((b, idx) => ({
          type: 'WorkoutStep',
          stepOrder: idx + 1,
          intensity:
            b.kind === 'warmup'
              ? 'WARMUP'
              : b.kind === 'cooldown'
                ? 'COOLDOWN'
                : b.kind === 'rest'
                  ? 'REST'
                  : 'ACTIVE',
          durationType: 'TIME',
          durationValue: Math.max(15, Math.round(b.durationSec)),
          targetType: 'POWER',
          targetValueOne: Math.max(40, Math.round((ftpWatts * b.powerPctLow) / 100)),
          targetValueTwo: Math.max(45, Math.round((ftpWatts * b.powerPctHigh) / 100)),
        })),
      },
    ],
  };
}

export function normalizeGarminWebhookPayload(body: Record<string, unknown>): {
  activities: Array<{ externalAthleteId: string; row: NormalizedRideRow }>;
  wellness: Array<{ externalAthleteId: string; row: NormalizedWellnessRow }>;
} {
  const activities: Array<{ externalAthleteId: string; row: NormalizedRideRow }> = [];
  const wellness: Array<{ externalAthleteId: string; row: NormalizedWellnessRow }> = [];

  const rawActs = [
    ...(Array.isArray(body.activities) ? body.activities : []),
    ...(Array.isArray(body.activityDetails) ? body.activityDetails : []),
  ];
  for (const item of rawActs) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const summary =
      rec.summary && typeof rec.summary === 'object'
        ? (rec.summary as Record<string, unknown>)
        : rec;
    const extUser = String(rec.userId || summary.userId || '');
    const actType = String(summary.activityType || '');
    if (!extUser || (actType && !actType.toUpperCase().includes('CYCL'))) continue;
    const startSec = Number(summary.startTimeInSeconds);
    if (!Number.isFinite(startSec) || startSec <= 0) continue;
    const iso = new Date(startSec * 1000).toISOString();
    const dateIso = iso.slice(0, 10);
    const durSec = Math.max(1, roundOrNull(summary.durationInSeconds) ?? 0);
    const avgWatts = roundOrNull(summary.averagePowerInWatts);
    const np = roundOrNull(summary.normalizedPowerInWatts ?? avgWatts);
    const avgHr = roundOrNull(summary.averageHeartRateInBeatsPerMinute);
    const extId = String(summary.activityId || rec.activityId || `${startSec}`);

    activities.push({
      externalAthleteId: extUser,
      row: {
        source: 'garmin',
        external_id: `garmin:${extId}`,
        name: String(summary.activityName || 'Garmin Cycling Ride'),
        start_time_iso: iso,
        workout_date: dateIso,
        is_indoor: actType.toUpperCase().includes('INDOOR') || actType.toUpperCase().includes('VIRTUAL'),
        duration_sec: durSec,
        moving_sec: durSec,
        distance_km: summary.distanceInMeters ? roundOrNull(Number(summary.distanceInMeters) / 1000, 2) : null,
        elevation_gain_m: roundOrNull(summary.totalElevationGainInMeters),
        avg_watts: avgWatts,
        normalized_power: np,
        max_watts: roundOrNull(summary.maxPowerInWatts),
        has_power_meter: Boolean(avgWatts && avgWatts > 0),
        kilojoules: roundOrNull(summary.activeKilocalories),
        avg_hr: avgHr,
        max_hr: roundOrNull(summary.maxHeartRateInBeatsPerMinute),
        avg_cadence: roundOrNull(summary.averageBikeCadenceInRoundsPerMinute),
        tss: null,
        tss_source: avgWatts ? 'power' : avgHr ? 'hr_trimp' : 'estimated',
        intensity_factor: null,
        variability_index: avgWatts && np && avgWatts > 0 ? roundOrNull(np / avgWatts, 2) : null,
        efficiency_factor: np && avgHr && avgHr > 0 ? roundOrNull(np / avgHr, 2) : null,
        aerobic_decoupling_pct: null,
      },
    });
  }

  const rawDailies = Array.isArray(body.dailies) ? body.dailies : [];
  for (const item of rawDailies) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const extUser = String(rec.userId || '');
    const calDate = String(rec.calendarDate || '');
    if (!extUser || !/^\d{4}-\d{2}-\d{2}$/.test(calDate)) continue;
    const rhr = roundOrNull(rec.restingHeartRateInBeatsPerMinute);
    if (rhr === null) continue;
    wellness.push({
      externalAthleteId: extUser,
      row: {
        log_date: calDate,
        resting_hr: rhr,
        hrv_rmssd: null,
        sleep_sec: null,
        sleep_score: null,
        readiness_score: roundOrNull(rec.bodyBatteryChargedValue),
        source: 'garmin',
      },
    });
  }

  const rawHrv = Array.isArray(body.hrv) ? body.hrv : [];
  for (const item of rawHrv) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const extUser = String(rec.userId || '');
    const calDate = String(rec.calendarDate || '');
    const lastNight = roundOrNull(rec.lastNightAvg, 1);
    if (!extUser || !/^\d{4}-\d{2}-\d{2}$/.test(calDate) || lastNight === null) continue;
    wellness.push({
      externalAthleteId: extUser,
      row: {
        log_date: calDate,
        resting_hr: null,
        hrv_rmssd: lastNight,
        sleep_sec: null,
        sleep_score: null,
        readiness_score: null,
        source: 'garmin',
      },
    });
  }

  const rawSleeps = Array.isArray(body.sleeps) ? body.sleeps : [];
  for (const item of rawSleeps) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const extUser = String(rec.userId || '');
    const calDate = String(rec.calendarDate || '');
    const sleepSec = roundOrNull(rec.durationInSeconds);
    if (!extUser || !/^\d{4}-\d{2}-\d{2}$/.test(calDate) || sleepSec === null) continue;
    wellness.push({
      externalAthleteId: extUser,
      row: {
        log_date: calDate,
        resting_hr: null,
        hrv_rmssd: null,
        sleep_sec: sleepSec,
        sleep_score: roundOrNull(rec.overallSleepScore && typeof rec.overallSleepScore === 'object' ? (rec.overallSleepScore as Record<string, unknown>).value : null),
        readiness_score: null,
        source: 'garmin',
      },
    });
  }

  return { activities, wellness };
}
