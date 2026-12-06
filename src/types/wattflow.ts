export type Language = 'vi' | 'en';

export type TabId = 'today' | 'plan' | 'zones' | 'progress';

export type WorkoutType = 'indoor' | 'outdoor' | 'rest';

export type PowerZoneId = 'Z1' | 'Z2' | 'Z3' | 'SS' | 'Z4' | 'Z5';

export type HrZoneId = 'Z1' | 'Z2' | 'Z3' | 'Z4' | 'Z5';

export type PhaseId = 1 | 2 | 3 | 4;

export type DayOfWeekIndex = 1 | 2 | 3 | 4 | 5 | 6 | 7; // 1 = Mon .. 7 = Sun

export type DayKey = `w${number}-d${DayOfWeekIndex}`;

export type WheelSwapBannerType = 'mount' | 'dismount' | null;

export type WorkoutArchetype =
  | 'ramp_test'
  | 'sweet_spot'
  | 'threshold'
  | 'vo2max'
  | 'deload_indoor_mon'
  | 'endurance_tue'
  | 'rest_wed'
  | 'outdoor_thu_tempo'
  | 'outdoor_thu_deload'
  | 'rest_fri'
  | 'outdoor_sat_long'
  | 'outdoor_sat_deload'
  | 'recovery_sun';

export interface ProfileSettings {
  startDate: string; // YYYY-MM-DD, default 2026-12-07
  startWeightKg: number; // default 83.0
  targetWeightKg: number; // default 75.0
  heightCm: number; // default 175
  age: number; // default 27
  maxHr: number; // default 191
}

export interface WorkoutLog {
  completed: boolean;
  completedAt?: string;
  fatigue?: 1 | 2 | 3 | 4 | 5;
  note?: string;
  checklist: Record<string, boolean>;
}

export interface FtpEntry {
  id: string;
  date: string; // YYYY-MM-DD
  watts: number;
  labelKey: 'week1' | 'week9' | 'week16' | 'custom';
}

export interface WeightEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
}

export interface WattFlowData {
  version: 1;
  profile: ProfileSettings;
  logs: Record<string, WorkoutLog>;
  ftpHistory: FtpEntry[];
  weightHistory: WeightEntry[];
}

export interface PlannedDay {
  dayKey: DayKey;
  weekNumber: number; // 1..16
  dayOfWeek: DayOfWeekIndex; // 1..7
  date: string; // YYYY-MM-DD
  phase: PhaseId;
  type: WorkoutType;
  archetype: WorkoutArchetype;
  timeWindow: string;
  durationMin: number;
  distanceKm?: string;
  myWhooshPath?: string;
  myWhooshSessionIndex?: number;
  powerZones: PowerZoneId[];
  hrZones: HrZoneId[];
  cadenceTarget?: string;
  isFtpTest?: boolean;
  isDeload: boolean;
  wheelSwapBanner: WheelSwapBannerType;
  checklistKeys: string[];
}

export interface PlannedWeek {
  weekNumber: number; // 1..16
  phase: PhaseId;
  startDate: string;
  endDate: string;
  isDeload: boolean;
  hasFtpTest: boolean;
  targetWeightKg: number;
  days: PlannedDay[];
}
