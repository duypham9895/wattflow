import type {
  CycleRecord,
  CycleType,
  DayKey,
  DayOfWeekIndex,
  DeloadCadence,
  FtpEntry,
  HrZoneId,
  IndoorApp,
  PhaseId,
  PlannedDay,
  PlannedWeek,
  PowerZoneId,
  SeasonSummary,
  UserProfile,
  WeightEntry,
  WorkoutArchetype,
  WorkoutLog,
  WorkoutType,
} from '../types/wattflow';
import { addDays, diffDays } from '../utils/dates';
import { calcWPerKg } from '../utils/physiology';
import { buildWorkoutBlocks } from '../utils/workoutBlocks';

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
  return 2; // maintenance_4w steady aerobic
}

export function isDeloadWeek(
  cycleType: CycleType,
  weekNumber: number,
  deloadCadence: DeloadCadence = '3:1',
): boolean {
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
  return false;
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
    ? Math.max(45, Math.min(240, Math.round(rawCap || 120)))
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

function assignDayTypes(profile: UserProfile): DayTypeAssignment {
  const daysSet = new Set<DayOfWeekIndex>(
    profile.weeklyDays.length >= 3 ? profile.weeklyDays : EXACT_DUY_DAYS,
  );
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
    for (const d of daysSet) dayTypes[d] = 'indoor';
    return { dayTypes, wheelBanners };
  }

  if (profile.rideMode === 'outdoor') {
    for (const d of daysSet) dayTypes[d] = 'outdoor';
    return { dayTypes, wheelBanners };
  }

  // Hybrid mode
  if (profile.clusterHybrid && isSameDays(Array.from(daysSet), EXACT_DUY_DAYS)) {
    dayTypes[1] = 'indoor';
    dayTypes[2] = 'indoor';
    dayTypes[3] = 'rest';
    dayTypes[4] = 'outdoor';
    dayTypes[5] = 'rest';
    dayTypes[6] = 'outdoor';
    dayTypes[7] = 'indoor';
    wheelBanners[3] = 'dismount';
    wheelBanners[7] = 'mount';
    return { dayTypes, wheelBanners };
  }

  const activeSorted = Array.from(daysSet).sort((a, b) => a - b);

  if (profile.clusterHybrid) {
    // Cluster Sun(7), Mon(1), Tue(2), Wed(3) as Indoor; Thu(4), Fri(5), Sat(6) as Outdoor
    const indoorPreferred: DayOfWeekIndex[] = [7, 1, 2, 3];
    const outdoorPreferred: DayOfWeekIndex[] = [4, 5, 6];
    for (const d of activeSorted) {
      if (outdoorPreferred.includes(d)) {
        dayTypes[d] = 'outdoor';
      } else if (indoorPreferred.includes(d)) {
        dayTypes[d] = 'indoor';
      }
    }
    const hasIndoor = activeSorted.some((d) => dayTypes[d] === 'indoor');
    const hasOutdoor = activeSorted.some((d) => dayTypes[d] === 'outdoor');
    if (!hasOutdoor && activeSorted.length >= 2) {
      dayTypes[activeSorted[activeSorted.length - 1]] = 'outdoor';
    }
    if (!hasIndoor && activeSorted.length >= 2) {
      dayTypes[activeSorted[0]] = 'indoor';
    }

    // Place wheel-swap banners right on transition days
    const firstOutdoor = activeSorted.find((d) => dayTypes[d] === 'outdoor');
    const firstIndoor = activeSorted.find((d) => dayTypes[d] === 'indoor');
    if (firstOutdoor) {
      const prev = ((firstOutdoor + 5) % 7 + 1) as DayOfWeekIndex;
      wheelBanners[prev] = 'dismount';
    }
    if (firstIndoor) {
      if (dayTypes[7] === 'indoor' && dayTypes[6] === 'outdoor') {
        wheelBanners[7] = 'mount';
      } else {
        wheelBanners[firstIndoor] = 'mount';
      }
    }
    return { dayTypes, wheelBanners };
  }

  // Unclustered hybrid: weekend rides (Sat/Sun) outdoor, weekdays indoor
  for (const d of activeSorted) {
    dayTypes[d] = d === 6 || d === 7 ? 'outdoor' : 'indoor';
  }
  const hasIndoor = activeSorted.some((d) => dayTypes[d] === 'indoor');
  const hasOutdoor = activeSorted.some((d) => dayTypes[d] === 'outdoor');
  if (!hasOutdoor && activeSorted.length >= 2) {
    dayTypes[activeSorted[activeSorted.length - 1]] = 'outdoor';
  }
  if (!hasIndoor && activeSorted.length >= 2) {
    dayTypes[activeSorted[0]] = 'indoor';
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
  dayOfWeek: DayOfWeekIndex,
  profile: UserProfile,
  weekNumber: number,
  isDeload: boolean,
): WorkoutSlotTemplate {
  const startClock = dayType === 'outdoor' ? '05:00' : '19:00';
  const checklistKeys =
    dayType === 'outdoor'
      ? ['outdoor_snack', 'outdoor_water', 'outdoor_charge']
      : ['indoor_fan', 'indoor_towel', 'indoor_c606'];

  if (profile.sensorTier === 'hr') {
    const durationMin = scaleDuration(45, dayOfWeek, profile, weekNumber, isDeload, 'key_intensity', true);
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
    const durationMin = scaleDuration(35, dayOfWeek, profile, weekNumber, isDeload, 'key_intensity', true);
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
    const durationMin = scaleDuration(53, dayOfWeek, profile, weekNumber, isDeload, 'key_intensity', true);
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
    const durationMin = scaleDuration(50, dayOfWeek, profile, weekNumber, isDeload, 'key_intensity', true);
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

  const durationMin = scaleDuration(35, dayOfWeek, profile, weekNumber, isDeload, 'key_intensity', true);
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

  if (role === 'key_intensity' && hasFtpTest) {
    return buildThresholdTestTemplate(dayType, dayOfWeek, profile, weekNumber, isDeload);
  }

  const useVo2 =
    (cycleType === 'base_cut_16w' && (weekNumber === 11 || weekNumber === 14)) ||
    (cycleType === 'performance_12w' && weekNumber % 3 === 0) ||
    (cycleType === 'endurance_build_12w' && (weekNumber === 9 || weekNumber === 11));
  const useThreshold =
    (cycleType === 'base_cut_16w' && weekNumber >= 10) ||
    (cycleType === 'performance_12w' && weekNumber >= 5) ||
    (cycleType === 'endurance_build_12w' && weekNumber >= 6) ||
    (cycleType === 'cut_12w' && weekNumber >= 9);

  if (dayType === 'outdoor') {
    const checklistKeys = ['outdoor_snack', 'outdoor_water', 'outdoor_charge'];

    if (role === 'key_intensity') {
      if (isDeload) {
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

      if (useVo2) {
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

      if (useThreshold) {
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

    if (role === 'long_outdoor') {
      const isGranFondo =
        (cycleType === 'performance_12w' || cycleType === 'endurance_build_12w') && !isDeload;
      const baseLongMin = isDeload
        ? 55
        : cycleType === 'performance_12w'
          ? 135
          : cycleType === 'endurance_build_12w'
            ? weekNumber >= 5
              ? 120
              : 105
            : weekNumber >= 9
              ? 105
              : 90;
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

    if (role === 'recovery') {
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

    if (role === 'endurance') {
      const durationMin = scaleDuration(55, dayOfWeek, profile, weekNumber, isDeload, 'endurance');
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

  if (role === 'key_intensity') {
    if (isDeload) {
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

    if (useVo2) {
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

    if (useThreshold) {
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

  if (role === 'secondary_indoor') {
    const ssIndexMap: Record<number, number> = { 2: 1, 3: 2, 5: 3, 6: 4, 7: 5 };
    const durationMin = scaleDuration(45, dayOfWeek, profile, weekNumber, isDeload, 'secondary_indoor');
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

  if (role === 'recovery') {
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
    role === 'long_outdoor'
      ? isDeload
        ? 55
        : cycleType === 'performance_12w' || cycleType === 'endurance_build_12w'
          ? 120
          : 90
      : isDeload
        ? 35
        : 50;
  const durationMin = scaleDuration(
    baseEnduranceMin,
    dayOfWeek,
    profile,
    weekNumber,
    isDeload,
    role,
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

    const lastOutdoorNonKey = [...ridingDays]
      .reverse()
      .find((d) => dayTypes[d] === 'outdoor' && d !== keyIntensityDay);
    const longDay: DayOfWeekIndex | undefined =
      lastOutdoorNonKey ??
      (ridingDays.includes(6) && keyIntensityDay !== 6
        ? 6
        : ridingDays.includes(7) && keyIntensityDay !== 7
          ? 7
          : [...ridingDays].reverse().find((d) => d !== keyIntensityDay));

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

    let secondaryQualityDay: DayOfWeekIndex | undefined;
    if (
      profile.rideMode !== 'hybrid' &&
      ridingDays.length >= 4 &&
      profile.deloadCadence === '3:1' &&
      profile.baselineVolume !== 'low' &&
      !isDeload &&
      !hasFtpTest &&
      cycle.type !== 'maintenance_4w' &&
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
      } else if (dtype === 'outdoor' && profile.rideMode === 'hybrid') {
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

  return weeks;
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
