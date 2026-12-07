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

export interface NormalizedPlannedBlock extends WorkoutBlockInput {
  id: string;
  labelVi: string;
  labelEn: string;
  zoneId: 'Z1' | 'Z2' | 'Z3' | 'SS' | 'Z4' | 'Z5' | 'Z6' | 'Z7';
}

export interface NormalizedPlannedEvent {
  id: string;
  externalId: string;
  date: string;
  name: string;
  description?: string;
  isIndoor: boolean;
  durationMin: number;
  blocks: NormalizedPlannedBlock[];
  plannedTss?: number;
  plannedIf?: number;
  cadenceTarget?: string;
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

function zoneIdForPctServer(pct: number): NormalizedPlannedBlock['zoneId'] {
  if (pct <= 55) return 'Z1';
  if (pct <= 75) return 'Z2';
  if (pct <= 87) return 'Z3';
  if (pct <= 94) return 'SS';
  if (pct <= 105) return 'Z4';
  if (pct <= 120) return 'Z5';
  if (pct <= 150) return 'Z6';
  return 'Z7';
}

function clampServerPct(val: number): number {
  if (!Number.isFinite(val)) return 65;
  return Math.max(25, Math.min(250, Math.round(val)));
}

function resolveIntervalsPowerValue(rawVal: unknown, units: string, ftp: number): number {
  const num = Number(rawVal);
  if (!Number.isFinite(num) || num <= 0) return 65;
  if (units === 'w' || units === 'watts' || (num > 250 && ftp >= 50)) {
    return clampServerPct((num / Math.max(50, ftp)) * 100);
  }
  return num <= 3.5 ? clampServerPct(num * 100) : clampServerPct(num);
}

function flattenIntervalsSteps(
  rawSteps: unknown[],
  docFtp: number,
  out: NormalizedPlannedBlock[],
): void {
  for (const item of rawSteps) {
    if (!item || typeof item !== 'object') continue;
    const step = item as Record<string, unknown>;
    if (Array.isArray(step.steps)) {
      const reps = Math.max(1, Math.min(30, Math.round(Number(step.reps ?? 1) || 1)));
      for (let r = 0; r < reps; r += 1) {
        flattenIntervalsSteps(step.steps, docFtp, out);
      }
      continue;
    }

    const rawDur = Number(step.duration);
    if (!Number.isFinite(rawDur) || rawDur <= 0) continue;
    const durSec = Math.max(15, Math.round(rawDur));

    let pctLow = 65;
    let pctHigh = 65;
    if (step.power && typeof step.power === 'object') {
      const pObj = step.power as Record<string, unknown>;
      const units = String(pObj.units ?? '%ftp').toLowerCase();
      if (pObj.start !== undefined || pObj.end !== undefined) {
        const s = resolveIntervalsPowerValue(pObj.start ?? pObj.value, units, docFtp);
        const e = resolveIntervalsPowerValue(pObj.end ?? pObj.value ?? pObj.start, units, docFtp);
        pctLow = Math.min(s, e);
        pctHigh = Math.max(s, e);
      } else {
        const v = resolveIntervalsPowerValue(pObj.value, units, docFtp);
        pctLow = v;
        pctHigh = v;
      }
    } else if (typeof step.power === 'number') {
      const v = resolveIntervalsPowerValue(step.power, '%ftp', docFtp);
      pctLow = v;
      pctHigh = v;
    }

    const avgPct = (pctLow + pctHigh) / 2;
    const zoneId = zoneIdForPctServer(avgPct);
    const kind: WorkoutBlockInput['kind'] = step.warmup
      ? 'warmup'
      : step.cooldown
        ? 'cooldown'
        : avgPct >= 76
          ? 'work'
          : avgPct <= 58
            ? 'rest'
            : 'steady';
    const labelMap: Record<WorkoutBlockInput['kind'], { vi: string; en: string }> = {
      warmup: { vi: 'Khởi động', en: 'Warm-up' },
      steady: { vi: 'Đạp đều', en: 'Steady' },
      work: { vi: `Vào nhịp ${zoneId}`, en: `${zoneId} Work` },
      rest: { vi: 'Hồi phục nhẹ', en: 'Recovery' },
      cooldown: { vi: 'Thả lỏng', en: 'Cool-down' },
    };

    let cadenceRpm: string | undefined;
    if (step.cadence && typeof step.cadence === 'object') {
      const cObj = step.cadence as Record<string, unknown>;
      const cVal = Number(cObj.value ?? cObj.start ?? 0);
      if (Number.isFinite(cVal) && cVal >= 40 && cVal <= 140) {
        cadenceRpm = `${Math.round(cVal)} rpm`;
      }
    } else if (typeof step.cadence === 'number' && step.cadence >= 40 && step.cadence <= 140) {
      cadenceRpm = `${Math.round(step.cadence)} rpm`;
    }

    out.push({
      id: `icu-${out.length + 1}`,
      kind,
      labelVi: labelMap[kind].vi,
      labelEn: labelMap[kind].en,
      durationSec: durSec,
      powerPctLow: pctLow,
      powerPctHigh: pctHigh,
      zoneId,
      ...(cadenceRpm ? { cadenceRpm } : {}),
    });
  }
}

export function normalizeIntervalsPlannedEvent(
  raw: Record<string, unknown>,
  defaultFtpWatts = 200,
): NormalizedPlannedEvent | null {
  const category = String(raw.category || 'WORKOUT').toUpperCase();
  if (category !== 'WORKOUT') return null;

  const extIdRaw = String(raw.external_id || '');
  if (extIdRaw.startsWith('wattflow:')) return null;

  const actType = String(raw.type || '');
  if (actType && !CYCLING_TYPES.has(actType)) return null;

  const id = raw.id != null ? String(raw.id) : '';
  const startLocal = String(raw.start_date_local || raw.start_date || '');
  const date = /^\d{4}-\d{2}-\d{2}/.test(startLocal) ? startLocal.slice(0, 10) : '';
  const name = String(raw.name || '').trim();
  if (!id || !date || !name) return null;

  const doc =
    raw.workout_doc && typeof raw.workout_doc === 'object'
      ? (raw.workout_doc as Record<string, unknown>)
      : null;
  const docFtp = roundOrNull(doc?.ftp) ?? defaultFtpWatts;

  const blocks: NormalizedPlannedBlock[] = [];
  if (doc && Array.isArray(doc.steps)) {
    flattenIntervalsSteps(doc.steps, docFtp, blocks);
  }

  let totalSec = blocks.reduce((acc, b) => acc + b.durationSec, 0);
  if (blocks.length === 0) {
    const rawSec =
      roundOrNull(raw.moving_time ?? raw.elapsed_time ?? doc?.duration) ?? 2700;
    totalSec = Math.max(600, Math.min(8 * 3600, rawSec));
    const rawIf = roundOrNull(raw.icu_intensity, 2);
    const estIf =
      rawIf !== null
        ? rawIf > 2
          ? rawIf / 100
          : rawIf
        : Number(raw.icu_training_load) > 0
          ? Math.sqrt(Number(raw.icu_training_load) / ((totalSec / 3600) * 100))
          : 0.68;
    const targetPct = clampServerPct(estIf * 100);
    const wuSec = totalSec >= 2100 ? 480 : 300;
    const cdSec = totalSec >= 2100 ? 360 : 240;
    const mainSec = Math.max(300, totalSec - wuSec - cdSec);
    const mainKind: WorkoutBlockInput['kind'] = targetPct >= 76 ? 'work' : 'steady';
    const mainLo = clampServerPct(Math.max(48, targetPct - 3));
    const mainHi = clampServerPct(Math.max(mainLo, targetPct + 3));
    blocks.push(
      {
        id: 'icu-wu',
        kind: 'warmup',
        labelVi: 'Khởi động',
        labelEn: 'Warm-up',
        durationSec: wuSec,
        powerPctLow: 50,
        powerPctHigh: 65,
        zoneId: 'Z1',
      },
      {
        id: 'icu-main',
        kind: mainKind,
        labelVi: mainKind === 'work' ? `Vào nhịp ${zoneIdForPctServer(targetPct)}` : 'Đạp đều',
        labelEn: mainKind === 'work' ? `${zoneIdForPctServer(targetPct)} Work` : 'Steady',
        durationSec: mainSec,
        powerPctLow: mainLo,
        powerPctHigh: mainHi,
        zoneId: zoneIdForPctServer(targetPct),
      },
      {
        id: 'icu-cd',
        kind: 'cooldown',
        labelVi: 'Thả lỏng',
        labelEn: 'Cool-down',
        durationSec: cdSec,
        powerPctLow: 45,
        powerPctHigh: 55,
        zoneId: 'Z1',
      },
    );
    totalSec = wuSec + mainSec + cdSec;
  }

  let sumPow4 = 0;
  const rpms: number[] = [];
  for (const b of blocks) {
    const midFrac = ((b.powerPctLow + b.powerPctHigh) / 2) / 100;
    sumPow4 += b.durationSec * Math.pow(midFrac, 4);
    if (b.cadenceRpm) {
      const m = b.cadenceRpm.match(/\d+/);
      if (m) rpms.push(Number(m[0]));
    }
  }
  const plannedIf =
    totalSec > 0 ? Number(Math.pow(sumPow4 / totalSec, 0.25).toFixed(2)) : undefined;
  const plannedTss =
    plannedIf !== undefined
      ? Math.round((totalSec / 3600) * Math.pow(plannedIf, 2) * 100)
      : roundOrNull(raw.icu_training_load) ?? undefined;

  const isIndoor =
    actType === 'VirtualRide' ||
    Boolean(raw.indoor) ||
    /mywhoosh|zwift|rouvy|trainer|erg/i.test(`${name} ${String(raw.description || '')}`) ||
    actType === '';

  const desc = typeof raw.description === 'string' ? raw.description.trim().slice(0, 600) : '';
  const cadenceTarget =
    rpms.length > 0
      ? Math.min(...rpms) === Math.max(...rpms)
        ? `${rpms[0]} rpm`
        : `${Math.min(...rpms)}–${Math.max(...rpms)} rpm`
      : undefined;

  return {
    id: `icu-${id}`,
    externalId: `intervals:${id}`,
    date,
    name: name.slice(0, 140),
    ...(desc ? { description: desc } : {}),
    isIndoor,
    durationMin: Math.max(10, Math.round(totalSec / 60)),
    blocks,
    plannedIf,
    plannedTss,
    ...(cadenceTarget ? { cadenceTarget } : {}),
  };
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
