import type {
  CycleRecord,
  CycleType,
  DayKey,
  DayOfWeekIndex,
  DeloadCadence,
  FtpEntry,
  HrZoneId,
  IndoorApp,
  OffBikeSession,
  PhaseId,
  PlannedDay,
  PlannedWeek,
  PowerZoneId,
  SeasonSummary,
  TidModel,
  UserProfile,
  WeightEntry,
  WorkoutArchetype,
  WorkoutLog,
  WorkoutType,
} from '../types/wattflow';
import { addDays, diffDays } from '../utils/dates';
import { inferArchetypeAndZones } from '../utils/mywhooshImport';
import { calcWPerKg } from '../utils/physiology';
import { buildWorkoutBlocks, computeBlockMetrics } from '../utils/workoutBlocks';

export const CYCLE_DEFAULTS: Record<
  CycleType,
  { totalWeeks: number; isRepeating: boolean; nameVi: string; nameEn: string }
> = {
  base_cut_16w: {
    totalWeeks: 16,
    isRepeating: false,
    nameVi: 'Nền tảng & Giảm cân 16 Tuần',
    nameEn: '16-Week Base & Weight Cut',
  },
  cut_8w: {
    totalWeeks: 8,
    isRepeating: false,
    nameVi: 'Siết mỡ nhanh 8 Tuần',
    nameEn: '8-Week Focused Cut',
  },
  cut_12w: {
    totalWeeks: 12,
    isRepeating: false,
    nameVi: 'Siết mỡ 12 Tuần',
    nameEn: '12-Week Progressive Cut',
  },
  maintenance_4w: {
    totalWeeks: 4,
    isRepeating: true,
    nameVi: 'Duy trì Phong độ (4 Tuần lặp)',
    nameEn: '4-Week Maintenance Loop',
  },
  performance_12w: {
    totalWeeks: 12,
    isRepeating: false,
    nameVi: 'Nâng FTP & Gran Fondo 12 Tuần',
    nameEn: '12-Week Power & Gran Fondo',
  },
  endurance_build_12w: {
    totalWeeks: 12,
    isRepeating: false,
    nameVi: 'Xây Sức Bền & Thể Lực 12 Tuần',
    nameEn: '12-Week Endurance & Fitness Build',
  },
  time_crunched_8w: {
    totalWeeks: 8,
    isRepeating: false,
    nameVi: 'Đạp Ít Giờ 8 Tuần (3–5h/tuần)',
    nameEn: '8-Week Time-Crunched (3–5 h/wk)',
  },
  climbing_8w: {
    totalWeeks: 8,
    isRepeating: false,
    nameVi: 'Leo Đèo & Lực Đạp 8 Tuần',
    nameEn: '8-Week Climbing W/kg & Torque',
  },
  group_ride_8w: {
    totalWeeks: 8,
    isRepeating: false,
    nameVi: 'Đua Nhóm & Bứt Tốc 8 Tuần',
    nameEn: '8-Week Fast Group Ride Prep',
  },
  return_to_ride_4w: {
    totalWeeks: 4,
    isRepeating: false,
    nameVi: 'Phục Hồi Trở Lại 4 Tuần',
    nameEn: '4-Week Return-to-Ride Ramp',
  },
};

export function makeLogKey(cycleId: string, workoutDate: string): string {
  return `${cycleId}:${workoutDate}`;
}

export function getPhaseForWeek(cycleType: CycleType, weekNumber: number): PhaseId {
  if (cycleType === 'base_cut_16w') {
    if (weekNumber <= 4) return 1;
    if (weekNumber <= 8) return 2;
    if (weekNumber <= 12) return 3;
    return 4;
  }
  if (cycleType === 'cut_8w') {
    return weekNumber <= 4 ? 1 : 2;
  }
  if (cycleType === 'cut_12w') {
    if (weekNumber <= 4) return 1;
    if (weekNumber <= 8) return 2;
    return 3;
  }
  if (cycleType === 'performance_12w') {
    if (weekNumber <= 4) return 2;
    if (weekNumber <= 8) return 3;
    return 4;
  }
  if (cycleType === 'endurance_build_12w') {
    if (weekNumber <= 4) return 1;
    if (weekNumber <= 8) return 2;
    if (weekNumber <= 10) return 3;
    return 4;
  }
  if (
    cycleType === 'time_crunched_8w' ||
    cycleType === 'climbing_8w' ||
    cycleType === 'group_ride_8w'
  ) {
    if (weekNumber <= 3) return 2;
    if (weekNumber <= 6) return 3;
    return 4;
  }
  if (cycleType === 'return_to_ride_4w') {
    return weekNumber <= 2 ? 1 : 2;
  }
  return 2; // maintenance_4w steady aerobic
}

export function isDeloadWeek(
  cycleType: CycleType,
  weekNumber: number,
  deloadCadence: DeloadCadence = '3:1',
): boolean {
  if (cycleType === 'return_to_ride_4w') return false;
  if (deloadCadence === '2:1') return weekNumber % 3 === 0;
  if (cycleType === 'maintenance_4w') return weekNumber % 4 === 0;
  return weekNumber % 4 === 0;
}

export function isFtpTestWeek(cycleType: CycleType, weekNumber: number): boolean {
  if (cycleType === 'base_cut_16w') return weekNumber === 1 || weekNumber === 9 || weekNumber === 16;
  if (cycleType === 'cut_8w') return weekNumber === 1 || weekNumber === 8;
  if (cycleType === 'cut_12w') return weekNumber === 1 || weekNumber === 12;
  if (cycleType === 'performance_12w' || cycleType === 'endurance_build_12w') {
    return weekNumber === 1 || weekNumber === 7 || weekNumber === 12;
  }
  if (
    cycleType === 'time_crunched_8w' ||
    cycleType === 'climbing_8w' ||
    cycleType === 'group_ride_8w'
  ) {
    return weekNumber === 1 || weekNumber === 8;
  }
  return false;
}

export function estimateWeeklyBudgetMin(profile: Pick<UserProfile, 'weeklyDays' | 'weekdayCapMin' | 'weekendCapMin'>): number {
  let total = 0;
  for (const d of profile.weeklyDays) {
    total += d === 6 || d === 7 ? profile.weekendCapMin : profile.weekdayCapMin;
  }
  return total;
}

export function resolveEffectiveTidModel(
  profileTid: TidModel | undefined,
  cycleType: CycleType,
  weeklyDaysCount: number,
  weeklyBudgetMin: number,
): 'polarized' | 'pyramidal' | 'sweet_spot' {
  if (profileTid && profileTid !== 'auto') {
    return profileTid;
  }
  if (
    cycleType === 'time_crunched_8w' ||
    weeklyDaysCount <= 3 ||
    weeklyBudgetMin < 270
  ) {
    return 'sweet_spot';
  }
  if (
    cycleType === 'endurance_build_12w' &&
    weeklyDaysCount >= 5 &&
    weeklyBudgetMin >= 420
  ) {
    return 'polarized';
  }
  return 'pyramidal';
}

type RideRole =
  | 'key_intensity'
  | 'endurance'
  | 'recovery'
  | 'long_outdoor'
  | 'tempo_outdoor'
  | 'secondary_indoor';

