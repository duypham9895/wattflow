export type Language = 'vi' | 'en';

export type TabId = 'today' | 'plan' | 'zones' | 'progress';

export type WorkoutType = 'indoor' | 'outdoor' | 'rest';

export type PowerZoneId = 'Z1' | 'Z2' | 'Z3' | 'SS' | 'Z4' | 'Z5' | 'Z6' | 'Z7';

export type HrZoneId = 'Z1' | 'Z2' | 'Z3' | 'Z4' | 'Z5';

export type PhaseId = 1 | 2 | 3 | 4;

export type DayOfWeekIndex = 1 | 2 | 3 | 4 | 5 | 6 | 7; // 1 = Mon .. 7 = Sun

export type DayKey = `w${number}-d${DayOfWeekIndex}`;

export type Gender = 'male' | 'female';

export type SensorTier = 'rpe' | 'hr' | 'power';

export type RideMode = 'indoor' | 'outdoor' | 'hybrid';

export type BaselineVolume = 'low' | 'moderate' | 'high';

export type DeloadCadence = '3:1' | '2:1';

export type TidModel = 'auto' | 'polarized' | 'pyramidal' | 'sweet_spot';

export type NeatLevel = 'sedentary' | 'moderate' | 'active';

export type HrZoneMethod = 'lthr' | 'hrr' | 'hrmax';

export type IndoorApp =
  | 'MyWhoosh'
  | 'Zwift'
  | 'Rouvy'
  | 'TrainerRoad'
  | 'BikeComputer';

export type PlanSource = 'wattflow' | 'mywhoosh_sync';

export type ImportedWorkoutSource =
  | 'mywhoosh_json'
  | 'mywhoosh_zwo'
  | 'intervals_calendar'
  | 'erg_mrc'
  | 'wattflow_library';

export type WorkoutLibraryCategory =
  | 'recovery'
  | 'endurance'
  | 'tempo'
  | 'sweet_spot'
  | 'over_unders'
  | 'threshold'
  | 'vo2max'
  | 'climbing'
  | 'anaerobic_testing';

export type WorkoutDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface LibraryWorkout {
  id: string;
  category: WorkoutLibraryCategory;
  difficulty: WorkoutDifficulty;
  titleVi: string;
  titleEn: string;
  focusVi: string;
  focusEn: string;
  coachNoteVi: string;
  coachNoteEn: string;
  cadenceTarget: string;
  durationMin: number;
  plannedIf: number;
  plannedTss: number;
  primaryZone: PowerZoneId;
  blocks: WorkoutBlock[];
}

export interface ImportedWorkoutOverride {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  description?: string;
  source: ImportedWorkoutSource;
  isIndoor: boolean;
  durationMin: number;
  blocks: WorkoutBlock[];
  plannedTss?: number;
  plannedIf?: number;
  cadenceTarget?: string;
  externalId?: string;
  syncedAt: string;
}

export type CycleType =
  | 'base_cut_16w'
  | 'cut_8w'
  | 'cut_12w'
  | 'maintenance_4w'
  | 'performance_12w'
  | 'endurance_build_12w'
  | 'time_crunched_8w'
  | 'climbing_8w'
  | 'group_ride_8w'
  | 'return_to_ride_4w';

export type CycleStatus = 'active' | 'completed' | 'archived';

export type RainOverrideMode = 'indoor_equiv' | 'quick_30m';

export type WheelSwapBannerType = 'mount' | 'dismount' | null;

export type FtpTestProtocol = 'ramp' | 'coggan_20m' | 'kolie_moore';

export type ClimateMode = 'cool' | 'warm_humid' | 'indoor_warm' | 'hot_humid';

export type FuelingDayTier = 'rest' | 'easy_z2' | 'key_intensity' | 'long_ride';

