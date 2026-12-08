import type { Session } from '@supabase/supabase-js';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  buildSeasonSummary,
  computeWeeklyStreak,
  generateCycle,
  makeLogKey,
} from '../data/cycleGenerator';
import { loadLocaleDictionary } from '../i18n/LanguageContext';
import { clearPersistedUiState } from '../lib/router';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import { clearPersistedTimer } from '../lib/timerStorage';
import type {
  CycleRecord,
  CycleType,
  DayKey,
  DayOfWeekIndex,
  FtpEntry,
  ImportedWorkoutOverride,
  IntegrationsState,
  Language,
  PlannedDay,
  PlannedWeek,
  RainOverrideMode,
  RideActivity,
  UserProfile,
  WattFlowDataV2,
  WeightEntry,
  WellnessEntry,
  WorkoutBlock,
  WorkoutLog,
} from '../types/wattflow';
import { getTodayVN } from '../utils/dates';
import { runRiderDiagnostics, type DiagnosticSummary } from '../utils/diagnostics';
import {
  computeBanisterTrimpTssEquiv,
  computePowerTss,
  deduplicateActivities,
} from '../utils/rideAnalytics';
import { buildZwoContent } from '../utils/workoutExport';
import {
  clearCloudCacheMeta,
  clearLocalUserData,
  createCycleRecord,
  createDefaultGuestData,
  DEFAULT_INTEGRATIONS_STATE,
  DEFAULT_TRAINING_PREFS,
  GUEST_FLAG_KEY,
  hasCachedSupabaseSessionHint,
  loadInitialLocalState,
  readCloudCacheMeta,
  parseTrainingPrefs,
  sanitizeImportedWorkouts,
  sanitizeRideActivities,
  sanitizeV2Data,
  sanitizeWellnessHistory,
  serializeTrainingPrefs,
  VALID_CYCLE_TYPES,
  V2_STORAGE_KEY,
  writeCloudCacheMeta,
} from './storageMigration';

export type AuthMode = 'auth_gate' | 'guest' | 'cloud';
export type AuthErrorCode = 'cancelled' | 'generic';

const AUTH_ERROR_QUERY_KEYS = ['error', 'error_code', 'error_description'] as const;

function readInitialAuthUrlState(): {
  hasCallbackToken: boolean;
  errorCode: AuthErrorCode | null;
} {
  if (typeof window === 'undefined') {
    return { hasCallbackToken: false, errorCode: null };
  }
  const search = new URLSearchParams(window.location.search);
  const rawHash = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash;
  const hash = new URLSearchParams(rawHash);

  const hasCallbackToken =
    search.has('code') ||
    hash.has('access_token') ||
    hash.has('refresh_token');

  const rawError = search.get('error') ?? hash.get('error');
  const rawCode = search.get('error_code') ?? hash.get('error_code');
  const rawDesc = search.get('error_description') ?? hash.get('error_description');

  if (rawError || rawCode || rawDesc) {
    return {
      hasCallbackToken,
      errorCode: rawError === 'access_denied' ? 'cancelled' : 'generic',
    };
  }
  return { hasCallbackToken, errorCode: null };
}

function stripAuthErrorParamsFromUrl(): void {
  if (typeof window === 'undefined') return;
  const search = new URLSearchParams(window.location.search);
  const rawHash = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash;
  const hash = new URLSearchParams(rawHash);

  let changed = false;
  for (const key of AUTH_ERROR_QUERY_KEYS) {
    if (search.has(key)) {
      search.delete(key);
      changed = true;
    }
    if (hash.has(key)) {
      hash.delete(key);
      changed = true;
    }
  }
  if (!changed) return;

  const nextSearch = search.toString();
  const nextHash = hash.toString();
  const cleanUrl =
    window.location.pathname +
    (nextSearch ? `?${nextSearch}` : '') +
    (nextHash ? `#${nextHash}` : '');
  window.history.replaceState({}, '', cleanUrl);
}

const STALE_SYNC_THRESHOLD_MS = 5 * 60 * 1000;

export function hasDayActivity(log?: WorkoutLog): boolean {
  if (!log) return false;
  return Boolean(
    log.completed ||
      log.stravaActivityId ||
      (log.note && log.note.trim().length > 0) ||
      log.fatigue ||
      log.rpe ||
      Object.values(log.checklist ?? {}).some(Boolean),
  );
}

export type CloudProviderId = 'intervals' | 'wahoo' | 'garmin';

export interface ProviderToastState {
  provider: CloudProviderId | 'strava';
  status: 'connected' | 'error';
}

interface BootstrapResponse {
  profile: Record<string, unknown>;
  cycles: Array<Record<string, unknown>>;
  workoutLogs: Array<Record<string, unknown>>;
  weightLogs: Array<Record<string, unknown>>;
  ftpLogs: Array<Record<string, unknown>>;
  rideActivities?: Array<Record<string, unknown>>;
  wellnessLogs?: Array<Record<string, unknown>>;
  integrations?: Partial<IntegrationsState>;
  stravaConnected: boolean;
  stravaLastSyncedAt: string | null;
  stravaOAuthEnabled?: boolean;
}

interface WattFlowContextValue {
  data: WattFlowDataV2;
  authMode: AuthMode;
  authError: AuthErrorCode | null;
  cloudLoading: boolean;
  syncing: boolean;
  todayIso: string;
  sessionEmail: string | null;
  activeCycle: CycleRecord;
  weeks: PlannedWeek[];
  allDaysMap: Map<DayKey, PlannedDay>;
  latestFtp: number | null;
  currentWeightKg: number;
  completedRidesCount: number;
  totalRidesCount: number;
  completionPercent: number;
  weeklyStreak: number;
  diagnostics: DiagnosticSummary;
  stravaToast: string | null;
  providerToast: ProviderToastState | null;
  enterGuestMode: () => void;
  openAuthGate: () => void;
  clearAuthError: () => void;
  signOutCloud: () => Promise<void>;
  setActiveCycle: (cycleId: string) => void;
  createNewCycle: (params: {
    type: CycleType;
    startDate: string;
    targetWeightKg: number;
    nameVi?: string;
    nameEn?: string;
  }) => void;
  completeOnboarding: (params: {
    profilePatch: Partial<UserProfile>;
    currentWeightKg: number;
    targetWeightKg: number;
    cycleType: CycleType;
    startDate: string;
  }) => Promise<void>;
  getLog: (workoutDate: string) => WorkoutLog;
  toggleWorkoutComplete: (workoutDate: string) => void;
  updateWorkoutLog: (workoutDate: string, patch: Partial<WorkoutLog>) => void;
  toggleChecklistItem: (workoutDate: string, itemKey: string) => void;
  swapWeekDays: (weekNumber: number, fromDay: DayOfWeekIndex, toDay: DayOfWeekIndex) => void;
  undoWeekSwap: (weekNumber: number) => void;
  setRainOverride: (workoutDate: string, mode: RainOverrideMode | null) => void;
  importWorkoutsToCycle: (entries: ImportedWorkoutOverride[]) => number;
  clearImportedWorkout: (workoutDate: string) => void;
  clearAllImportedWorkouts: (scope?: 'external' | 'all') => void;
  pullCalendarFromIntervals: (
    daysBack?: number,
    daysAhead?: number,
  ) => Promise<{ ok: boolean; importedCount?: number; error?: string }>;
  pushSingleWorkoutToIntervals: (workout: {
    date: string;
    name: string;
    description?: string;
    isIndoor: boolean;
    durationMin: number;
    blocks: WorkoutBlock[];
  }) => Promise<{ ok: boolean; error?: string }>;
  addFtpEntry: (entry: Omit<FtpEntry, 'id'>) => void;
  deleteFtpEntry: (id: string) => void;
  addWeightEntry: (entry: Omit<WeightEntry, 'id'>) => void;
  deleteWeightEntry: (id: string) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  connectStrava: () => Promise<{ ok: boolean; error?: string }>;
  syncStravaNow: () => Promise<{ ok: boolean; syncedCount?: number; error?: string }>;
  connectIntervals: (
    personalToken: string,
    athleteId?: string,
  ) => Promise<{ ok: boolean; athleteName?: string; error?: string }>;
  startProviderOAuth: (provider: CloudProviderId) => Promise<{ ok: boolean; error?: string }>;
  syncProviderNow: (
    provider: 'intervals' | 'wahoo',
  ) => Promise<{ ok: boolean; syncedActivities?: number; syncedWellness?: number; error?: string }>;
  pushPlanToProvider: (
    provider: CloudProviderId,
    daysAhead?: number,
  ) => Promise<{ ok: boolean; pushedCount?: number; error?: string }>;
  disconnectProvider: (provider: CloudProviderId) => Promise<{ ok: boolean; error?: string }>;
  importRideActivities: (incoming: RideActivity[]) => {
    addedCount: number;
    replacedCount: number;
    skippedDuplicates: number;
  };
  deleteRideActivity: (id: string) => void;
  clearStravaToast: () => void;
  clearProviderToast: () => void;
  exportBackupJson: (lang: Language) => void;
  importBackupJson: (rawText: string) => { ok: true; lang?: Language } | { ok: false };
  resetAllData: () => void;
}

const WattFlowContext = createContext<WattFlowContextValue | null>(null);

function readLocalTrainingPrefsFallback(targetEmail?: string): ReturnType<typeof parseTrainingPrefs> {
  try {
    const raw = localStorage.getItem(V2_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_TRAINING_PREFS };
    const parsed = sanitizeV2Data(JSON.parse(raw));
    if (!parsed) return { ...DEFAULT_TRAINING_PREFS };
    const localEmail = parsed.profile.email?.trim().toLowerCase();
    const cloudEmail = targetEmail?.trim().toLowerCase();
    if (!localEmail || !cloudEmail || localEmail !== cloudEmail) {
      return { ...DEFAULT_TRAINING_PREFS };
    }
    return serializeTrainingPrefs(parsed.profile);
  } catch {
    return { ...DEFAULT_TRAINING_PREFS };
  }
}

function readLocalActivitiesFallback(targetEmail?: string): RideActivity[] {
  try {
    const raw = localStorage.getItem(V2_STORAGE_KEY);
    if (!raw) return [];
    const parsed = sanitizeV2Data(JSON.parse(raw));
    if (!parsed) return [];
    const localEmail = parsed.profile.email?.trim().toLowerCase();
    const cloudEmail = targetEmail?.trim().toLowerCase();
    if (localEmail && cloudEmail && localEmail !== cloudEmail) {
      return [];
    }
    return sanitizeRideActivities(parsed.activities ?? []);
  } catch {
    return [];
  }
}