function formatIndoorInstruction(
  app: IndoorApp,
  slot:
    | 'ramp_test'
    | 'coggan_20m'
    | 'kolie_moore'
    | 'lthr_test'
    | 'talk_test'
    | 'sweet_spot'
    | 'threshold'
    | 'vo2max'
    | 'endurance'
    | 'recovery'
    | 'tempo_equiv'
    | 'climbing_torque'
    | 'group_ride_surge'
    | 'quick_30m',
): string {
  if (app === 'MyWhoosh') {
    const paths: Record<typeof slot, string> = {
      ramp_test: 'Workouts → Testing → Ramp Test',
      coggan_20m: 'Workouts → Testing → FTP Test (20m) · or Free Ride 10m Z2 + 5m blowout + 5m Z1 + 20m TT',
      kolie_moore: 'Free Ride / Import .ZWO · 10m Z1-Z2 + 10m 90-95% + 15m 100% + 10m push + 8m Z1',
      lthr_test: 'Free Ride · 15m warm-up + 30m steady all-out (lap @ 10m)',
      talk_test: 'Free Ride · Step up effort every 4m until speech breaks',
      sweet_spot: 'Workouts → Sweet Spot',
      threshold: 'Workouts → Threshold',
      vo2max: 'Workouts → VO2 Max',
      endurance: 'Workouts → Endurance',
      recovery: 'Workouts → Beginner / Taper',
      tempo_equiv: 'Workouts → Tempo / Sweet Spot',
      climbing_torque: 'Workouts → Strength / Low-Cadence Climb (55–65 rpm)',
      group_ride_surge: 'Import .ZWO / Workouts → Anaerobic + Sweet Spot Surges',
      quick_30m: 'Workouts → Sweet Spot (30 min)',
    };
    return paths[slot];
  }
  if (app === 'Zwift') {
    const paths: Record<typeof slot, string> = {
      ramp_test: 'Workouts → FTP Tests → Ramp Test',
      coggan_20m: 'Workouts → FTP Tests → FTP Test (20m)',
      kolie_moore: 'Import .ZWO (or Free Ride: 10m Z1-Z2 + 10m 90-95% + 15m 100% + 10m push + 8m Z1)',
      lthr_test: 'Free Ride · 15m warm-up + 30m steady all-out (lap @ 10m)',
      talk_test: 'Free Ride · Step up effort every 4m until speech breaks',
      sweet_spot: 'Workouts → Sweet Spot',
      threshold: 'Workouts → Threshold',
      vo2max: 'Workouts → VO2 Max',
      endurance: 'Workouts → Endurance',
      recovery: 'Workouts → Recovery',
      tempo_equiv: 'Workouts → Tempo / Sweet Spot',
      climbing_torque: 'Workouts → Climbing / Low-Cadence Torque (55–65 rpm)',
      group_ride_surge: 'Import .ZWO / Workouts → Crits & Micro-Bursts',
      quick_30m: 'Workouts → 30-Min Time Crunch',
    };
    return paths[slot];
  }
  const structured: Record<typeof slot, string> = {
    ramp_test: `${app}: 10m 50% FTP warm-up + Ramp +20W/min to exhaustion`,
    coggan_20m: `${app}: 10m Z2 + 5m blowout + 5m Z1 + 20m steady all-out (95% = FTP) + 10m Z1`,
    kolie_moore: `${app}: 10m Z1-Z2 + 10m 90-95% + 15m 100% + 10m push to exhaustion + 8m Z1`,
    lthr_test: `${app}: 15m easy warm-up + 30m steady all-out TT (last 20m avg HR = LTHR)`,
    talk_test: `${app}: 10m easy + 4m progressive blocks noting breathing & speech`,
    sweet_spot: `${app}: 10m 55% + 3×10m 88–93% FTP (3m Z1 rest) + 8m 50%`,
    threshold: `${app}: 10m 55% + 3×8m 95–102% FTP (4m Z1 rest) + 8m 50%`,
    vo2max: `${app}: 10m 55% + 5×3m 108–115% FTP (3m Z1 rest) + 8m 50%`,
    endurance: `${app}: 10m 55% + 35m steady 62–72% FTP + 5m 50%`,
    recovery: `${app}: 35–40m gentle spin 50–62% FTP`,
    tempo_equiv: `${app}: 10m 55% + 2×12m 78–85% FTP (6m Z1 rest) + 10m 50%`,
    climbing_torque: `${app}: 10m 55% + 4×8m 86–94% FTP @ 55–65 rpm (4m spin) + 8m 50%`,
    group_ride_surge: `${app}: 10m 55% + 2×(4×[30s 130% + 90s 90%]) + 8m 50%`,
    quick_30m: `${app}: 5m 55% + 2×8m 88–93% FTP (2m rest) + 7m 50%`,
  };
  return structured[slot];
}

function formatTimeWindow(startHHMM: string, durationMin: number): string {
  const [sh, sm] = startHHMM.split(':').map(Number);
  const startTotal = sh * 60 + sm;
  const endTotal = startTotal + Math.max(15, durationMin);
  const eh = String(Math.floor(endTotal / 60) % 24).padStart(2, '0');
  const em = String(endTotal % 60).padStart(2, '0');
  return `${startHHMM}–${eh}:${em}`;
}

function scaleDuration(
  baseMin: number,
  dayOfWeek: DayOfWeekIndex,
  profile: UserProfile,
  weekNumber: number,
  isDeload: boolean,
  role: RideRole,
  fixedProtocol = false,
): number {
  const isWeekend = dayOfWeek === 6 || dayOfWeek === 7;
  const rawCap = isWeekend ? profile.weekendCapMin : profile.weekdayCapMin;
  const cap = isWeekend
    ? Math.max(45, Math.min(360, Math.round(rawCap || 120)))
    : Math.max(30, Math.min(120, Math.round(rawCap || 60)));

  if (fixedProtocol) {
    return Math.min(cap, baseMin);
  }

  const volMult =
    profile.baselineVolume === 'low'
      ? 0.8
      : profile.baselineVolume === 'high'
        ? 1.15
        : 1.0;

  const cycleLen = profile.deloadCadence === '2:1' ? 3 : 4;
  const posInBlock = (weekNumber - 1) % cycleLen;
  const rampBonus = isDeload ? 0 : posInBlock === 0 ? 0 : posInBlock === 1 ? 5 : 10;

  const scaled = Math.round((baseMin * volMult + rampBonus) / 5) * 5;
  const floor = role === 'long_outdoor' ? (isDeload ? 35 : 45) : 25;
  return Math.min(cap, Math.max(floor, scaled));
}

function estimateOutdoorDistanceLabel(
  durationMin: number,
  role: RideRole,
  isDeload: boolean,
): string {
  if (isDeload || role === 'recovery') {
    const km = Math.max(12, Math.round((durationMin / 60) * 23));
    return `~${km} km`;
  }
  const [lowKmh, highKmh] =
    role === 'long_outdoor' ? [24, 27] : [25, 28];
  const minKm = Math.max(12, Math.round((durationMin / 60) * lowKmh));
  const maxKm = Math.max(minKm + 3, Math.round((durationMin / 60) * highKmh));
  return `${minKm}–${maxKm} km`;
}

interface DayTypeAssignment {
  dayTypes: Record<DayOfWeekIndex, WorkoutType>;
  wheelBanners: Record<DayOfWeekIndex, 'mount' | 'dismount' | null>;
}

const EXACT_DUY_DAYS: DayOfWeekIndex[] = [1, 2, 4, 6, 7];

