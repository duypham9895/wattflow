import type {
  DayKey,
  DayOfWeekIndex,
  PhaseId,
  PlannedDay,
  PlannedWeek,
  WorkoutArchetype,
} from '../types/wattflow';
import { addDays, diffDays } from '../utils/dates';

export const TOTAL_WEEKS = 16;
export const DELOAD_WEEKS = new Set([4, 8, 12, 16]);
export const FTP_TEST_WEEKS = new Set([1, 9, 16]);

export function getPhaseForWeek(weekNumber: number): PhaseId {
  if (weekNumber <= 4) return 1;
  if (weekNumber <= 8) return 2;
  if (weekNumber <= 12) return 3;
  return 4;
}

function getSatDistance(weekNumber: number): string {
  switch (weekNumber) {
    case 1:
    case 2:
    case 3:
      return '~30 km';
    case 4:
    case 8:
    case 12:
    case 16:
      return '~25 km';
    case 5:
      return '35 km';
    case 6:
      return '38 km';
    case 7:
      return '42 km';
    case 9:
      return '40 km';
    case 10:
      return '42 km';
    case 11:
      return '45 km';
    case 13:
      return '45 km';
    case 14:
      return '50 km';
    case 15:
      return '50–55 km';
    default:
      return '40 km';
  }
}

function getMondaySpec(weekNumber: number, isDeload: boolean): {
  archetype: WorkoutArchetype;
  myWhooshPath: string;
  durationMin: number;
  powerZones: PlannedDay['powerZones'];
  hrZones: PlannedDay['hrZones'];
  cadenceTarget: string;
  isFtpTest: boolean;
  myWhooshSessionIndex?: number;
} {
  if (FTP_TEST_WEEKS.has(weekNumber)) {
    return {
      archetype: 'ramp_test',
      myWhooshPath: 'Workouts → Testing → Ramp Test',
      durationMin: 35,
      powerZones: ['Z2', 'Z4', 'Z5'],
      hrZones: ['Z2', 'Z4', 'Z5'],
      cadenceTarget: '85–95 rpm',
      isFtpTest: true,
    };
  }
  if (isDeload) {
    return {
      archetype: 'deload_indoor_mon',
      myWhooshPath: 'Workouts → Beginner / Endurance',
      durationMin: 35,
      powerZones: ['Z1', 'Z2'],
      hrZones: ['Z1', 'Z2'],
      cadenceTarget: '85–90 rpm',
      isFtpTest: false,
    };
  }
  if (weekNumber <= 7) {
    const sweetSpotIndexMap: Record<number, number> = { 2: 1, 3: 2, 5: 3, 6: 4, 7: 5 };
    return {
      archetype: 'sweet_spot',
      myWhooshPath: 'Workouts → Sweet Spot',
      myWhooshSessionIndex: sweetSpotIndexMap[weekNumber] ?? 1,
      durationMin: 50,
      powerZones: ['SS'],
      hrZones: ['Z3', 'Z4'],
      cadenceTarget: '85–90 rpm',
      isFtpTest: false,
    };
  }
  if (weekNumber === 11 || weekNumber === 14) {
    return {
      archetype: 'vo2max',
      myWhooshPath: 'Workouts → VO2 Max',
      durationMin: 45,
      powerZones: ['Z5'],
      hrZones: ['Z4', 'Z5'],
      cadenceTarget: '90–95 rpm',
      isFtpTest: false,
    };
  }
  return {
    archetype: 'threshold',
    myWhooshPath: 'Workouts → Threshold',
    durationMin: 50,
    powerZones: ['Z4'],
    hrZones: ['Z4'],
    cadenceTarget: '85–90 rpm',
    isFtpTest: false,
  };
}

