import { TOKENS } from '../design/tokens';
import type {
  CycleType,
  Gender,
  HrZoneId,
  HrZoneMethod,
  IndoorApp,
  NeatLevel,
  PowerZoneId,
  RideActivity,
  RideMode,
  WorkoutLog,
  WorkoutType,
} from '../types/wattflow';
import { addDays } from './dates';

export interface PowerZoneDef {
  id: PowerZoneId;
  minPct: number;
  maxPct: number | null;
  color: string;
}

export interface HrZoneDef {
  id: HrZoneId;
  minPct: number;
  maxPct: number;
  color: string;
}

export interface LthrZoneDef {
  id: HrZoneId;
  minPct: number;
  maxPct: number | null;
  color: string;
}

export interface HrZoneAnchorInput {
  maxHr: number;
  lthr?: number | null;
  restingHr?: number | null;
}

export interface ResolvedHrZone {
  id: HrZoneId;
  minBpm: number | null;
  maxBpm: number | null;
  pctLabel: string;
  label: string;
  color: string;
}

export const POWER_ZONES: PowerZoneDef[] = [
  { id: 'Z1', minPct: 0, maxPct: 55, color: TOKENS.color.zones.Z1 },
  { id: 'Z2', minPct: 56, maxPct: 75, color: TOKENS.color.zones.Z2 },
  { id: 'Z3', minPct: 76, maxPct: 87, color: TOKENS.color.zones.Z3 },
  { id: 'SS', minPct: 88, maxPct: 94, color: TOKENS.color.zones.SS },
  { id: 'Z4', minPct: 95, maxPct: 105, color: TOKENS.color.zones.Z4 },
  { id: 'Z5', minPct: 106, maxPct: 120, color: TOKENS.color.zones.Z5 },
  { id: 'Z6', minPct: 121, maxPct: 150, color: TOKENS.color.zones.Z6 },
  { id: 'Z7', minPct: 151, maxPct: null, color: TOKENS.color.zones.Z7 },
];

export const HR_ZONES: HrZoneDef[] = [
  { id: 'Z1', minPct: 50, maxPct: 60, color: TOKENS.color.zones.Z1 },
  { id: 'Z2', minPct: 60, maxPct: 70, color: TOKENS.color.zones.Z2 },
  { id: 'Z3', minPct: 70, maxPct: 80, color: TOKENS.color.zones.Z3 },
  { id: 'Z4', minPct: 80, maxPct: 90, color: TOKENS.color.zones.Z4 },
  { id: 'Z5', minPct: 90, maxPct: 100, color: TOKENS.color.zones.Z5 },
];

// Coggan cycling %LTHR zones
export const LTHR_HR_ZONES: LthrZoneDef[] = [
  { id: 'Z1', minPct: 0, maxPct: 68, color: TOKENS.color.zones.Z1 },
  { id: 'Z2', minPct: 69, maxPct: 83, color: TOKENS.color.zones.Z2 },
  { id: 'Z3', minPct: 84, maxPct: 94, color: TOKENS.color.zones.Z3 },
  { id: 'Z4', minPct: 95, maxPct: 105, color: TOKENS.color.zones.Z4 },
  { id: 'Z5', minPct: 105, maxPct: null, color: TOKENS.color.zones.Z5 },
];

export function getIndoorFolderForZone(
  app: IndoorApp,
  zoneId: PowerZoneId,
): string {
  if (app === 'MyWhoosh') {
    const map: Record<PowerZoneId, string> = {
      Z1: 'Workouts → Beginner / Taper',
      Z2: 'Workouts → Endurance',
      Z3: 'Workouts → Tempo',
      SS: 'Workouts → Sweet Spot',
      Z4: 'Workouts → Threshold',
      Z5: 'Workouts → VO2 Max',
      Z6: 'Workouts → Anaerobic',
      Z7: 'Workouts → Sprints / Neuromuscular',
    };
    return map[zoneId];
  }
  if (app === 'Zwift') {
    const map: Record<PowerZoneId, string> = {
      Z1: 'Workouts → Recovery',
      Z2: 'Workouts → Endurance',
      Z3: 'Workouts → Tempo',
      SS: 'Workouts → Sweet Spot',
      Z4: 'Workouts → Threshold',
      Z5: 'Workouts → VO2 Max',
      Z6: 'Workouts → Anaerobic',
      Z7: 'Workouts → Sprints',
    };
    return map[zoneId];
  }
  const pctMap: Record<PowerZoneId, string> = {
    Z1: `${app}: < 55% FTP`,
    Z2: `${app}: 56–75% FTP`,
    Z3: `${app}: 76–87% FTP`,
    SS: `${app}: 88–94% FTP`,
    Z4: `${app}: 95–105% FTP`,
    Z5: `${app}: 106–120% FTP`,
    Z6: `${app}: 121–150% FTP`,
    Z7: `${app}: > 150% FTP`,
  };
  return pctMap[zoneId];
}

