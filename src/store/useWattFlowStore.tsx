import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { generateTrainingPlan } from '../data/trainingPlan';
import type {
  DayKey,
  FtpEntry,
  Language,
  PlannedDay,
  PlannedWeek,
  ProfileSettings,
  WattFlowData,
  WeightEntry,
  WorkoutLog,
} from '../types/wattflow';

export const DATA_STORAGE_KEY = 'wattflow_data_v1';

export const DEFAULT_PROFILE: ProfileSettings = {
  startDate: '2026-12-07',
  startWeightKg: 83.0,
  targetWeightKg: 75.0,
  heightCm: 175,
  age: 27,
  maxHr: 191,
};

export function createDefaultData(): WattFlowData {
  return {
    version: 1,
    profile: { ...DEFAULT_PROFILE },
    logs: {},
    ftpHistory: [],
    weightHistory: [
      {
        id: 'initial',
        date: DEFAULT_PROFILE.startDate,
        weightKg: DEFAULT_PROFILE.startWeightKg,
      },
    ],
  };
}

function isFinitePositive(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0;
}

function isIsoDateString(s: unknown): s is string {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
}

function sanitizeData(raw: unknown): WattFlowData | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<WattFlowData>;
  if (!candidate.profile || typeof candidate.profile !== 'object') return null;

  const p = candidate.profile as Partial<ProfileSettings>;
  const profile: ProfileSettings = {
    startDate: isIsoDateString(p.startDate) ? p.startDate : DEFAULT_PROFILE.startDate,
    startWeightKg: isFinitePositive(p.startWeightKg)
      ? Number(p.startWeightKg.toFixed(1))
      : DEFAULT_PROFILE.startWeightKg,
    targetWeightKg: isFinitePositive(p.targetWeightKg)
      ? Number(p.targetWeightKg.toFixed(1))
      : DEFAULT_PROFILE.targetWeightKg,
    heightCm: isFinitePositive(p.heightCm)
      ? Math.round(p.heightCm)
      : DEFAULT_PROFILE.heightCm,
    age: isFinitePositive(p.age) ? Math.round(p.age) : DEFAULT_PROFILE.age,
    maxHr: isFinitePositive(p.maxHr) ? Math.round(p.maxHr) : DEFAULT_PROFILE.maxHr,
  };

  const logs: Record<string, WorkoutLog> = {};
  if (candidate.logs && typeof candidate.logs === 'object') {
    for (const [k, v] of Object.entries(candidate.logs)) {
      if (!v || typeof v !== 'object') continue;
      const item = v as Partial<WorkoutLog>;
      const checklist: Record<string, boolean> = {};
      if (item.checklist && typeof item.checklist === 'object') {
        for (const [ck, cv] of Object.entries(item.checklist)) {
          if (typeof cv === 'boolean') checklist[ck] = cv;
        }
      }
      const fatigue =
        item.fatigue && [1, 2, 3, 4, 5].includes(item.fatigue)
          ? (item.fatigue as 1 | 2 | 3 | 4 | 5)
          : undefined;
      logs[k] = {
        completed: Boolean(item.completed),
        completedAt: typeof item.completedAt === 'string' ? item.completedAt : undefined,
        fatigue,
        note: typeof item.note === 'string' ? item.note : undefined,
        checklist,
      };
    }
  }

  const ftpHistory: FtpEntry[] = [];
  if (Array.isArray(candidate.ftpHistory)) {
    for (const entry of candidate.ftpHistory) {
      if (!entry || typeof entry !== 'object') continue;
      const f = entry as Partial<FtpEntry>;
      if (
        typeof f.id === 'string' &&
        isIsoDateString(f.date) &&
        isFinitePositive(f.watts)
      ) {
        const labelKey =
          f.labelKey === 'week1' ||
          f.labelKey === 'week9' ||
          f.labelKey === 'week16' ||
          f.labelKey === 'custom'
            ? f.labelKey
            : 'custom';
        ftpHistory.push({
          id: f.id,
          date: f.date,
          watts: Math.round(f.watts),
          labelKey,
        });
      }
    }
  }

  const weightHistory: WeightEntry[] = [];
  if (Array.isArray(candidate.weightHistory)) {
    for (const entry of candidate.weightHistory) {
      if (!entry || typeof entry !== 'object') continue;
      const w = entry as Partial<WeightEntry>;
      if (
        typeof w.id === 'string' &&
        isIsoDateString(w.date) &&
        isFinitePositive(w.weightKg)
      ) {
        weightHistory.push({
          id: w.id,
          date: w.date,
          weightKg: Number(w.weightKg.toFixed(1)),
        });
      }
    }
  }

  return {
    version: 1,
    profile,
    logs,
    ftpHistory,
    weightHistory,
  };
}

