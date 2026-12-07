import { TOKENS } from '../design/tokens';
import type {
  ClimateMode,
  CycleType,
  FuelingDayTier,
  Gender,
  HrZoneId,
  HrZoneMethod,
  IndoorApp,
  NeatLevel,
  PlannedDay,
  PowerZoneId,
  RideActivity,
  RideMode,
  WorkoutBlock,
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

export function getHeatDeratingPct(
  climateMode: ClimateMode | undefined,
  dayType: WorkoutType,
): number {
  if (dayType === 'rest' || !climateMode || climateMode === 'cool') {
    return 0;
  }
  if (climateMode === 'warm_humid') {
    return 3;
  }
  if (climateMode === 'indoor_warm') {
    return dayType === 'indoor' ? 5 : 0;
  }
  if (climateMode === 'hot_humid') {
    return 8;
  }
  return 0;
}

export function getEffectiveFtp(params: {
  latestFtp: number | null;
  indoorFtp: number | null;
  dayType: WorkoutType;
  rideMode: RideMode;
  climateMode?: ClimateMode;
}): {
  ftp: number | null;
  baseFtp: number | null;
  isIndoorOverride: boolean;
  heatDeratingPct: number;
} {
  const isIndoorOverride =
    params.dayType === 'indoor' &&
    params.rideMode === 'hybrid' &&
    params.indoorFtp !== null &&
    params.indoorFtp >= 50;
  const baseFtp = isIndoorOverride ? params.indoorFtp : params.latestFtp;
  const heatDeratingPct = getHeatDeratingPct(params.climateMode, params.dayType);
  const ftp =
    baseFtp !== null
      ? heatDeratingPct > 0
        ? Math.max(50, Math.round(baseFtp * (1 - heatDeratingPct / 100)))
        : baseFtp
      : null;
  return { ftp, baseFtp, isIndoorOverride, heatDeratingPct };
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
  /** Optional non-deload, non-FTP-test training week days to anchor periodized tier durations */
  referenceWeekDays?: PlannedDay[];
}

export type EnergyAvailabilityStatus = 'optimal' | 'caution' | 'protected';

export interface DayFuelingPlan {
  tier: FuelingDayTier;
  targetKcal: number;
  rideKcal: number;
  carbsG: number;
  carbsPerKg: number;
  proteinG: number;
  fatG: number;
  estimatedFfmKg: number;
  estimatedEaKcalPerKgFfm: number;
  eaStatus: EnergyAvailabilityStatus;
  deficitProtected: boolean;
  redsFloorApplied: boolean;
}

export interface OnBikeFuelingPlan {
  carbsGPerHour: number;
  totalCarbsG: number;
  dualSourceNeeded: boolean;
  fluidMlPerHour: number;
  totalFluidMl: number;
  bottles500ml: number;
  sodiumMgPerHour: number;
  totalSodiumMg: number;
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
  proteinMidG: number;
  plannedWeeklyLossPct: number;
  aggressiveCutWarning: boolean;
  dailyTiers: Record<FuelingDayTier, DayFuelingPlan>;
}

export function isWeightCutCycleType(cycleType: CycleType): boolean {
  return (
    cycleType === 'base_cut_16w' ||
    cycleType === 'cut_8w' ||
    cycleType === 'cut_12w'
  );
}

const ZONE_IF_MULT: Record<PowerZoneId, number> = {
  Z1: 0.5,
  Z2: 0.65,
  Z3: 0.78,
  SS: 0.86,
  Z4: 0.92,
  Z5: 0.84,
  Z6: 0.8,
  Z7: 0.75,
};

export function resolvePrimaryPowerZone(
  powerZones: PowerZoneId[],
): PowerZoneId {
  const priority: PowerZoneId[] = ['Z6', 'Z5', 'Z4', 'SS', 'Z3', 'Z2', 'Z7', 'Z1'];
  for (const id of priority) {
    if (powerZones.includes(id)) return id;
  }
  return 'Z2';
}

const MAX_MEASURED_SINGLE_DAY_RIDE_KCAL = 6000;

/**
 * Anthropometric Lean Body Mass / Fat-Free Mass estimate (Boer 1984, PMID 6496691),
 * guarded against non-finite inputs and bounded to [42%/48%, 90%] of body mass
 * so Class II-III obesity profiles are not artificially inflated above TDEE.
 */
export function estimateLeanBodyMassKg(
  weightKg: number,
  heightCm: number,
  gender: Gender,
): number {
  const safeWeight = Number.isFinite(weightKg) ? Math.max(35, weightKg) : 70;
  const safeHeight = Number.isFinite(heightCm)
    ? Math.max(130, Math.min(220, heightCm))
    : gender === 'male'
      ? 173
      : 162;
  const raw =
    gender === 'male'
      ? 0.407 * safeWeight + 0.267 * safeHeight - 19.2
      : 0.252 * safeWeight + 0.473 * safeHeight - 48.3;
  const minFraction = gender === 'female' ? 0.42 : 0.48;
  const clamped = Math.max(
    safeWeight * minFraction,
    Math.min(safeWeight * 0.9, raw),
  );
  return Number(clamped.toFixed(1));
}

export function classifyDayFuelingTier(
  day: Pick<PlannedDay, 'type' | 'durationMin'> & {
    powerZones?: PowerZoneId[];
    archetype?: PlannedDay['archetype'];
    isFtpTest?: boolean;
    isDeload?: boolean;
    plannedIf?: number;
    primaryZone?: PowerZoneId;
    isKeyWorkout?: boolean;
  },
): FuelingDayTier {
  if (day.type === 'rest' || day.durationMin <= 0) {
    return 'rest';
  }
  const isLongArchetype =
    day.archetype === 'outdoor_sat_long' || day.archetype === 'gran_fondo_sat';
  if (
    !day.isDeload &&
    (day.durationMin >= 90 || (isLongArchetype && day.durationMin >= 75))
  ) {
    return 'long_ride';
  }
  const zone = day.primaryZone ?? resolvePrimaryPowerZone(day.powerZones ?? []);
  const isKey =
    day.isKeyWorkout ??
    (Boolean(day.isFtpTest) ||
      zone === 'SS' ||
      zone === 'Z4' ||
      zone === 'Z5' ||
      zone === 'Z6' ||
      zone === 'Z7' ||
      day.archetype === 'quick_30m_hiit' ||
      day.archetype === 'outdoor_thu_tempo' ||
      day.archetype === 'indoor_tempo_equiv' ||
      (typeof day.plannedIf === 'number' && day.plannedIf >= 0.78));
  return isKey ? 'key_intensity' : 'easy_z2';
}

export function estimateDayRideKcal(params: {
  durationMin: number;
  primaryZone: PowerZoneId;
  ftpWatts: number | null;
  weightKg: number;
  plannedBlocks?: WorkoutBlock[];
}): number {
  const dur = Math.max(0, params.durationMin);
  if (dur <= 0) return 0;
  const hasFtp =
    params.ftpWatts !== null &&
    Number.isFinite(params.ftpWatts) &&
    params.ftpWatts >= 60;
  if (hasFtp && params.plannedBlocks && params.plannedBlocks.length > 0) {
    // 1 kJ mechanical work ≈ 1 kcal metabolic burn at ~23.9% cycling gross efficiency
    const totalKj = params.plannedBlocks.reduce((sum, block) => {
      const avgPct = (block.powerPctLow + block.powerPctHigh) / 200;
      return sum + (block.durationSec * params.ftpWatts! * avgPct) / 1000;
    }, 0);
    if (totalKj > 0) {
      return Math.round(totalKj);
    }
  }
  const ifMult = ZONE_IF_MULT[params.primaryZone] ?? 0.65;
  if (hasFtp) {
    return Math.round((params.ftpWatts! * ifMult * 3.6 * dur) / 60);
  }
  return Math.round(Math.max(35, params.weightKg) * 0.105 * (ifMult / 0.68) * dur);
}

const DAY_CARB_BANDS: Record<
  FuelingDayTier,
  { minGPerKg: number; maxGPerKg: number }
> = {
  rest: { minGPerKg: 2.2, maxGPerKg: 3.2 },
  easy_z2: { minGPerKg: 3.5, maxGPerKg: 4.8 },
  key_intensity: { minGPerKg: 4.5, maxGPerKg: 6.5 },
  long_ride: { minGPerKg: 5.5, maxGPerKg: 8.2 },
};

function parseProteinMidG(label: string, fallbackWeightKg: number, isCut: boolean): number {
  const match = /(\d+)\D+(\d+)/.exec(label);
  if (match) {
    return Math.round((Number(match[1]) + Number(match[2])) / 2);
  }
  return Math.round(fallbackWeightKg * (isCut ? 1.95 : 1.75));
}

export function calcDayFueling(params: {
  nutrition: Pick<NutritionTargets, 'nonExerciseTdee' | 'deltaCalories' | 'proteinLabel'> & {
    proteinMidG?: number;
  };
  weightKg: number;
  heightCm?: number;
  gender: Gender;
  tier: FuelingDayTier;
  rideKcal: number;
  actualDayRideKcal?: number | null;
  isCut: boolean;
}): DayFuelingPlan {
  const weight = Number.isFinite(params.weightKg) ? Math.max(35, params.weightKg) : 70;
  const heightCm =
    typeof params.heightCm === 'number' && Number.isFinite(params.heightCm)
      ? params.heightCm
      : params.gender === 'male'
        ? 173
        : 162;
  const hasMeasuredDayBurn =
    typeof params.actualDayRideKcal === 'number' &&
    Number.isFinite(params.actualDayRideKcal) &&
    params.actualDayRideKcal > 0;
  const rideKcal = hasMeasuredDayBurn
    ? Math.min(MAX_MEASURED_SINGLE_DAY_RIDE_KCAL, Math.round(params.actualDayRideKcal!))
    : Math.max(0, Math.round(params.rideKcal));

  // If a planned rest day logs a real ride (unscheduled session), promote its fueling tier
  // so exercise calories fuel glycogen (carbs) instead of spilling into excessive dietary fat.
  const effectiveTier: FuelingDayTier =
    params.tier === 'rest' && rideKcal > 0
      ? rideKcal >= 750
        ? 'long_ride'
        : rideKcal >= 450
          ? 'key_intensity'
          : 'easy_z2'
      : params.tier;

  const sexFloor = params.gender === 'male' ? 1500 : 1250;
  const estimatedFfmKg = estimateLeanBodyMassKg(weight, heightCm, params.gender);
  // Clinical RED-S / Low Energy Availability threshold: >= 30 kcal/kg FFM/day (Loucks 2011; Mountjoy 2023)
  const redsAvailabilityFloor = Math.max(
    sexFloor,
    Math.round(30 * estimatedFfmKg),
  );

  let dayDelta = 0;
  if (params.isCut) {
    if (effectiveTier === 'rest') {
      dayDelta = -Math.min(
        600,
        Math.round(Math.abs(params.nutrition.deltaCalories) * 1.15),
      );
    } else if (effectiveTier === 'easy_z2') {
      dayDelta = params.nutrition.deltaCalories;
    } else if (effectiveTier === 'key_intensity') {
      dayDelta = Math.round(params.nutrition.deltaCalories * 0.35);
    } else {
      dayDelta = 0;
    }
  } else if (effectiveTier === 'key_intensity' || effectiveTier === 'long_ride') {
    dayDelta = Math.max(0, params.nutrition.deltaCalories);
  }

  const rawBudget = Math.round(params.nutrition.nonExerciseTdee + rideKcal + dayDelta);
  const minSafeIntake = Math.max(sexFloor, rideKcal + redsAvailabilityFloor);
  const redsFloorApplied = rawBudget < minSafeIntake;
  const budget = Math.max(minSafeIntake, rawBudget);

  const proteinG =
    typeof params.nutrition.proteinMidG === 'number' && params.nutrition.proteinMidG > 0
      ? Math.round(params.nutrition.proteinMidG)
      : parseProteinMidG(params.nutrition.proteinLabel, weight, params.isCut);
  // Protect hormonal & fat-soluble vitamin floor (>= 20% baseline TDEE, up to 0.75/0.8 g/kg without exceeding 32% of a tight cut budget)
  const rawWeightFatFloor = Math.round(
    weight * (params.gender === 'female' ? 0.8 : 0.75),
  );
  const minFatG = Math.max(
    Math.round((params.nutrition.nonExerciseTdee * 0.2) / 9),
    Math.min(rawWeightFatFloor, Math.floor((budget * 0.32) / 9)),
  );

  const band = DAY_CARB_BANDS[effectiveTier];
  const minCarbG = Math.round(weight * band.minGPerKg);
  // Expand carb ceiling up to ACSM 12 g/kg endurance upper bound on extreme-burn days (>1,000 kcal)
  // so heavy ride expenditure goes to carbohydrate replenishment rather than excess fat.
  const extraCarbGPerKg =
    rideKcal > 1000 ? (rideKcal - 1000) / (weight * 4) : 0;
  const dynamicMaxGPerKg = Math.min(12, band.maxGPerKg + extraCarbGPerKg);
  const maxCarbG = Math.round(weight * dynamicMaxGPerKg);

  const remKcal = Math.max(0, budget - proteinG * 4);
  const affordableCarbG = Math.max(0, Math.round((remKcal - minFatG * 9) / 4));
  // Never force minCarbG above the energy budget (prevents phantom rest-day surpluses on overweight cuts)
  const effectiveMinCarbG = Math.min(minCarbG, affordableCarbG);
  const carbsG = Math.max(effectiveMinCarbG, Math.min(maxCarbG, affordableCarbG));
  const remainingForFatKcal = Math.max(0, remKcal - carbsG * 4);
  const fatG = Math.max(minFatG, Math.round(remainingForFatKcal / 9));

  const targetKcal = Math.max(
    minSafeIntake,
    proteinG * 4 + carbsG * 4 + fatG * 9,
  );
  const carbsPerKg = Number((carbsG / weight).toFixed(1));
  const estimatedEaKcalPerKgFfm = Number(
    ((targetKcal - rideKcal) / estimatedFfmKg).toFixed(1),
  );
  const eaStatus: EnergyAvailabilityStatus = redsFloorApplied
    ? 'protected'
    : params.isCut && estimatedEaKcalPerKgFfm < 35
      ? 'caution'
      : 'optimal';
  const deficitProtected =
    params.isCut &&
    (effectiveTier === 'key_intensity' || effectiveTier === 'long_ride');

  return {
    tier: params.tier,
    targetKcal,
    rideKcal,
    carbsG,
    carbsPerKg,
    proteinG,
    fatG,
    estimatedFfmKg,
    estimatedEaKcalPerKgFfm,
    eaStatus,
    deficitProtected,
    redsFloorApplied,
  };
}

export function calcOnBikeFueling(params: {
  durationMin: number;
  primaryZone: PowerZoneId;
  isKeyWorkout: boolean;
  climateMode?: ClimateMode;
  dayType: WorkoutType;
}): OnBikeFuelingPlan {
  if (params.dayType === 'rest' || params.durationMin <= 0) {
    return {
      carbsGPerHour: 0,
      totalCarbsG: 0,
      dualSourceNeeded: false,
      fluidMlPerHour: 0,
      totalFluidMl: 0,
      bottles500ml: 0,
      sodiumMgPerHour: 0,
      totalSodiumMg: 0,
    };
  }

  const dur = Math.round(params.durationMin);
  const highZone =
    params.isKeyWorkout ||
    params.primaryZone === 'SS' ||
    params.primaryZone === 'Z4' ||
    params.primaryZone === 'Z5' ||
    params.primaryZone === 'Z6' ||
    params.primaryZone === 'Z7';

  let carbsGPerHour = 0;
  if (dur < 55 && !highZone && (params.primaryZone === 'Z1' || params.primaryZone === 'Z2')) {
    carbsGPerHour = 0;
  } else if (dur < 75) {
    carbsGPerHour = highZone ? 40 : 30;
  } else if (dur < 120) {
    carbsGPerHour = highZone ? 65 : 50;
  } else if (dur <= 150) {
    carbsGPerHour = highZone ? 75 : 65;
  } else {
    carbsGPerHour = 90;
  }

  const climate = params.climateMode ?? 'cool';
  let fluidMlPerHour = 550;
  let sodiumMgPerHour = 450;
  if (climate === 'warm_humid') {
    fluidMlPerHour = 750;
    sodiumMgPerHour = 700;
  } else if (climate === 'indoor_warm') {
    fluidMlPerHour = params.dayType === 'indoor' ? 850 : 600;
    sodiumMgPerHour = params.dayType === 'indoor' ? 800 : 500;
  } else if (climate === 'hot_humid') {
    fluidMlPerHour = 950;
    sodiumMgPerHour = 950;
  }

  const hours = dur / 60;
  const totalCarbsG = Math.round(carbsGPerHour * hours);
  const totalFluidMl = Math.round(fluidMlPerHour * hours);
  const bottles500ml = Number((totalFluidMl / 500).toFixed(1));
  const totalSodiumMg = Math.round(sodiumMgPerHour * hours);

  return {
    carbsGPerHour,
    totalCarbsG,
    dualSourceNeeded: carbsGPerHour > 60,
    fluidMlPerHour,
    totalFluidMl,
    bottles500ml,
    sodiumMgPerHour,
    totalSodiumMg,
  };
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
  } else if (isWeightCutCycleType(input.cycleType)) {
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

  const isCut = isWeightCutCycleType(input.cycleType);
  const refWeight = Math.min(input.weightKg, Math.max(50, input.targetWeightKg));
  const minProt = Math.round(
    refWeight * (age >= 50 ? 1.9 : isCut || age >= 40 ? 1.8 : 1.6),
  );
  const maxProt = Math.round(
    refWeight * (age >= 50 ? 2.2 : isCut || age >= 40 ? 2.1 : 1.9),
  );
  const proteinLabel = `${minProt}–${maxProt} g`;
  const proteinMidG = Math.round((minProt + maxProt) / 2);

  const baseNutrition = {
    nonExerciseTdee,
    deltaCalories,
    proteinLabel,
    proteinMidG,
  };
  const tierParams = (tier: FuelingDayTier, rideKcal: number) =>
    calcDayFueling({
      nutrition: baseNutrition,
      weightKg: input.weightKg,
      heightCm: input.heightCm,
      gender: input.gender,
      tier,
      rideKcal,
      isCut,
    });
  const resolveSampleRideKcal = (
    tier: FuelingDayTier,
    fallbackMin: number,
    fallbackZone: PowerZoneId,
  ): number => {
    const fallbackKcal = estimateDayRideKcal({
      durationMin: fallbackMin,
      primaryZone: fallbackZone,
      ftpWatts: input.ftpWatts,
      weightKg: input.weightKg,
    });
    if (!input.referenceWeekDays || input.referenceWeekDays.length === 0) {
      return fallbackKcal;
    }
    const matching = input.referenceWeekDays.filter(
      (d) =>
        classifyDayFuelingTier(d) === tier &&
        // Exclude short threshold benchmark tests and quick_30m rain swaps from biasing normal key_intensity burn
        !(tier === 'key_intensity' && (d.isFtpTest || d.rainMode === 'quick_30m')),
    );
    if (matching.length === 0) return fallbackKcal;
    const dayBurns = matching.map((d) => {
      const blocksSec =
        d.plannedBlocks && d.plannedBlocks.length > 0
          ? d.plannedBlocks.reduce((sum, b) => sum + b.durationSec, 0)
          : 0;
      const effMin = blocksSec > 0 ? Math.round(blocksSec / 60) : d.durationMin;
      return estimateDayRideKcal({
        durationMin: effMin,
        primaryZone: resolvePrimaryPowerZone(d.powerZones),
        ftpWatts: input.ftpWatts,
        weightKg: input.weightKg,
        plannedBlocks: d.plannedBlocks,
      });
    });
    if (tier === 'long_ride') {
      return Math.max(...dayBurns);
    }
    return Math.round(
      dayBurns.reduce((sum, v) => sum + v, 0) / dayBurns.length,
    );
  };
  const z2RideKcal = resolveSampleRideKcal('easy_z2', 55, 'Z2');
  const rawKeyRideKcal = resolveSampleRideKcal('key_intensity', 55, 'SS');
  const rawLongRideKcal = resolveSampleRideKcal('long_ride', 120, 'Z2');
  // Preserve monotonic fueling hierarchy (easy_z2 < key_intensity < long_ride) even under tight weekday/weekend caps
  const keyRideKcal = Math.max(rawKeyRideKcal, z2RideKcal + 40);
  const longRideKcal = Math.max(rawLongRideKcal, keyRideKcal + 120);
  const dailyTiers: Record<FuelingDayTier, DayFuelingPlan> = {
    rest: tierParams('rest', 0),
    easy_z2: tierParams('easy_z2', z2RideKcal),
    key_intensity: tierParams('key_intensity', keyRideKcal),
    long_ride: tierParams('long_ride', longRideKcal),
  };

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
    proteinMidG,
    plannedWeeklyLossPct,
    aggressiveCutWarning,
    dailyTiers,
  };
}