function isSameDays(a: DayOfWeekIndex[], b: DayOfWeekIndex[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort((x, y) => x - y);
  const sb = [...b].sort((x, y) => x - y);
  return sa.every((v, idx) => v === sb[idx]);
}

function normalizeActiveDays(weeklyDays: DayOfWeekIndex[]): DayOfWeekIndex[] {
  const valid = Array.from(
    new Set(
      weeklyDays.filter((d): d is DayOfWeekIndex =>
        [1, 2, 3, 4, 5, 6, 7].includes(d),
      ),
    ),
  ).sort((a, b) => a - b);
  return valid.length >= 3 ? valid : [...EXACT_DUY_DAYS];
}

export function getDefaultMostlyIndoorOutdoorDays(
  weeklyDays: DayOfWeekIndex[],
): DayOfWeekIndex[] {
  const activeSorted = normalizeActiveDays(weeklyDays);
  if (activeSorted.includes(6)) return [6];
  if (activeSorted.includes(7)) return [7];
  return [activeSorted[activeSorted.length - 1]];
}

export function getBalancedHybridOutdoorDays(
  weeklyDays: DayOfWeekIndex[],
  clusterHybrid: boolean,
): DayOfWeekIndex[] {
  const activeSorted = normalizeActiveDays(weeklyDays);
  const targetCount = Math.min(2, Math.max(1, activeSorted.length - 1));

  if (clusterHybrid) {
    if (isSameDays(activeSorted, EXACT_DUY_DAYS)) {
      return [4, 6];
    }
    const candidates = activeSorted.filter((d) => d === 4 || d === 5 || d === 6);
    if (candidates.length >= targetCount) return candidates.slice(-targetCount);
    const picked: DayOfWeekIndex[] = [...candidates];
    for (const d of [...activeSorted.slice(1)].reverse()) {
      if (picked.length >= targetCount) break;
      if (!picked.includes(d)) picked.push(d);
    }
    return picked.sort((a, b) => a - b);
  }

  const weekend = activeSorted.filter((d) => d === 6 || d === 7);
  if (weekend.length >= targetCount) return weekend.slice(-targetCount);
  const picked: DayOfWeekIndex[] = [...weekend];
  for (const d of [...activeSorted.slice(1)].reverse()) {
    if (picked.length >= targetCount) break;
    if (!picked.includes(d)) picked.push(d);
  }
  return picked.sort((a, b) => a - b);
}

export function resolveHybridOutdoorDays(
  profile: Pick<UserProfile, 'weeklyDays' | 'hybridOutdoorDays'>,
): DayOfWeekIndex[] {
  const activeSorted = normalizeActiveDays(profile.weeklyDays);
  const activeSet = new Set<DayOfWeekIndex>(activeSorted);
  if (Array.isArray(profile.hybridOutdoorDays)) {
    return Array.from(
      new Set(
        profile.hybridOutdoorDays.filter((d): d is DayOfWeekIndex => activeSet.has(d)),
      ),
    ).sort((a, b) => a - b);
  }
  return getDefaultMostlyIndoorOutdoorDays(activeSorted);
}

export interface HybridSplitSummary {
  sortedWeeklyDays: DayOfWeekIndex[];
  resolvedOutdoorDays: DayOfWeekIndex[];
  mostlyIndoorDays: DayOfWeekIndex[];
  balancedDays: DayOfWeekIndex[];
  indoorCount: number;
  outdoorCount: number;
  indoorPct: number;
  isMostlyIndoorPreset: boolean;
  isBalancedPreset: boolean;
}

export function computeHybridSplitSummary(
  weeklyDays: DayOfWeekIndex[],
  hybridOutdoorDays: DayOfWeekIndex[] | null | undefined,
  clusterHybrid: boolean,
): HybridSplitSummary {
  const sortedWeeklyDays = normalizeActiveDays(weeklyDays);
  const resolvedOutdoorDays = resolveHybridOutdoorDays({
    weeklyDays: sortedWeeklyDays,
    hybridOutdoorDays: hybridOutdoorDays ?? null,
  });
  const mostlyIndoorDays = getDefaultMostlyIndoorOutdoorDays(sortedWeeklyDays);
  const balancedDays = getBalancedHybridOutdoorDays(sortedWeeklyDays, clusterHybrid);
  const outdoorCount = resolvedOutdoorDays.length;
  const indoorCount = Math.max(0, sortedWeeklyDays.length - outdoorCount);
  const indoorPct =
    sortedWeeklyDays.length > 0
      ? Math.round((indoorCount / sortedWeeklyDays.length) * 100)
      : 100;
  const isMostlyIndoorPreset =
    hybridOutdoorDays === null ||
    hybridOutdoorDays === undefined ||
    isSameDays(resolvedOutdoorDays, mostlyIndoorDays);
  const isBalancedPreset =
    !isMostlyIndoorPreset && isSameDays(resolvedOutdoorDays, balancedDays);

  return {
    sortedWeeklyDays,
    resolvedOutdoorDays,
    mostlyIndoorDays,
    balancedDays,
    indoorCount,
    outdoorCount,
    indoorPct,
    isMostlyIndoorPreset,
    isBalancedPreset,
  };
}

function assignDayTypes(profile: UserProfile): DayTypeAssignment {
  const activeSorted = normalizeActiveDays(profile.weeklyDays);
  const dayTypes: Record<DayOfWeekIndex, WorkoutType> = {
    1: 'rest',
    2: 'rest',
    3: 'rest',
    4: 'rest',
    5: 'rest',
    6: 'rest',
    7: 'rest',
  };
  const wheelBanners: Record<DayOfWeekIndex, 'mount' | 'dismount' | null> = {
    1: null,
    2: null,
    3: null,
    4: null,
    5: null,
    6: null,
    7: null,
  };

  if (profile.rideMode === 'indoor') {
    for (const d of activeSorted) dayTypes[d] = 'indoor';
    return { dayTypes, wheelBanners };
  }

  if (profile.rideMode === 'outdoor') {
    for (const d of activeSorted) dayTypes[d] = 'outdoor';
    return { dayTypes, wheelBanners };
  }

  const outdoorDays = resolveHybridOutdoorDays(profile);
  const outdoorSet = new Set<DayOfWeekIndex>(outdoorDays);
  for (const d of activeSorted) {
    dayTypes[d] = outdoorSet.has(d) ? 'outdoor' : 'indoor';
  }

  const hasIndoor = activeSorted.some((d) => dayTypes[d] === 'indoor');
  const hasOutdoor = activeSorted.some((d) => dayTypes[d] === 'outdoor');

  if (profile.clusterHybrid && hasIndoor && hasOutdoor) {
    const n = activeSorted.length;
    for (let i = 0; i < n; i += 1) {
      const prevDay = activeSorted[(i - 1 + n) % n];
      const curDay = activeSorted[i];
      if (dayTypes[prevDay] === 'outdoor' && dayTypes[curDay] === 'indoor') {
        wheelBanners[curDay] = 'mount';
      }
    }
    for (let i = 0; i < n; i += 1) {
      const prevDay = activeSorted[(i - 1 + n) % n];
      const curDay = activeSorted[i];
      if (dayTypes[prevDay] === 'indoor' && dayTypes[curDay] === 'outdoor') {
        const prepDay = (((curDay + 5) % 7) + 1) as DayOfWeekIndex;
        if (wheelBanners[prepDay] === null) {
          wheelBanners[prepDay] = 'dismount';
        }
      }
    }
  }

  return { dayTypes, wheelBanners };
}

interface WorkoutSlotTemplate {
  type: WorkoutType;
  archetype: WorkoutArchetype;
  timeWindow: string;
  durationMin: number;
  distanceKm?: string;
  indoorInstruction?: string;
  myWhooshSessionIndex?: number;
  powerZones: PowerZoneId[];
  hrZones: HrZoneId[];
  cadenceTarget?: string;
  isFtpTest?: boolean;
  checklistKeys: string[];
}

function buildRestTemplate(d: DayOfWeekIndex): WorkoutSlotTemplate {
  if (d === 3) {
    return {
      type: 'rest',
      archetype: 'rest_wed',
      timeWindow: '19:00–19:20',
      durationMin: 15,
      powerZones: [],
      hrZones: ['Z1'],
      checklistKeys: ['rest_stretch', 'rest_wheel_prep'],
    };
  }
  return {
    type: 'rest',
    archetype: 'rest_fri',
    timeWindow: '19:00–19:15',
    durationMin: 15,
    powerZones: [],
    hrZones: ['Z1'],
    checklistKeys: ['rest_stretch', 'rest_sleep'],
  };
}

function buildThresholdTestTemplate(
  dayType: 'indoor' | 'outdoor',
  profile: UserProfile,
  isDeload: boolean,
): WorkoutSlotTemplate {
  const startClock = dayType === 'outdoor' ? '05:00' : '19:00';
  const checklistKeys =
    dayType === 'outdoor'
      ? ['outdoor_snack', 'outdoor_water', 'outdoor_charge']
      : ['indoor_fan', 'indoor_towel', 'indoor_c606'];

  if (profile.sensorTier === 'hr') {
    const durationMin = 45;
    return {
      type: dayType,
      archetype: 'lthr_field_test',
      timeWindow: formatTimeWindow(startClock, durationMin),
      durationMin,
      distanceKm:
        dayType === 'outdoor'
          ? estimateOutdoorDistanceLabel(durationMin, 'key_intensity', isDeload)
          : undefined,
      indoorInstruction:
        dayType === 'indoor'
          ? formatIndoorInstruction(profile.indoorApp, 'lthr_test')
          : undefined,
      powerZones: [],
      hrZones: ['Z4'],
      cadenceTarget: '85–95 rpm',
      isFtpTest: true,
      checklistKeys,
    };
  }

  if (profile.sensorTier === 'rpe') {
    const durationMin = 34;
    return {
      type: dayType,
      archetype: 'talk_test_benchmark',
      timeWindow: formatTimeWindow(startClock, durationMin),
      durationMin,
      distanceKm:
        dayType === 'outdoor'
          ? estimateOutdoorDistanceLabel(durationMin, 'key_intensity', isDeload)
          : undefined,
      indoorInstruction:
        dayType === 'indoor'
          ? formatIndoorInstruction(profile.indoorApp, 'talk_test')
          : undefined,
      powerZones: [],
      hrZones: ['Z2', 'Z3', 'Z4'],
      cadenceTarget: '85–90 rpm',
      isFtpTest: true,
      checklistKeys,
    };
  }

  const protocol = profile.ftpTestProtocol ?? 'ramp';

  if (protocol === 'kolie_moore') {
    const durationMin = 53;
    return {
      type: dayType,
      archetype: 'kolie_moore_ftp_test',
      timeWindow: formatTimeWindow(startClock, durationMin),
      durationMin,
      distanceKm:
        dayType === 'outdoor'
          ? estimateOutdoorDistanceLabel(durationMin, 'key_intensity', isDeload)
          : undefined,
      indoorInstruction:
        dayType === 'indoor'
          ? formatIndoorInstruction(profile.indoorApp, 'kolie_moore')
          : undefined,
      powerZones: ['SS', 'Z4'],
      hrZones: ['Z3', 'Z4'],
      cadenceTarget: '85–92 rpm',
      isFtpTest: true,
      checklistKeys,
    };
  }

  if (dayType === 'outdoor' || protocol === 'coggan_20m') {
    const durationMin = 50;
    return {
      type: dayType,
      archetype: 'outdoor_ftp_test',
      timeWindow: formatTimeWindow(startClock, durationMin),
      durationMin,
      distanceKm:
        dayType === 'outdoor'
          ? estimateOutdoorDistanceLabel(durationMin, 'key_intensity', isDeload)
          : undefined,
      indoorInstruction:
        dayType === 'indoor'
          ? formatIndoorInstruction(profile.indoorApp, 'coggan_20m')
          : undefined,
      powerZones: ['Z2', 'Z4', 'Z5'],
      hrZones: ['Z2', 'Z4', 'Z5'],
      cadenceTarget: '85–95 rpm',
      isFtpTest: true,
      checklistKeys,
    };
  }

  const durationMin = 30;
  return {
    type: 'indoor',
    archetype: 'ramp_test',
    timeWindow: formatTimeWindow(startClock, durationMin),
    durationMin,
    indoorInstruction: formatIndoorInstruction(profile.indoorApp, 'ramp_test'),
    powerZones: ['Z2', 'Z4', 'Z5'],
    hrZones: ['Z2', 'Z4', 'Z5'],
    cadenceTarget: '85–95 rpm',
    isFtpTest: true,
    checklistKeys,
  };
}

type IntensityKind =
  | 'recovery'
  | 'vo2max'
  | 'threshold'
  | 'sweet_spot'
  | 'climbing_torque'
  | 'group_ride_surge';

function resolveKeyIntensityKind(params: {
  cycleType: CycleType;
  weekNumber: number;
  totalWeeks: number;
  isDeload: boolean;
  effectiveTid: 'polarized' | 'pyramidal' | 'sweet_spot';
  isReverse: boolean;
}): IntensityKind {
  const { cycleType, weekNumber, totalWeeks, isDeload, effectiveTid, isReverse } = params;
  if (isDeload) return 'recovery';
  if (cycleType === 'return_to_ride_4w') {
    return weekNumber <= 2 ? 'recovery' : 'sweet_spot';
  }
  if (cycleType === 'climbing_8w') {
    return weekNumber % 3 === 1 ? 'threshold' : 'climbing_torque';
  }
  if (cycleType === 'group_ride_8w') {
    return weekNumber % 3 === 1 ? 'threshold' : 'group_ride_surge';
  }
  if (isReverse && totalWeeks >= 8) {
    const earlyHalf = weekNumber <= Math.floor(totalWeeks / 2);
    if (earlyHalf) {
      return weekNumber % 2 === 0 ? 'vo2max' : 'threshold';
    }
    return weekNumber % 2 === 0 ? 'threshold' : 'sweet_spot';
  }
  if (effectiveTid === 'polarized') {
    const peakVo2 =
      weekNumber === 3 ||
      weekNumber === 6 ||
      weekNumber === 9 ||
      weekNumber === 11 ||
      weekNumber === 14;
    return peakVo2 ? 'vo2max' : 'threshold';
  }
  if (effectiveTid === 'sweet_spot') {
    return weekNumber >= totalWeeks - 1 && totalWeeks >= 8 ? 'threshold' : 'sweet_spot';
  }

  const useVo2 =
    (cycleType === 'base_cut_16w' && (weekNumber === 11 || weekNumber === 14)) ||
    (cycleType === 'performance_12w' && weekNumber % 3 === 0) ||
    (cycleType === 'endurance_build_12w' && (weekNumber === 9 || weekNumber === 11)) ||
    (cycleType === 'time_crunched_8w' && (weekNumber === 3 || weekNumber === 6));
  if (useVo2) return 'vo2max';

  const useThreshold =
    (cycleType === 'base_cut_16w' && weekNumber >= 10) ||
    (cycleType === 'performance_12w' && weekNumber >= 5) ||
    (cycleType === 'endurance_build_12w' && weekNumber >= 6) ||
    (cycleType === 'cut_12w' && weekNumber >= 9) ||
    (cycleType === 'time_crunched_8w' && (weekNumber === 4 || weekNumber === 7));
  if (useThreshold) return 'threshold';

  return 'sweet_spot';
}

function resolveLongBaseMin(params: {
  cycleType: CycleType;
  weekNumber: number;
  totalWeeks: number;
  isDeload: boolean;
  weekendCapMin: number;
  isReverse: boolean;
  isOutdoor: boolean;
}): number {
  const { cycleType, weekNumber, totalWeeks, isDeload, weekendCapMin, isReverse, isOutdoor } = params;
  if (cycleType === 'return_to_ride_4w') {
    return weekNumber === 1 ? 45 : weekNumber === 2 ? 60 : weekNumber === 3 ? 70 : 75;
  }
  if (isDeload) return 55;
  let base = isOutdoor ? 90 : 90;
  if (cycleType === 'performance_12w') {
    if (isOutdoor && weekendCapMin >= 240) {
      if (weekNumber >= 12) base = 150;
      else if (weekNumber === 11) base = 270;
      else if (weekNumber >= 9) base = 240;
      else if (weekNumber >= 6) base = 210;
      else if (weekNumber >= 3) base = 180;
      else base = 150;
    } else {
      base = isOutdoor ? 135 : 120;
    }
  } else if (cycleType === 'endurance_build_12w') {
    base = isOutdoor ? (weekNumber >= 5 ? 120 : 105) : 120;
  } else if (cycleType === 'climbing_8w') {
    base = isOutdoor ? (weekNumber >= 5 ? 150 : 120) : 105;
  } else if (cycleType === 'group_ride_8w') {
    base = isOutdoor ? 120 : 95;
  } else if (cycleType === 'time_crunched_8w') {
    base = isOutdoor ? 95 : 75;
  } else if (isOutdoor && weekNumber >= 9) {
    base = 105;
  }
  if (isReverse && totalWeeks >= 8) {
    const earlyHalf = weekNumber <= Math.floor(totalWeeks / 2);
    base = earlyHalf ? Math.max(60, Math.round(base * 0.85)) : Math.round(base * 1.2);
  }
  return base;
}

function buildRidingTemplate(
  dayType: 'indoor' | 'outdoor',
  dayOfWeek: DayOfWeekIndex,
  role: RideRole,
  cycleType: CycleType,
  weekNumber: number,
  isDeload: boolean,
  hasFtpTest: boolean,
  profile: UserProfile,
): WorkoutSlotTemplate {
  const app = profile.indoorApp;

  if (role === 'key_intensity' && hasFtpTest && cycleType !== 'return_to_ride_4w') {
    return buildThresholdTestTemplate(dayType, profile, isDeload);
  }

  const totalWeeks = Math.max(1, CYCLE_DEFAULTS[cycleType].totalWeeks);
  const weeklyBudgetMin = estimateWeeklyBudgetMin(profile);
  const effectiveTid = resolveEffectiveTidModel(
    profile.tidModel,
    cycleType,
    profile.weeklyDays.length,
    weeklyBudgetMin,
  );
  const isReverse =
    Boolean(profile.reversePeriodization) &&
    totalWeeks >= 8 &&
    cycleType !== 'return_to_ride_4w';

  if (cycleType === 'return_to_ride_4w' && weekNumber <= 2) {
    const checklistKeys =
      dayType === 'outdoor'
        ? ['outdoor_snack', 'outdoor_water', 'outdoor_charge']
        : ['indoor_fan', 'indoor_towel', 'indoor_c606'];
    const baseDur = role === 'long_outdoor' ? (weekNumber === 1 ? 45 : 60) : weekNumber === 1 ? 35 : 50;
    const durationMin = scaleDuration(baseDur, dayOfWeek, profile, weekNumber, false, 'endurance');
    if (dayType === 'outdoor') {
      return {
        type: 'outdoor',
        archetype: weekNumber === 1 ? 'outdoor_recovery' : 'outdoor_endurance',
        timeWindow: formatTimeWindow('05:00', durationMin),
        durationMin,
        distanceKm: estimateOutdoorDistanceLabel(durationMin, 'endurance', weekNumber === 1),
        powerZones: ['Z1', 'Z2'],
        hrZones: ['Z1', 'Z2'],
        cadenceTarget: '85–95 rpm',
        checklistKeys,
      };
    }
    return {
      type: 'indoor',
      archetype: weekNumber === 1 ? 'recovery_sun' : 'endurance_tue',
      timeWindow: formatTimeWindow('19:00', durationMin),
      durationMin,
      indoorInstruction: formatIndoorInstruction(app, weekNumber === 1 ? 'recovery' : 'endurance'),
      powerZones: ['Z1', 'Z2'],
      hrZones: ['Z1', 'Z2'],
      cadenceTarget: '85–95 rpm',
      checklistKeys,
    };
  }

  const effectiveRole: RideRole =
    effectiveTid === 'polarized' && role === 'tempo_outdoor' ? 'endurance' : role;
  const keyKind = resolveKeyIntensityKind({
    cycleType,
    weekNumber,
    totalWeeks,
    isDeload,
    effectiveTid,
    isReverse,
  });

  if (dayType === 'outdoor') {
    const checklistKeys = ['outdoor_snack', 'outdoor_water', 'outdoor_charge'];

    if (effectiveRole === 'key_intensity') {
      if (isDeload || keyKind === 'recovery') {
        const durationMin = scaleDuration(45, dayOfWeek, profile, weekNumber, isDeload, 'key_intensity');
        return {
          type: 'outdoor',
          archetype: 'outdoor_thu_deload',
          timeWindow: formatTimeWindow('05:00', durationMin),
          durationMin,
          distanceKm: estimateOutdoorDistanceLabel(durationMin, 'key_intensity', true),
          powerZones: ['Z1', 'Z2'],
          hrZones: ['Z1', 'Z2'],
          cadenceTarget: '85–90 rpm',
          checklistKeys,
        };
      }

      if (keyKind === 'climbing_torque') {
        const durationMin = scaleDuration(60, dayOfWeek, profile, weekNumber, isDeload, 'key_intensity');
        return {
          type: 'outdoor',
          archetype: 'outdoor_climbing_torque',
          timeWindow: formatTimeWindow('05:00', durationMin),
          durationMin,
          distanceKm: estimateOutdoorDistanceLabel(durationMin, 'key_intensity', false),
          powerZones: ['SS'],
          hrZones: ['Z3', 'Z4'],
          cadenceTarget: '55–65 rpm',
          checklistKeys,
        };
      }

      if (keyKind === 'group_ride_surge') {
        const durationMin = scaleDuration(55, dayOfWeek, profile, weekNumber, isDeload, 'key_intensity');
        return {
          type: 'outdoor',
          archetype: 'outdoor_group_surge',
          timeWindow: formatTimeWindow('05:00', durationMin),
          durationMin,
          distanceKm: estimateOutdoorDistanceLabel(durationMin, 'key_intensity', false),
          powerZones: ['Z6', 'SS'],
          hrZones: ['Z4', 'Z5'],
          cadenceTarget: '90–105 rpm',
          checklistKeys,
        };
      }

      if (keyKind === 'vo2max') {
        const durationMin = scaleDuration(50, dayOfWeek, profile, weekNumber, isDeload, 'key_intensity');
        return {
          type: 'outdoor',
          archetype: 'outdoor_vo2max',
          timeWindow: formatTimeWindow('05:00', durationMin),
          durationMin,
          distanceKm: estimateOutdoorDistanceLabel(durationMin, 'key_intensity', false),
          powerZones: ['Z5'],
          hrZones: ['Z4', 'Z5'],
          cadenceTarget: '90–95 rpm',
          checklistKeys,
        };
      }

      if (keyKind === 'threshold') {
        const durationMin = scaleDuration(55, dayOfWeek, profile, weekNumber, isDeload, 'key_intensity');
        return {
          type: 'outdoor',
          archetype: 'outdoor_threshold',
          timeWindow: formatTimeWindow('05:00', durationMin),
          durationMin,
          distanceKm: estimateOutdoorDistanceLabel(durationMin, 'key_intensity', false),
          powerZones: ['Z4'],
          hrZones: ['Z4'],
          cadenceTarget: '85–90 rpm',
          checklistKeys,
        };
      }

      const durationMin = scaleDuration(55, dayOfWeek, profile, weekNumber, isDeload, 'key_intensity');
      return {
        type: 'outdoor',
        archetype: 'outdoor_sweet_spot',
        timeWindow: formatTimeWindow('05:00', durationMin),
        durationMin,
        distanceKm: estimateOutdoorDistanceLabel(durationMin, 'key_intensity', false),
        powerZones: ['SS'],
        hrZones: ['Z3', 'Z4'],
        cadenceTarget: '85–90 rpm',
        checklistKeys,
      };
    }

    if (effectiveRole === 'long_outdoor') {
      const isGranFondo =
        (cycleType === 'performance_12w' ||
          cycleType === 'endurance_build_12w' ||
          cycleType === 'group_ride_8w') &&
        !isDeload;
      const baseLongMin = resolveLongBaseMin({
        cycleType,
        weekNumber,
        totalWeeks,
        isDeload,
        weekendCapMin: profile.weekendCapMin,
        isReverse,
        isOutdoor: true,
      });
      const durationMin = scaleDuration(
        baseLongMin,
        dayOfWeek,
        profile,
        weekNumber,
        isDeload,
        'long_outdoor',
      );
      return {
        type: 'outdoor',
        archetype: isDeload
          ? 'outdoor_sat_deload'
          : isGranFondo
            ? 'gran_fondo_sat'
            : 'outdoor_sat_long',
        timeWindow: formatTimeWindow('05:00', durationMin),
        durationMin,
        distanceKm: estimateOutdoorDistanceLabel(durationMin, 'long_outdoor', isDeload),
        powerZones: ['Z2'],
        hrZones: ['Z2'],
        cadenceTarget: '85–90 rpm',
        checklistKeys,
      };
    }

    if (effectiveRole === 'recovery') {
      const durationMin = scaleDuration(40, dayOfWeek, profile, weekNumber, isDeload, 'recovery');
      return {
        type: 'outdoor',
        archetype: isDeload ? 'outdoor_thu_deload' : 'outdoor_recovery',
        timeWindow: formatTimeWindow('05:00', durationMin),
        durationMin,
        distanceKm: estimateOutdoorDistanceLabel(durationMin, 'recovery', true),
        powerZones: ['Z1', 'Z2'],
        hrZones: ['Z1', 'Z2'],
        cadenceTarget: '85–90 rpm',
        checklistKeys,
      };
    }

    if (effectiveRole === 'endurance') {
      const baseEndDur = isReverse && !isDeload && !earlyHalfForReverse(weekNumber, totalWeeks) ? 65 : 55;
      const durationMin = scaleDuration(baseEndDur, dayOfWeek, profile, weekNumber, isDeload, 'endurance');
      return {
        type: 'outdoor',
        archetype: isDeload ? 'outdoor_thu_deload' : 'outdoor_endurance',
        timeWindow: formatTimeWindow('05:00', durationMin),
        durationMin,
        distanceKm: estimateOutdoorDistanceLabel(durationMin, 'endurance', isDeload),
        powerZones: ['Z2'],
        hrZones: ['Z2'],
        cadenceTarget: '85–95 rpm',
        checklistKeys,
      };
    }

    // tempo_outdoor
    const durationMin = scaleDuration(
      isDeload ? 45 : 70,
      dayOfWeek,
      profile,
      weekNumber,
      isDeload,
      'tempo_outdoor',
    );
    return {
      type: 'outdoor',
      archetype: isDeload ? 'outdoor_thu_deload' : 'outdoor_thu_tempo',
      timeWindow: formatTimeWindow('05:00', durationMin),
      durationMin,
      distanceKm: estimateOutdoorDistanceLabel(durationMin, 'tempo_outdoor', isDeload),
      powerZones: isDeload ? ['Z2'] : ['Z2', 'Z3'],
      hrZones: isDeload ? ['Z2'] : ['Z2', 'Z3'],
      cadenceTarget: '85–90 rpm',
      checklistKeys,
    };
  }

  // Indoor session
  const indoorChecklist = ['indoor_fan', 'indoor_towel', 'indoor_c606'];

  if (effectiveRole === 'key_intensity') {
    if (isDeload || keyKind === 'recovery') {
      const durationMin = scaleDuration(35, dayOfWeek, profile, weekNumber, isDeload, 'key_intensity');
      return {
        type: 'indoor',
        archetype: 'deload_indoor_mon',
        timeWindow: formatTimeWindow('19:00', durationMin),
        durationMin,
        indoorInstruction: formatIndoorInstruction(app, 'recovery'),
        powerZones: ['Z1', 'Z2'],
        hrZones: ['Z1', 'Z2'],
        cadenceTarget: '85–90 rpm',
        checklistKeys: indoorChecklist,
      };
    }

    if (keyKind === 'climbing_torque') {
      const durationMin = scaleDuration(50, dayOfWeek, profile, weekNumber, isDeload, 'key_intensity');
      return {
        type: 'indoor',
        archetype: 'climbing_torque',
        timeWindow: formatTimeWindow('19:00', durationMin),
        durationMin,
        indoorInstruction: formatIndoorInstruction(app, 'climbing_torque'),
        powerZones: ['SS'],
        hrZones: ['Z3', 'Z4'],
        cadenceTarget: '55–65 rpm',
        checklistKeys: indoorChecklist,
      };
    }

    if (keyKind === 'group_ride_surge') {
      const durationMin = scaleDuration(50, dayOfWeek, profile, weekNumber, isDeload, 'key_intensity');
      return {
        type: 'indoor',
        archetype: 'group_ride_surge',
        timeWindow: formatTimeWindow('19:00', durationMin),
        durationMin,
        indoorInstruction: formatIndoorInstruction(app, 'group_ride_surge'),
        powerZones: ['Z6', 'SS'],
        hrZones: ['Z4', 'Z5'],
        cadenceTarget: '90–105 rpm',
        checklistKeys: indoorChecklist,
      };
    }

    if (keyKind === 'vo2max') {
      const durationMin = scaleDuration(45, dayOfWeek, profile, weekNumber, isDeload, 'key_intensity');
      return {
        type: 'indoor',
        archetype: 'vo2max',
        timeWindow: formatTimeWindow('19:00', durationMin),
        durationMin,
        indoorInstruction: formatIndoorInstruction(app, 'vo2max'),
        powerZones: ['Z5'],
        hrZones: ['Z4', 'Z5'],
        cadenceTarget: '90–95 rpm',
        checklistKeys: indoorChecklist,
      };
    }

    if (keyKind === 'threshold') {
      const durationMin = scaleDuration(50, dayOfWeek, profile, weekNumber, isDeload, 'key_intensity');
      return {
        type: 'indoor',
        archetype: 'threshold',
        timeWindow: formatTimeWindow('19:00', durationMin),
        durationMin,
        indoorInstruction: formatIndoorInstruction(app, 'threshold'),
        powerZones: ['Z4'],
        hrZones: ['Z4'],
        cadenceTarget: '85–90 rpm',
        checklistKeys: indoorChecklist,
      };
    }

    const ssIndexMap: Record<number, number> = { 2: 1, 3: 2, 5: 3, 6: 4, 7: 5 };
    const durationMin = scaleDuration(50, dayOfWeek, profile, weekNumber, isDeload, 'key_intensity');
    return {
      type: 'indoor',
      archetype: 'sweet_spot',
      timeWindow: formatTimeWindow('19:00', durationMin),
      durationMin,
      indoorInstruction: formatIndoorInstruction(app, 'sweet_spot'),
      myWhooshSessionIndex: ssIndexMap[weekNumber] ?? ((weekNumber % 5) + 1),
      powerZones: ['SS'],
      hrZones: ['Z3', 'Z4'],
      cadenceTarget: '85–90 rpm',
      checklistKeys: indoorChecklist,
    };
  }

  if (effectiveRole === 'secondary_indoor') {
    const durationMin = scaleDuration(45, dayOfWeek, profile, weekNumber, isDeload, 'secondary_indoor');
    if (effectiveTid === 'polarized' && !isDeload) {
      return {
        type: 'indoor',
        archetype: weekNumber % 2 === 0 ? 'vo2max' : 'threshold',
        timeWindow: formatTimeWindow('19:00', durationMin),
        durationMin,
        indoorInstruction: formatIndoorInstruction(app, weekNumber % 2 === 0 ? 'vo2max' : 'threshold'),
        powerZones: weekNumber % 2 === 0 ? ['Z5'] : ['Z4'],
        hrZones: weekNumber % 2 === 0 ? ['Z4', 'Z5'] : ['Z4'],
        cadenceTarget: weekNumber % 2 === 0 ? '90–95 rpm' : '85–90 rpm',
        checklistKeys: indoorChecklist,
      };
    }
    const ssIndexMap: Record<number, number> = { 2: 1, 3: 2, 5: 3, 6: 4, 7: 5 };
    return {
      type: 'indoor',
      archetype: 'sweet_spot',
      timeWindow: formatTimeWindow('19:00', durationMin),
      durationMin,
      indoorInstruction: formatIndoorInstruction(app, 'sweet_spot'),
      myWhooshSessionIndex: ssIndexMap[weekNumber] ?? ((weekNumber % 5) + 1),
      powerZones: ['SS'],
      hrZones: ['Z3', 'Z4'],
      cadenceTarget: '85–90 rpm',
      checklistKeys: indoorChecklist,
    };
  }

  if (effectiveRole === 'recovery') {
    const durationMin = scaleDuration(
      isDeload ? 35 : 40,
      dayOfWeek,
      profile,
      weekNumber,
      isDeload,
      'recovery',
    );
    return {
      type: 'indoor',
      archetype: 'recovery_sun',
      timeWindow: formatTimeWindow('19:00', durationMin),
      durationMin,
      indoorInstruction: formatIndoorInstruction(app, 'recovery'),
      powerZones: ['Z1', 'Z2'],
      hrZones: ['Z1', 'Z2'],
      cadenceTarget: '85–90 rpm',
      checklistKeys: indoorChecklist,
    };
  }

  const baseEnduranceMin =
    effectiveRole === 'long_outdoor'
      ? resolveLongBaseMin({
          cycleType,
          weekNumber,
          totalWeeks,
          isDeload,
          weekendCapMin: profile.weekendCapMin,
          isReverse,
          isOutdoor: false,
        })
      : isDeload
        ? 35
        : isReverse && !earlyHalfForReverse(weekNumber, totalWeeks)
          ? 60
          : 50;
  const durationMin = scaleDuration(
    baseEnduranceMin,
    dayOfWeek,
    profile,
    weekNumber,
    isDeload,
    effectiveRole,
  );
  return {
    type: 'indoor',
    archetype: 'endurance_tue',
    timeWindow: formatTimeWindow('19:00', durationMin),
    durationMin,
    indoorInstruction: formatIndoorInstruction(app, 'endurance'),
    powerZones: ['Z2'],
    hrZones: ['Z2'],
    cadenceTarget: '85–95 rpm',
    checklistKeys: indoorChecklist,
  };
}

function earlyHalfForReverse(weekNumber: number, totalWeeks: number): boolean {
  return weekNumber <= Math.floor(totalWeeks / 2);
}

function circularDayDistance(a: DayOfWeekIndex, b: DayOfWeekIndex): number {
  const diff = Math.abs(a - b);
  return Math.min(diff, 7 - diff);
}

export function generateCycle(
  profile: UserProfile,
  cycle: CycleRecord,
  todayIso?: string,
): PlannedWeek[] {
  const { dayTypes, wheelBanners } = assignDayTypes(profile);
  const loopIndex =
    cycle.isRepeating && todayIso && todayIso >= cycle.startDate
      ? Math.floor(Math.max(0, diffDays(cycle.startDate, todayIso)) / (cycle.totalWeeks * 7)) + 1
      : 1;
  const effectiveStartDate =
    loopIndex > 1
      ? addDays(cycle.startDate, (loopIndex - 1) * cycle.totalWeeks * 7)
      : cycle.startDate;

  const effectiveCycleType: CycleType = cycle.customSwaps.cycleTypeOverride ?? cycle.type;
  const weeks: PlannedWeek[] = [];
  const totalWeeks = Math.max(1, cycle.totalWeeks);

  for (let weekNumber = 1; weekNumber <= totalWeeks; weekNumber += 1) {
    const phase = getPhaseForWeek(effectiveCycleType, weekNumber);
    const isDeload = isDeloadWeek(effectiveCycleType, weekNumber, profile.deloadCadence);
    const hasFtpTest = isFtpTestWeek(effectiveCycleType, weekNumber);
    const weekStartIso = addDays(effectiveStartDate, (weekNumber - 1) * 7);
    const weekEndIso = addDays(weekStartIso, 6);
    const targetWeight = Number(
      (
        cycle.startWeightKg -
        ((cycle.startWeightKg - cycle.targetWeightKg) * weekNumber) / totalWeeks
      ).toFixed(1),
    );

    // Assign role for each day in canonical Mon..Sun order
    const ridingDays = ([1, 2, 3, 4, 5, 6, 7] as DayOfWeekIndex[]).filter(
      (d) => dayTypes[d] !== 'rest',
    );
    const firstIndoor = ridingDays.find((d) => dayTypes[d] === 'indoor');
    const keyIntensityDay: DayOfWeekIndex | undefined =
      profile.rideMode === 'hybrid'
        ? (firstIndoor ?? ridingDays[0])
        : ridingDays[0];

    const weekendOutdoorNonKey = [...ridingDays]
      .reverse()
      .find(
        (d) =>
          (d === 6 || d === 7) &&
          dayTypes[d] === 'outdoor' &&
          d !== keyIntensityDay,
      );
    const weekendAnyNonKey: DayOfWeekIndex | undefined =
      ridingDays.includes(6) && keyIntensityDay !== 6
        ? 6
        : ridingDays.includes(7) && keyIntensityDay !== 7
          ? 7
          : undefined;
    const lastOutdoorNonKey = [...ridingDays]
      .reverse()
      .find((d) => dayTypes[d] === 'outdoor' && d !== keyIntensityDay);
    const longDay: DayOfWeekIndex | undefined =
      weekendOutdoorNonKey ??
      weekendAnyNonKey ??
      lastOutdoorNonKey ??
      [...ridingDays].reverse().find((d) => d !== keyIntensityDay);

    let recoveryDay: DayOfWeekIndex | undefined;
    if (ridingDays.length >= 5 && longDay !== undefined) {
      const afterLong = ((longDay % 7) + 1) as DayOfWeekIndex;
      const afterKey =
        keyIntensityDay !== undefined
          ? (((keyIntensityDay % 7) + 1) as DayOfWeekIndex)
          : undefined;
      if (
        ridingDays.includes(afterLong) &&
        afterLong !== keyIntensityDay &&
        afterLong !== longDay
      ) {
        recoveryDay = afterLong;
      } else if (
        afterKey !== undefined &&
        ridingDays.includes(afterKey) &&
        afterKey !== keyIntensityDay &&
        afterKey !== longDay
      ) {
        recoveryDay = afterKey;
      } else {
        const weekdayRecovery = [...ridingDays]
          .reverse()
          .find((d) => d < 6 && d !== keyIntensityDay && d !== longDay);
        recoveryDay =
          weekdayRecovery ??
          [...ridingDays]
            .reverse()
            .find((d) => d !== keyIntensityDay && d !== longDay);
      }
    }

    const outdoorNonLongCount = ridingDays.filter(
      (d) =>
        dayTypes[d] === 'outdoor' &&
        d !== keyIntensityDay &&
        d !== longDay &&
        d !== recoveryDay,
    ).length;

    let secondaryQualityDay: DayOfWeekIndex | undefined;
    if (
      (profile.rideMode !== 'hybrid' ||
        outdoorNonLongCount === 0 ||
        effectiveCycleType === 'time_crunched_8w') &&
      ridingDays.length >= 3 &&
      profile.deloadCadence === '3:1' &&
      (profile.baselineVolume !== 'low' || effectiveCycleType === 'time_crunched_8w') &&
      !isDeload &&
      !hasFtpTest &&
      effectiveCycleType !== 'maintenance_4w' &&
      effectiveCycleType !== 'return_to_ride_4w' &&
      keyIntensityDay !== undefined
    ) {
      secondaryQualityDay = ridingDays.find(
        (d) =>
          d !== keyIntensityDay &&
          d !== longDay &&
          d !== recoveryDay &&
          circularDayDistance(d, keyIntensityDay) >= 2,
      );
    }

    const slotsByDay: Record<DayOfWeekIndex, WorkoutSlotTemplate> = {
      1: buildRestTemplate(1),
      2: buildRestTemplate(2),
      3: buildRestTemplate(3),
      4: buildRestTemplate(4),
      5: buildRestTemplate(5),
      6: buildRestTemplate(6),
      7: buildRestTemplate(7),
    };

    for (const d of ridingDays) {
      const dtype = dayTypes[d] as 'indoor' | 'outdoor';
      let role: RideRole = 'endurance';
      if (d === keyIntensityDay) {
        role = 'key_intensity';
      } else if (d === longDay) {
        role = 'long_outdoor';
      } else if (d === recoveryDay) {
        role = 'recovery';
      } else if (
        dtype === 'outdoor' &&
        profile.rideMode === 'hybrid' &&
        (keyIntensityDay === undefined || circularDayDistance(d, keyIntensityDay) >= 2)
      ) {
        role = 'tempo_outdoor';
      } else if (d === secondaryQualityDay) {
        role = dtype === 'outdoor' ? 'tempo_outdoor' : 'secondary_indoor';
      } else {
        role = 'endurance';
      }

      slotsByDay[d] = buildRidingTemplate(
        dtype,
        d,
        role,
        effectiveCycleType,
        weekNumber,
        isDeload,
        hasFtpTest,
        profile,
      );
    }

    // Apply week swaps cleanly
    const swappedSet = new Set<DayOfWeekIndex>();
    for (const swap of cycle.customSwaps.swappedPairs) {
      if (swap.weekNumber === weekNumber && swap.fromDay !== swap.toDay) {
        const tmp = slotsByDay[swap.fromDay];
        slotsByDay[swap.fromDay] = slotsByDay[swap.toDay];
        slotsByDay[swap.toDay] = tmp;
        swappedSet.add(swap.fromDay);
        swappedSet.add(swap.toDay);
      }
    }

    const days: PlannedDay[] = ([1, 2, 3, 4, 5, 6, 7] as DayOfWeekIndex[]).map(
      (dayOfWeek) => {
        const date = addDays(weekStartIso, dayOfWeek - 1);
        let slot = slotsByDay[dayOfWeek];
        const originalType = slot.type;
        const rainMode =
          profile.rideMode === 'outdoor'
            ? undefined
            : cycle.customSwaps.rainOverrides[date];

        if (
          rainMode === 'indoor_equiv' &&
          slot.type === 'outdoor' &&
          profile.rideMode !== 'outdoor'
        ) {
          if (slot.isFtpTest) {
            slot = buildThresholdTestTemplate('indoor', profile, isDeload);
          } else {
            const isLong =
              slot.archetype === 'outdoor_sat_long' ||
              slot.archetype === 'gran_fondo_sat' ||
              slot.archetype === 'outdoor_sat_deload';
            const dayCap =
              dayOfWeek === 6 || dayOfWeek === 7
                ? profile.weekendCapMin
                : profile.weekdayCapMin;
            const dur = Math.min(dayCap, isLong ? 60 : 50);
            slot = {
              type: 'indoor',
              archetype: isLong ? 'indoor_long_equiv' : 'indoor_tempo_equiv',
              timeWindow: formatTimeWindow('19:00', dur),
              durationMin: dur,
              indoorInstruction: formatIndoorInstruction(
                profile.indoorApp,
                isLong ? 'endurance' : 'tempo_equiv',
              ),
              powerZones: isLong ? ['Z2'] : ['Z2', 'Z3'],
              hrZones: isLong ? ['Z2'] : ['Z2', 'Z3'],
              cadenceTarget: '85–90 rpm',
              checklistKeys: ['indoor_fan', 'indoor_towel', 'indoor_c606'],
            };
          }
        } else if (
          rainMode === 'quick_30m' &&
          slot.type !== 'rest' &&
          !isDeload &&
          slot.archetype !== 'recovery_sun' &&
          slot.archetype !== 'deload_indoor_mon' &&
          slot.archetype !== 'outdoor_thu_deload' &&
          slot.archetype !== 'outdoor_sat_deload' &&
          slot.archetype !== 'outdoor_recovery' &&
          profile.rideMode !== 'outdoor'
        ) {
          const startClock = slot.timeWindow.slice(0, 5) || '19:00';
          slot = {
            type: 'indoor',
            archetype: 'quick_30m_hiit',
            timeWindow: formatTimeWindow(startClock, 30),
            durationMin: 30,
            indoorInstruction: formatIndoorInstruction(profile.indoorApp, 'quick_30m'),
            powerZones: ['SS'],
            hrZones: ['Z3', 'Z4'],
            cadenceTarget: '88–95 rpm',
            checklistKeys: ['indoor_fan', 'indoor_towel', 'indoor_c606'],
          };
        }

        const builtBlocks =
          slot.type === 'rest'
            ? null
            : buildWorkoutBlocks({
                archetype: slot.archetype,
                durationMin: slot.durationMin,
                weekNumber,
                isDeload,
                baselineVolume: profile.baselineVolume,
              });
        const resolvedIndoorInstruction =
          slot.type === 'indoor' &&
          profile.indoorApp !== 'MyWhoosh' &&
          profile.indoorApp !== 'Zwift' &&
          builtBlocks?.summaryText
            ? `${profile.indoorApp}: ${builtBlocks.summaryText}`
            : slot.indoorInstruction;

        const rawImported = cycle.customSwaps.importedWorkouts?.[date];
        const imported =
          rawImported &&
          (rawImported.source === 'wattflow_library' || profile.planSource === 'mywhoosh_sync')
            ? rawImported
            : undefined;
        if (imported && rainMode !== 'quick_30m') {
          const inferred = inferArchetypeAndZones(
            imported.blocks,
            imported.isIndoor,
            imported.durationMin,
          );
          const metrics = computeBlockMetrics(imported.blocks);
          const importedType: WorkoutType = imported.isIndoor ? 'indoor' : 'outdoor';
          const startClock = importedType === 'outdoor' ? '05:00' : '19:00';
          return {
            dayKey: `w${weekNumber}-d${dayOfWeek}` as DayKey,
            cycleId: cycle.id,
            weekNumber,
            dayOfWeek,
            date,
            phase,
            type: importedType,
            originalType,
            archetype: inferred.archetype,
            timeWindow: formatTimeWindow(startClock, imported.durationMin),
            durationMin: imported.durationMin,
            distanceKm: imported.isIndoor
              ? undefined
              : estimateOutdoorDistanceLabel(imported.durationMin, 'endurance', isDeload),
            indoorInstruction: imported.isIndoor
              ? `${imported.source === 'wattflow_library' ? profile.indoorApp : 'MyWhoosh'} · ${imported.name}`
              : undefined,
            powerZones: inferred.powerZones,
            hrZones: inferred.hrZones,
            cadenceTarget: imported.cadenceTarget ?? '85–90 rpm',
            isFtpTest: false,
            isDeload,
            isSwapped: swappedSet.has(dayOfWeek),
            rainMode,
            wheelSwapBanner: wheelBanners[dayOfWeek],
            checklistKeys: imported.isIndoor
              ? ['indoor_fan', 'indoor_towel', 'indoor_c606']
              : ['outdoor_snack', 'outdoor_water', 'outdoor_charge'],
            plannedBlocks: imported.blocks.length > 0 ? imported.blocks : undefined,
            plannedIf: metrics.plannedIf > 0 ? metrics.plannedIf : imported.plannedIf,
            plannedTss: metrics.plannedTss > 0 ? metrics.plannedTss : imported.plannedTss,
            customTitle: imported.name,
            customDescription: imported.description,
            importedSource: imported.source,
          };
        }

        return {
          dayKey: `w${weekNumber}-d${dayOfWeek}` as DayKey,
          cycleId: cycle.id,
          weekNumber,
          dayOfWeek,
          date,
          phase,
          type: slot.type,
          originalType,
          archetype: slot.archetype,
          timeWindow: slot.timeWindow,
          durationMin: slot.durationMin,
          distanceKm: slot.distanceKm,
          indoorInstruction: resolvedIndoorInstruction,
          myWhooshSessionIndex: slot.myWhooshSessionIndex,
          powerZones: slot.powerZones,
          hrZones: slot.hrZones,
          cadenceTarget: slot.cadenceTarget,
          isFtpTest: slot.isFtpTest,
          isDeload,
          isSwapped: swappedSet.has(dayOfWeek),
          rainMode,
          wheelSwapBanner: wheelBanners[dayOfWeek],
          checklistKeys: slot.checklistKeys,
          plannedBlocks: builtBlocks?.blocks,
          plannedIf: builtBlocks?.plannedIf,
          plannedTss: builtBlocks?.plannedTss,
          progressionLevel: builtBlocks?.progressionLevel,
        };
      },
    );

    weeks.push({
      weekNumber,
      loopIndex,
      phase,
      startDate: weekStartIso,
      endDate: weekEndIso,
      isDeload,
      hasFtpTest,
      targetWeightKg: targetWeight,
      days,
    });
  }

  assignOffBikeSessions(weeks, profile);
  return weeks;
}

function makeHeavyStrengthSession(phase: PhaseId): OffBikeSession {
  const isBase = phase <= 2;
  return {
    kind: 'heavy_strength',
    durationMin: isBase ? 25 : 20,
    titleVi: isBase
      ? 'Sức mạnh Nặng Rønnestad (25p · Giai đoạn Nền)'
      : 'Duy trì Sức mạnh Rønnestad (20p · 1×/tuần)',
    titleEn: isBase
      ? 'Rønnestad Heavy Strength (25m · Base)'
      : 'Rønnestad Strength Maintenance (20m · 1×/wk)',
    phaseNoteVi: isBase
      ? 'Mức tạ nặng kiểm soát (2×/tuần, cách bài nặng ≥48h) để tăng lực đạp tối đa mà không phì đại cơ.'
      : 'Giảm còn 1 buổi/tuần, 2 tổ ngắn giữ lực thần kinh cơ mà không gây mỏi chân cho buổi đường dài.',
    phaseNoteEn: isBase
      ? 'Controlled heavy loading (2×/wk, ≥48h away from hard rides) to raise peak force without hypertrophy.'
      : 'Maintain neural recruitment cleanly with 1×/wk low-volume sets and zero lingering DOMS.',
    exercises: [
      {
        id: 'half_squat',
        nameVi: 'Nửa gánh tạ (Half Squat 90°)',
        nameEn: 'Half Squat (90° knee flexion)',
        setsRepsVi: isBase ? '3×5 cái · nghỉ 2p' : '2×4 cái · nghỉ 2p',
        setsRepsEn: isBase ? '3×5 reps · 2m rest' : '2×4 reps · 2m rest',
      },
      {
        id: 'rdl_hinge',
        nameVi: 'Đứng 1 chân đẩy hông (Single-Leg RDL)',
        nameEn: 'Single-Leg RDL / Hip Hinge',
        setsRepsVi: isBase ? '3×6 mỗi bên · RPE 8' : '2×5 mỗi bên · RPE 7',
        setsRepsEn: isBase ? '3×6/side · RPE 8' : '2×5/side · RPE 7',
      },
      {
        id: 'calf_raise',
        nameVi: 'Nhón bắp chân nặng chậm (Calf Raise)',
        nameEn: 'Heavy Standing Calf Raise',
        setsRepsVi: isBase ? '3×6 cái · hạ 3 giây' : '2×5 cái · hạ 3 giây',
        setsRepsEn: isBase ? '3×6 reps · 3s eccentric' : '2×5 reps · 3s eccentric',
      },
      {
        id: 'core_brace',
        nameVi: 'Giữ thân Dead-Bug / Plank nghiêng',
        nameEn: 'Dead-Bug & Side Plank Brace',
        setsRepsVi: '2×40 giây gọn gàng',
        setsRepsEn: '2×40s crisp brace',
      },
    ],
  };
}

function makeMobilitySession(): OffBikeSession {
  return {
    kind: 'mobility',
    durationMin: 12,
    titleVi: 'Giãn cơ Gối · Hông · Thắt lưng (12p)',
    titleEn: 'Knee, Hip-Flexor & Lumbar Mobility (12m)',
    phaseNoteVi: 'Giải phóng căng cơ gập hông do tư thế gập người đạp xe và bảo vệ khớp gối, thắt lưng.',
    phaseNoteEn: 'Decompresses hip flexors, stabilizes patellar tracking, and unloads lumbar fascia on rest days.',
    exercises: [
      {
        id: 'couch_stretch',
        nameVi: 'Giãn cơ gập hông (Couch Stretch)',
        nameEn: 'Half-Kneeling Couch Stretch',
        setsRepsVi: '2×45 giây mỗi bên',
        setsRepsEn: '2×45s/side',
      },
      {
        id: 'vmo_tke',
        nameVi: 'Siết gối bảo vệ sụn chêm (Wall Sit / TKE)',
        nameEn: 'Wall Sit Hold / VMO Knee Lockout',
        setsRepsVi: '2×30 giây êm gối',
        setsRepsEn: '2×30s knee-friendly hold',
      },
      {
        id: 'glute_bridge',
        nameVi: 'Nâng hông kích hoạt cơ mông (Glute Bridge)',
        nameEn: 'Pause Glute Bridge',
        setsRepsVi: '2×12 cái · giữ đỉnh 2 giây',
        setsRepsEn: '2×12 reps · 2s top squeeze',
      },
      {
        id: 'cat_cow_thoracic',
        nameVi: 'Vặn mở ngực & thả lỏng lưng (Cat-Cow + Open Book)',
        nameEn: 'Cat-Cow & Thoracic Open Book',
        setsRepsVi: '2×8 nhịp thở sâu mỗi bên',
        setsRepsEn: '2×8 deep breaths/side',
      },
    ],
  };
}

export function isStrengthCollisionDay(day: PlannedDay): boolean {
  if (day.type === 'rest') return false;
  if (day.isFtpTest) return true;
  if (day.durationMin >= 110) return true;
  if (day.archetype === 'quick_30m_hiit') return true;
  return day.powerZones.some(
    (z) => z === 'SS' || z === 'Z4' || z === 'Z5' || z === 'Z6' || z === 'Z7',
  );
}

export function assignOffBikeSessions(weeks: PlannedWeek[], profile: UserProfile): void {
  let lastStrengthAbsDay = -99;

  for (const week of weeks) {
    const baseAbs = (week.weekNumber - 1) * 7;
    const pickedDays = new Set<DayOfWeekIndex>();

    if (profile.includeStrength) {
      const targetCount = week.phase <= 2 && !week.isDeload ? 2 : 1;
      const candidates = week.days
        .filter((d) => !isStrengthCollisionDay(d))
        .map((d) => ({
          day: d,
          absDay: baseAbs + d.dayOfWeek,
          prio: d.type === 'rest' ? 0 : d.durationMin <= 65 ? 1 : 2,
        }))
        .sort((a, b) => a.prio - b.prio || a.day.dayOfWeek - b.day.dayOfWeek);

      if (targetCount === 2) {
        let bestPair: [typeof candidates[number], typeof candidates[number]] | null = null;
        let bestScore = Number.POSITIVE_INFINITY;
        for (let i = 0; i < candidates.length; i += 1) {
          for (let j = i + 1; j < candidates.length; j += 1) {
            const first = candidates[i].absDay <= candidates[j].absDay ? candidates[i] : candidates[j];
            const second = candidates[i].absDay <= candidates[j].absDay ? candidates[j] : candidates[i];
            if (first.absDay - lastStrengthAbsDay < 2) continue;
            if (second.absDay - first.absDay < 2) continue;
            const score = first.prio * 10 + second.prio * 10;
            if (score < bestScore) {
              bestScore = score;
              bestPair = [first, second];
            }
          }
        }
        if (bestPair) {
          pickedDays.add(bestPair[0].day.dayOfWeek);
          pickedDays.add(bestPair[1].day.dayOfWeek);
          lastStrengthAbsDay = bestPair[1].absDay;
        }
      }

      if (pickedDays.size === 0) {
        const single = candidates.find((c) => c.absDay - lastStrengthAbsDay >= 2);
        if (single) {
          pickedDays.add(single.day.dayOfWeek);
          lastStrengthAbsDay = single.absDay;
        }
      }
    }

    for (const day of week.days) {
      if (pickedDays.has(day.dayOfWeek)) {
        day.offBike = makeHeavyStrengthSession(week.phase);
      } else if (day.type === 'rest') {
        day.offBike = makeMobilitySession();
      } else {
        day.offBike = null;
      }
    }
  }
}

export function findDayByDateInCycle(
  weeks: PlannedWeek[],
  isoDate: string,
): { day: PlannedDay; status: 'in_range' | 'before_start' | 'after_end' } {
  const firstDay = weeks[0].days[0];
  const lastWeek = weeks[weeks.length - 1];
  const lastDay = lastWeek.days[lastWeek.days.length - 1];

  if (isoDate < firstDay.date) {
    return { day: firstDay, status: 'before_start' };
  }
  if (isoDate > lastDay.date) {
    return { day: lastDay, status: 'after_end' };
  }
  for (const w of weeks) {
    const match = w.days.find((d) => d.date === isoDate);
    if (match) return { day: match, status: 'in_range' };
  }
  return { day: firstDay, status: 'in_range' };
}

export function getIdealWeightAtDate(
  isoDate: string,
  cycle: CycleRecord,
): number {
  const totalDays = Math.max(1, cycle.totalWeeks * 7 - 1);
  const elapsed = diffDays(cycle.startDate, isoDate);
  const clamped = Math.max(0, Math.min(totalDays, elapsed));
  const value =
    cycle.startWeightKg -
    ((cycle.startWeightKg - cycle.targetWeightKg) * clamped) / totalDays;
  return Number(value.toFixed(2));
}

export function computeWeeklyStreak(
  weeks: PlannedWeek[],
  logs: Record<string, WorkoutLog>,
  cycleId: string,
  todayIso: string,
): number {
  let streak = 0;
  for (const w of weeks) {
    if (w.startDate > todayIso) break;
    const rides = w.days.filter((d) => d.type !== 'rest');
    if (rides.length === 0) continue;
    const doneCount = rides.filter(
      (d) => logs[makeLogKey(cycleId, d.date)]?.completed,
    ).length;
    const ratio = doneCount / rides.length;
    if (ratio >= 0.8) {
      streak += 1;
    } else if (w.endDate < todayIso) {
      // Completed calendar week missed 80% threshold -> reset streak
      streak = 0;
    }
  }
  return streak;
}

export function buildSeasonSummary(
  cycle: CycleRecord,
  weeks: PlannedWeek[],
  logs: Record<string, WorkoutLog>,
  weights: WeightEntry[],
  ftps: FtpEntry[],
): SeasonSummary {
  let totalRides = 0;
  let completedRides = 0;
  for (const w of weeks) {
    for (const d of w.days) {
      if (d.type !== 'rest') {
        totalRides += 1;
        if (logs[makeLogKey(cycle.id, d.date)]?.completed) {
          completedRides += 1;
        }
      }
    }
  }
  const completionPercent =
    totalRides > 0 ? Math.round((completedRides / totalRides) * 100) : 0;

  const endDate = addDays(cycle.startDate, cycle.totalWeeks * 7 - 1);
  const sortedWeights = [...weights]
    .filter((w) => w.date >= cycle.startDate && w.date <= endDate)
    .sort((a, b) => a.date.localeCompare(b.date));
  const latestWeight =
    sortedWeights.length > 0
      ? sortedWeights[sortedWeights.length - 1].weightKg
      : cycle.startWeightKg;
  const weightChangeKg = Number((latestWeight - cycle.startWeightKg).toFixed(1));

  const sortedFtps = [...ftps].sort((a, b) => a.date.localeCompare(b.date));
  const startFtp = sortedFtps.length > 0 ? sortedFtps[0].watts : null;
  const endFtp =
    sortedFtps.length > 0 ? sortedFtps[sortedFtps.length - 1].watts : null;

  return {
    completedRides,
    totalRides,
    completionPercent,
    weightChangeKg,
    startFtp,
    endFtp,
    endWPerKg: calcWPerKg(endFtp, latestWeight),
  };
}