export function getEffectiveFtp(params: {
  latestFtp: number | null;
  indoorFtp: number | null;
  dayType: WorkoutType;
  rideMode: RideMode;
}): { ftp: number | null; isIndoorOverride: boolean } {
  if (
    params.dayType === 'indoor' &&
    params.rideMode === 'hybrid' &&
    params.indoorFtp !== null &&
    params.indoorFtp >= 50
  ) {
    return { ftp: params.indoorFtp, isIndoorOverride: true };
  }
  return { ftp: params.latestFtp, isIndoorOverride: false };
}

export function calcPowerRange(ftp: number, zoneId: PowerZoneId): {
  min: number | null;
  max: number | null;
  label: string;
} {
  const def = POWER_ZONES.find((z) => z.id === zoneId)!;
  if (def.minPct === 0 && def.maxPct !== null) {
    const max = Math.round((ftp * def.maxPct) / 100);
    return { min: null, max, label: `< ${max} W` };
  }
  if (def.maxPct === null) {
    const min = Math.round((ftp * def.minPct) / 100);
    return { min, max: null, label: `> ${min} W` };
  }
  const min = Math.round((ftp * def.minPct) / 100);
  const max = Math.round((ftp * def.maxPct) / 100);
  return { min, max, label: `${min}–${max} W` };
}

export function formatTargetPowerRange(
  ftp: number | null,
  zoneIds: PowerZoneId[],
): string | null {
  if (!ftp || ftp <= 0 || zoneIds.length === 0) return null;
  const defs = zoneIds.map((id) => POWER_ZONES.find((z) => z.id === id)!);
  const minPct = Math.min(...defs.map((d) => d.minPct));
  const hasUnboundedTop = defs.some((d) => d.maxPct === null);
  if (minPct === 0 && !hasUnboundedTop) {
    const maxPct = Math.max(...defs.map((d) => d.maxPct ?? 0));
    const maxW = Math.round((ftp * maxPct) / 100);
    return `< ${maxW} W`;
  }
  if (hasUnboundedTop) {
    const minW = Math.round((ftp * minPct) / 100);
    return `> ${minW} W`;
  }
  const maxPct = Math.max(...defs.map((d) => d.maxPct ?? 0));
  const minW = Math.round((ftp * minPct) / 100);
  const maxW = Math.round((ftp * maxPct) / 100);
  return `${minW}–${maxW} W`;
}

