import { CYCLE_DEFAULTS, generateCycle, makeLogKey } from '../data/cycleGenerator';
import type {
  BaselineVolume,
  ClimateMode,
  CycleRecord,
  CycleType,
  DayOfWeekIndex,
  DeloadCadence,
  FtpEntry,
  FtpTestProtocol,
  Gender,
  ImportedWorkoutOverride,
  ImportedWorkoutSource,
  IndoorApp,
  Language,
  NeatLevel,
  PlanSource,
  PowerZoneId,
  RideActivity,
  RideMode,
  SensorTier,
  TidModel,
  UserProfile,
  WattFlowDataV2,
  WeightEntry,
  WorkoutBlock,
  WorkoutBlockKind,
  WorkoutLog,
} from '../types/wattflow';
import { getTodayVN } from '../utils/dates';

export const V1_STORAGE_KEY = 'wattflow_data_v1';
export const V2_STORAGE_KEY = 'wattflow_data_v2';
export const GUEST_FLAG_KEY = 'wattflow_guest_mode';
export const CLOUD_CACHE_META_KEY = 'wattflow_cloud_meta_v1';

export interface CloudCacheMeta {
  userId: string;
  email?: string;
  lastSyncedAt: number;
}

export function readCloudCacheMeta(): CloudCacheMeta | null {
  try {
    const raw = localStorage.getItem(CLOUD_CACHE_META_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CloudCacheMeta>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      typeof parsed.userId !== 'string' ||
      !parsed.userId
    ) {
      return null;
    }
    return {
      userId: parsed.userId,
      email: typeof parsed.email === 'string' ? parsed.email : undefined,
      lastSyncedAt:
        typeof parsed.lastSyncedAt === 'number' &&
        Number.isFinite(parsed.lastSyncedAt)
          ? parsed.lastSyncedAt
          : 0,
    };
  } catch {
    return null;
  }
}