export function generateTrainingPlan(
  startDate: string,
  startWeightKg: number,
  targetWeightKg: number,
): PlannedWeek[] {
  const weeks: PlannedWeek[] = [];

  for (let weekNumber = 1; weekNumber <= TOTAL_WEEKS; weekNumber += 1) {
    const phase = getPhaseForWeek(weekNumber);
    const isDeload = DELOAD_WEEKS.has(weekNumber);
    const hasFtpTest = FTP_TEST_WEEKS.has(weekNumber);
    const weekStartIso = addDays(startDate, (weekNumber - 1) * 7);
    const weekEndIso = addDays(weekStartIso, 6);
    const targetWeight = Number(
      (
        startWeightKg -
        ((startWeightKg - targetWeightKg) * weekNumber) / TOTAL_WEEKS
      ).toFixed(1),
    );

    const mondaySpec = getMondaySpec(weekNumber, isDeload);
    const days: PlannedDay[] = [];

    const makeKey = (d: DayOfWeekIndex): DayKey => `w${weekNumber}-d${d}`;

    // Mon (1) - Indoor ERG
    days.push({
      dayKey: makeKey(1),
      weekNumber,
      dayOfWeek: 1,
      date: weekStartIso,
      phase,
      type: 'indoor',
      archetype: mondaySpec.archetype,
      timeWindow: '19:00–19:50',
      durationMin: mondaySpec.durationMin,
      myWhooshPath: mondaySpec.myWhooshPath,
      myWhooshSessionIndex: mondaySpec.myWhooshSessionIndex,
      powerZones: mondaySpec.powerZones,
      hrZones: mondaySpec.hrZones,
      cadenceTarget: mondaySpec.cadenceTarget,
      isFtpTest: mondaySpec.isFtpTest,
      isDeload,
      wheelSwapBanner: null,
      checklistKeys: ['indoor_fan', 'indoor_towel', 'indoor_c606'],
    });

    // Tue (2) - Indoor Endurance
    days.push({
      dayKey: makeKey(2),
      weekNumber,
      dayOfWeek: 2,
      date: addDays(weekStartIso, 1),
      phase,
      type: 'indoor',
      archetype: 'endurance_tue',
      timeWindow: '19:00–19:50',
      durationMin: isDeload ? 35 : 50,
      myWhooshPath: 'Workouts → Endurance',
      powerZones: ['Z2'],
      hrZones: ['Z2'],
      cadenceTarget: '85–95 rpm',
      isDeload,
      wheelSwapBanner: null,
      checklistKeys: ['indoor_fan', 'indoor_towel', 'indoor_c606'],
    });

    // Wed (3) - Full Rest + Dismount trainer & mount rear wheel
    days.push({
      dayKey: makeKey(3),
      weekNumber,
      dayOfWeek: 3,
      date: addDays(weekStartIso, 2),
      phase,
      type: 'rest',
      archetype: 'rest_wed',
      timeWindow: '19:00–19:20',
      durationMin: 15,
      powerZones: [],
      hrZones: ['Z1'],
      isDeload,
      wheelSwapBanner: 'dismount',
      checklistKeys: ['rest_stretch', 'rest_wheel_prep'],
    });

    // Thu (4) - Outdoor 05:00
    days.push({
      dayKey: makeKey(4),
      weekNumber,
      dayOfWeek: 4,
      date: addDays(weekStartIso, 3),
      phase,
      type: 'outdoor',
      archetype: isDeload ? 'outdoor_thu_deload' : 'outdoor_thu_tempo',
      timeWindow: '05:00–06:15',
      durationMin: isDeload ? 50 : 75,
      distanceKm: isDeload ? '20 km' : '25–30 km',
      powerZones: isDeload ? ['Z2'] : ['Z2', 'Z3'],
      hrZones: isDeload ? ['Z2'] : ['Z2', 'Z3'],
      cadenceTarget: '85–90 rpm',
      isDeload,
      wheelSwapBanner: null,
      checklistKeys: ['outdoor_snack', 'outdoor_water', 'outdoor_charge'],
    });

    // Fri (5) - Full Rest + Early Sleep
    days.push({
      dayKey: makeKey(5),
      weekNumber,
      dayOfWeek: 5,
      date: addDays(weekStartIso, 4),
      phase,
      type: 'rest',
      archetype: 'rest_fri',
      timeWindow: '19:00–19:15',
      durationMin: 15,
      powerZones: [],
      hrZones: ['Z1'],
      isDeload,
      wheelSwapBanner: null,
      checklistKeys: ['rest_stretch', 'rest_sleep'],
    });

    // Sat (6) - Outdoor Long Ride 05:00
    days.push({
      dayKey: makeKey(6),
      weekNumber,
      dayOfWeek: 6,
      date: addDays(weekStartIso, 5),
      phase,
      type: 'outdoor',
      archetype: isDeload ? 'outdoor_sat_deload' : 'outdoor_sat_long',
      timeWindow: '05:00–06:45',
      durationMin: isDeload ? 60 : weekNumber >= 9 ? 105 : 90,
      distanceKm: getSatDistance(weekNumber),
      powerZones: ['Z2'],
      hrZones: ['Z2'],
      cadenceTarget: '85–90 rpm',
      isDeload,
      wheelSwapBanner: null,
      checklistKeys: ['outdoor_snack', 'outdoor_water', 'outdoor_charge'],
    });

    // Sun (7) - Indoor Recovery + Mount trainer
    days.push({
      dayKey: makeKey(7),
      weekNumber,
      dayOfWeek: 7,
      date: addDays(weekStartIso, 6),
      phase,
      type: 'indoor',
      archetype: 'recovery_sun',
      timeWindow: '19:00–19:45',
      durationMin: isDeload ? 35 : 40,
      myWhooshPath: isDeload ? 'Workouts → Taper' : 'Workouts → Beginner / Taper',
      powerZones: ['Z1', 'Z2'],
      hrZones: ['Z1', 'Z2'],
      cadenceTarget: '85–90 rpm',
      isDeload,
      wheelSwapBanner: 'mount',
      checklistKeys: ['indoor_fan', 'indoor_towel', 'indoor_c606'],
    });

    weeks.push({
      weekNumber,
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

export function findDayByDate(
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
  startDate: string,
  startWeightKg: number,
  targetWeightKg: number,
): number {
  const totalDays = TOTAL_WEEKS * 7 - 1; // 111 days from Mon W1 to Sun W16
  const elapsed = diffDays(startDate, isoDate);
  const clamped = Math.max(0, Math.min(totalDays, elapsed));
  const value =
    startWeightKg - ((startWeightKg - targetWeightKg) * clamped) / totalDays;
  return Number(value.toFixed(2));
}