export function resolveHrZones(input: HrZoneAnchorInput): {
  method: HrZoneMethod;
  zones: ResolvedHrZone[];
} {
  const safeMaxHr = Math.max(110, Math.min(235, Math.round(input.maxHr || 190)));
  const lthr = input.lthr ?? null;
  const restingHr = input.restingHr ?? null;

  if (lthr !== null && Number.isFinite(lthr) && lthr >= 110 && lthr <= 210) {
    const zones: ResolvedHrZone[] = LTHR_HR_ZONES.map((z) => {
      if (z.minPct === 0 && z.maxPct !== null) {
        const maxBpm = Math.round((lthr * z.maxPct) / 100);
        return {
          id: z.id,
          minBpm: null,
          maxBpm,
          pctLabel: `< ${z.maxPct}%`,
          label: `< ${maxBpm} bpm`,
          color: z.color,
        };
      }
      if (z.maxPct === null) {
        const minBpm = Math.round((lthr * z.minPct) / 100);
        return {
          id: z.id,
          minBpm,
          maxBpm: null,
          pctLabel: `> ${z.minPct}%`,
          label: `> ${minBpm} bpm`,
          color: z.color,
        };
      }
      const minBpm = Math.round((lthr * z.minPct) / 100);
      const maxBpm = Math.round((lthr * z.maxPct) / 100);
      return {
        id: z.id,
        minBpm,
        maxBpm,
        pctLabel: `${z.minPct}–${z.maxPct}%`,
        label: `${minBpm}–${maxBpm} bpm`,
        color: z.color,
      };
    });
    return { method: 'lthr', zones };
  }

  if (
    restingHr !== null &&
    Number.isFinite(restingHr) &&
    restingHr >= 32 &&
    restingHr <= safeMaxHr - 40
  ) {
    const hrr = safeMaxHr - restingHr;
    const zones: ResolvedHrZone[] = HR_ZONES.map((z) => {
      const minBpm = Math.round(restingHr + (hrr * z.minPct) / 100);
      const maxBpm = Math.round(restingHr + (hrr * z.maxPct) / 100);
      return {
        id: z.id,
        minBpm,
        maxBpm,
        pctLabel: `${z.minPct}–${z.maxPct}%`,
        label: `${minBpm}–${maxBpm} bpm`,
        color: z.color,
      };
    });
    return { method: 'hrr', zones };
  }

  const zones: ResolvedHrZone[] = HR_ZONES.map((z) => {
    const minBpm = Math.round((safeMaxHr * z.minPct) / 100);
    const maxBpm = Math.round((safeMaxHr * z.maxPct) / 100);
    return {
      id: z.id,
      minBpm,
      maxBpm,
      pctLabel: `${z.minPct}–${z.maxPct}%`,
      label: `${minBpm}–${maxBpm} bpm`,
      color: z.color,
    };
  });
  return { method: 'hrmax', zones };
}

export function calcHrRange(
  input: number | HrZoneAnchorInput,
  zoneId: HrZoneId,
): {
  min: number | null;
  max: number | null;
  label: string;
} {
  const anchor: HrZoneAnchorInput =
    typeof input === 'number' ? { maxHr: input } : input;
  const { zones } = resolveHrZones(anchor);
  const found = zones.find((z) => z.id === zoneId)!;
  return { min: found.minBpm, max: found.maxBpm, label: found.label };
}

export function formatTargetHrRange(
  input: number | HrZoneAnchorInput,
  zoneIds: HrZoneId[],
): string {
  if (zoneIds.length === 0) return '';
  const anchor: HrZoneAnchorInput =
    typeof input === 'number' ? { maxHr: input } : input;
  const { zones } = resolveHrZones(anchor);
  const selected = zones.filter((z) => zoneIds.includes(z.id));
  if (selected.length === 0) return '';

  const hasUnboundedBottom = selected.some((z) => z.minBpm === null);
  const hasUnboundedTop = selected.some((z) => z.maxBpm === null);

  if (hasUnboundedBottom && !hasUnboundedTop) {
    const maxBpm = Math.max(...selected.map((z) => z.maxBpm ?? 0));
    return `< ${maxBpm} bpm`;
  }
  if (hasUnboundedTop) {
    const boundedMins = selected
      .map((z) => z.minBpm)
      .filter((v): v is number => v !== null);
    const minBpm = Math.min(...boundedMins);
    return `> ${minBpm} bpm`;
  }

  const minBpm = Math.min(
    ...selected.map((z) => z.minBpm).filter((v): v is number => v !== null),
  );
  const maxBpm = Math.max(
    ...selected.map((z) => z.maxBpm).filter((v): v is number => v !== null),
  );
  return `${minBpm}–${maxBpm} bpm`;
}

export function calcWPerKg(ftp: number | null, weightKg: number): number | null {
  if (!ftp || ftp <= 0 || weightKg <= 0) return null;
  return Number((ftp / weightKg).toFixed(2));
}

export type RideBurnSource = 'measured_kj' | 'activity_cal' | 'estimated';

export interface MeasuredRideBurnSummary {
  avgDailyKcal: number | null;
  todayActualKcal: number | null;
  totalWindowKcal: number;
  sampleDays: number;
  source: RideBurnSource;
}

