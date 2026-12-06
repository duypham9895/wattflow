import type { HrZoneId, PowerZoneId } from '../types/wattflow';

export interface PowerZoneDef {
  id: PowerZoneId;
  minPct: number;
  maxPct: number | null;
  color: string;
  myWhooshFolder: string;
}

export interface HrZoneDef {
  id: HrZoneId;
  minPct: number;
  maxPct: number;
  color: string;
}

export const POWER_ZONES: PowerZoneDef[] = [
  {
    id: 'Z1',
    minPct: 0,
    maxPct: 55,
    color: '#94A3B8',
    myWhooshFolder: 'Workouts → Beginner / Taper',
  },
  {
    id: 'Z2',
    minPct: 56,
    maxPct: 75,
    color: '#38BDF8',
    myWhooshFolder: 'Workouts → Endurance',
  },
  {
    id: 'Z3',
    minPct: 76,
    maxPct: 87,
    color: '#34D399',
    myWhooshFolder: 'Workouts → Tempo',
  },
  {
    id: 'SS',
    minPct: 88,
    maxPct: 93,
    color: '#FBBF24',
    myWhooshFolder: 'Workouts → Sweet Spot',
  },
  {
    id: 'Z4',
    minPct: 95,
    maxPct: 105,
    color: '#FB923C',
    myWhooshFolder: 'Workouts → Threshold',
  },
  {
    id: 'Z5',
    minPct: 106,
    maxPct: null,
    color: '#F87171',
    myWhooshFolder: 'Workouts → VO2 Max',
  },
];

export const HR_ZONES: HrZoneDef[] = [
  { id: 'Z1', minPct: 50, maxPct: 60, color: '#94A3B8' },
  { id: 'Z2', minPct: 60, maxPct: 70, color: '#38BDF8' },
  { id: 'Z3', minPct: 70, maxPct: 80, color: '#34D399' },
  { id: 'Z4', minPct: 80, maxPct: 90, color: '#FB923C' },
  { id: 'Z5', minPct: 90, maxPct: 100, color: '#F87171' },
];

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

export interface NutritionTargets {
  bmr: number;
  tdee: number;
  targetCalories: number;
  deficit: number;
  proteinLabel: string;
}

export function calcNutrition(
  weightKg: number,
  heightCm: number,
  age: number,
): NutritionTargets {
  // Mifflin-St Jeor (Male)
  const bmr = Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + 5);
  // 5 cycling workouts/week moderate-active factor (~1.55)
  const tdee = Math.round(bmr * 1.55);
  const deficit = 550; // ~0.5 kg/week (~3,850 kcal/week)
  const targetCalories = Math.max(1500, tdee - deficit);
  return {
    bmr,
    tdee,
    targetCalories,
    deficit,
    proteinLabel: '125–135 g',
  };
}