export type WorkoutArchetype =
  | 'ramp_test'
  | 'outdoor_ftp_test'
  | 'kolie_moore_ftp_test'
  | 'lthr_field_test'
  | 'talk_test_benchmark'
  | 'sweet_spot'
  | 'threshold'
  | 'vo2max'
  | 'outdoor_sweet_spot'
  | 'outdoor_threshold'
  | 'outdoor_vo2max'
  | 'deload_indoor_mon'
  | 'endurance_tue'
  | 'rest_wed'
  | 'outdoor_thu_tempo'
  | 'outdoor_thu_deload'
  | 'outdoor_recovery'
  | 'outdoor_endurance'
  | 'rest_fri'
  | 'outdoor_sat_long'
  | 'outdoor_sat_deload'
  | 'gran_fondo_sat'
  | 'climbing_torque'
  | 'outdoor_climbing_torque'
  | 'group_ride_surge'
  | 'outdoor_group_surge'
  | 'recovery_sun'
  | 'indoor_tempo_equiv'
  | 'indoor_long_equiv'
  | 'quick_30m_hiit';

export interface UserProfile {
  email?: string;
  gender: Gender;
  heightCm: number;
  birthYear: number;
  maxHr: number;
  lthr: number | null;
  restingHr: number | null;
  indoorFtp: number | null;
  ftpTestProtocol: FtpTestProtocol;
  climateMode: ClimateMode;
  sensorTier: SensorTier;
  rideMode: RideMode;
  indoorApp: IndoorApp;
  planSource: PlanSource;
  bikeInfo: string;
  trainerInfo: string;
  computerInfo: string;
  weeklyDays: DayOfWeekIndex[];
  weekdayCapMin: number;
  weekendCapMin: number;
  baselineVolume: BaselineVolume;
  deloadCadence: DeloadCadence;
  tidModel: TidModel;
  reversePeriodization: boolean;
  includeStrength: boolean;
  dismissedTwoToOneUntil: string | null;
  neatLevel: NeatLevel;
  clusterHybrid: boolean;
  hybridOutdoorDays: DayOfWeekIndex[] | null;
  preferredLang: Language;
  onboarded: boolean;
}

export interface SwapPair {
  weekNumber: number;
  fromDay: DayOfWeekIndex;
  toDay: DayOfWeekIndex;
}

export interface CycleAdaptiveState {
  swappedPairs: SwapPair[];
  rainOverrides: Record<string, RainOverrideMode>;
  cycleTypeOverride?: CycleType;
  importedWorkouts?: Record<string, ImportedWorkoutOverride>;
}

export type WorkoutBlockKind =
  | 'warmup'
  | 'steady'
  | 'work'
  | 'rest'
  | 'cooldown';

export interface WorkoutBlock {
  id: string;
  kind: WorkoutBlockKind;
  labelVi: string;
  labelEn: string;
  durationSec: number;
  powerPctLow: number;
  powerPctHigh: number;
  zoneId: PowerZoneId;
  cadenceRpm?: string;
}

export type RideActivitySource =
  | 'fit_file'
  | 'tcx_file'
  | 'gpx_file'
  | 'intervals'
  | 'wahoo'
  | 'garmin'
  | 'strava'
  | 'manual';

export interface WellnessEntry {
  date: string; // YYYY-MM-DD
  restingHr?: number | null;
  hrvRmssd?: number | null;
  sleepSec?: number | null;
  sleepScore?: number | null;
  readinessScore?: number | null;
  source: 'intervals' | 'garmin' | 'manual';
}

export interface ProviderIntegrationStatus {
  connected: boolean;
  authMode: 'personal_token' | 'oauth2' | null;
  externalAthleteId: string | null;
  lastSyncedAt: string | null;
  oauthEnabled: boolean;
}

export interface IntegrationsState {
  intervals: ProviderIntegrationStatus;
  wahoo: ProviderIntegrationStatus;
  garmin: ProviderIntegrationStatus;
}

export type TssSource = 'power' | 'hr_trimp' | 'srpe' | 'estimated';

export interface PowerPeakSnapshot {
  s5?: number;
  s15?: number;
  m1?: number;
  m5?: number;
  m20?: number;
}

export interface PhysZoneSeconds {
  z1: number; // <= 75% FTP / LT1 easy
  z2: number; // 76-105% FTP / Tempo-Threshold grey-to-LT2
  z3: number; // > 105% FTP / VO2max+
}