function loadStoredData(): WattFlowData {
  try {
    const raw = localStorage.getItem(DATA_STORAGE_KEY);
    if (!raw) return createDefaultData();
    const parsed = JSON.parse(raw);
    const sanitized = sanitizeData(parsed);
    return sanitized ?? createDefaultData();
  } catch {
    return createDefaultData();
  }
}

interface WattFlowContextValue {
  data: WattFlowData;
  weeks: PlannedWeek[];
  allDaysMap: Map<DayKey, PlannedDay>;
  latestFtp: number | null;
  currentWeightKg: number;
  completedRidesCount: number;
  totalRidesCount: number;
  completionPercent: number;
  getLog: (dayKey: DayKey) => WorkoutLog;
  toggleWorkoutComplete: (dayKey: DayKey) => void;
  updateWorkoutLog: (dayKey: DayKey, patch: Partial<WorkoutLog>) => void;
  toggleChecklistItem: (dayKey: DayKey, itemKey: string) => void;
  addFtpEntry: (entry: Omit<FtpEntry, 'id'>) => void;
  deleteFtpEntry: (id: string) => void;
  addWeightEntry: (entry: Omit<WeightEntry, 'id'>) => void;
  deleteWeightEntry: (id: string) => void;
  updateProfile: (patch: Partial<ProfileSettings>) => void;
  exportBackupJson: (lang: Language) => void;
  importBackupJson: (rawText: string) => { ok: true; lang?: Language } | { ok: false };
  resetAllData: () => void;
}

const WattFlowContext = createContext<WattFlowContextValue | null>(null);

const EMPTY_LOG: WorkoutLog = {
  completed: false,
  checklist: {},
};