function mapDbRideActivityRow(row: Record<string, unknown>): RideActivity | null {
  if (!row || typeof row.id !== 'string' || typeof row.workout_date !== 'string') return null;
  const source = String(row.source || 'fit_file') as RideActivity['source'];
  return {
    id: row.id,
    source,
    externalId: typeof row.external_id === 'string' ? row.external_id : undefined,
    name: typeof row.name === 'string' ? row.name : 'Ride',
    startTimeIso:
      typeof row.start_time_iso === 'string' ? row.start_time_iso : `${row.workout_date}T06:00:00Z`,
    workoutDate: row.workout_date,
    isIndoor: Boolean(row.is_indoor),
    durationSec: Number(row.duration_sec) || 0,
    movingSec: Number(row.moving_sec) || 0,
    distanceKm: row.distance_km != null ? Number(row.distance_km) : null,
    elevationGainM: row.elevation_gain_m != null ? Number(row.elevation_gain_m) : null,
    avgWatts: row.avg_watts != null ? Number(row.avg_watts) : null,
    normalizedPower: row.normalized_power != null ? Number(row.normalized_power) : null,
    maxWatts: row.max_watts != null ? Number(row.max_watts) : null,
    hasPowerMeter: Boolean(row.has_power_meter),
    kilojoules: row.kilojoules != null ? Number(row.kilojoules) : null,
    avgHr: row.avg_hr != null ? Number(row.avg_hr) : null,
    maxHr: row.max_hr != null ? Number(row.max_hr) : null,
    avgCadence: row.avg_cadence != null ? Number(row.avg_cadence) : null,
    tss: row.tss != null ? Number(row.tss) : null,
    tssSource:
      row.tss_source === 'power' || row.tss_source === 'hr_trimp' || row.tss_source === 'srpe'
        ? row.tss_source
        : 'estimated',
    intensityFactor: row.intensity_factor != null ? Number(row.intensity_factor) : null,
    variabilityIndex: row.variability_index != null ? Number(row.variability_index) : null,
    efficiencyFactor: row.efficiency_factor != null ? Number(row.efficiency_factor) : null,
    aerobicDecouplingPct:
      row.aerobic_decoupling_pct != null ? Number(row.aerobic_decoupling_pct) : null,
    peaks:
      row.peaks_json && typeof row.peaks_json === 'object'
        ? (row.peaks_json as RideActivity['peaks'])
        : undefined,
    powerZoneSec:
      row.power_zone_sec_json && typeof row.power_zone_sec_json === 'object'
        ? (row.power_zone_sec_json as RideActivity['powerZoneSec'])
        : undefined,
    physZoneSec:
      row.phys_zone_sec_json && typeof row.phys_zone_sec_json === 'object'
        ? (row.phys_zone_sec_json as RideActivity['physZoneSec'])
        : undefined,
  };
}

function mapDbWellnessRow(row: Record<string, unknown>): WellnessEntry | null {
  if (!row || typeof row.log_date !== 'string') return null;
  return {
    date: row.log_date,
    restingHr: row.resting_hr != null ? Number(row.resting_hr) : null,
    hrvRmssd: row.hrv_rmssd != null ? Number(row.hrv_rmssd) : null,
    sleepSec: row.sleep_sec != null ? Number(row.sleep_sec) : null,
    sleepScore: row.sleep_score != null ? Number(row.sleep_score) : null,
    readinessScore: row.readiness_score != null ? Number(row.readiness_score) : null,
    source: row.source === 'garmin' || row.source === 'manual' ? row.source : 'intervals',
  };
}

function mapBootstrapIntegrations(raw: unknown): IntegrationsState {
  const obj = raw && typeof raw === 'object' ? (raw as Partial<IntegrationsState>) : {};
  return {
    intervals: { ...DEFAULT_INTEGRATIONS_STATE.intervals, ...(obj.intervals ?? {}) },
    wahoo: { ...DEFAULT_INTEGRATIONS_STATE.wahoo, ...(obj.wahoo ?? {}) },
    garmin: { ...DEFAULT_INTEGRATIONS_STATE.garmin, ...(obj.garmin ?? {}) },
  };
}

function mapBootstrapToV2(
  res: BootstrapResponse,
  fallbackEmail?: string,
  prevLogs?: Record<string, WorkoutLog>,
  prevActivities?: RideActivity[],
): WattFlowDataV2 {
  const p = res.profile;
  const resolvedEmail = (p.email as string) || fallbackEmail;
  const hasRemotePrefs =
    Boolean(p.training_prefs_json) &&
    typeof p.training_prefs_json === 'object' &&
    !Array.isArray(p.training_prefs_json) &&
    Object.keys(p.training_prefs_json as Record<string, unknown>).length > 0;
  const localPrefsFallback = readLocalTrainingPrefsFallback(resolvedEmail);
  const prefs = hasRemotePrefs
    ? parseTrainingPrefs(p.training_prefs_json, localPrefsFallback)
    : localPrefsFallback;

  const profile: UserProfile = {
    email: resolvedEmail,
    gender: p.gender === 'female' ? 'female' : 'male',
    heightCm: Number(p.height_cm) || 175,
    birthYear: Number(p.birth_year) || 1999,
    maxHr: Number(p.max_hr) || 191,
    ...prefs,
    sensorTier:
      p.sensor_tier === 'rpe' || p.sensor_tier === 'hr' ? p.sensor_tier : 'power',
    rideMode:
      p.ride_mode === 'indoor' || p.ride_mode === 'outdoor' ? p.ride_mode : 'hybrid',
    indoorApp:
      p.indoor_app === 'Zwift' ||
      p.indoor_app === 'Rouvy' ||
      p.indoor_app === 'TrainerRoad' ||
      p.indoor_app === 'BikeComputer'
        ? p.indoor_app
        : 'MyWhoosh',
    bikeInfo: (p.bike_info as string) ?? '',
    trainerInfo: (p.trainer_info as string) ?? '',
    computerInfo: (p.computer_info as string) ?? '',
    weeklyDays: Array.isArray(p.weekly_days_json)
      ? (p.weekly_days_json as DayOfWeekIndex[])
      : [1, 2, 4, 6, 7],
    clusterHybrid: Boolean(p.cluster_hybrid ?? true),
    preferredLang: p.preferred_lang === 'en' ? 'en' : 'vi',
    onboarded: Boolean(p.onboarded),
  };

  const cycles: CycleRecord[] = (res.cycles || []).map((c) => {
    const rawSwaps = (c.custom_swaps_json as CycleRecord['customSwaps']) ?? {
      swappedPairs: [],
      rainOverrides: {},
    };
    const sanitizedImported = sanitizeImportedWorkouts(rawSwaps.importedWorkouts);
    const cleanSwaps: CycleRecord['customSwaps'] = {
      swappedPairs: Array.isArray(rawSwaps.swappedPairs) ? rawSwaps.swappedPairs : [],
      rainOverrides:
        rawSwaps.rainOverrides && typeof rawSwaps.rainOverrides === 'object'
          ? rawSwaps.rainOverrides
          : {},
      ...(rawSwaps.cycleTypeOverride ? { cycleTypeOverride: rawSwaps.cycleTypeOverride } : {}),
      ...(Object.keys(sanitizedImported).length > 0
        ? { importedWorkouts: sanitizedImported }
        : {}),
    };
    const override = cleanSwaps.cycleTypeOverride;
    const resolvedType = VALID_CYCLE_TYPES.includes(override as CycleType)
      ? (override as CycleType)
      : (c.type as CycleType);
    return {
      id: String(c.id),
      nameVi: String(c.name_vi),
      nameEn: String(c.name_en),
      type: resolvedType,
      startDate: String(c.start_date),
      totalWeeks: Number(c.total_weeks) || 16,
      isRepeating: Boolean(c.is_repeating),
      startWeightKg: Number(c.start_weight) || 70,
      targetWeightKg: Number(c.target_weight) || 66,
      status: (c.status as CycleRecord['status']) || 'active',
      customSwaps: cleanSwaps,
      summary: c.summary_json as CycleRecord['summary'] | undefined,
    };
  });

  if (cycles.length === 0) {
    cycles.push(
      createCycleRecord({
        id: 'pending-season',
        type: 'base_cut_16w',
        startDate: getTodayVN(),
        startWeightKg: 70,
        targetWeightKg: 66,
      }),
    );
  }

  const activeCycle = cycles.find((c) => c.status === 'active') ?? cycles[0];
  const logs: Record<string, WorkoutLog> = {};
  for (const row of res.workoutLogs || []) {
    const cid = String(row.cycle_id);
    const date = String(row.workout_date);
    const logKey = makeLogKey(cid, date);
    const rpeVal = row.rpe ? Number(row.rpe) : undefined;
    logs[logKey] = {
      id: String(row.id),
      cycleId: cid,
      workoutDate: date,
      completed: Boolean(row.completed),
      fatigue:
        rpeVal && rpeVal >= 1 && rpeVal <= 5
          ? (rpeVal as 1 | 2 | 3 | 4 | 5)
          : undefined,
      rpe: rpeVal,
      note: (row.notes as string) || undefined,
      checklist: prevLogs?.[logKey]?.checklist ?? {},
      stravaActivityId: row.strava_activity_id ? Number(row.strava_activity_id) : null,
      durationMin: row.duration_min ? Number(row.duration_min) : null,
      distanceKm: row.distance_km ? Number(row.distance_km) : null,
      avgHr: row.avg_hr ? Number(row.avg_hr) : null,
      avgWatts: row.avg_watts ? Number(row.avg_watts) : null,
      calories: row.calories ? Number(row.calories) : null,
    };
  }

  const weightHistory: WeightEntry[] = (res.weightLogs || []).map((w) => ({
    id: String(w.id),
    date: String(w.log_date),
    weightKg: Number(w.weight_kg),
  }));

  const ftpHistory: FtpEntry[] = (res.ftpLogs || []).map((f) => ({
    id: String(f.id),
    date: String(f.log_date),
    watts: Number(f.ftp_watts),
    labelKey: 'custom',
  }));

  const localActs = sanitizeRideActivities(
    prevActivities && prevActivities.length > 0
      ? prevActivities
      : readLocalActivitiesFallback(resolvedEmail),
  );
  const cloudActs = sanitizeRideActivities(
    (res.rideActivities ?? [])
      .map((r) => mapDbRideActivityRow(r))
      .filter((r): r is RideActivity => r !== null),
  );
  const mergedActivities = deduplicateActivities(localActs, cloudActs).merged;

  const cloudWellness = sanitizeWellnessHistory(
    (res.wellnessLogs ?? [])
      .map((w) => mapDbWellnessRow(w))
      .filter((w): w is WellnessEntry => w !== null),
  );

  return {
    version: 2,
    profile,
    cycles,
    activeCycleId: activeCycle.id,
    logs,
    ftpHistory,
    weightHistory,
    activities: mergedActivities,
    wellnessHistory: cloudWellness,
    integrations: mapBootstrapIntegrations(res.integrations),
    stravaConnected: Boolean(res.stravaConnected),
    stravaLastSyncedAt: res.stravaLastSyncedAt ?? null,
    stravaOAuthEnabled: res.stravaOAuthEnabled ?? true,
  };
}