export function computeRecentDailyRideBurnKcal(params: {
  activities?: RideActivity[];
  logs?: Record<string, WorkoutLog>;
  todayIso: string;
  windowDays?: number;
}): MeasuredRideBurnSummary {
  const windowDays = Math.max(1, Math.min(60, Math.round(params.windowDays ?? 14)));
  const startIso = addDays(params.todayIso, -(windowDays - 1));
  const nowIso = new Date().toISOString();

  const activityKcalByDate = new Map<string, number>();
  let hasMeasuredKj = false;

  for (const act of params.activities ?? []) {
    if (act.stravaTransientExpiresAt && act.stravaTransientExpiresAt < nowIso) {
      continue;
    }
    if (act.workoutDate < startIso || act.workoutDate > params.todayIso) {
      continue;
    }
    let kcal = 0;
    if (act.hasPowerMeter && act.kilojoules && act.kilojoules > 0) {
      kcal = Math.round(act.kilojoules);
      hasMeasuredKj = true;
    } else if (act.hasPowerMeter && act.avgWatts && act.avgWatts > 0 && act.movingSec > 0) {
      kcal = Math.round((act.avgWatts * act.movingSec) / 1000);
      hasMeasuredKj = true;
    }
    if (kcal > 0) {
      activityKcalByDate.set(
        act.workoutDate,
        (activityKcalByDate.get(act.workoutDate) ?? 0) + kcal,
      );
    }
  }

  const logKcalByDate = new Map<string, number>();
  let hasActivityCal = false;
  for (const log of Object.values(params.logs ?? {})) {
    if (!log.completed || !log.calories || log.calories <= 0) continue;
    if (log.workoutDate < startIso || log.workoutDate > params.todayIso) continue;
    // Prevent double-counting dates that already have RideActivity energy telemetry
    if (activityKcalByDate.has(log.workoutDate)) continue;
    const prev = logKcalByDate.get(log.workoutDate) ?? 0;
    logKcalByDate.set(log.workoutDate, Math.max(prev, Math.round(log.calories)));
    hasActivityCal = true;
  }

  const mergedByDate = new Map<string, number>(activityKcalByDate);
  for (const [date, kcal] of logKcalByDate.entries()) {
    mergedByDate.set(date, kcal);
  }

  const sampleDays = mergedByDate.size;
  let totalWindowKcal = 0;
  for (const v of mergedByDate.values()) {
    totalWindowKcal += v;
  }
  const avgDailyKcal =
    sampleDays >= 3 && totalWindowKcal > 0
      ? Math.round(totalWindowKcal / windowDays)
      : null;
  const todayActualKcal = mergedByDate.get(params.todayIso) ?? null;

  const source: RideBurnSource =
    avgDailyKcal === null
      ? 'estimated'
      : hasMeasuredKj
        ? 'measured_kj'
        : hasActivityCal
          ? 'activity_cal'
          : 'estimated';

  return {
    avgDailyKcal,
    todayActualKcal,
    totalWindowKcal,
    sampleDays,
    source,
  };
}

export interface NutritionInput {
  weightKg: number;
  heightCm: number;
  birthYear: number;
  gender: Gender;
  cycleType: CycleType;
  targetWeightKg: number;
  totalWeeks: number;
  startWeightKg: number;
  neatLevel: NeatLevel;
  weeklyRideMinutes: number;
  ftpWatts: number | null;
  actualAvgDailyRideKcal?: number | null;
  rideBurnSource?: RideBurnSource;
  measuredRideDays?: number;
}

export interface NutritionTargets {
  bmr: number;
  nonExerciseTdee: number;
  plannedDailyRideKcal: number;
  avgDailyRideKcal: number;
  rideBurnSource: RideBurnSource;
  measuredRideDays: number;
  tdee: number;
  targetCalories: number;
  deltaCalories: number;
  proteinLabel: string;
  plannedWeeklyLossPct: number;
  aggressiveCutWarning: boolean;
}

export function calcAgeFromBirthYear(
  birthYear: number,
  refYear = new Date().getFullYear(),
): number {
  return Math.max(14, Math.min(95, refYear - birthYear));
}

export function estimateMaxHrTanaka(
  birthYear: number,
  refYear = new Date().getFullYear(),
): number {
  const age = calcAgeFromBirthYear(birthYear, refYear);
  return Math.max(145, Math.min(210, Math.round(208 - 0.7 * age)));
}