export function WattFlowProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<WattFlowData>(loadStoredData);

  useEffect(() => {
    try {
      localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }, [data]);

  const weeks = useMemo(
    () =>
      generateTrainingPlan(
        data.profile.startDate,
        data.profile.startWeightKg,
        data.profile.targetWeightKg,
      ),
    [data.profile.startDate, data.profile.startWeightKg, data.profile.targetWeightKg],
  );

  const allDaysMap = useMemo(() => {
    const map = new Map<DayKey, PlannedDay>();
    for (const w of weeks) {
      for (const d of w.days) {
        map.set(d.dayKey, d);
      }
    }
    return map;
  }, [weeks]);

  const latestFtp = useMemo(() => {
    if (data.ftpHistory.length === 0) return null;
    const sorted = [...data.ftpHistory].sort((a, b) => a.date.localeCompare(b.date));
    return sorted[sorted.length - 1].watts;
  }, [data.ftpHistory]);

  const currentWeightKg = useMemo(() => {
    if (data.weightHistory.length === 0) return data.profile.startWeightKg;
    const sorted = [...data.weightHistory].sort((a, b) => a.date.localeCompare(b.date));
    return sorted[sorted.length - 1].weightKg;
  }, [data.weightHistory, data.profile.startWeightKg]);

  const { completedRidesCount, totalRidesCount, completionPercent } = useMemo(() => {
    let total = 0;
    let done = 0;
    for (const w of weeks) {
      for (const d of w.days) {
        if (d.type !== 'rest') {
          total += 1;
          if (data.logs[d.dayKey]?.completed) {
            done += 1;
          }
        }
      }
    }
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return {
      completedRidesCount: done,
      totalRidesCount: total,
      completionPercent: pct,
    };
  }, [weeks, data.logs]);

  const getLog = useCallback(
    (dayKey: DayKey): WorkoutLog => data.logs[dayKey] ?? EMPTY_LOG,
    [data.logs],
  );

  const toggleWorkoutComplete = useCallback((dayKey: DayKey) => {
    setData((prev) => {
      const existing = prev.logs[dayKey] ?? { completed: false, checklist: {} };
      const nextCompleted = !existing.completed;
      return {
        ...prev,
        logs: {
          ...prev.logs,
          [dayKey]: {
            ...existing,
            completed: nextCompleted,
            completedAt: nextCompleted ? new Date().toISOString() : undefined,
          },
        },
      };
    });
  }, []);

  const updateWorkoutLog = useCallback(
    (dayKey: DayKey, patch: Partial<WorkoutLog>) => {
      setData((prev) => {
        const existing = prev.logs[dayKey] ?? { completed: false, checklist: {} };
        return {
          ...prev,
          logs: {
            ...prev.logs,
            [dayKey]: {
              ...existing,
              ...patch,
              checklist: patch.checklist ?? existing.checklist,
            },
          },
        };
      });
    },
    [],
  );

  const toggleChecklistItem = useCallback((dayKey: DayKey, itemKey: string) => {
    setData((prev) => {
      const existing = prev.logs[dayKey] ?? { completed: false, checklist: {} };
      const currentVal = Boolean(existing.checklist[itemKey]);
      return {
        ...prev,
        logs: {
          ...prev.logs,
          [dayKey]: {
            ...existing,
            checklist: {
              ...existing.checklist,
              [itemKey]: !currentVal,
            },
          },
        },
      };
    });
  }, []);

  const addFtpEntry = useCallback((entry: Omit<FtpEntry, 'id'>) => {
    const id = `ftp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setData((prev) => ({
      ...prev,
      ftpHistory: [...prev.ftpHistory, { ...entry, id }].sort((a, b) =>
        a.date.localeCompare(b.date),
      ),
    }));
  }, []);

  const deleteFtpEntry = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      ftpHistory: prev.ftpHistory.filter((item) => item.id !== id),
    }));
  }, []);

  const addWeightEntry = useCallback((entry: Omit<WeightEntry, 'id'>) => {
    setData((prev) => {
      // Replace same-date entry to keep daily series clean
      const withoutSameDate = prev.weightHistory.filter((w) => w.date !== entry.date);
      const id =
        entry.date === prev.profile.startDate
          ? 'initial'
          : `wt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      return {
        ...prev,
        weightHistory: [...withoutSameDate, { ...entry, id }].sort((a, b) =>
          a.date.localeCompare(b.date),
        ),
      };
    });
  }, []);

  const deleteWeightEntry = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      weightHistory: prev.weightHistory.filter((item) => item.id !== id),
    }));
  }, []);

  const updateProfile = useCallback((patch: Partial<ProfileSettings>) => {
    setData((prev) => {
      const nextProfile = { ...prev.profile, ...patch };
      const nextWeights = prev.weightHistory.map((w) =>
        w.id === 'initial'
          ? {
              ...w,
              date: nextProfile.startDate,
              weightKg: nextProfile.startWeightKg,
            }
          : w,
      );
      return {
        ...prev,
        profile: nextProfile,
        weightHistory: nextWeights.sort((a, b) => a.date.localeCompare(b.date)),
      };
    });
  }, []);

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
        let dataCandidate: unknown = parsed;
        if (parsed && typeof parsed === 'object' && 'data' in parsed) {
          const envelope = parsed as { app?: string; lang?: string; data?: unknown };
          if (envelope.app && envelope.app !== 'wattflow') {
            return { ok: false };
          }
          if (envelope.lang === 'vi' || envelope.lang === 'en') {
            importedLang = envelope.lang;
          }
          dataCandidate = envelope.data;
        }
        const sanitized = sanitizeData(dataCandidate);
        if (!sanitized) return { ok: false };
        setData(sanitized);
        return { ok: true, lang: importedLang };
      } catch {
        return { ok: false };
      }
    },
    [],
  );

  const resetAllData = useCallback(() => {
    setData(createDefaultData());
  }, []);

  const value = useMemo<WattFlowContextValue>(
    () => ({
      data,
      weeks,
      allDaysMap,
      latestFtp,
      currentWeightKg,
      completedRidesCount,
      totalRidesCount,
      completionPercent,
      getLog,
      toggleWorkoutComplete,
      updateWorkoutLog,
      toggleChecklistItem,
      addFtpEntry,
      deleteFtpEntry,
      addWeightEntry,
      deleteWeightEntry,
      updateProfile,
      exportBackupJson,
      importBackupJson,
      resetAllData,
    }),
    [
      data,
      weeks,
      allDaysMap,
      latestFtp,
      currentWeightKg,
      completedRidesCount,
      totalRidesCount,
      completionPercent,
      getLog,
      toggleWorkoutComplete,
      updateWorkoutLog,
      toggleChecklistItem,
      addFtpEntry,
      deleteFtpEntry,
      addWeightEntry,
      deleteWeightEntry,
      updateProfile,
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