export function writeCloudCacheMeta(meta: CloudCacheMeta): void {
  try {
    localStorage.setItem(CLOUD_CACHE_META_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage write errors
  }
}

export function clearCloudCacheMeta(): void {
  try {
    localStorage.removeItem(CLOUD_CACHE_META_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

export function hasCachedSupabaseSessionHint(): boolean {
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key || !/^sb-.*-auth-token$/.test(key)) continue;
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as {
        access_token?: unknown;
        currentSession?: { access_token?: unknown };
      };
      if (
        (typeof parsed?.access_token === 'string' &&
          parsed.access_token.length > 0) ||
        (typeof parsed?.currentSession?.access_token === 'string' &&
          parsed.currentSession.access_token.length > 0)
      ) {
        return true;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return false;
}

export function clearLocalUserData(): void {
  try {
    localStorage.removeItem(V2_STORAGE_KEY);
    localStorage.removeItem(GUEST_FLAG_KEY);
    localStorage.removeItem(CLOUD_CACHE_META_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

export interface TrainingPrefs {
  lthr: number | null;
  restingHr: number | null;
  indoorFtp: number | null;
  ftpTestProtocol: FtpTestProtocol;
  climateMode: ClimateMode;
  planSource: PlanSource;
  weekdayCapMin: number;
  weekendCapMin: number;
  baselineVolume: BaselineVolume;
  deloadCadence: DeloadCadence;
  tidModel: TidModel;
  reversePeriodization: boolean;
  includeStrength: boolean;
  dismissedTwoToOneUntil: string | null;
  neatLevel: NeatLevel;
  hybridOutdoorDays: DayOfWeekIndex[] | null;
}

export const DEFAULT_TRAINING_PREFS: TrainingPrefs = {
  lthr: null,
  restingHr: null,
  indoorFtp: null,
  ftpTestProtocol: 'ramp',
  climateMode: 'cool',
  planSource: 'wattflow',
  weekdayCapMin: 60,
  weekendCapMin: 120,
  baselineVolume: 'moderate',
  deloadCadence: '3:1',
  tidModel: 'auto',
  reversePeriodization: false,
  includeStrength: false,
  dismissedTwoToOneUntil: null,
  neatLevel: 'sedentary',
  hybridOutdoorDays: null,
};

const VALID_FTP_PROTOCOLS: FtpTestProtocol[] = ['ramp', 'coggan_20m', 'kolie_moore'];
const VALID_CLIMATE_MODES: ClimateMode[] = ['cool', 'warm_humid', 'indoor_warm', 'hot_humid'];
const VALID_PLAN_SOURCES: PlanSource[] = ['wattflow', 'mywhoosh_sync'];
const VALID_IMPORTED_SOURCES: ImportedWorkoutSource[] = [
  'mywhoosh_json',
  'mywhoosh_zwo',
  'intervals_calendar',
  'erg_mrc',
  'wattflow_library',
];
const VALID_BLOCK_KINDS: WorkoutBlockKind[] = ['warmup', 'steady', 'work', 'rest', 'cooldown'];
const VALID_POWER_ZONES: PowerZoneId[] = ['Z1', 'Z2', 'Z3', 'SS', 'Z4', 'Z5', 'Z6', 'Z7'];
const VALID_BASELINES: BaselineVolume[] = ['low', 'moderate', 'high'];
const VALID_DELOADS: DeloadCadence[] = ['3:1', '2:1'];
const VALID_TID_MODELS: TidModel[] = ['auto', 'polarized', 'pyramidal', 'sweet_spot'];
const VALID_NEATS: NeatLevel[] = ['sedentary', 'moderate', 'active'];

function clampNullableInt(val: unknown, min: number, max: number, fallback: number | null): number | null {
  if (val === null) return null;
  if (typeof val === 'number' && Number.isFinite(val)) {
    return Math.max(min, Math.min(max, Math.round(val)));
  }
  return fallback;
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val === 'number' && Number.isFinite(val)) {
    return Math.max(min, Math.min(max, Math.round(val)));
  }
  return fallback;
}

export function parseTrainingPrefs(
  raw: unknown,
  fallback: TrainingPrefs = DEFAULT_TRAINING_PREFS,
): TrainingPrefs {
  if (!raw || typeof raw !== 'object') {
    return { ...fallback };
  }
  const obj = raw as Partial<TrainingPrefs>;
  return {
    lthr: clampNullableInt(obj.lthr, 110, 210, fallback.lthr),
    restingHr: clampNullableInt(obj.restingHr, 32, 110, fallback.restingHr),
    indoorFtp: clampNullableInt(obj.indoorFtp, 50, 600, fallback.indoorFtp),
    ftpTestProtocol: VALID_FTP_PROTOCOLS.includes(obj.ftpTestProtocol as FtpTestProtocol)
      ? (obj.ftpTestProtocol as FtpTestProtocol)
      : fallback.ftpTestProtocol,
    climateMode: VALID_CLIMATE_MODES.includes(obj.climateMode as ClimateMode)
      ? (obj.climateMode as ClimateMode)
      : fallback.climateMode,
    planSource: VALID_PLAN_SOURCES.includes(obj.planSource as PlanSource)
      ? (obj.planSource as PlanSource)
      : fallback.planSource,
    weekdayCapMin: clampInt(obj.weekdayCapMin, 30, 120, fallback.weekdayCapMin),
    weekendCapMin: clampInt(obj.weekendCapMin, 45, 360, fallback.weekendCapMin),
    baselineVolume: VALID_BASELINES.includes(obj.baselineVolume as BaselineVolume)
      ? (obj.baselineVolume as BaselineVolume)
      : fallback.baselineVolume,
    deloadCadence: VALID_DELOADS.includes(obj.deloadCadence as DeloadCadence)
      ? (obj.deloadCadence as DeloadCadence)
      : fallback.deloadCadence,
    tidModel: VALID_TID_MODELS.includes(obj.tidModel as TidModel)
      ? (obj.tidModel as TidModel)
      : fallback.tidModel,
    reversePeriodization:
      typeof obj.reversePeriodization === 'boolean'
        ? obj.reversePeriodization
        : fallback.reversePeriodization,
    includeStrength:
      typeof obj.includeStrength === 'boolean'
        ? obj.includeStrength
        : fallback.includeStrength,
    dismissedTwoToOneUntil: isIsoDate(obj.dismissedTwoToOneUntil)
      ? obj.dismissedTwoToOneUntil
      : fallback.dismissedTwoToOneUntil,
    neatLevel: VALID_NEATS.includes(obj.neatLevel as NeatLevel)
      ? (obj.neatLevel as NeatLevel)
      : fallback.neatLevel,
    hybridOutdoorDays:
      obj.hybridOutdoorDays === null
        ? null
        : Array.isArray(obj.hybridOutdoorDays)
          ? (Array.from(
              new Set(
                obj.hybridOutdoorDays.filter((d): d is DayOfWeekIndex =>
                  [1, 2, 3, 4, 5, 6, 7].includes(d as DayOfWeekIndex),
                ),
              ),
            ).sort((a, b) => a - b) as DayOfWeekIndex[])
          : fallback.hybridOutdoorDays,
  };
}

export function serializeTrainingPrefs(profile: UserProfile): TrainingPrefs {
  return {
    lthr: profile.lthr,
    restingHr: profile.restingHr,
    indoorFtp: profile.indoorFtp,
    ftpTestProtocol: profile.ftpTestProtocol,
    climateMode: profile.climateMode,
    planSource: profile.planSource,
    weekdayCapMin: profile.weekdayCapMin,
    weekendCapMin: profile.weekendCapMin,
    baselineVolume: profile.baselineVolume,
    deloadCadence: profile.deloadCadence,
    tidModel: profile.tidModel,
    reversePeriodization: profile.reversePeriodization,
    includeStrength: profile.includeStrength,
    dismissedTwoToOneUntil: profile.dismissedTwoToOneUntil,
    neatLevel: profile.neatLevel,
    hybridOutdoorDays: profile.hybridOutdoorDays ?? null,
  };
}

export const DEFAULT_USER_PROFILE: UserProfile = {
  gender: 'male',
  heightCm: 175,
  birthYear: 1999,
  maxHr: 191,
  ...DEFAULT_TRAINING_PREFS,
  sensorTier: 'power',
  rideMode: 'hybrid',
  indoorApp: 'MyWhoosh',
  bikeInfo: 'Marin Nicasio 2 (2026) GRX 2x10',
  trainerInfo: 'ThinkRider X2Max',
  computerInfo: 'Magene C606 V2',
  weeklyDays: [1, 2, 4, 6, 7],
  clusterHybrid: true,
  preferredLang: 'vi',
  onboarded: false,
};

export function createCycleRecord(params: {
  id?: string;
  type: CycleType;
  startDate: string;
  startWeightKg: number;
  targetWeightKg: number;
  nameVi?: string;
  nameEn?: string;
}): CycleRecord {
  const meta = CYCLE_DEFAULTS[params.type];
  return {
    id: params.id ?? `cycle-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    nameVi: params.nameVi?.trim() || meta.nameVi,
    nameEn: params.nameEn?.trim() || meta.nameEn,
    type: params.type,
    startDate: params.startDate,
    totalWeeks: meta.totalWeeks,
    isRepeating: meta.isRepeating,
    startWeightKg: Number(params.startWeightKg.toFixed(1)),
    targetWeightKg: Number(params.targetWeightKg.toFixed(1)),
    status: 'active',
    customSwaps: { swappedPairs: [], rainOverrides: {} },
  };
}

export function createDefaultGuestData(): WattFlowDataV2 {
  const startDate = getTodayVN();
  const cycle = createCycleRecord({
    id: 'season-1',
    type: 'base_cut_16w',
    startDate,
    startWeightKg: 70.0,
    targetWeightKg: 66.0,
  });
  return {
    version: 2,
    profile: { ...DEFAULT_USER_PROFILE, heightCm: 170, birthYear: 1998, maxHr: 190, onboarded: false },
    cycles: [cycle],
    activeCycleId: cycle.id,
    logs: {},
    ftpHistory: [],
    weightHistory: [{ id: 'initial', date: startDate, weightKg: 70.0 }],
    activities: [],
    wellnessHistory: [],
    integrations: structuredClone(DEFAULT_INTEGRATIONS_STATE),
    stravaConnected: false,
    stravaLastSyncedAt: null,
  };
}

function isIsoDate(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);
}

function isPosNum(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val > 0;
}

export function migrateV1ToV2(v1Raw: unknown): WattFlowDataV2 | null {
  if (!v1Raw || typeof v1Raw !== 'object') return null;
  const v1 = v1Raw as {
    version?: number;
    profile?: {
      startDate?: string;
      startWeightKg?: number;
      targetWeightKg?: number;
      heightCm?: number;
      age?: number;
      maxHr?: number;
    };
    logs?: Record<
      string,
      {
        completed?: boolean;
        completedAt?: string;
        fatigue?: 1 | 2 | 3 | 4 | 5;
        note?: string;
        checklist?: Record<string, boolean>;
      }
    >;
    ftpHistory?: FtpEntry[];
    weightHistory?: WeightEntry[];
  };

  if (!v1.profile) return null;

  const startDate = isIsoDate(v1.profile.startDate) ? v1.profile.startDate : '2026-12-07';
  const startWeight = isPosNum(v1.profile.startWeightKg) ? v1.profile.startWeightKg : 83.0;
  const targetWeight = isPosNum(v1.profile.targetWeightKg) ? v1.profile.targetWeightKg : 75.0;
  const age = isPosNum(v1.profile.age) ? v1.profile.age : 27;

  const profile: UserProfile = {
    ...DEFAULT_USER_PROFILE,
    heightCm: isPosNum(v1.profile.heightCm) ? Math.round(v1.profile.heightCm) : 175,
    birthYear: 2026 - Math.round(age),
    maxHr: isPosNum(v1.profile.maxHr) ? Math.round(v1.profile.maxHr) : 191,
    onboarded: true,
  };

  const cycle = createCycleRecord({
    id: 'season-1',
    type: 'base_cut_16w',
    startDate,
    startWeightKg: startWeight,
    targetWeightKg: targetWeight,
  });

  const weeks = generateCycle(profile, cycle);
  const dayKeyToDate = new Map<string, string>();
  for (const w of weeks) {
    for (const d of w.days) {
      dayKeyToDate.set(d.dayKey, d.date);
    }
  }

  const logs: Record<string, WorkoutLog> = {};
  if (v1.logs && typeof v1.logs === 'object') {
    for (const [k, oldLog] of Object.entries(v1.logs)) {
      const date = dayKeyToDate.get(k);
      if (!date || !oldLog) continue;
      logs[makeLogKey(cycle.id, date)] = {
        cycleId: cycle.id,
        workoutDate: date,
        completed: Boolean(oldLog.completed),
        completedAt: oldLog.completedAt,
        fatigue: oldLog.fatigue,
        note: oldLog.note,
        checklist: oldLog.checklist ?? {},
      };
    }
  }

  return {
    version: 2,
    profile,
    cycles: [cycle],
    activeCycleId: cycle.id,
    logs,
    ftpHistory: Array.isArray(v1.ftpHistory) ? v1.ftpHistory : [],
    weightHistory: Array.isArray(v1.weightHistory) && v1.weightHistory.length > 0
      ? v1.weightHistory
      : [{ id: 'initial', date: startDate, weightKg: startWeight }],
    activities: [],
    stravaConnected: false,
    stravaLastSyncedAt: null,
  };
}

const VALID_GENDERS: Gender[] = ['male', 'female'];
const VALID_SENSORS: SensorTier[] = ['rpe', 'hr', 'power'];
const VALID_MODES: RideMode[] = ['indoor', 'outdoor', 'hybrid'];
const VALID_APPS: IndoorApp[] = ['MyWhoosh', 'Zwift', 'Rouvy', 'TrainerRoad', 'BikeComputer'];
export const VALID_CYCLE_TYPES: CycleType[] = [
  'base_cut_16w',
  'cut_8w',
  'cut_12w',
  'maintenance_4w',
  'performance_12w',
  'endurance_build_12w',
  'time_crunched_8w',
  'climbing_8w',
  'group_ride_8w',
  'return_to_ride_4w',
];

const VALID_ACTIVITY_SOURCES: RideActivity['source'][] = [
  'fit_file',
  'tcx_file',
  'gpx_file',
  'intervals',
  'wahoo',
  'garmin',
  'strava',
  'manual',
];

export const DEFAULT_INTEGRATIONS_STATE: NonNullable<WattFlowDataV2['integrations']> = {
  intervals: {
    connected: false,
    authMode: null,
    externalAthleteId: null,
    lastSyncedAt: null,
    oauthEnabled: false,
  },
  wahoo: {
    connected: false,
    authMode: null,
    externalAthleteId: null,
    lastSyncedAt: null,
    oauthEnabled: false,
  },
  garmin: {
    connected: false,
    authMode: null,
    externalAthleteId: null,
    lastSyncedAt: null,
    oauthEnabled: false,
  },
};

export function sanitizeWellnessHistory(raw: unknown): NonNullable<WattFlowDataV2['wellnessHistory']> {
  if (!Array.isArray(raw)) return [];
  const out: NonNullable<WattFlowDataV2['wellnessHistory']> = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const w = item as Record<string, unknown>;
    if (!isIsoDate(w.date)) continue;
    out.push({
      date: w.date,
      restingHr: typeof w.restingHr === 'number' ? Math.round(w.restingHr) : null,
      hrvRmssd: typeof w.hrvRmssd === 'number' ? Number(w.hrvRmssd.toFixed(1)) : null,
      sleepSec: typeof w.sleepSec === 'number' ? Math.round(w.sleepSec) : null,
      sleepScore: typeof w.sleepScore === 'number' ? Math.round(w.sleepScore) : null,
      readinessScore: typeof w.readinessScore === 'number' ? Math.round(w.readinessScore) : null,
      source: w.source === 'garmin' || w.source === 'manual' ? w.source : 'intervals',
    });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

export function sanitizeRideActivities(raw: unknown): RideActivity[] {
  if (!Array.isArray(raw)) return [];
  const nowIso = new Date().toISOString();
  const out: RideActivity[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const a = item as Partial<RideActivity>;
    if (typeof a.id !== 'string' || !isIsoDate(a.workoutDate) || typeof a.startTimeIso !== 'string') {
      continue;
    }
    if (typeof a.stravaTransientExpiresAt === 'string' && a.stravaTransientExpiresAt < nowIso) {
      // Strava API Policy §6.2: drop expired >7d transient cache items automatically
      continue;
    }
    out.push({
      id: a.id,
      source: VALID_ACTIVITY_SOURCES.includes(a.source as RideActivity['source'])
        ? (a.source as RideActivity['source'])
        : 'fit_file',
      externalId: typeof a.externalId === 'string' ? a.externalId : undefined,
      name: typeof a.name === 'string' && a.name.trim() ? a.name : 'Ride',
      startTimeIso: a.startTimeIso,
      workoutDate: a.workoutDate,
      isIndoor: Boolean(a.isIndoor),
      durationSec: typeof a.durationSec === 'number' && a.durationSec >= 0 ? Math.round(a.durationSec) : 0,
      movingSec: typeof a.movingSec === 'number' && a.movingSec >= 0 ? Math.round(a.movingSec) : 0,
      distanceKm: typeof a.distanceKm === 'number' ? a.distanceKm : null,
      elevationGainM: typeof a.elevationGainM === 'number' ? a.elevationGainM : null,
      avgWatts: typeof a.avgWatts === 'number' ? a.avgWatts : null,
      normalizedPower: typeof a.normalizedPower === 'number' ? a.normalizedPower : null,
      maxWatts: typeof a.maxWatts === 'number' ? a.maxWatts : null,
      hasPowerMeter: Boolean(a.hasPowerMeter),
      kilojoules: typeof a.kilojoules === 'number' ? a.kilojoules : null,
      avgHr: typeof a.avgHr === 'number' ? a.avgHr : null,
      maxHr: typeof a.maxHr === 'number' ? a.maxHr : null,
      avgCadence: typeof a.avgCadence === 'number' ? a.avgCadence : null,
      tss: typeof a.tss === 'number' ? a.tss : null,
      tssSource:
        a.tssSource === 'power' ||
        a.tssSource === 'hr_trimp' ||
        a.tssSource === 'srpe' ||
        a.tssSource === 'estimated'
          ? a.tssSource
          : 'estimated',
      intensityFactor: typeof a.intensityFactor === 'number' ? a.intensityFactor : null,
      variabilityIndex: typeof a.variabilityIndex === 'number' ? a.variabilityIndex : null,
      efficiencyFactor: typeof a.efficiencyFactor === 'number' ? a.efficiencyFactor : null,
      aerobicDecouplingPct: typeof a.aerobicDecouplingPct === 'number' ? a.aerobicDecouplingPct : null,
      peaks: a.peaks && typeof a.peaks === 'object' ? a.peaks : undefined,
      powerZoneSec: a.powerZoneSec && typeof a.powerZoneSec === 'object' ? a.powerZoneSec : undefined,
      physZoneSec:
        a.physZoneSec &&
        typeof a.physZoneSec === 'object' &&
        typeof a.physZoneSec.z1 === 'number' &&
        typeof a.physZoneSec.z2 === 'number' &&
        typeof a.physZoneSec.z3 === 'number'
          ? a.physZoneSec
          : undefined,
      stravaTransientExpiresAt:
        typeof a.stravaTransientExpiresAt === 'string' ? a.stravaTransientExpiresAt : null,
    });
  }
  return out.sort((x, y) => y.startTimeIso.localeCompare(x.startTimeIso));
}

function sanitizeImportedBlocks(raw: unknown): WorkoutBlock[] {
  if (!Array.isArray(raw)) return [];
  const blocks: WorkoutBlock[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const b = item as Partial<WorkoutBlock>;
    const dur = Number(b.durationSec);
    const low = Number(b.powerPctLow);
    const high = Number(b.powerPctHigh);
    if (!Number.isFinite(dur) || dur <= 0 || !Number.isFinite(low) || !Number.isFinite(high)) {
      continue;
    }
    const kind: WorkoutBlockKind = VALID_BLOCK_KINDS.includes(b.kind as WorkoutBlockKind)
      ? (b.kind as WorkoutBlockKind)
      : 'steady';
    const zoneId: PowerZoneId = VALID_POWER_ZONES.includes(b.zoneId as PowerZoneId)
      ? (b.zoneId as PowerZoneId)
      : 'Z2';
    const clampedLow = Math.max(25, Math.min(250, Math.round(low)));
    const clampedHigh = Math.max(25, Math.min(250, Math.round(high)));
    blocks.push({
      id: typeof b.id === 'string' && b.id ? b.id : `imp-${i + 1}`,
      kind,
      labelVi: typeof b.labelVi === 'string' && b.labelVi ? b.labelVi : kind,
      labelEn: typeof b.labelEn === 'string' && b.labelEn ? b.labelEn : kind,
      durationSec: Math.max(15, Math.min(28800, Math.round(dur))),
      powerPctLow: Math.min(clampedLow, clampedHigh),
      powerPctHigh: Math.max(clampedLow, clampedHigh),
      zoneId,
      ...(typeof b.cadenceRpm === 'string' && b.cadenceRpm ? { cadenceRpm: b.cadenceRpm } : {}),
    });
  }
  return blocks;
}

export function sanitizeImportedWorkouts(raw: unknown): Record<string, ImportedWorkoutOverride> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, ImportedWorkoutOverride> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!val || typeof val !== 'object') continue;
    const w = val as Partial<ImportedWorkoutOverride>;
    const date = isIsoDate(w.date) ? w.date : isIsoDate(key) ? key : '';
    const name = typeof w.name === 'string' ? w.name.trim() : '';
    const durNum = Number(w.durationMin);
    if (!date || !name || !Number.isFinite(durNum) || durNum <= 0) continue;
    const source: ImportedWorkoutSource = VALID_IMPORTED_SOURCES.includes(
      w.source as ImportedWorkoutSource,
    )
      ? (w.source as ImportedWorkoutSource)
      : 'mywhoosh_json';
    const blocks = sanitizeImportedBlocks(w.blocks);
    out[date] = {
      id: typeof w.id === 'string' && w.id ? w.id : `imp-${date}`,
      date,
      name: name.slice(0, 140),
      ...(typeof w.description === 'string' && w.description.trim()
        ? { description: w.description.trim().slice(0, 600) }
        : {}),
      source,
      isIndoor: typeof w.isIndoor === 'boolean' ? w.isIndoor : true,
      durationMin: Math.max(10, Math.min(480, Math.round(durNum))),
      blocks,
      ...(typeof w.plannedTss === 'number' && Number.isFinite(w.plannedTss) && w.plannedTss >= 0
        ? { plannedTss: Math.round(w.plannedTss) }
        : {}),
      ...(typeof w.plannedIf === 'number' && Number.isFinite(w.plannedIf) && w.plannedIf >= 0
        ? { plannedIf: Number(w.plannedIf.toFixed(2)) }
        : {}),
      ...(typeof w.cadenceTarget === 'string' && w.cadenceTarget.trim()
        ? { cadenceTarget: w.cadenceTarget.trim().slice(0, 32) }
        : {}),
      ...(typeof w.externalId === 'string' && w.externalId.trim()
        ? { externalId: w.externalId.trim().slice(0, 120) }
        : {}),
      syncedAt: typeof w.syncedAt === 'string' && w.syncedAt ? w.syncedAt : new Date().toISOString(),
    };
  }
  return out;
}

export function sanitizeV2Data(raw: unknown): WattFlowDataV2 | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Omit<Partial<WattFlowDataV2>, 'version'> & { version?: number };
  if (obj.version === 1) {
    return migrateV1ToV2(raw);
  }
  if (!obj.profile || !Array.isArray(obj.cycles) || obj.cycles.length === 0) {
    return null;
  }

  const p = obj.profile;
  const uniqueDays = Array.isArray(p.weeklyDays)
    ? (Array.from(
        new Set(p.weeklyDays.filter((d) => [1, 2, 3, 4, 5, 6, 7].includes(d))),
      ) as DayOfWeekIndex[])
    : ([1, 2, 4, 6, 7] as DayOfWeekIndex[]);
  const weeklyDays = uniqueDays.length >= 3 ? uniqueDays : ([1, 2, 4, 6, 7] as DayOfWeekIndex[]);

  const prefs = parseTrainingPrefs(p, DEFAULT_TRAINING_PREFS);
  const profile: UserProfile = {
    email: typeof p.email === 'string' ? p.email : undefined,
    gender: VALID_GENDERS.includes(p.gender) ? p.gender : 'male',
    heightCm: isPosNum(p.heightCm) ? Math.round(p.heightCm) : 175,
    birthYear: isPosNum(p.birthYear) ? Math.round(p.birthYear) : 1999,
    maxHr: isPosNum(p.maxHr) ? Math.round(p.maxHr) : 191,
    ...prefs,
    sensorTier: VALID_SENSORS.includes(p.sensorTier) ? p.sensorTier : 'power',
    rideMode: VALID_MODES.includes(p.rideMode) ? p.rideMode : 'hybrid',
    indoorApp: VALID_APPS.includes(p.indoorApp) ? p.indoorApp : 'MyWhoosh',
    bikeInfo: typeof p.bikeInfo === 'string' ? p.bikeInfo : '',
    trainerInfo: typeof p.trainerInfo === 'string' ? p.trainerInfo : '',
    computerInfo: typeof p.computerInfo === 'string' ? p.computerInfo : '',
    weeklyDays: weeklyDays.length >= 3 ? weeklyDays : [1, 2, 4, 6, 7],
    clusterHybrid: typeof p.clusterHybrid === 'boolean' ? p.clusterHybrid : true,
    preferredLang: (p.preferredLang === 'en' ? 'en' : 'vi') as Language,
    onboarded: Boolean(p.onboarded),
  };

  const cycles: CycleRecord[] = obj.cycles
    .filter((c) => c && typeof c === 'object' && typeof c.id === 'string')
    .map((c) => {
      const override = c.customSwaps?.cycleTypeOverride;
      const rawType = VALID_CYCLE_TYPES.includes(override as CycleType)
        ? (override as CycleType)
        : c.type;
      const cType = VALID_CYCLE_TYPES.includes(rawType) ? rawType : 'base_cut_16w';
      const meta = CYCLE_DEFAULTS[cType];
      return {
        id: c.id,
        nameVi: typeof c.nameVi === 'string' ? c.nameVi : meta.nameVi,
        nameEn: typeof c.nameEn === 'string' ? c.nameEn : meta.nameEn,
        type: cType,
        startDate: isIsoDate(c.startDate) ? c.startDate : getTodayVN(),
        totalWeeks: isPosNum(c.totalWeeks) ? Math.round(c.totalWeeks) : meta.totalWeeks,
        isRepeating: typeof c.isRepeating === 'boolean' ? c.isRepeating : meta.isRepeating,
        startWeightKg: isPosNum(c.startWeightKg) ? Number(c.startWeightKg.toFixed(1)) : 70,
        targetWeightKg: isPosNum(c.targetWeightKg) ? Number(c.targetWeightKg.toFixed(1)) : 66,
        status:
          c.status === 'completed' || c.status === 'archived' ? c.status : 'active',
        customSwaps: {
          swappedPairs: Array.isArray(c.customSwaps?.swappedPairs)
            ? c.customSwaps.swappedPairs
            : [],
          rainOverrides:
            c.customSwaps?.rainOverrides && typeof c.customSwaps.rainOverrides === 'object'
              ? c.customSwaps.rainOverrides
              : {},
          ...(VALID_CYCLE_TYPES.includes(override as CycleType)
            ? { cycleTypeOverride: override as CycleType }
            : {}),
          ...(c.customSwaps?.importedWorkouts
            ? (() => {
                const importedWorkouts = sanitizeImportedWorkouts(c.customSwaps.importedWorkouts);
                return Object.keys(importedWorkouts).length > 0 ? { importedWorkouts } : {};
              })()
            : {}),
        },
        summary: c.summary,
      };
    });

  if (cycles.length === 0) return null;

  const activeCycleId = cycles.some((c) => c.id === obj.activeCycleId)
    ? (obj.activeCycleId as string)
    : cycles[0].id;

  const logs: Record<string, WorkoutLog> = {};
  if (obj.logs && typeof obj.logs === 'object') {
    for (const [k, v] of Object.entries(obj.logs)) {
      if (!v || typeof v !== 'object') continue;
      if (!isIsoDate(v.workoutDate)) continue;
      const cid = typeof v.cycleId === 'string' ? v.cycleId : activeCycleId;
      logs[k] = {
        id: typeof v.id === 'string' ? v.id : undefined,
        cycleId: cid,
        workoutDate: v.workoutDate,
        completed: Boolean(v.completed),
        completedAt: typeof v.completedAt === 'string' ? v.completedAt : undefined,
        fatigue: v.fatigue && [1, 2, 3, 4, 5].includes(v.fatigue) ? v.fatigue : undefined,
        rpe: typeof v.rpe === 'number' ? v.rpe : undefined,
        note: typeof v.note === 'string' ? v.note : undefined,
        checklist: v.checklist && typeof v.checklist === 'object' ? v.checklist : {},
        stravaActivityId: typeof v.stravaActivityId === 'number' ? v.stravaActivityId : null,
        durationMin: typeof v.durationMin === 'number' ? v.durationMin : null,
        distanceKm: typeof v.distanceKm === 'number' ? v.distanceKm : null,
        avgHr: typeof v.avgHr === 'number' ? v.avgHr : null,
        avgWatts: typeof v.avgWatts === 'number' ? v.avgWatts : null,
        calories: typeof v.calories === 'number' ? v.calories : null,
      };
    }
  }

  return {
    version: 2,
    profile,
    cycles,
    activeCycleId,
    logs,
    ftpHistory: Array.isArray(obj.ftpHistory) ? obj.ftpHistory : [],
    weightHistory: Array.isArray(obj.weightHistory) ? obj.weightHistory : [],
    activities: sanitizeRideActivities(obj.activities),
    wellnessHistory: sanitizeWellnessHistory(obj.wellnessHistory),
    integrations: {
      intervals: {
        ...DEFAULT_INTEGRATIONS_STATE.intervals,
        ...(obj.integrations?.intervals ?? {}),
      },
      wahoo: {
        ...DEFAULT_INTEGRATIONS_STATE.wahoo,
        ...(obj.integrations?.wahoo ?? {}),
      },
      garmin: {
        ...DEFAULT_INTEGRATIONS_STATE.garmin,
        ...(obj.integrations?.garmin ?? {}),
      },
    },
    stravaConnected: Boolean(obj.stravaConnected),
    stravaLastSyncedAt:
      typeof obj.stravaLastSyncedAt === 'string' ? obj.stravaLastSyncedAt : null,
    ...(typeof obj.stravaOAuthEnabled === 'boolean'
      ? { stravaOAuthEnabled: obj.stravaOAuthEnabled }
      : {}),
  };
}

/**
 * Check whether local storage holds only an unconfigured placeholder state (no onboarding, email, logs, or custom cycles).
 */
export function isUntouchedDefaultState(data: WattFlowDataV2): boolean {
  return (
    !data.profile.onboarded &&
    !data.profile.email &&
    Object.keys(data.logs).length === 0 &&
    data.ftpHistory.length === 0 &&
    (!data.activities || data.activities.length === 0) &&
    data.cycles.length <= 1 &&
    !data.stravaConnected
  );
}

export function loadInitialLocalState(): {
  data: WattFlowDataV2;
  hasExistingLocalData: boolean;
  isGuestFlagged: boolean;
} {
  let isGuestFlagged = false;
  try {
    isGuestFlagged = localStorage.getItem(GUEST_FLAG_KEY) === '1';
    const v2Raw = localStorage.getItem(V2_STORAGE_KEY);
    if (v2Raw) {
      const parsed = sanitizeV2Data(JSON.parse(v2Raw));
      if (parsed) {
        if (!isGuestFlagged && isUntouchedDefaultState(parsed)) {
          localStorage.removeItem(V2_STORAGE_KEY);
          localStorage.removeItem(CLOUD_CACHE_META_KEY);
          return {
            data: createDefaultGuestData(),
            hasExistingLocalData: false,
            isGuestFlagged: false,
          };
        }
        return { data: parsed, hasExistingLocalData: true, isGuestFlagged };
      }
    }
    const v1Raw = localStorage.getItem(V1_STORAGE_KEY);
    if (v1Raw) {
      const migrated = migrateV1ToV2(JSON.parse(v1Raw));
      if (migrated) {
        // Non-destructive: save to v2 while leaving v1 untouched
        localStorage.setItem(V2_STORAGE_KEY, JSON.stringify(migrated));
        localStorage.setItem(GUEST_FLAG_KEY, '1');
        return { data: migrated, hasExistingLocalData: true, isGuestFlagged: true };
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return {
    data: createDefaultGuestData(),
    hasExistingLocalData: false,
    isGuestFlagged,
  };
}