export function WattFlowProvider({ children }: { children: ReactNode }) {
  const initialLocal = useMemo(() => loadInitialLocalState(), []);
  const initialAuthUrl = useMemo(() => readInitialAuthUrlState(), []);
  const initialCloudMeta = useMemo(() => readCloudCacheMeta(), []);
  const initialHasSessionHint = useMemo(
    () => isSupabaseConfigured && hasCachedSupabaseSessionHint(),
    [],
  );
  const canInstantBootCloud = Boolean(
    initialLocal.hasExistingLocalData &&
      initialCloudMeta?.userId &&
      initialHasSessionHint &&
      !initialAuthUrl.errorCode,
  );

  const [data, setData] = useState<WattFlowDataV2>(initialLocal.data);
  const [authMode, setAuthMode] = useState<AuthMode>(() => {
    if (initialAuthUrl.errorCode) {
      return 'auth_gate';
    }
    if (canInstantBootCloud) {
      return 'cloud';
    }
    if (initialLocal.hasExistingLocalData || initialLocal.isGuestFlagged) {
      return 'guest';
    }
    return 'auth_gate';
  });
  const [session, setSession] = useState<Session | null>(null);
  const [cloudLoading, setCloudLoading] = useState<boolean>(() =>
    Boolean(
      isSupabaseConfigured &&
        initialAuthUrl.hasCallbackToken &&
        !initialAuthUrl.errorCode &&
        !canInstantBootCloud,
    ),
  );
  const [authError, setAuthError] = useState<AuthErrorCode | null>(
    initialAuthUrl.errorCode,
  );
  const [syncing, setSyncing] = useState<boolean>(false);
  const [todayIso, setTodayIso] = useState<string>(getTodayVN);
  const [stravaToast, setStravaToast] = useState<string | null>(null);
  const [providerToast, setProviderToast] = useState<ProviderToastState | null>(null);

  const bootstrappedUserIdRef = useRef<string | null>(null);
  const bootstrapInFlightUserIdRef = useRef<string | null>(null);
  const bootstrapReqIdRef = useRef<number>(0);
  const bootstrapControllerRef = useRef<AbortController | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const lastSyncedAtRef = useRef<number>(initialCloudMeta?.lastSyncedAt ?? 0);
  const pendingStravaReturnRef = useRef<boolean>(false);
  const stravaConnectedRef = useRef<boolean>(initialLocal.data.stravaConnected);
  const signingOutRef = useRef<boolean>(false);
  const sessionRef = useRef<Session | null>(null);
  const dataRef = useRef<WattFlowDataV2>(data);
  const localMutationVersionRef = useRef<number>(0);
  const todayIsoRef = useRef<string>(todayIso);
  const hasExistingLocalRef = useRef<boolean>(initialLocal.hasExistingLocalData);
  const authModeRef = useRef<AuthMode>(authMode);
  const pendingCloudTasksRef = useRef<Array<(userId: string) => Promise<void>>>([]);

  dataRef.current = data;
  todayIsoRef.current = todayIso;
  authModeRef.current = authMode;
  stravaConnectedRef.current = data.stravaConnected;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      bootstrapReqIdRef.current += 1;
      bootstrapControllerRef.current?.abort();
      bootstrapControllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (initialAuthUrl.errorCode) {
      stripAuthErrorParamsFromUrl();
    }
  }, [initialAuthUrl.errorCode]);

  // Persist local v2 mirror cleanly without polluting unauthenticated auth_gate boots
  useEffect(() => {
    if (authMode === 'auth_gate' && !hasExistingLocalRef.current) return;
    try {
      localStorage.setItem(V2_STORAGE_KEY, JSON.stringify(data));
      hasExistingLocalRef.current = true;
    } catch {
      // Ignore storage quota errors
    }
  }, [data, authMode]);

  // Detect Strava / Cloud Provider OAuth return query parameter and normalize to /progress/settings
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    let handled = false;
    const stravaStatus = params.get('strava');
    if (stravaStatus === 'connected' || stravaStatus === 'error') {
      if (stravaStatus === 'connected') {
        setData((prev) => ({ ...prev, stravaConnected: true }));
      }
      setStravaToast(stravaStatus);
      setProviderToast({ provider: 'strava', status: stravaStatus });
      params.delete('strava');
      handled = true;
    }
    for (const pid of ['intervals', 'wahoo', 'garmin'] as const) {
      const val = params.get(pid);
      if (val === 'connected' || val === 'error') {
        if (val === 'connected') {
          setData((prev) => ({
            ...prev,
            integrations: {
              ...(prev.integrations ?? DEFAULT_INTEGRATIONS_STATE),
              [pid]: {
                ...(prev.integrations?.[pid] ?? DEFAULT_INTEGRATIONS_STATE[pid]),
                connected: true,
              },
            },
          }));
        }
        setProviderToast({ provider: pid, status: val });
        params.delete(pid);
        handled = true;
      }
    }
    if (handled) {
      const cleanUrl =
        '/progress/settings' +
        (params.toString() ? `?${params.toString()}` : '');
      window.history.replaceState({}, '', cleanUrl);
    }
  }, []);

  const bootstrapCloudUser = useCallback(
    async (
      activeSession: Session,
      options?: { force?: boolean; background?: boolean },
    ): Promise<WattFlowDataV2 | null> => {
      const userId = activeSession.user.id;
      if (bootstrapInFlightUserIdRef.current === userId) {
        return null;
      }
      if (!options?.force && bootstrappedUserIdRef.current === userId) {
        setAuthMode('cloud');
        if (!options?.background) setCloudLoading(false);
        return null;
      }

      const meta = readCloudCacheMeta();
      const hasMatchingLocalCache = Boolean(
        meta?.userId === userId &&
          (hasExistingLocalRef.current || bootstrappedUserIdRef.current === userId),
      );
      const useBackground = Boolean(options?.background || hasMatchingLocalCache);

      const reqId = ++bootstrapReqIdRef.current;
      bootstrapInFlightUserIdRef.current = userId;
      if (useBackground) {
        setAuthMode('cloud');
        setCloudLoading(false);
        setSyncing(true);
      } else {
        setCloudLoading(true);
      }

      bootstrapControllerRef.current?.abort();
      const controller = new AbortController();
      bootstrapControllerRef.current = controller;
      const timeoutId = globalThis.setTimeout(() => controller.abort(), 15000);

      let preSessionSyncFailed = false;
      if (pendingCloudTasksRef.current.length > 0) {
        const queued = pendingCloudTasksRef.current.splice(0);
        const results = await Promise.allSettled(queued.map((fn) => fn(userId)));
        preSessionSyncFailed = results.some((r) => r.status === 'rejected');
        if (
          signingOutRef.current ||
          !isMountedRef.current ||
          reqId !== bootstrapReqIdRef.current
        ) {
          globalThis.clearTimeout(timeoutId);
          return null;
        }
      }

      const mutationVersionAtStart = localMutationVersionRef.current;

      try {
        let resp = await fetch('/api/bootstrap', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${activeSession.access_token}`,
          },
          body: JSON.stringify({}),
          signal: controller.signal,
        });
        if (resp.status === 401) {
          const client = getSupabaseClient();
          if (client) {
            const { data: refreshed } = await client.auth.getSession();
            const freshSession = refreshed.session;
            if (
              freshSession?.access_token &&
              freshSession.access_token !== activeSession.access_token &&
              !signingOutRef.current &&
              isMountedRef.current &&
              reqId === bootstrapReqIdRef.current
            ) {
              sessionRef.current = freshSession;
              setSession(freshSession);
              resp = await fetch('/api/bootstrap', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${freshSession.access_token}`,
                },
                body: JSON.stringify({}),
                signal: controller.signal,
              });
            }
          }
        }
        if (!resp.ok) throw new Error('Bootstrap failed');
        const json = (await resp.json()) as BootstrapResponse;
        if (
          signingOutRef.current ||
          !isMountedRef.current ||
          reqId !== bootstrapReqIdRef.current
        ) {
          return null;
        }
        const mapped = mapBootstrapToV2(
          json,
          activeSession.user.email,
          hasMatchingLocalCache ? dataRef.current.logs : undefined,
          hasMatchingLocalCache ? dataRef.current.activities : undefined,
        );

        if (
          !preSessionSyncFailed &&
          localMutationVersionRef.current === mutationVersionAtStart
        ) {
          setData((prev) => {
            const mergedLogs: Record<string, WorkoutLog> = {};
            for (const [k, log] of Object.entries(mapped.logs)) {
              const prevChecklist = prev.logs[k]?.checklist;
              mergedLogs[k] = prevChecklist ? { ...log, checklist: prevChecklist } : log;
            }
            const keepActiveCycle = mapped.cycles.some(
              (c) => c.id === prev.activeCycleId,
            );
            const mergedActivities = deduplicateActivities(
              sanitizeRideActivities(prev.activities ?? []),
              mapped.activities ?? [],
            ).merged;
            return {
              ...mapped,
              activeCycleId: keepActiveCycle ? prev.activeCycleId : mapped.activeCycleId,
              logs: mergedLogs,
              activities: mergedActivities,
            };
          });
        } else {
          setData((prev) => ({
            ...prev,
            integrations: mapped.integrations,
            wellnessHistory:
              (mapped.wellnessHistory?.length ?? 0) > 0
                ? mapped.wellnessHistory
                : prev.wellnessHistory,
            stravaConnected: mapped.stravaConnected,
            stravaLastSyncedAt: mapped.stravaLastSyncedAt,
            stravaOAuthEnabled: mapped.stravaOAuthEnabled,
          }));
        }

        const now = Date.now();
        lastSyncedAtRef.current = now;
        bootstrappedUserIdRef.current = userId;
        hasExistingLocalRef.current = true;
        writeCloudCacheMeta({
          userId,
          email: activeSession.user.email,
          lastSyncedAt: now,
        });
        setAuthMode('cloud');
        return mapped;
      } catch {
        if (
          signingOutRef.current ||
          !isMountedRef.current ||
          reqId !== bootstrapReqIdRef.current
        ) {
          return null;
        }
        // Fallback safely without dropping user session
        setAuthMode('cloud');
        return null;
      } finally {
        globalThis.clearTimeout(timeoutId);
        if (bootstrapControllerRef.current === controller) {
          bootstrapControllerRef.current = null;
        }
        if (
          reqId === bootstrapReqIdRef.current &&
          bootstrapInFlightUserIdRef.current === userId
        ) {
          bootstrapInFlightUserIdRef.current = null;
        }
        if (isMountedRef.current && reqId === bootstrapReqIdRef.current) {
          setCloudLoading(false);
          setSyncing(false);
        }
      }
    },
    [],
  );

  // Listen to Supabase Auth state when configured (single INITIAL_SESSION + auth change stream)
  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) return;
    let mounted = true;
    const stallTimer =
      initialAuthUrl.hasCallbackToken &&
      !initialAuthUrl.errorCode &&
      !canInstantBootCloud
        ? globalThis.setTimeout(() => {
            if (mounted) setCloudLoading(false);
          }, 8000)
        : null;

    const { data: listener } = client.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      if (stallTimer !== null) {
        globalThis.clearTimeout(stallTimer);
      }

      sessionRef.current = nextSession;
      setSession(nextSession);

      if (nextSession) {
        try {
          localStorage.removeItem(GUEST_FLAG_KEY);
        } catch {
          // ignore
        }
        setAuthError(null);
        if (event !== 'TOKEN_REFRESHED' && event !== 'USER_UPDATED') {
          void bootstrapCloudUser(nextSession);
        }
      } else {
        bootstrapReqIdRef.current += 1;
        bootstrapControllerRef.current?.abort();
        bootstrapControllerRef.current = null;
        bootstrappedUserIdRef.current = null;
        bootstrapInFlightUserIdRef.current = null;
        lastSyncedAtRef.current = 0;
        pendingStravaReturnRef.current = false;
        sessionRef.current = null;
        setCloudLoading(false);
        setSyncing(false);
        clearCloudCacheMeta();

        let guestPreferred = false;
        try {
          guestPreferred = localStorage.getItem(GUEST_FLAG_KEY) === '1';
        } catch {
          // ignore
        }

        if (event === 'SIGNED_OUT') {
          pendingCloudTasksRef.current = [];
          if (!guestPreferred) {
            clearLocalUserData();
            clearPersistedUiState();
            clearPersistedTimer();
            hasExistingLocalRef.current = false;
            setData(createDefaultGuestData());
          }
          setAuthMode(guestPreferred ? 'guest' : 'auth_gate');
        } else if (event === 'INITIAL_SESSION') {
          pendingCloudTasksRef.current = [];
          if (canInstantBootCloud && !guestPreferred) {
            clearLocalUserData();
            clearPersistedUiState();
            clearPersistedTimer();
            hasExistingLocalRef.current = false;
            setData(createDefaultGuestData());
            setAuthMode('auth_gate');
          } else if (
            initialAuthUrl.errorCode ||
            (!guestPreferred && !initialLocal.hasExistingLocalData)
          ) {
            setAuthMode('auth_gate');
          }
        }
      }
    });

    return () => {
      mounted = false;
      if (stallTimer !== null) {
        globalThis.clearTimeout(stallTimer);
      }
      listener.subscription.unsubscribe();
    };
  }, [
    bootstrapCloudUser,
    canInstantBootCloud,
    initialAuthUrl.errorCode,
    initialAuthUrl.hasCallbackToken,
    initialLocal.hasExistingLocalData,
  ]);

  // Silent foreground wake-up: advance VN date at midnight, refresh Strava return, and revalidate stale cloud state
  useEffect(() => {
    const handleVisibilityChange = async () => {
      if (document.visibilityState !== 'visible' || signingOutRef.current) return;

      const nextToday = getTodayVN();
      if (nextToday !== todayIsoRef.current) {
        todayIsoRef.current = nextToday;
        setTodayIso(nextToday);
      }

      const client = getSupabaseClient();
      if (!client || !isSupabaseConfigured) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

      const forceForStrava = pendingStravaReturnRef.current;
      const isStale = Date.now() - lastSyncedAtRef.current > STALE_SYNC_THRESHOLD_MS;
      if (!forceForStrava && !isStale) return;

      const reqIdBefore = bootstrapReqIdRef.current;
      try {
        let activeSession = sessionRef.current;
        const tokenExpiresSoon =
          typeof activeSession?.expires_at === 'number' &&
          activeSession.expires_at * 1000 - Date.now() < 60_000;
        if (!activeSession || forceForStrava || tokenExpiresSoon) {
          const { data: sessionData } = await client.auth.getSession();
          activeSession = sessionData.session;
          if (
            !activeSession ||
            signingOutRef.current ||
            reqIdBefore !== bootstrapReqIdRef.current ||
            !isMountedRef.current
          ) {
            return;
          }
          sessionRef.current = activeSession;
          setSession(activeSession);
        }

        const wasConnected = stravaConnectedRef.current;
        const hydrated = await bootstrapCloudUser(activeSession, {
          force: true,
          background: true,
        });
        if (forceForStrava && !signingOutRef.current && isMountedRef.current) {
          pendingStravaReturnRef.current = false;
          if (!wasConnected && hydrated?.stravaConnected) {
            setStravaToast('connected');
          }
        }
      } catch {
        // Ignore transient session lookup errors on foreground resume
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [bootstrapCloudUser]);

  const activeCycle = useMemo<CycleRecord>(() => {
    return (
      data.cycles.find((c) => c.id === data.activeCycleId) ??
      data.cycles[0] ??
      createCycleRecord({
        id: 'fallback',
        type: 'base_cut_16w',
        startDate: getTodayVN(),
        startWeightKg: 70,
        targetWeightKg: 66,
      })
    );
  }, [data.cycles, data.activeCycleId]);

  const weeks = useMemo(
    () => generateCycle(data.profile, activeCycle, todayIso),
    [data.profile, activeCycle, todayIso],
  );

  const allDaysMap = useMemo(() => {
    const map = new Map<DayKey, PlannedDay>();
    for (const w of weeks) {
      for (const d of w.days) map.set(d.dayKey, d);
    }
    return map;
  }, [weeks]);

  const latestFtp = useMemo(() => {
    if (data.ftpHistory.length === 0) return null;
    const sorted = [...data.ftpHistory].sort((a, b) => a.date.localeCompare(b.date));
    return sorted[sorted.length - 1].watts;
  }, [data.ftpHistory]);

  const currentWeightKg = useMemo(() => {
    if (data.weightHistory.length === 0) return activeCycle.startWeightKg;
    const sorted = [...data.weightHistory].sort((a, b) => a.date.localeCompare(b.date));
    return sorted[sorted.length - 1].weightKg;
  }, [data.weightHistory, activeCycle.startWeightKg]);

  const { completedRidesCount, totalRidesCount, completionPercent } = useMemo(() => {
    let total = 0;
    let done = 0;
    for (const w of weeks) {
      for (const d of w.days) {
        if (d.type !== 'rest') {
          total += 1;
          if (data.logs[makeLogKey(activeCycle.id, d.date)]?.completed) {
            done += 1;
          }
        }
      }
    }
    return {
      completedRidesCount: done,
      totalRidesCount: total,
      completionPercent: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  }, [weeks, data.logs, activeCycle.id]);

  const weeklyStreak = useMemo(
    () => computeWeeklyStreak(weeks, data.logs, activeCycle.id, todayIso),
    [weeks, data.logs, activeCycle.id, todayIso],
  );

  const diagnostics = useMemo(
    () =>
      runRiderDiagnostics({
        activities: data.activities ?? [],
        wellnessHistory: data.wellnessHistory ?? [],
        logs: data.logs,
        weeks,
        profile: data.profile,
        latestFtp,
        currentWeightKg,
        activeCycle,
        todayIso,
      }),
    [
      data.activities,
      data.wellnessHistory,
      data.logs,
      weeks,
      data.profile,
      latestFtp,
      currentWeightKg,
      activeCycle,
      todayIso,
    ],
  );

  // Cloud DB sync helper (queues writes during pre-session instant-boot window, otherwise fires directly)
  const syncSupabaseRow = useCallback(
    async (task: (userId: string) => Promise<void>) => {
      const client = getSupabaseClient();
      if (!client || !isSupabaseConfigured) return;
      const userId = session?.user?.id ?? sessionRef.current?.user?.id;
      if (!userId) {
        if (authModeRef.current === 'cloud') {
          pendingCloudTasksRef.current.push(task);
        }
        return;
      }
      try {
        await task(userId);
      } catch {
        // Offline / transient network errors keep local optimistic state intact
      }
    },
    [session],
  );

  const enterGuestMode = useCallback(() => {
    try {
      localStorage.setItem(GUEST_FLAG_KEY, '1');
    } catch {
      // ignore
    }
    setAuthError(null);
    setAuthMode('guest');
  }, []);

  const openAuthGate = useCallback(() => {
    setAuthError(null);
    setAuthMode('auth_gate');
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const signOutCloud = useCallback(async () => {
    signingOutRef.current = true;
    bootstrapReqIdRef.current += 1;
    bootstrapControllerRef.current?.abort();
    bootstrapControllerRef.current = null;
    bootstrappedUserIdRef.current = null;
    bootstrapInFlightUserIdRef.current = null;
    lastSyncedAtRef.current = 0;
    pendingStravaReturnRef.current = false;
    sessionRef.current = null;
    hasExistingLocalRef.current = false;
    pendingCloudTasksRef.current = [];
    setCloudLoading(false);
    try {
      localStorage.removeItem(GUEST_FLAG_KEY);
    } catch {
      // ignore
    }
    const client = getSupabaseClient();
    try {
      if (client) {
        try {
          const { error } = await client.auth.signOut();
          if (error) {
            await client.auth.signOut({ scope: 'local' }).catch(() => {});
          }
        } catch {
          await client.auth.signOut({ scope: 'local' }).catch(() => {});
        }
      }
    } finally {
      signingOutRef.current = false;
      hasExistingLocalRef.current = false;
      clearLocalUserData();
      clearPersistedUiState();
      clearPersistedTimer();
      setData(createDefaultGuestData());
      setAuthError(null);
      setSession(null);
      setSyncing(false);
      setCloudLoading(false);
      setAuthMode('auth_gate');
    }
  }, []);

  const getLog = useCallback(
    (workoutDate: string): WorkoutLog => {
      const key = makeLogKey(activeCycle.id, workoutDate);
      return (
        data.logs[key] ?? {
          cycleId: activeCycle.id,
          workoutDate,
          completed: false,
          checklist: {},
        }
      );
    },
    [data.logs, activeCycle.id],
  );

  const upsertLogLocalAndCloud = useCallback(
    (workoutDate: string, nextLog: WorkoutLog) => {
      localMutationVersionRef.current += 1;
      const key = makeLogKey(activeCycle.id, workoutDate);
      setData((prev) => ({
        ...prev,
        logs: { ...prev.logs, [key]: nextLog },
      }));
      syncSupabaseRow(async (userId) => {
        const client = getSupabaseClient()!;
        await client.from('workout_logs').upsert(
          {
            user_id: userId,
            cycle_id: activeCycle.id,
            workout_date: workoutDate,
            completed: nextLog.completed,
            rpe: nextLog.fatigue ?? nextLog.rpe ?? null,
            notes: nextLog.note ?? null,
          },
          { onConflict: 'user_id,cycle_id,workout_date' },
        );
      });
    },
    [activeCycle.id, syncSupabaseRow],
  );

  const toggleWorkoutComplete = useCallback(
    (workoutDate: string) => {
      const cur = getLog(workoutDate);
      const nextCompleted = !cur.completed;
      upsertLogLocalAndCloud(workoutDate, {
        ...cur,
        completed: nextCompleted,
        completedAt: nextCompleted ? new Date().toISOString() : undefined,
      });
    },
    [getLog, upsertLogLocalAndCloud],
  );

  const updateWorkoutLog = useCallback(
    (workoutDate: string, patch: Partial<WorkoutLog>) => {
      const cur = getLog(workoutDate);
      upsertLogLocalAndCloud(workoutDate, {
        ...cur,
        ...patch,
        checklist: patch.checklist ?? cur.checklist,
      });
    },
    [getLog, upsertLogLocalAndCloud],
  );

  const toggleChecklistItem = useCallback(
    (workoutDate: string, itemKey: string) => {
      const cur = getLog(workoutDate);
      const nextChecklist = {
        ...cur.checklist,
        [itemKey]: !cur.checklist[itemKey],
      };
      upsertLogLocalAndCloud(workoutDate, { ...cur, checklist: nextChecklist });
    },
    [getLog, upsertLogLocalAndCloud],
  );

  const updateCycleSwaps = useCallback(
    (updater: (prev: CycleRecord['customSwaps']) => CycleRecord['customSwaps']) => {
      localMutationVersionRef.current += 1;
      const latestData = dataRef.current;
      const targetCycle =
        latestData.cycles.find((c) => c.id === latestData.activeCycleId) ??
        latestData.cycles[0] ??
        activeCycle;
      const targetCycleId = targetCycle.id;
      const nextSwaps = updater(targetCycle.customSwaps);
      dataRef.current = {
        ...latestData,
        cycles: latestData.cycles.map((c) =>
          c.id === targetCycleId ? { ...c, customSwaps: nextSwaps } : c,
        ),
      };
      setData((prev) => ({
        ...prev,
        cycles: prev.cycles.map((c) =>
          c.id === targetCycleId ? { ...c, customSwaps: nextSwaps } : c,
        ),
      }));
      syncSupabaseRow(async (userId) => {
        const client = getSupabaseClient()!;
        await client
          .from('cycles')
          .update({ custom_swaps_json: nextSwaps })
          .eq('id', targetCycleId)
          .eq('user_id', userId);
      });
    },
    [activeCycle, syncSupabaseRow],
  );

  const swapWeekDays = useCallback(
    (weekNumber: number, fromDay: DayOfWeekIndex, toDay: DayOfWeekIndex) => {
      if (fromDay === toDay) return;
      const week = weeks.find((w) => w.weekNumber === weekNumber);
      if (!week) return;
      const fromDate = week.days.find((d) => d.dayOfWeek === fromDay)?.date;
      const toDate = week.days.find((d) => d.dayOfWeek === toDay)?.date;
      if (!fromDate || !toDate) return;
      if (
        hasDayActivity(data.logs[makeLogKey(activeCycle.id, fromDate)]) ||
        hasDayActivity(data.logs[makeLogKey(activeCycle.id, toDate)])
      ) {
        return;
      }
      updateCycleSwaps((prev) => ({
        ...prev,
        swappedPairs: [...prev.swappedPairs, { weekNumber, fromDay, toDay }],
      }));
    },
    [weeks, data.logs, activeCycle.id, updateCycleSwaps],
  );

  const undoWeekSwap = useCallback(
    (weekNumber: number) => {
      const pairs = activeCycle.customSwaps.swappedPairs.filter(
        (s) => s.weekNumber === weekNumber,
      );
      if (pairs.length === 0) return;
      const week = weeks.find((w) => w.weekNumber === weekNumber);
      if (!week) return;
      const touchesLoggedDay = pairs.some((pair) => {
        const fromDate = week.days.find((d) => d.dayOfWeek === pair.fromDay)?.date;
        const toDate = week.days.find((d) => d.dayOfWeek === pair.toDay)?.date;
        return Boolean(
          (fromDate && hasDayActivity(data.logs[makeLogKey(activeCycle.id, fromDate)])) ||
            (toDate && hasDayActivity(data.logs[makeLogKey(activeCycle.id, toDate)])),
        );
      });
      if (touchesLoggedDay) return;
      updateCycleSwaps((prev) => {
        const nextOverrides = { ...prev.rainOverrides };
        for (const pair of pairs) {
          const fDate = week.days.find((d) => d.dayOfWeek === pair.fromDay)?.date;
          const tDate = week.days.find((d) => d.dayOfWeek === pair.toDay)?.date;
          if (fDate) delete nextOverrides[fDate];
          if (tDate) delete nextOverrides[tDate];
        }
        return {
          ...prev,
          swappedPairs: prev.swappedPairs.filter((s) => s.weekNumber !== weekNumber),
          rainOverrides: nextOverrides,
        };
      });
    },
    [activeCycle.customSwaps.swappedPairs, activeCycle.id, weeks, data.logs, updateCycleSwaps],
  );

  const setRainOverride = useCallback(
    (workoutDate: string, mode: RainOverrideMode | null) => {
      updateCycleSwaps((prev) => {
        const nextOverrides = { ...prev.rainOverrides };
        if (mode === null) delete nextOverrides[workoutDate];
        else nextOverrides[workoutDate] = mode;
        return { ...prev, rainOverrides: nextOverrides };
      });
    },
    [updateCycleSwaps],
  );

  const importWorkoutsToCycle = useCallback(
    (entries: ImportedWorkoutOverride[]): number => {
      if (!Array.isArray(entries) || entries.length === 0) return 0;
      const incomingMap: Record<string, ImportedWorkoutOverride> = {};
      for (const entry of entries) {
        if (!entry?.date) continue;
        incomingMap[entry.date] = entry;
      }
      const sanitized = sanitizeImportedWorkouts(incomingMap);
      const count = Object.keys(sanitized).length;
      if (count === 0) return 0;

      updateCycleSwaps((prev) => {
        const nextRain = { ...prev.rainOverrides };
        for (const dateKey of Object.keys(sanitized)) {
          delete nextRain[dateKey];
        }
        return {
          ...prev,
          rainOverrides: nextRain,
          importedWorkouts: {
            ...(prev.importedWorkouts ?? {}),
            ...sanitized,
          },
        };
      });
      return count;
    },
    [updateCycleSwaps],
  );

  const clearImportedWorkout = useCallback(
    (workoutDate: string) => {
      updateCycleSwaps((prev) => {
        if (!prev.importedWorkouts?.[workoutDate]) return prev;
        const nextImported = { ...prev.importedWorkouts };
        delete nextImported[workoutDate];
        const nextSwaps = { ...prev };
        if (Object.keys(nextImported).length > 0) {
          nextSwaps.importedWorkouts = nextImported;
        } else {
          delete nextSwaps.importedWorkouts;
        }
        return nextSwaps;
      });
    },
    [updateCycleSwaps],
  );

  const clearAllImportedWorkouts = useCallback(
    (scope: 'external' | 'all' = 'external') => {
      updateCycleSwaps((prev) => {
        if (!prev.importedWorkouts) return prev;
        if (scope === 'all') {
          const nextSwaps = { ...prev };
          delete nextSwaps.importedWorkouts;
          return nextSwaps;
        }
        const retained: Record<string, ImportedWorkoutOverride> = {};
        for (const [k, v] of Object.entries(prev.importedWorkouts)) {
          if (v.source === 'wattflow_library') retained[k] = v;
        }
        const nextSwaps = { ...prev };
        if (Object.keys(retained).length > 0) {
          nextSwaps.importedWorkouts = retained;
        } else {
          delete nextSwaps.importedWorkouts;
        }
        return nextSwaps;
      });
    },
    [updateCycleSwaps],
  );

  const setActiveCycle = useCallback((cycleId: string) => {
    localMutationVersionRef.current += 1;
    setData((prev) => ({ ...prev, activeCycleId: cycleId }));
  }, []);

  const createNewCycle = useCallback(
    (params: {
      type: CycleType;
      startDate: string;
      targetWeightKg: number;
      nameVi?: string;
      nameEn?: string;
    }) => {
      localMutationVersionRef.current += 1;
      const runningCycle =
        data.cycles.find((c) => c.status === 'active') ?? activeCycle;
      const runningWeeks =
        runningCycle.id === activeCycle.id
          ? weeks
          : generateCycle(data.profile, runningCycle, todayIso);
      const summary = buildSeasonSummary(
        runningCycle,
        runningWeeks,
        data.logs,
        data.weightHistory,
        data.ftpHistory,
      );
      const newId =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `cycle-${Date.now()}`;
      const newCycle = createCycleRecord({
        id: newId,
        type: params.type,
        startDate: params.startDate,
        startWeightKg: currentWeightKg,
        targetWeightKg: params.targetWeightKg,
        nameVi: params.nameVi,
        nameEn: params.nameEn,
      });

      setData((prev) => ({
        ...prev,
        cycles: [
          ...prev.cycles.map((c) => {
            if (c.id === runningCycle.id) {
              return { ...c, status: 'completed' as const, summary };
            }
            if (c.status === 'active') {
              return { ...c, status: 'completed' as const };
            }
            return c;
          }),
          newCycle,
        ],
        activeCycleId: newCycle.id,
      }));

      syncSupabaseRow(async (userId) => {
        const client = getSupabaseClient()!;
        const { error: sweepErr } = await client
          .from('cycles')
          .update({ status: 'completed' })
          .eq('user_id', userId)
          .eq('status', 'active')
          .neq('id', runningCycle.id);
        if (sweepErr) throw sweepErr;
        const { error: closeErr } = await client
          .from('cycles')
          .update({ status: 'completed', summary_json: summary })
          .eq('id', runningCycle.id)
          .eq('user_id', userId);
        if (closeErr) throw closeErr;
        const { error: insertErr } = await client.from('cycles').insert({
          id: newCycle.id,
          user_id: userId,
          name_vi: newCycle.nameVi,
          name_en: newCycle.nameEn,
          type: newCycle.type,
          start_date: newCycle.startDate,
          total_weeks: newCycle.totalWeeks,
          is_repeating: newCycle.isRepeating,
          start_weight: newCycle.startWeightKg,
          target_weight: newCycle.targetWeightKg,
          status: 'active',
          custom_swaps_json: newCycle.customSwaps,
        });
        if (insertErr) {
          // Graceful fallback when live Supabase schema check constraint has not added endurance_build_12w yet
          const { error: fallbackErr } = await client.from('cycles').insert({
            id: newCycle.id,
            user_id: userId,
            name_vi: newCycle.nameVi,
            name_en: newCycle.nameEn,
            type: 'performance_12w',
            start_date: newCycle.startDate,
            total_weeks: newCycle.totalWeeks,
            is_repeating: newCycle.isRepeating,
            start_weight: newCycle.startWeightKg,
            target_weight: newCycle.targetWeightKg,
            status: 'active',
            custom_swaps_json: {
              ...newCycle.customSwaps,
              cycleTypeOverride: newCycle.type,
            },
          });
          if (fallbackErr) throw fallbackErr;
        }
      });
    },
    [
      data.cycles,
      data.profile,
      activeCycle,
      weeks,
      todayIso,
      data.logs,
      data.weightHistory,
      data.ftpHistory,
      currentWeightKg,
      syncSupabaseRow,
    ],
  );

  const completeOnboarding = useCallback(
    async (params: {
      profilePatch: Partial<UserProfile>;
      currentWeightKg: number;
      targetWeightKg: number;
      cycleType: CycleType;
      startDate: string;
    }) => {
      localMutationVersionRef.current += 1;
      const nextProfile: UserProfile = {
        ...data.profile,
        ...params.profilePatch,
        onboarded: true,
      };
      const cycleId =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `season-${Date.now()}`;
      const newCycle = createCycleRecord({
        id: cycleId,
        type: params.cycleType,
        startDate: params.startDate,
        startWeightKg: params.currentWeightKg,
        targetWeightKg: params.targetWeightKg,
      });

      const nowToday = getTodayVN();
      const initialWeightDate = params.startDate > nowToday ? nowToday : params.startDate;
      const weightEntry: WeightEntry = {
        id: 'initial',
        date: initialWeightDate,
        weightKg: Number(params.currentWeightKg.toFixed(1)),
      };

      setData((prev) => ({
        ...prev,
        profile: nextProfile,
        cycles: [newCycle],
        activeCycleId: newCycle.id,
        logs: {},
        weightHistory: [weightEntry],
      }));

      await syncSupabaseRow(async (userId) => {
        const client = getSupabaseClient()!;
        const baseProfileRow = {
          user_id: userId,
          email: nextProfile.email ?? session?.user?.email ?? sessionRef.current?.user?.email,
          gender: nextProfile.gender,
          height_cm: nextProfile.heightCm,
          birth_year: nextProfile.birthYear,
          max_hr: nextProfile.maxHr,
          sensor_tier: nextProfile.sensorTier,
          ride_mode: nextProfile.rideMode,
          indoor_app: nextProfile.indoorApp,
          bike_info: nextProfile.bikeInfo,
          trainer_info: nextProfile.trainerInfo,
          weekly_days_json: nextProfile.weeklyDays,
          cluster_hybrid: nextProfile.clusterHybrid,
          preferred_lang: nextProfile.preferredLang,
          onboarded: true,
        };
        const { error: upsertPrefErr } = await client.from('profiles').upsert({
          ...baseProfileRow,
          training_prefs_json: serializeTrainingPrefs(nextProfile),
        });
        if (upsertPrefErr) {
          // Graceful fallback when live Supabase schema has not yet added training_prefs_json
          await client.from('profiles').upsert(baseProfileRow);
        }
        const { error: cycleInsertErr } = await client.from('cycles').insert({
          id: newCycle.id,
          user_id: userId,
          name_vi: newCycle.nameVi,
          name_en: newCycle.nameEn,
          type: newCycle.type,
          start_date: newCycle.startDate,
          total_weeks: newCycle.totalWeeks,
          is_repeating: newCycle.isRepeating,
          start_weight: newCycle.startWeightKg,
          target_weight: newCycle.targetWeightKg,
          status: 'active',
          custom_swaps_json: newCycle.customSwaps,
        });
        if (cycleInsertErr) {
          await client.from('cycles').insert({
            id: newCycle.id,
            user_id: userId,
            name_vi: newCycle.nameVi,
            name_en: newCycle.nameEn,
            type: 'performance_12w',
            start_date: newCycle.startDate,
            total_weeks: newCycle.totalWeeks,
            is_repeating: newCycle.isRepeating,
            start_weight: newCycle.startWeightKg,
            target_weight: newCycle.targetWeightKg,
            status: 'active',
            custom_swaps_json: {
              ...newCycle.customSwaps,
              cycleTypeOverride: newCycle.type,
            },
          });
        }
        await client.from('weight_logs').upsert(
          {
            user_id: userId,
            log_date: weightEntry.date,
            weight_kg: weightEntry.weightKg,
          },
          { onConflict: 'user_id,log_date' },
        );
      });
    },
    [data.profile, session, syncSupabaseRow],
  );

  const addFtpEntry = useCallback(
    (entry: Omit<FtpEntry, 'id'>) => {
      localMutationVersionRef.current += 1;
      const id =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `ftp-${Date.now()}`;
      setData((prev) => ({
        ...prev,
        ftpHistory: [...prev.ftpHistory, { ...entry, id }].sort((a, b) =>
          a.date.localeCompare(b.date),
        ),
      }));
      syncSupabaseRow(async (userId) => {
        const client = getSupabaseClient()!;
        await client.from('ftp_logs').insert({
          id,
          user_id: userId,
          log_date: entry.date,
          ftp_watts: entry.watts,
        });
      });
    },
    [syncSupabaseRow],
  );

  const deleteFtpEntry = useCallback(
    (id: string) => {
      localMutationVersionRef.current += 1;
      setData((prev) => ({
        ...prev,
        ftpHistory: prev.ftpHistory.filter((item) => item.id !== id),
      }));
      syncSupabaseRow(async (userId) => {
        const client = getSupabaseClient()!;
        await client.from('ftp_logs').delete().eq('id', id).eq('user_id', userId);
      });
    },
    [syncSupabaseRow],
  );

  const addWeightEntry = useCallback(
    (entry: Omit<WeightEntry, 'id'>) => {
      localMutationVersionRef.current += 1;
      const id =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `wt-${Date.now()}`;
      setData((prev) => {
        const filtered = prev.weightHistory.filter((w) => w.date !== entry.date);
        return {
          ...prev,
          weightHistory: [...filtered, { ...entry, id }].sort((a, b) =>
            a.date.localeCompare(b.date),
          ),
        };
      });
      syncSupabaseRow(async (userId) => {
        const client = getSupabaseClient()!;
        await client.from('weight_logs').upsert(
          {
            user_id: userId,
            log_date: entry.date,
            weight_kg: entry.weightKg,
          },
          { onConflict: 'user_id,log_date' },
        );
      });
    },
    [syncSupabaseRow],
  );

  const deleteWeightEntry = useCallback(
    (id: string) => {
      localMutationVersionRef.current += 1;
      const removed = data.weightHistory.find((w) => w.id === id);
      setData((prev) => ({
        ...prev,
        weightHistory: prev.weightHistory.filter((item) => item.id !== id),
      }));
      if (removed) {
        syncSupabaseRow(async (userId) => {
          const client = getSupabaseClient()!;
          await client
            .from('weight_logs')
            .delete()
            .eq('user_id', userId)
            .eq('log_date', removed.date);
        });
      }
    },
    [data.weightHistory, syncSupabaseRow],
  );

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      localMutationVersionRef.current += 1;
      const nextProfile = { ...data.profile, ...patch };
      setData((prev) => ({ ...prev, profile: nextProfile }));
      syncSupabaseRow(async (userId) => {
        const client = getSupabaseClient()!;
        const baseProfileRow = {
          gender: nextProfile.gender,
          height_cm: nextProfile.heightCm,
          birth_year: nextProfile.birthYear,
          max_hr: nextProfile.maxHr,
          sensor_tier: nextProfile.sensorTier,
          ride_mode: nextProfile.rideMode,
          indoor_app: nextProfile.indoorApp,
          bike_info: nextProfile.bikeInfo,
          trainer_info: nextProfile.trainerInfo,
          weekly_days_json: nextProfile.weeklyDays,
          cluster_hybrid: nextProfile.clusterHybrid,
          preferred_lang: nextProfile.preferredLang,
        };
        const { error: updatePrefErr } = await client
          .from('profiles')
          .update({
            ...baseProfileRow,
            training_prefs_json: serializeTrainingPrefs(nextProfile),
          })
          .eq('user_id', userId);
        if (updatePrefErr) {
          // Graceful fallback when live Supabase schema has not yet added training_prefs_json
          await client
            .from('profiles')
            .update(baseProfileRow)
            .eq('user_id', userId);
        }
        if (patch.preferredLang !== undefined && patch.preferredLang !== data.profile.preferredLang) {
          await client.auth
            .updateUser({ data: { preferred_lang: nextProfile.preferredLang } })
            .catch(() => {});
        }
      });
    },
    [data.profile, syncSupabaseRow],
  );

  const connectStrava = useCallback(async () => {
    const token = session?.access_token ?? sessionRef.current?.access_token;
    if (!token) {
      return { ok: false, error: 'not_signed_in' };
    }
    try {
      const resp = await fetch('/api/strava/connect', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) {
        const errBody = (await resp.json().catch(() => null)) as { error?: string } | null;
        return {
          ok: false,
          error: errBody?.error === 'strava_not_configured' ? 'not_configured' : 'connect_failed',
        };
      }
      const json = (await resp.json()) as { url?: string };
      if (!json.url) return { ok: false, error: 'missing_url' };
      pendingStravaReturnRef.current = true;
      window.location.href = json.url;
      return { ok: true };
    } catch {
      return { ok: false, error: 'network_error' };
    }
  }, [session]);

  const syncStravaNow = useCallback(async () => {
    const token = session?.access_token ?? sessionRef.current?.access_token;
    if (!token) {
      return { ok: false, error: 'not_signed_in' };
    }
    try {
      const resp = await fetch('/api/strava/sync', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) return { ok: false, error: 'sync_failed' };
      const json = (await resp.json()) as {
        syncedCount: number;
        lastSyncedAt?: string;
        updatedLogs?: Array<Record<string, unknown>>;
        transientActivities?: Array<Record<string, unknown>>;
      };
      localMutationVersionRef.current += 1;
      setData((prev) => {
        const nextLogs = { ...prev.logs };
        if (Array.isArray(json.updatedLogs)) {
          for (const row of json.updatedLogs) {
            const cid = String(row.cycle_id);
            const date = String(row.workout_date);
            const key = makeLogKey(cid, date);
            const existing = nextLogs[key] ?? {
              cycleId: cid,
              workoutDate: date,
              completed: true,
              checklist: {},
            };
            nextLogs[key] = {
              ...existing,
              completed: true,
              stravaActivityId: Number(row.strava_activity_id) || existing.stravaActivityId,
              durationMin: row.duration_min ? Number(row.duration_min) : existing.durationMin,
              distanceKm: row.distance_km ? Number(row.distance_km) : existing.distanceKm,
              avgHr: row.avg_hr ? Number(row.avg_hr) : existing.avgHr,
              avgWatts: row.avg_watts ? Number(row.avg_watts) : existing.avgWatts,
              calories: row.calories ? Number(row.calories) : existing.calories,
            };
          }
        }

        const ftpSorted = [...prev.ftpHistory].sort((a, b) => a.date.localeCompare(b.date));
        const currentFtp = ftpSorted.length > 0 ? ftpSorted[ftpSorted.length - 1].watts : null;
        const incomingTransient: RideActivity[] = [];
        if (Array.isArray(json.transientActivities)) {
          for (const raw of json.transientActivities) {
            const movingSec = Number(raw.movingSec) || 0;
            const hasPowerMeter = Boolean(raw.hasPowerMeter);
            const np = raw.normalizedPower ? Number(raw.normalizedPower) : null;
            const avgHr = raw.avgHr ? Number(raw.avgHr) : null;
            const isIndoor = Boolean(raw.isIndoor);
            const effFtp =
              isIndoor &&
              prev.profile.rideMode === 'hybrid' &&
              prev.profile.indoorFtp &&
              prev.profile.indoorFtp >= 50
                ? prev.profile.indoorFtp
                : currentFtp;

            let tss: number | null = null;
            let intensityFactor: number | null = null;
            let tssSource: RideActivity['tssSource'] = 'estimated';
            if (hasPowerMeter && np && effFtp && effFtp >= 50 && movingSec > 0) {
              const pt = computePowerTss(movingSec, np, effFtp);
              tss = pt.tss;
              intensityFactor = pt.intensityFactor;
              tssSource = 'power';
            } else if (avgHr && avgHr > 40 && movingSec > 0) {
              tss = computeBanisterTrimpTssEquiv({
                durationMin: movingSec / 60,
                avgHr,
                restingHr: prev.profile.restingHr,
                maxHr: prev.profile.maxHr,
                lthr: prev.profile.lthr,
                gender: prev.profile.gender,
              });
              tssSource = 'hr_trimp';
            } else if (movingSec > 0) {
              tss = Math.max(5, Math.round((movingSec / 3600) * 45));
            }

            const avgWatts = raw.avgWatts ? Number(raw.avgWatts) : null;
            const vi =
              hasPowerMeter && np && avgWatts && avgWatts > 10
                ? Number((np / avgWatts).toFixed(2))
                : null;
            const ef =
              hasPowerMeter && np && avgHr && avgHr > 40
                ? Number((np / avgHr).toFixed(2))
                : null;

            incomingTransient.push({
              id: String(raw.id),
              source: 'strava',
              externalId: typeof raw.externalId === 'string' ? raw.externalId : undefined,
              name: String(raw.name ?? 'Strava Ride'),
              startTimeIso: String(raw.startTimeIso),
              workoutDate: String(raw.workoutDate),
              isIndoor,
              durationSec: Number(raw.durationSec) || movingSec,
              movingSec,
              distanceKm: raw.distanceKm !== null && raw.distanceKm !== undefined ? Number(raw.distanceKm) : null,
              elevationGainM:
                raw.elevationGainM !== null && raw.elevationGainM !== undefined
                  ? Number(raw.elevationGainM)
                  : null,
              avgWatts,
              normalizedPower: np,
              maxWatts: raw.maxWatts ? Number(raw.maxWatts) : null,
              hasPowerMeter,
              kilojoules: raw.kilojoules ? Number(raw.kilojoules) : null,
              avgHr,
              maxHr: raw.maxHr ? Number(raw.maxHr) : null,
              avgCadence: raw.avgCadence ? Number(raw.avgCadence) : null,
              tss,
              tssSource,
              intensityFactor,
              variabilityIndex: vi,
              efficiencyFactor: ef,
              aerobicDecouplingPct: null,
              stravaTransientExpiresAt:
                typeof raw.stravaTransientExpiresAt === 'string'
                  ? raw.stravaTransientExpiresAt
                  : null,
            });
          }
        }

        const deduped = deduplicateActivities(
          sanitizeRideActivities(prev.activities ?? []),
          incomingTransient,
        );

        return {
          ...prev,
          logs: nextLogs,
          activities: deduped.merged,
          stravaConnected: true,
          stravaLastSyncedAt: json.lastSyncedAt ?? new Date().toISOString(),
        };
      });
      return { ok: true, syncedCount: json.syncedCount ?? 0 };
    } catch {
      return { ok: false, error: 'network_error' };
    }
  }, [session]);

  const clearStravaToast = useCallback(() => setStravaToast(null), []);
  const clearProviderToast = useCallback(() => setProviderToast(null), []);

  const connectIntervals = useCallback(
    async (personalToken: string, athleteId?: string) => {
      const token = session?.access_token ?? sessionRef.current?.access_token;
      if (!token) return { ok: false, error: 'not_signed_in' };
      try {
        const resp = await fetch('/api/intervals?action=connect', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ personalToken, athleteId }),
        });
        const json = (await resp.json().catch(() => ({}))) as {
          connected?: boolean;
          authMode?: 'personal_token' | 'oauth2';
          externalAthleteId?: string;
          athleteName?: string;
          error?: string;
        };
        if (!resp.ok || !json.connected) {
          return { ok: false, error: json.error || 'connect_failed' };
        }
        setData((prev) => ({
          ...prev,
          integrations: {
            ...(prev.integrations ?? DEFAULT_INTEGRATIONS_STATE),
            intervals: {
              ...(prev.integrations?.intervals ?? DEFAULT_INTEGRATIONS_STATE.intervals),
              connected: true,
              authMode: json.authMode ?? 'personal_token',
              externalAthleteId: json.externalAthleteId ?? (athleteId || '0'),
            },
          },
        }));
        return { ok: true, athleteName: json.athleteName };
      } catch {
        return { ok: false, error: 'network_error' };
      }
    },
    [session],
  );

  const startProviderOAuth = useCallback(
    async (provider: CloudProviderId) => {
      const token = session?.access_token ?? sessionRef.current?.access_token;
      if (!token) return { ok: false, error: 'not_signed_in' };
      const endpoint =
        provider === 'intervals'
          ? '/api/intervals?action=oauth-start'
          : `/api/${provider}?action=auth`;
      try {
        const resp = await fetch(endpoint, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = (await resp.json().catch(() => ({}))) as { url?: string; error?: string };
        if (!resp.ok || !json.url) {
          return { ok: false, error: json.error || 'oauth_unavailable' };
        }
        window.location.href = json.url;
        return { ok: true };
      } catch {
        return { ok: false, error: 'network_error' };
      }
    },
    [session],
  );

  const syncProviderNow = useCallback(
    async (provider: 'intervals' | 'wahoo') => {
      const token = session?.access_token ?? sessionRef.current?.access_token;
      if (!token) return { ok: false, error: 'not_signed_in' };
      try {
        const resp = await fetch(`/api/${provider}?action=sync`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = (await resp.json().catch(() => ({}))) as {
          syncedActivities?: number;
          syncedWellness?: number;
          lastSyncedAt?: string;
          rideActivities?: Array<Record<string, unknown>>;
          wellnessLogs?: Array<Record<string, unknown>>;
          error?: string;
        };
        if (!resp.ok) return { ok: false, error: json.error || 'sync_failed' };

        const incomingActs = sanitizeRideActivities(
          (json.rideActivities ?? [])
            .map((r) => mapDbRideActivityRow(r))
            .filter((r): r is RideActivity => r !== null),
        );
        const incomingWell = sanitizeWellnessHistory(
          (json.wellnessLogs ?? [])
            .map((w) => mapDbWellnessRow(w))
            .filter((w): w is WellnessEntry => w !== null),
        );

        setData((prev) => {
          const mergedActs = deduplicateActivities(
            sanitizeRideActivities(prev.activities ?? []),
            incomingActs,
          ).merged;
          const wellMap = new Map<string, WellnessEntry>();
          for (const w of prev.wellnessHistory ?? []) wellMap.set(w.date, w);
          for (const w of incomingWell) wellMap.set(w.date, w);
          const mergedWell = Array.from(wellMap.values()).sort((a, b) =>
            a.date.localeCompare(b.date),
          );
          return {
            ...prev,
            activities: mergedActs,
            wellnessHistory: mergedWell,
            integrations: {
              ...(prev.integrations ?? DEFAULT_INTEGRATIONS_STATE),
              [provider]: {
                ...(prev.integrations?.[provider] ?? DEFAULT_INTEGRATIONS_STATE[provider]),
                connected: true,
                lastSyncedAt: json.lastSyncedAt ?? new Date().toISOString(),
              },
            },
          };
        });
        return {
          ok: true,
          syncedActivities: json.syncedActivities ?? 0,
          syncedWellness: json.syncedWellness ?? 0,
        };
      } catch {
        return { ok: false, error: 'network_error' };
      }
    },
    [session],
  );

  const pushPlanToProvider = useCallback(
    async (provider: CloudProviderId, daysAhead = 14) => {
      const token = session?.access_token ?? sessionRef.current?.access_token;
      if (!token) return { ok: false, error: 'not_signed_in' };

      const cutoffDate = new Date(Date.parse(`${todayIso}T00:00:00Z`) + daysAhead * 86_400_000)
        .toISOString()
        .slice(0, 10);
      const dict = await loadLocaleDictionary(
        data.profile.preferredLang === 'en' ? 'en' : 'vi',
      );
      const upcoming = weeks
        .flatMap((w) => w.days)
        .filter(
          (d) =>
            d.type !== 'rest' &&
            d.date >= todayIso &&
            d.date <= cutoffDate &&
            (provider !== 'intervals' || d.importedSource !== 'intervals_calendar'),
        )
        .slice(0, 21)
        .map((d) => {
          const wCopy = dict.workouts[d.archetype];
          const rideTitle = d.customTitle ?? wCopy.title;
          const rideTip = d.customDescription || wCopy.coachTip;
          const blocks = d.plannedBlocks ?? [];
          return {
            date: d.date,
            name: rideTitle,
            description: `${rideTip}${d.indoorInstruction ? ` (${d.indoorInstruction})` : ''}`,
            isIndoor: d.type === 'indoor',
            durationMin: d.durationMin,
            blocks: blocks.map((b) => ({
              kind: b.kind,
              durationSec: b.durationSec,
              powerPctLow: b.powerPctLow,
              powerPctHigh: b.powerPctHigh,
              cadenceRpm: b.cadenceRpm,
            })),
            zwoXml:
              blocks.length > 0
                ? buildZwoContent({
                    name: rideTitle,
                    description: rideTip,
                    blocks,
                  })
                : undefined,
          };
        });

      if (upcoming.length === 0) {
        return { ok: false, error: 'no_upcoming_workouts' };
      }

      try {
        const resp = await fetch(`/api/${provider}?action=push-plan`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            cycleId: activeCycle.id,
            workouts: upcoming,
          }),
        });
        const json = (await resp.json().catch(() => ({}))) as {
          pushedCount?: number;
          lastSyncedAt?: string;
          error?: string;
        };
        if (!resp.ok) return { ok: false, error: json.error || 'push_failed' };

        setData((prev) => ({
          ...prev,
          integrations: {
            ...(prev.integrations ?? DEFAULT_INTEGRATIONS_STATE),
            [provider]: {
              ...(prev.integrations?.[provider] ?? DEFAULT_INTEGRATIONS_STATE[provider]),
              lastSyncedAt: json.lastSyncedAt ?? new Date().toISOString(),
            },
          },
        }));
        return { ok: true, pushedCount: json.pushedCount ?? upcoming.length };
      } catch {
        return { ok: false, error: 'network_error' };
      }
    },
    [session, todayIso, weeks, activeCycle.id, data.profile.preferredLang],
  );

  const pushSingleWorkoutToIntervals = useCallback(
    async (workout: {
      date: string;
      name: string;
      description?: string;
      isIndoor: boolean;
      durationMin: number;
      blocks: WorkoutBlock[];
    }) => {
      const token = session?.access_token ?? sessionRef.current?.access_token;
      if (!token) return { ok: false, error: 'not_signed_in' };

      const payload = {
        date: workout.date,
        name: workout.name,
        description: workout.description ?? '',
        isIndoor: workout.isIndoor,
        durationMin: workout.durationMin,
        blocks: workout.blocks.map((b) => ({
          kind: b.kind,
          durationSec: b.durationSec,
          powerPctLow: b.powerPctLow,
          powerPctHigh: b.powerPctHigh,
          cadenceRpm: b.cadenceRpm,
        })),
        zwoXml:
          workout.blocks.length > 0
            ? buildZwoContent({
                name: workout.name,
                description: workout.description ?? '',
                blocks: workout.blocks,
              })
            : undefined,
      };

      try {
        const resp = await fetch('/api/intervals?action=push-plan', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            cycleId: activeCycle.id,
            workouts: [payload],
          }),
        });
        const json = (await resp.json().catch(() => ({}))) as {
          lastSyncedAt?: string;
          error?: string;
        };
        if (!resp.ok) return { ok: false, error: json.error || 'push_failed' };

        setData((prev) => ({
          ...prev,
          integrations: {
            ...(prev.integrations ?? DEFAULT_INTEGRATIONS_STATE),
            intervals: {
              ...(prev.integrations?.intervals ?? DEFAULT_INTEGRATIONS_STATE.intervals),
              connected: true,
              lastSyncedAt: json.lastSyncedAt ?? new Date().toISOString(),
            },
          },
        }));
        return { ok: true };
      } catch {
        return { ok: false, error: 'network_error' };
      }
    },
    [session, activeCycle.id],
  );

  const pullCalendarFromIntervals = useCallback(
    async (daysBack = 7, daysAhead = 35) => {
      const token = session?.access_token ?? sessionRef.current?.access_token;
      if (!token) return { ok: false, error: 'not_signed_in' };
      try {
        const resp = await fetch('/api/intervals?action=pull-plan', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ daysBack, daysAhead }),
        });
        const json = (await resp.json().catch(() => ({}))) as {
          pulledCount?: number;
          lastSyncedAt?: string;
          windowStart?: string;
          windowEnd?: string;
          workouts?: Array<{
            id: string;
            externalId?: string;
            date: string;
            name: string;
            description?: string;
            isIndoor: boolean;
            durationMin: number;
            blocks: WorkoutBlock[];
            plannedTss?: number;
            plannedIf?: number;
            cadenceTarget?: string;
          }>;
          error?: string;
        };
        if (!resp.ok) return { ok: false, error: json.error || 'pull_failed' };

        const syncedAt = json.lastSyncedAt ?? new Date().toISOString();
        const windowStart =
          typeof json.windowStart === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(json.windowStart)
            ? json.windowStart
            : undefined;
        const windowEnd =
          typeof json.windowEnd === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(json.windowEnd)
            ? json.windowEnd
            : undefined;
        const incomingObj: Record<string, ImportedWorkoutOverride> = {};
        for (const w of json.workouts ?? []) {
          if (!w?.date || !w?.name) continue;
          incomingObj[w.date] = {
            id: w.id,
            date: w.date,
            name: w.name,
            ...(w.description ? { description: w.description } : {}),
            source: 'intervals_calendar',
            isIndoor: Boolean(w.isIndoor),
            durationMin: w.durationMin,
            blocks: Array.isArray(w.blocks) ? w.blocks : [],
            ...(w.plannedTss !== undefined ? { plannedTss: w.plannedTss } : {}),
            ...(w.plannedIf !== undefined ? { plannedIf: w.plannedIf } : {}),
            ...(w.cadenceTarget ? { cadenceTarget: w.cadenceTarget } : {}),
            ...(w.externalId ? { externalId: w.externalId } : {}),
            syncedAt,
          };
        }
        const sanitizedIncoming = sanitizeImportedWorkouts(incomingObj);
        const importedCount = Object.keys(sanitizedIncoming).length;

        const mergePulledCalendar = (prevImported?: Record<string, ImportedWorkoutOverride>) => {
          const next: Record<string, ImportedWorkoutOverride> = {};
          let pruned = 0;
          for (const [dateKey, existingEntry] of Object.entries(prevImported ?? {})) {
            const inWindow =
              Boolean(windowStart && windowEnd) &&
              dateKey >= windowStart! &&
              dateKey <= windowEnd!;
            if (
              existingEntry.source === 'intervals_calendar' &&
              inWindow &&
              !sanitizedIncoming[dateKey]
            ) {
              pruned += 1;
              continue;
            }
            next[dateKey] = existingEntry;
          }
          for (const [dateKey, incomingEntry] of Object.entries(sanitizedIncoming)) {
            next[dateKey] = incomingEntry;
          }
          return { next, pruned };
        };

        localMutationVersionRef.current += 1;
        const latestData = dataRef.current;
        const latestCycle =
          latestData.cycles.find((c) => c.id === latestData.activeCycleId) ??
          latestData.cycles[0] ??
          activeCycle;
        const targetCycleId = latestCycle.id;
        const cloudMerge = mergePulledCalendar(latestCycle.customSwaps.importedWorkouts);
        const cloudSwaps: CycleRecord['customSwaps'] = {
          ...latestCycle.customSwaps,
        };
        if (Object.keys(cloudMerge.next).length > 0) {
          cloudSwaps.importedWorkouts = cloudMerge.next;
        } else {
          delete cloudSwaps.importedWorkouts;
        }

        setData((prev) => ({
          ...prev,
          integrations: {
            ...(prev.integrations ?? DEFAULT_INTEGRATIONS_STATE),
            intervals: {
              ...(prev.integrations?.intervals ?? DEFAULT_INTEGRATIONS_STATE.intervals),
              connected: true,
              lastSyncedAt: syncedAt,
            },
          },
          cycles: prev.cycles.map((c) => {
            if (c.id !== targetCycleId) return c;
            const merged = mergePulledCalendar(c.customSwaps.importedWorkouts).next;
            const nextSwaps = { ...c.customSwaps };
            if (Object.keys(merged).length > 0) {
              nextSwaps.importedWorkouts = merged;
            } else {
              delete nextSwaps.importedWorkouts;
            }
            return { ...c, customSwaps: nextSwaps };
          }),
        }));

        if (importedCount > 0 || cloudMerge.pruned > 0) {
          syncSupabaseRow(async (userId) => {
            const client = getSupabaseClient()!;
            await client
              .from('cycles')
              .update({ custom_swaps_json: cloudSwaps })
              .eq('id', targetCycleId)
              .eq('user_id', userId);
          });
        }

        return { ok: true, importedCount };
      } catch {
        return { ok: false, error: 'network_error' };
      }
    },
    [session, activeCycle, syncSupabaseRow],
  );

  const disconnectProvider = useCallback(
    async (provider: CloudProviderId) => {
      const token = session?.access_token ?? sessionRef.current?.access_token;
      if (!token) return { ok: false, error: 'not_signed_in' };
      try {
        const resp = await fetch(`/api/${provider}?action=disconnect`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!resp.ok) return { ok: false, error: 'disconnect_failed' };
        setData((prev) => ({
          ...prev,
          integrations: {
            ...(prev.integrations ?? DEFAULT_INTEGRATIONS_STATE),
            [provider]: {
              ...(prev.integrations?.[provider] ?? DEFAULT_INTEGRATIONS_STATE[provider]),
              connected: false,
              authMode: null,
              externalAthleteId: null,
              lastSyncedAt: null,
            },
          },
        }));
        return { ok: true };
      } catch {
        return { ok: false, error: 'network_error' };
      }
    },
    [session],
  );

  const importRideActivities = useCallback(
    (incoming: RideActivity[]) => {
      const existing = sanitizeRideActivities(dataRef.current.activities ?? []);
      const res = deduplicateActivities(existing, incoming);
      localMutationVersionRef.current += 1;

      const cycleStart = activeCycle.startDate;
      const cycleEndDate = new Date(Date.parse(`${cycleStart}T00:00:00Z`) + Math.max(1, activeCycle.totalWeeks) * 7 * 86_400_000)
        .toISOString()
        .slice(0, 10);

      const touchedLogs: WorkoutLog[] = [];
      setData((prev) => {
        const nextLogs = { ...prev.logs };
        for (const act of incoming) {
          if (act.workoutDate < cycleStart || act.workoutDate >= cycleEndDate) continue;
          const key = makeLogKey(activeCycle.id, act.workoutDate);
          const cur = nextLogs[key] ?? {
            cycleId: activeCycle.id,
            workoutDate: act.workoutDate,
            completed: true,
            checklist: {},
          };
          const updated: WorkoutLog = {
            ...cur,
            completed: true,
            completedAt: cur.completedAt ?? act.startTimeIso,
            durationMin: Math.max(1, Math.round(act.movingSec / 60)) || cur.durationMin,
            distanceKm: act.distanceKm ?? cur.distanceKm,
            avgHr: act.avgHr ?? cur.avgHr,
            avgWatts: act.hasPowerMeter ? (act.avgWatts ?? cur.avgWatts) : cur.avgWatts,
            calories: act.kilojoules ?? cur.calories,
          };
          nextLogs[key] = updated;
          touchedLogs.push(updated);
        }
        return {
          ...prev,
          logs: nextLogs,
          activities: res.merged,
        };
      });

      syncSupabaseRow(async (userId) => {
        const client = getSupabaseClient()!;
        for (const l of touchedLogs) {
          await client.from('workout_logs').upsert(
            {
              user_id: userId,
              cycle_id: l.cycleId,
              workout_date: l.workoutDate,
              completed: true,
              duration_min: l.durationMin ?? null,
              distance_km: l.distanceKm ?? null,
              avg_hr: l.avgHr ?? null,
              avg_watts: l.avgWatts ?? null,
              calories: l.calories ?? null,
            },
            { onConflict: 'user_id,cycle_id,workout_date' },
          );
        }
        // Store user-uploaded (.fit/.tcx/.gpx) rides if ride_activities table exists; ignore gracefully if un-migrated
        const nonStrava = incoming.filter((a) => a.source !== 'strava');
        if (nonStrava.length > 0) {
          await client
            .from('ride_activities')
            .upsert(
              nonStrava.map((a) => ({
                id: a.id,
                user_id: userId,
                source: a.source,
                external_id: a.externalId ?? null,
                name: a.name,
                start_time_iso: a.startTimeIso,
                workout_date: a.workoutDate,
                is_indoor: a.isIndoor,
                duration_sec: a.durationSec,
                moving_sec: a.movingSec,
                distance_km: a.distanceKm ?? null,
                elevation_gain_m: a.elevationGainM ?? null,
                avg_watts: a.avgWatts ?? null,
                normalized_power: a.normalizedPower ?? null,
                max_watts: a.maxWatts ?? null,
                has_power_meter: a.hasPowerMeter,
                kilojoules: a.kilojoules ?? null,
                avg_hr: a.avgHr ?? null,
                max_hr: a.maxHr ?? null,
                avg_cadence: a.avgCadence ?? null,
                tss: a.tss ?? null,
                tss_source: a.tssSource,
                intensity_factor: a.intensityFactor ?? null,
                variability_index: a.variabilityIndex ?? null,
                efficiency_factor: a.efficiencyFactor ?? null,
                aerobic_decoupling_pct: a.aerobicDecouplingPct ?? null,
                peaks_json: a.peaks ?? null,
                power_zone_sec_json: a.powerZoneSec ?? null,
                phys_zone_sec_json: a.physZoneSec ?? null,
              })),
              { onConflict: 'user_id,source,external_id' },
            )
            .then(() => {}, () => {});
        }
      });

      return {
        addedCount: res.addedCount,
        replacedCount: res.replacedCount,
        skippedDuplicates: res.skippedDuplicates,
      };
    },
    [activeCycle.id, activeCycle.startDate, activeCycle.totalWeeks, syncSupabaseRow],
  );

  const deleteRideActivity = useCallback(
    (id: string) => {
      localMutationVersionRef.current += 1;
      setData((prev) => ({
        ...prev,
        activities: (prev.activities ?? []).filter((a) => a.id !== id),
      }));
      syncSupabaseRow(async (userId) => {
        const client = getSupabaseClient()!;
        await client
          .from('ride_activities')
          .delete()
          .eq('id', id)
          .eq('user_id', userId)
          .then(() => {}, () => {});
      });
    },
    [syncSupabaseRow],
  );

  const exportBackupJson = useCallback(
    (lang: Language) => {
      const payload = {
        app: 'wattflow',
        exportedAt: new Date().toISOString(),
        lang,
        data,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'wattflow-backup.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
    [data],
  );

  const importBackupJson = useCallback(
    (rawText: string): { ok: true; lang?: Language } | { ok: false } => {
      try {
        const parsed = JSON.parse(rawText);
        let importedLang: Language | undefined;
        let candidate: unknown = parsed;
        if (parsed && typeof parsed === 'object' && 'data' in parsed) {
          const env = parsed as { app?: string; lang?: string; data?: unknown };
          if (env.app && env.app !== 'wattflow') return { ok: false };
          if (env.lang === 'vi' || env.lang === 'en') importedLang = env.lang;
          candidate = env.data;
        }
        const sanitized = sanitizeV2Data(candidate);
        if (!sanitized) return { ok: false };
        localMutationVersionRef.current += 1;
        setData(sanitized);
        return { ok: true, lang: importedLang };
      } catch {
        return { ok: false };
      }
    },
    [],
  );

  const resetAllData = useCallback(() => {
    localMutationVersionRef.current += 1;
    clearPersistedTimer();
    clearPersistedUiState();
    setData(createDefaultGuestData());
    syncSupabaseRow(async (userId) => {
      const client = getSupabaseClient()!;
      await client.from('workout_logs').delete().eq('user_id', userId);
      await client.from('cycles').delete().eq('user_id', userId);
      await client.from('weight_logs').delete().eq('user_id', userId);
      await client.from('ftp_logs').delete().eq('user_id', userId);
      await client.from('ride_activities').delete().eq('user_id', userId).then(() => {}, () => {});
      await client.from('wellness_logs').delete().eq('user_id', userId).then(() => {}, () => {});
      const { error: resetPrefErr } = await client
        .from('profiles')
        .update({ onboarded: false, training_prefs_json: {} })
        .eq('user_id', userId);
      if (resetPrefErr) {
        await client.from('profiles').update({ onboarded: false }).eq('user_id', userId);
      }
    });
  }, [syncSupabaseRow]);

  const value = useMemo<WattFlowContextValue>(
    () => ({
      data,
      authMode,
      authError,
      cloudLoading,
      syncing,
      todayIso,
      sessionEmail: session?.user?.email ?? data.profile.email ?? null,
      activeCycle,
      weeks,
      allDaysMap,
      latestFtp,
      currentWeightKg,
      completedRidesCount,
      totalRidesCount,
      completionPercent,
      weeklyStreak,
      diagnostics,
      stravaToast,
      providerToast,
      enterGuestMode,
      openAuthGate,
      clearAuthError,
      signOutCloud,
      setActiveCycle,
      createNewCycle,
      completeOnboarding,
      getLog,
      toggleWorkoutComplete,
      updateWorkoutLog,
      toggleChecklistItem,
      swapWeekDays,
      undoWeekSwap,
      setRainOverride,
      importWorkoutsToCycle,
      clearImportedWorkout,
      clearAllImportedWorkouts,
      pullCalendarFromIntervals,
      pushSingleWorkoutToIntervals,
      addFtpEntry,
      deleteFtpEntry,
      addWeightEntry,
      deleteWeightEntry,
      updateProfile,
      connectStrava,
      syncStravaNow,
      connectIntervals,
      startProviderOAuth,
      syncProviderNow,
      pushPlanToProvider,
      disconnectProvider,
      importRideActivities,
      deleteRideActivity,
      clearStravaToast,
      clearProviderToast,
      exportBackupJson,
      importBackupJson,
      resetAllData,
    }),
    [
      data,
      authMode,
      authError,
      cloudLoading,
      syncing,
      todayIso,
      session,
      activeCycle,
      weeks,
      allDaysMap,
      latestFtp,
      currentWeightKg,
      completedRidesCount,
      totalRidesCount,
      completionPercent,
      weeklyStreak,
      diagnostics,
      stravaToast,
      providerToast,
      enterGuestMode,
      openAuthGate,
      clearAuthError,
      signOutCloud,
      setActiveCycle,
      createNewCycle,
      completeOnboarding,
      getLog,
      toggleWorkoutComplete,
      updateWorkoutLog,
      toggleChecklistItem,
      swapWeekDays,
      undoWeekSwap,
      setRainOverride,
      importWorkoutsToCycle,
      clearImportedWorkout,
      clearAllImportedWorkouts,
      pullCalendarFromIntervals,
      pushSingleWorkoutToIntervals,
      addFtpEntry,
      deleteFtpEntry,
      addWeightEntry,
      deleteWeightEntry,
      updateProfile,
      connectStrava,
      syncStravaNow,
      connectIntervals,
      startProviderOAuth,
      syncProviderNow,
      pushPlanToProvider,
      disconnectProvider,
      importRideActivities,
      deleteRideActivity,
      clearStravaToast,
      clearProviderToast,
      exportBackupJson,
      importBackupJson,
      resetAllData,
    ],
  );

  return (
    <WattFlowContext.Provider value={value}>{children}</WattFlowContext.Provider>
  );
}

export function useWattFlow(): WattFlowContextValue {
  const ctx = useContext(WattFlowContext);
  if (!ctx) {
    throw new Error('useWattFlow must be used within a WattFlowProvider');
  }
  return ctx;
}