export function calcNutrition(input: NutritionInput): NutritionTargets {
  const age = calcAgeFromBirthYear(input.birthYear);
  const sexOffset = input.gender === 'male' ? 5 : -161;
  const bmr = Math.round(
    10 * input.weightKg + 6.25 * input.heightCm - 5 * age + sexOffset,
  );

  const neatMultiplier =
    input.neatLevel === 'active'
      ? 1.45
      : input.neatLevel === 'moderate'
        ? 1.32
        : 1.2;

  const nonExerciseTdee = Math.round(bmr * neatMultiplier);

  // Cycling gross efficiency ~23.9% aligns 1 kJ mechanical work ≈ 1 kcal burn;
  // mixed weekly rides average ~68% FTP when FTP is known.
  const kcalPerMin =
    input.ftpWatts && input.ftpWatts >= 60
      ? (input.ftpWatts * 0.68 * 3.6) / 60
      : input.weightKg * 0.105;
  const plannedDailyRideKcal = Math.round(
    (Math.max(0, input.weeklyRideMinutes) * kcalPerMin) / 7,
  );

  const hasMeasuredBurn =
    typeof input.actualAvgDailyRideKcal === 'number' &&
    Number.isFinite(input.actualAvgDailyRideKcal) &&
    input.actualAvgDailyRideKcal > 0;
  const minBound = Math.max(50, Math.round(plannedDailyRideKcal * 0.5));
  const maxBound = Math.max(400, Math.round(plannedDailyRideKcal * 2.2));
  const avgDailyRideKcal = hasMeasuredBurn
    ? Math.max(minBound, Math.min(maxBound, Math.round(input.actualAvgDailyRideKcal!)))
    : plannedDailyRideKcal;
  const rideBurnSource: RideBurnSource = hasMeasuredBurn
    ? input.rideBurnSource && input.rideBurnSource !== 'estimated'
      ? input.rideBurnSource
      : 'measured_kj'
    : 'estimated';
  const measuredRideDays = Math.max(0, Math.round(input.measuredRideDays ?? 0));

  const tdee = nonExerciseTdee + avgDailyRideKcal;

  let deltaCalories = 0;
  let plannedWeeklyLossPct = 0;
  let aggressiveCutWarning = false;

  if (input.cycleType === 'performance_12w') {
    deltaCalories = 150;
  } else if (input.cycleType === 'endurance_build_12w') {
    deltaCalories = 0;
  } else if (input.cycleType !== 'maintenance_4w') {
    const requestedKgPerWeek = Math.max(
      0,
      (input.startWeightKg - input.targetWeightKg) / Math.max(1, input.totalWeeks),
    );
    plannedWeeklyLossPct = Number(
      ((requestedKgPerWeek / Math.max(35, input.weightKg)) * 100).toFixed(2),
    );
    const safeMaxKgPerWeek = Math.max(0.25, Math.min(0.75, input.weightKg * 0.007));
    aggressiveCutWarning = plannedWeeklyLossPct > 0.85;
    const effectiveKgPerWeek =
      requestedKgPerWeek > 0
        ? Math.min(requestedKgPerWeek, safeMaxKgPerWeek)
        : Math.min(0.5, safeMaxKgPerWeek);
    deltaCalories = -Math.max(
      200,
      Math.min(600, Math.round((effectiveKgPerWeek * 7700) / 7)),
    );
  }

  const floor = input.gender === 'male' ? 1500 : 1250;
  const targetCalories = Math.max(floor, tdee + deltaCalories);

  const isCut =
    input.cycleType !== 'maintenance_4w' &&
    input.cycleType !== 'performance_12w' &&
    input.cycleType !== 'endurance_build_12w';
  const refWeight = Math.min(input.weightKg, Math.max(50, input.targetWeightKg));
  const minProt = Math.round(refWeight * (isCut || age >= 40 ? 1.8 : 1.6));
  const maxProt = Math.round(refWeight * (isCut || age >= 40 ? 2.1 : 1.9));
  const proteinLabel = `${minProt}–${maxProt} g`;

  return {
    bmr,
    nonExerciseTdee,
    plannedDailyRideKcal,
    avgDailyRideKcal,
    rideBurnSource,
    measuredRideDays,
    tdee,
    targetCalories,
    deltaCalories,
    proteinLabel,
    plannedWeeklyLossPct,
    aggressiveCutWarning,
  };
}