export interface RideActivity {
  id: string;
  source: RideActivitySource;
  externalId?: string;
  name: string;
  startTimeIso: string;
  workoutDate: string; // YYYY-MM-DD
  isIndoor: boolean;
  durationSec: number;
  movingSec: number;
  distanceKm?: number | null;
  elevationGainM?: number | null;
  avgWatts?: number | null;
  normalizedPower?: number | null;
  maxWatts?: number | null;
  hasPowerMeter: boolean;
  kilojoules?: number | null;
  avgHr?: number | null;
  maxHr?: number | null;
  avgCadence?: number | null;
  tss?: number | null;
  tssSource: TssSource;
  intensityFactor?: number | null;
  variabilityIndex?: number | null;
  efficiencyFactor?: number | null;
  aerobicDecouplingPct?: number | null;
  peaks?: PowerPeakSnapshot;
  powerZoneSec?: Partial<Record<PowerZoneId, number>>;
  physZoneSec?: PhysZoneSeconds;
  /** Strava API Policy 2026-06-01 §6.2: transient Strava cache max 7 days */
  stravaTransientExpiresAt?: string | null;
}

export interface SeasonSummary {
  completedRides: number;
  totalRides: number;
  completionPercent: number;
  weightChangeKg: number;
  startFtp: number | null;
  endFtp: number | null;
  endWPerKg: number | null;
}

export interface CycleRecord {
  id: string;
  nameVi: string;
  nameEn: string;
  type: CycleType;
  startDate: string; // YYYY-MM-DD
  totalWeeks: number;
  isRepeating: boolean;
  startWeightKg: number;
  targetWeightKg: number;
  status: CycleStatus;
  customSwaps: CycleAdaptiveState;
  summary?: SeasonSummary;
}

export interface WorkoutLog {
  id?: string;
  cycleId: string;
  workoutDate: string; // YYYY-MM-DD
  completed: boolean;
  completedAt?: string;
  fatigue?: 1 | 2 | 3 | 4 | 5;
  rpe?: number;
  note?: string;
  checklist: Record<string, boolean>;
  stravaActivityId?: number | null;
  durationMin?: number | null;
  distanceKm?: number | null;
  avgHr?: number | null;
  avgWatts?: number | null;
  calories?: number | null;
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

export interface WattFlowDataV2 {
  version: 2;
  profile: UserProfile;
  cycles: CycleRecord[];
  activeCycleId: string;
  logs: Record<string, WorkoutLog>; // keyed by `${cycleId}:${workoutDate}`
  ftpHistory: FtpEntry[];
  weightHistory: WeightEntry[];
  activities?: RideActivity[];
  wellnessHistory?: WellnessEntry[];
  integrations?: IntegrationsState;
  stravaConnected: boolean;
  stravaLastSyncedAt?: string | null;
  stravaOAuthEnabled?: boolean;
}

export interface OffBikeExercise {
  id: string;
  nameVi: string;
  nameEn: string;
  setsRepsVi: string;
  setsRepsEn: string;
}

export interface OffBikeSession {
  kind: 'heavy_strength' | 'mobility';
  durationMin: number;
  titleVi: string;
  titleEn: string;
  phaseNoteVi: string;
  phaseNoteEn: string;
  exercises: OffBikeExercise[];
}

export interface PlannedDay {
  dayKey: DayKey;
  cycleId: string;
  weekNumber: number;
  dayOfWeek: DayOfWeekIndex;
  date: string; // YYYY-MM-DD
  phase: PhaseId;
  type: WorkoutType;
  originalType: WorkoutType;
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
  isDeload: boolean;
  isSwapped: boolean;
  rainMode?: RainOverrideMode;
  wheelSwapBanner: WheelSwapBannerType;
  checklistKeys: string[];
  plannedBlocks?: WorkoutBlock[];
  plannedTss?: number;
  plannedIf?: number;
  progressionLevel?: number;
  offBike?: OffBikeSession | null;
  customTitle?: string;
  customDescription?: string;
  importedSource?: ImportedWorkoutSource;
}

export interface PlannedWeek {
  weekNumber: number;
  loopIndex: number; // 1 for standard; increments for repeating maintenance
  phase: PhaseId;
  startDate: string;
  endDate: string;
  isDeload: boolean;
  hasFtpTest: boolean;
  targetWeightKg: number;
  days: PlannedDay[];
}
