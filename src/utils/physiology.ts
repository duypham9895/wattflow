import type {
  CycleType,
  Gender,
  HrZoneId,
  IndoorApp,
  PowerZoneId,
} from '../types/wattflow';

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

export const POWER_ZONES: PowerZoneDef[] = [
  { id: 'Z1', minPct: 0, maxPct: 55, color: '#94A3B8' },
  { id: 'Z2', minPct: 56, maxPct: 75, color: '#38BDF8' },
  { id: 'Z3', minPct: 76, maxPct: 87, color: '#34D399' },
  { id: 'SS', minPct: 88, maxPct: 93, color: '#FBBF24' },
  { id: 'Z4', minPct: 95, maxPct: 105, color: '#FB923C' },
  { id: 'Z5', minPct: 106, maxPct: null, color: '#F87171' },
];

export const HR_ZONES: HrZoneDef[] = [
  { id: 'Z1', minPct: 50, maxPct: 60, color: '#94A3B8' },
  { id: 'Z2', minPct: 60, maxPct: 70, color: '#38BDF8' },
  { id: 'Z3', minPct: 70, maxPct: 80, color: '#34D399' },
  { id: 'Z4', minPct: 80, maxPct: 90, color: '#FB923C' },
  { id: 'Z5', minPct: 90, maxPct: 100, color: '#F87171' },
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
    };
    return map[zoneId];
  }
  const pctMap: Record<PowerZoneId, string> = {
    Z1: `${app}: < 55% FTP`,
    Z2: `${app}: 56–75% FTP`,
    Z3: `${app}: 76–87% FTP`,
    SS: `${app}: 88–93% FTP`,
    Z4: `${app}: 95–105% FTP`,
    Z5: `${app}: > 106% FTP`,
  };
  return pctMap[zoneId];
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

export function calcHrRange(maxHr: number, zoneId: HrZoneId): {
  min: number;
  max: number;
  label: string;
} {
  const def = HR_ZONES.find((z) => z.id === zoneId)!;
  const min = Math.round((maxHr * def.minPct) / 100);
  const max = Math.round((maxHr * def.maxPct) / 100);
  return { min, max, label: `${min}–${max} bpm` };
}

export function formatTargetHrRange(maxHr: number, zoneIds: HrZoneId[]): string {
  if (zoneIds.length === 0) return '';
  const defs = zoneIds.map((id) => HR_ZONES.find((z) => z.id === id)!);
  const minPct = Math.min(...defs.map((d) => d.minPct));
  const maxPct = Math.max(...defs.map((d) => d.maxPct));
  const minBpm = Math.round((maxHr * minPct) / 100);
  const maxBpm = Math.round((maxHr * maxPct) / 100);
  return `${minBpm}–${maxBpm} bpm`;
}

export function calcWPerKg(ftp: number | null, weightKg: number): number | null {
  if (!ftp || ftp <= 0 || weightKg <= 0) return null;
  return Number((ftp / weightKg).toFixed(2));
}

export interface NutritionInput {
  weightKg: number;
  heightCm: number;
  birthYear: number;
  gender: Gender;
  cycleType: CycleType;
  ridesPerWeek: number;
  targetWeightKg: number;
}

export interface NutritionTargets {
  bmr: number;
  tdee: number;
  targetCalories: number;
  deltaCalories: number;
  proteinLabel: string;
}

export function calcAgeFromBirthYear(birthYear: number, refYear = 2026): number {
  return Math.max(14, Math.min(95, refYear - birthYear));
}

export function calcNutrition(input: NutritionInput): NutritionTargets {
  const age = calcAgeFromBirthYear(input.birthYear);
  const sexOffset = input.gender === 'male' ? 5 : -161;
  const bmr = Math.round(
    10 * input.weightKg + 6.25 * input.heightCm - 5 * age + sexOffset,
  );

  const activityMultiplier =
    input.ridesPerWeek <= 3
      ? 1.45
      : input.ridesPerWeek === 4
        ? 1.5
        : input.ridesPerWeek === 5
          ? 1.55
          : 1.62;

  const tdee = Math.round(bmr * activityMultiplier);

  let deltaCalories = -550;
  if (input.cycleType === 'maintenance_4w') {
    deltaCalories = 0;
  } else if (input.cycleType === 'performance_12w') {
    deltaCalories = 150;
  }

  const floor = input.gender === 'male' ? 1500 : 1250;
  const targetCalories = Math.max(floor, tdee + deltaCalories);

  const refWeight = Math.min(input.weightKg, Math.max(50, input.targetWeightKg));
  const minProt = Math.round(refWeight * 1.67);
  const maxProt = Math.round(refWeight * 1.8);
  const proteinLabel =
    minProt === 125 && maxProt === 135
      ? '125–135 g'
      : `${minProt}–${maxProt} g`;

  return {
    bmr,
    tdee,
    targetCalories,
    deltaCalories,
    proteinLabel,
  };
}
