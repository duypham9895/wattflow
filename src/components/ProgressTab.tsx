import {
  ChevronDown,
  Download,
  LogIn,
  LogOut,
  RefreshCw,
  RotateCcw,
  Scale,
  Share2,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getIdealWeightAtDate } from '../data/cycleGenerator';
import { TOKENS } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageContext';
import {
  patchPersistedUiState,
  readPersistedUiState,
  type ProgressScope,
  type ProgressSubView,
} from '../lib/router';
import { useWattFlow } from '../store/useWattFlowStore';
import type {
  BaselineVolume,
  DayOfWeekIndex,
  DeloadCadence,
  Gender,
  IndoorApp,
  NeatLevel,
  RideMode,
  SensorTier,
} from '../types/wattflow';
import {
  addDays,
  diffDays,
  formatDateFull,
  formatDateShort,
  getTodayVN,
} from '../utils/dates';
import { calcAgeFromBirthYear, calcWPerKg } from '../utils/physiology';
import { detectPlatformEnv } from '../utils/platform';
import { ShareCardModal } from './ShareCardModal';

const ALL_DAYS: DayOfWeekIndex[] = [1, 2, 3, 4, 5, 6, 7];
const WEEKDAY_CAPS = [30, 45, 60, 75, 90] as const;
const WEEKEND_CAPS = [60, 90, 120, 150, 180] as const;

interface ChartPoint {
  dayOffset: number;
  date: string;
  target: number | null;
  actual: number | null;
}

interface ProgressTabProps {
  isActive: boolean;
  view: ProgressSubView;
  onChangeView: (view: ProgressSubView) => void;
}

export function ProgressTab({ isActive, view, onChangeView }: ProgressTabProps) {
  const { lang, setLang, t } = useLanguage();
  const {
    data,
    authMode,
    sessionEmail,
    activeCycle,
    latestFtp,
    currentWeightKg,
    completedRidesCount,
    totalRidesCount,
    completionPercent,
    weeklyStreak,
    stravaToast,
    openAuthGate,
    signOutCloud,
    addWeightEntry,
    deleteWeightEntry,
    updateProfile,
    connectStrava,
    syncStravaNow,
    clearStravaToast,
    exportBackupJson,
    importBackupJson,
    resetAllData,
  } = useWattFlow();

  const [scope, setScope] = useState<ProgressScope>(
    () => readPersistedUiState()?.progressScope ?? 'current',
  );
  const platform = useMemo(() => detectPlatformEnv(), []);
  const [weightDate, setWeightDate] = useState(getTodayVN);
  const [weightValue, setWeightValue] = useState(String(currentWeightKg));
  const [importStatus, setImportStatus] = useState<'idle' | 'ok' | 'error'>('idle');
  const [stravaBusy, setStravaBusy] = useState(false);
  const [stravaMsg, setStravaMsg] = useState<string | null>(null);
  const [birthYearDraft, setBirthYearDraft] = useState(String(data.profile.birthYear));
  const [heightDraft, setHeightDraft] = useState(String(data.profile.heightCm));

  const lastHandledStravaToastRef = useRef<string | null>(null);

  useEffect(() => {
    setBirthYearDraft(String(data.profile.birthYear));
    setHeightDraft(String(data.profile.heightCm));
  }, [data.profile.birthYear, data.profile.heightCm]);

  const minLabel = lang === 'vi' ? 'phút' : 'min';
  const weekdayCapOptions = Array.from(
    new Set([...WEEKDAY_CAPS, data.profile.weekdayCapMin]),
  ).sort((a, b) => a - b);
  const weekendCapOptions = Array.from(
    new Set([...WEEKEND_CAPS, data.profile.weekendCapMin]),
  ).sort((a, b) => a - b);
  const showMastersHint =
    calcAgeFromBirthYear(data.profile.birthYear) >= 40 &&
    data.profile.deloadCadence === '3:1';

  useEffect(() => {
    if (stravaToast && lastHandledStravaToastRef.current !== stravaToast) {
      lastHandledStravaToastRef.current = stravaToast;
      if (view !== 'settings') {
        onChangeView('settings');
      }
    } else if (!stravaToast) {
      lastHandledStravaToastRef.current = null;
    }
  }, [stravaToast, view, onChangeView]);

  const handleSelectScope = (nextScope: ProgressScope) => {
    setScope(nextScope);
    patchPersistedUiState({ progressScope: nextScope });
  };

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const resetDialogRef = useRef<HTMLDialogElement | null>(null);
  const shareDialogRef = useRef<HTMLDialogElement | null>(null);
  const stravaConnectingRef = useRef(false);
  const stravaTimeoutRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    const clearTimer = () => {
      if (stravaTimeoutRef.current !== null) {
        window.clearTimeout(stravaTimeoutRef.current);
        stravaTimeoutRef.current = null;
      }
    };
    const resetConnectingBusy = () => {
      if (!stravaConnectingRef.current) return;
      stravaConnectingRef.current = false;
      clearTimer();
      if (isMountedRef.current) setStravaBusy(false);
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        resetConnectingBusy();
      }
    };
    window.addEventListener('pageshow', resetConnectingBusy);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      isMountedRef.current = false;
      clearTimer();
      window.removeEventListener('pageshow', resetConnectingBusy);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const totalSpanDays = Math.max(1, activeCycle.totalWeeks * 7 - 1);
  const cycleEndDate = addDays(activeCycle.startDate, totalSpanDays);

  const allLogsCompleted = useMemo(
    () => Object.values(data.logs).filter((l) => l.completed).length,
    [data.logs],
  );

  const chronologicalWeights = useMemo(
    () => [...data.weightHistory].sort((a, b) => a.date.localeCompare(b.date)),
    [data.weightHistory],
  );
  const baselineWeight =
    scope === 'current'
      ? activeCycle.startWeightKg
      : chronologicalWeights[0]?.weightKg ?? activeCycle.startWeightKg;
  const weightDeltaKg = Number((currentWeightKg - baselineWeight).toFixed(1));
  const weightDeltaColor = weightDeltaKg < 0
    ? 'text-[var(--outdoor-text)]'
    : weightDeltaKg > 0 && activeCycle.type.includes('cut')
      ? 'text-[var(--amber-text)]'
      : 'text-[var(--text-primary)]';
  const ftpDelta = useMemo(() => {
    const entries = [...data.ftpHistory].sort((a, b) => a.date.localeCompare(b.date));
    return entries.length >= 2 ? entries[entries.length - 1].watts - entries[0].watts : null;
  }, [data.ftpHistory]);
  const remainingKg = Math.max(
    0,
    Number(((activeCycle.targetWeightKg >= activeCycle.startWeightKg ? 1 : -1) *
      (activeCycle.targetWeightKg - currentWeightKg)).toFixed(1)),
  );
  const wPerKg = calcWPerKg(latestFtp, currentWeightKg);

  const { chartData, originDate, maxOffset, ticks } = useMemo(() => {
    const byDate = new Map<string, number>();
    for (const w of data.weightHistory) {
      byDate.set(w.date, w.weightKg);
    }

    if (scope === 'current') {
      const datesSet = new Set<string>();
      for (let w = 0; w <= activeCycle.totalWeeks; w += 1) {
        const offset = Math.min(totalSpanDays, w * 7);
        datesSet.add(addDays(activeCycle.startDate, offset));
      }
      for (const entry of data.weightHistory) {
        const offset = diffDays(activeCycle.startDate, entry.date);
        if (offset >= 0 && offset <= totalSpanDays) datesSet.add(entry.date);
      }

      // If no weigh-in is logged on startDate itself, include latest pre-start baseline on Day 0
      const preStartWeight = [...chronologicalWeights]
        .reverse()
        .find((w) => w.date <= activeCycle.startDate)?.weightKg;

      const pts: ChartPoint[] = Array.from(datesSet)
        .sort((a, b) => a.localeCompare(b))
        .map((date) => ({
          dayOffset: diffDays(activeCycle.startDate, date),
          date,
          target: getIdealWeightAtDate(date, activeCycle),
          actual:
            byDate.get(date) ??
            (date === activeCycle.startDate ? (preStartWeight ?? null) : null),
        }));

      const q1 = Math.round(totalSpanDays * 0.25);
      const q2 = Math.round(totalSpanDays * 0.5);
      const q3 = Math.round(totalSpanDays * 0.75);
      return {
        chartData: pts,
        originDate: activeCycle.startDate,
        maxOffset: totalSpanDays,
        ticks: [0, q1, q2, q3, totalSpanDays],
      };
    }

    // All-time scope
    const sorted = [...data.weightHistory].sort((a, b) => a.date.localeCompare(b.date));
    const start = sorted[0]?.date ?? activeCycle.startDate;
    const end =
      sorted[sorted.length - 1]?.date && sorted[sorted.length - 1].date > cycleEndDate
        ? sorted[sorted.length - 1].date
        : cycleEndDate;
    const span = Math.max(7, diffDays(start, end));
    const pts: ChartPoint[] = sorted.map((w) => ({
      dayOffset: diffDays(start, w.date),
      date: w.date,
      target:
        w.date >= activeCycle.startDate && w.date <= cycleEndDate
          ? getIdealWeightAtDate(w.date, activeCycle)
          : null,
      actual: w.weightKg,
    }));
    return {
      chartData: pts,
      originDate: start,
      maxOffset: span,
      ticks: [0, Math.round(span / 2), span],
    };
  }, [data.weightHistory, scope, activeCycle, totalSpanDays, cycleEndDate]);

  const yDomain = useMemo<[number, number]>(() => {
    const values = chartData.flatMap(({ actual, target }) =>
      [actual, target].filter((value): value is number => value !== null && Number.isFinite(value)),
    );
    if (values.length === 0) return [0, 1];
    return [Math.floor(Math.min(...values) - 1), Math.ceil(Math.max(...values) + 1)];
  }, [chartData]);

  const today = getTodayVN();
  const pace = useMemo(() => {
    const windowStart = addDays(today, -14);
    // Keep one actual measurement per date. No synthetic daily values enter the rate.
    const byDate = new Map<string, number>();
    for (const entry of chronologicalWeights) {
      if (entry.date >= windowStart && entry.date <= today && Number.isFinite(entry.weightKg)) {
        byDate.set(entry.date, entry.weightKg);
      }
    }
    const logs = [...byDate].sort(([a], [b]) => a.localeCompare(b));
    if (logs.length < 2) return null;
    const [firstDate, firstWeight] = logs[0];
    const [lastDate, lastWeight] = logs[logs.length - 1];
    const elapsedDays = diffDays(firstDate, lastDate);
    if (elapsedDays < 3) return null;

    const weeklyRate = ((lastWeight - firstWeight) / elapsedDays) * 7;
    const direction = Math.sign(activeCycle.targetWeightKg - activeCycle.startWeightKg);
    const remaining = activeCycle.targetWeightKg - lastWeight;

    if (today < activeCycle.startDate) {
      return {
        status: 'pre_start' as const,
        weeklyRate,
        lastDate,
        projectedDate: null,
      };
    }

    if (activeCycle.type === 'maintenance_4w' || direction === 0) {
      const steady = Math.abs(remaining) <= 0.5 && Math.abs(weeklyRate) <= 0.15;
      return {
        status: steady ? ('maint_steady' as const) : ('maint_drifting' as const),
        weeklyRate,
        lastDate,
        projectedDate: null,
      };
    }
    if (remaining * direction <= 0) {
      return { status: 'on_track' as const, weeklyRate, lastDate, projectedDate: null };
    }
    if (weeklyRate * direction <= 0 || today > cycleEndDate) {
      return { status: 'behind' as const, weeklyRate, lastDate, projectedDate: null };
    }
    const daysToGoal = Math.ceil((remaining / weeklyRate) * 7);
    if (!Number.isFinite(daysToGoal) || daysToGoal > 36525) {
      return { status: 'behind' as const, weeklyRate, lastDate, projectedDate: null };
    }
    const projectedDate = addDays(lastDate, daysToGoal);
    if (projectedDate < today) {
      return { status: 'behind' as const, weeklyRate, lastDate, projectedDate: null };
    }
    return {
      status: projectedDate <= cycleEndDate ? ('on_track' as const) : ('behind' as const),
      weeklyRate,
      lastDate,
      projectedDate,
    };
  }, [chronologicalWeights, today, activeCycle, cycleEndDate]);

  const handleWeightSubmit = (e: FormEvent) => {
    e.preventDefault();
    const num = Number(weightValue);
    if (!Number.isFinite(num) || num < 35 || num > 220 || weightDate > getTodayVN()) return;
    addWeightEntry({
      date: weightDate || getTodayVN(),
      weightKg: Number(num.toFixed(1)),
    });
  };

  const handleStravaConnect = async () => {
    clearStravaToast();
    if (stravaTimeoutRef.current !== null) {
      window.clearTimeout(stravaTimeoutRef.current);
      stravaTimeoutRef.current = null;
    }
    stravaConnectingRef.current = true;
    setStravaBusy(true);
    setStravaMsg(null);
    const res = await connectStrava();
    if (!isMountedRef.current) return;
    if (!res.ok) {
      stravaConnectingRef.current = false;
      setStravaBusy(false);
      setStravaMsg(
        res.error === 'not_signed_in'
          ? t.progress.stravaGuestNotice
          : t.auth.errorGeneric,
      );
      return;
    }
    stravaTimeoutRef.current = window.setTimeout(() => {
      stravaTimeoutRef.current = null;
      if (!isMountedRef.current || !stravaConnectingRef.current) return;
      stravaConnectingRef.current = false;
      setStravaBusy(false);
    }, 12000);
  };

  const handleStravaSync = async () => {
    clearStravaToast();
    setStravaBusy(true);
    setStravaMsg(null);
    const res = await syncStravaNow();
    setStravaBusy(false);
    if (res.ok) {
      setStravaMsg(t.progress.stravaSyncedCount.replace('{n}', String(res.syncedCount ?? 0)));
    } else {
      setStravaMsg(t.auth.errorGeneric);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importBackupJson(text);
    if (res.ok) {
      if (res.lang) setLang(res.lang);
      setImportStatus('ok');
    } else {
      setImportStatus('error');
    }
    e.target.value = '';
  };

  const toggleWeeklyDay = (d: DayOfWeekIndex) => {
    const cur = data.profile.weeklyDays;
    if (cur.includes(d)) {
      if (cur.length <= 3) return;
      updateProfile({ weeklyDays: cur.filter((x) => x !== d) });
    } else {
      if (cur.length >= 6) return;
      updateProfile({ weeklyDays: [...cur, d].sort((a, b) => a - b) });
    }
  };

  const sortedWeights = [...data.weightHistory].sort((a, b) =>
    b.date.localeCompare(a.date),
  );

  const sharePayload = useMemo(
    () => ({
      lang,
      seasonName: lang === 'vi' ? activeCycle.nameVi : activeCycle.nameEn,
      weekLabel: `${activeCycle.totalWeeks}W`,
      completionPercent,
      completedRides: completedRidesCount,
      totalRides: totalRidesCount,
      weeklyStreak,
      weightDeltaKg: Number((currentWeightKg - activeCycle.startWeightKg).toFixed(1)),
      currentWeightKg,
      ftpWatts: latestFtp,
      wPerKg,
    }),
    [
      lang,
      activeCycle,
      completionPercent,
      completedRidesCount,
      totalRidesCount,
      weeklyStreak,
      currentWeightKg,
      latestFtp,
      wPerKg,
    ],
  );

  return (
    <div className="wf-panel space-y-5">
      <div role="group" aria-label={t.progress.heading} className="grid grid-cols-2 border-b border-[var(--rule)]">
        {(['analytics', 'settings'] as const).map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={view === item}
            aria-controls={`progress-${item}`}
            onClick={() => onChangeView(item)}
            className={`wf-btn -mb-px min-h-[48px] border-b-2 px-3 text-[15px] font-semibold ${
              view === item
                ? 'border-b-[var(--accent-volt)] text-[var(--accent-volt)]'
                : 'border-b-transparent text-[var(--text-secondary)] wf-hover-surface'
            }`}
          >
            {t.progress.subTabs[item]}
          </button>
        ))}
      </div>
      <div id="progress-analytics" hidden={view !== 'analytics'} className="space-y-5">
      {/* Scope remains selected when switching to settings. */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          {t.progress.subTabs.analytics}
        </h1>
        <div
          role="group"
          aria-label={t.progress.scopeGroupAria}
          className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-[var(--rule)] bg-[var(--bg-surface)] p-1"
        >
          <button
            type="button"
            aria-pressed={scope === 'current'}
            onClick={() => handleSelectScope('current')}
            className={`wf-btn min-h-[44px] rounded-lg px-3 text-[13px] font-semibold ${
              scope === 'current'
                ? 'bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            {t.progress.scopeCurrent}
          </button>
          <button
            type="button"
            aria-pressed={scope === 'all'}
            onClick={() => handleSelectScope('all')}
            className={`wf-btn min-h-[44px] rounded-lg px-3 text-[13px] font-semibold ${
              scope === 'all'
                ? 'bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            {t.progress.scopeAllTime}
          </button>
        </div>
      </div>

      {/* One open KPI band, separated by hairlines. */}
      <section className="grid grid-cols-2 border-y border-[var(--rule)]">
        <div className="min-w-0 border-r border-[var(--rule)] py-4 pr-4">
          <p className="text-[13px] font-medium text-[var(--text-muted)]">
            {t.progress.kpiWeight}
          </p>
          <p className="tabular-nums mt-1 text-2xl font-bold text-[var(--text-primary)]">
            {currentWeightKg.toFixed(1)} kg
          </p>
        </div>

        <div className="min-w-0 py-4 pl-4">
          <p className="text-[13px] font-medium text-[var(--text-muted)]">
            {t.progress.kpiWeightDelta}
          </p>
          <p className={`tabular-nums mt-1 text-2xl font-bold ${weightDeltaColor}`}>
            {weightDeltaKg > 0 ? '+' : ''}{weightDeltaKg.toFixed(1)} kg
          </p>
          <p className="tabular-nums mt-0.5 text-[13px] text-[var(--text-secondary)]">
            {t.progress.kpiLostRemaining.replace('{kg}', remainingKg.toFixed(1))}
          </p>
        </div>

        <div className="min-w-0 border-r border-t border-[var(--rule)] py-4 pr-4">
          <p className="text-[13px] font-medium text-[var(--text-muted)]">
            {t.progress.kpiCompletion}
          </p>
          <p className="tabular-nums mt-1 text-2xl font-bold text-[var(--accent-volt)]">
            {scope === 'current' ? `${completionPercent}%` : `${allLogsCompleted}`}
          </p>
          <p className="tabular-nums mt-0.5 text-[13px] text-[var(--text-secondary)]">
            {scope === 'current'
              ? `${completedRidesCount}/${totalRidesCount}`
              : t.progress.scopeAllTime}
          </p>
        </div>

        <div className="min-w-0 border-t border-[var(--rule)] py-4 pl-4">
          <p className="text-[13px] font-medium text-[var(--text-muted)]">
            {t.progress.kpiWPerKg}
          </p>
          <p className="tabular-nums mt-1 text-2xl font-bold text-[var(--text-primary)]">
            {wPerKg !== null ? `${wPerKg.toFixed(2)}` : '--'}
          </p>
          <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
            {wPerKg !== null ? `${latestFtp} W` : t.progress.noFtpShort}
          </p>
          {ftpDelta !== null && (
            <p className="tabular-nums mt-1 text-[13px] text-[var(--text-secondary)]">
              {t.progress.ftpGainLabel}: {ftpDelta > 0 ? '+' : ''}{ftpDelta}W
            </p>
          )}
        </div>
      </section>

      {/* Recharts Weight Trajectory */}
      <section className="space-y-3 border-b border-[var(--rule)] pb-5">
        <div>
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            {t.progress.chartTitle}
          </h2>
          <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
            {t.progress.chartSub}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[13px]">
          <span className="inline-flex items-center gap-1.5 text-[var(--text-primary)]">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[var(--accent-volt)]" />
            <span>{t.progress.chartActual}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
            <span aria-hidden="true" className="h-0.5 w-4 border-t-2 border-dashed border-[var(--text-muted)]" />
            <span>{t.progress.chartTarget}</span>
          </span>
        </div>

        <div className="h-[260px] min-h-[240px] w-full min-w-0">
          {isActive && view === 'analytics' ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={chartData}
                margin={{ top: 10, right: 14, left: -8, bottom: 4 }}
              >
                <CartesianGrid stroke="var(--rule)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="dayOffset"
                  type="number"
                  domain={[0, maxOffset]}
                  ticks={ticks}
                  tickFormatter={(val: number) => formatDateShort(addDays(originDate, val), lang)}
                  stroke="var(--text-muted)"
                  tick={{ fill: 'var(--text-secondary)', fontSize: 13 }}
                  tickLine={false}
                />
                <YAxis
                  width={52}
                  domain={yDomain}
                  stroke="var(--text-muted)"
                  tick={{ fill: 'var(--text-secondary)', fontSize: 13 }}
                  tickLine={false}
                  axisLine={false}
                  unit="kg"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--rule-ui)',
                    borderRadius: '12px',
                    color: 'var(--text-primary)',
                    fontSize: '13px',
                  }}
                  labelFormatter={(val) => formatDateFull(addDays(originDate, Number(val)), lang)}
                  formatter={(value, name) => [
                    `${Number(value).toFixed(1)} kg`,
                    name === 'actual' ? t.progress.chartActual : t.progress.chartTarget,
                  ]}
                />
                <Line
                  type="linear"
                  dataKey="target"
                  stroke="var(--text-muted)"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  connectNulls
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="linear"
                  dataKey="actual"
                  stroke={TOKENS.color.brand.volt}
                  strokeWidth={2.5}
                  connectNulls
                  dot={{ r: 4, fill: TOKENS.color.brand.volt, strokeWidth: 0 }}
                  activeDot={{ r: 6, fill: TOKENS.color.brand.volt }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : null}
        </div>
      </section>

      {/* The rate uses only dated measurements in the last 14 days. */}
      <section className="grid gap-2 border-b border-[var(--rule)] pb-5 sm:grid-cols-2">
        <div>
          <h2 className="text-[13px] font-semibold text-[var(--text-secondary)]">{t.progress.paceLabel}</h2>
          <p className="tabular-nums mt-1 text-lg font-bold text-[var(--text-primary)]">
            {pace
              ? (() => {
                  const rounded = Number(pace.weeklyRate.toFixed(1));
                  const safe = Object.is(rounded, -0) ? 0 : rounded;
                  return `${safe > 0 ? '+' : ''}${safe.toFixed(1)} ${t.progress.paceUnit}`;
                })()
              : '--'}
          </p>
          {pace && <p className="tabular-nums text-[13px] text-[var(--text-muted)]">{formatDateFull(pace.lastDate, lang)}</p>}
        </div>
        <div className="text-[13px] text-[var(--text-secondary)]">
          {pace ? (
            <>
              <p
                className={
                  pace.status === 'on_track' || pace.status === 'maint_steady'
                    ? 'text-[var(--outdoor-text)]'
                    : pace.status === 'pre_start'
                      ? 'text-[var(--text-secondary)]'
                      : 'text-[var(--amber-text)]'
                }
              >
                {pace.status === 'on_track'
                  ? t.progress.paceOnTrack
                  : pace.status === 'maint_steady'
                    ? t.progress.paceMaintSteady
                    : pace.status === 'maint_drifting'
                      ? t.progress.paceMaintDrifting
                      : pace.status === 'pre_start'
                        ? t.progress.pacePreStart
                        : t.progress.paceBehind}
              </p>
              {pace.projectedDate && (
                <p className="tabular-nums mt-1">{t.progress.projectedGoalLabel}: {formatDateFull(pace.projectedDate, lang)}</p>
              )}
            </>
          ) : <p>{t.progress.paceNeedMore}</p>}
        </div>
      </section>

      {/* Weight Log Form */}
      <section className="space-y-3 border-b border-[var(--rule)] pb-5">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <Scale className="h-4 w-4 text-[var(--accent-volt)]" />
          <h2>{t.progress.logWeightTitle}</h2>
        </div>

        <form onSubmit={handleWeightSubmit} className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 [&>div]:min-w-0">
          <div className="space-y-1">
            <label htmlFor="weight-date-input" className="block text-[13px] font-medium text-[var(--text-secondary)]">
              {t.progress.weightDateLabel}
            </label>
            <input
              id="weight-date-input"
              type="date"
              required
              max={today}
              value={weightDate}
              onChange={(e) => setWeightDate(e.target.value)}
              className="tabular-nums min-h-[44px] w-full px-3"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="weight-kg-input" className="block text-[13px] font-medium text-[var(--text-secondary)]">
              {t.progress.weightValueLabel}
            </label>
            <input
              id="weight-kg-input"
              type="number"
              inputMode="decimal"
              step="0.1"
              min={35}
              max={220}
              required
              value={weightValue}
              onChange={(e) => setWeightValue(e.target.value)}
              className="tabular-nums min-h-[44px] w-full px-3"
            />
          </div>

          <button
            type="submit"
            className="wf-btn min-[400px]:col-span-2 min-h-[44px] w-full rounded-xl bg-[var(--accent-volt)] px-4 text-sm font-bold text-[var(--accent-volt-ink)]"
          >
            {t.progress.saveWeightBtn}
          </button>
        </form>

        {sortedWeights.length > 0 && (
          <div className="border-t border-[var(--rule)] pt-3">
            <h3 className="mb-1.5 text-[13px] font-semibold text-[var(--text-secondary)]">
              {t.progress.recentWeightsTitle}
            </h3>
            <ul className="divide-y divide-[var(--rule)]">
              {sortedWeights.slice(0, 8).map((entry) => (
                <li
                  key={entry.id}
                  className="flex min-h-[44px] items-center justify-between gap-2 py-1 text-sm"
                >
                  <div>
                    <span className="tabular-nums font-bold text-[var(--text-primary)]">
                      {entry.weightKg.toFixed(1)} kg
                    </span>
                    <span className="tabular-nums ml-2.5 text-[13px] text-[var(--text-muted)]">
                      {formatDateFull(entry.date, lang)}
                    </span>
                  </div>
                  {sortedWeights.length > 1 && (
                    <button
                      type="button"
                      onClick={() => deleteWeightEntry(entry.id)}
                      aria-label={`${t.zones.deleteEntry} ${entry.weightKg}kg`}
                      className="wf-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] wf-hover-elevated"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Share Story 9:16 CTA */}
      <button
        type="button"
        onClick={() => shareDialogRef.current?.showModal()}
        className="wf-btn flex min-h-[48px] w-full items-center justify-center gap-2 border-y border-[var(--rule)] px-4 text-sm font-bold text-[var(--accent-volt)] wf-hover-elevated"
      >
        <Share2 className="h-4 w-4" />
        <span>{t.progress.shareCardBtn}</span>
      </button>

      </div>
      <div id="progress-settings" hidden={view !== 'settings'} className="space-y-5">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          {t.progress.subTabs.settings}
        </h1>
        <section className="space-y-2 border-b border-[var(--rule)] pb-5">
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            {t.progress.accountTitle}
          </h2>
          {authMode === 'cloud' && sessionEmail ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] text-[var(--text-secondary)]">
                {t.progress.signedInAs}: <strong className="text-[var(--text-primary)]">{sessionEmail}</strong>
              </span>
              <button
                type="button"
                onClick={() => signOutCloud()}
                className="wf-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[var(--bg-elevated)] px-3 text-[13px] font-semibold text-[var(--text-primary)]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{t.auth.signOutBtn}</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] text-[var(--text-secondary)]">
                {t.progress.guestModeLabel}
              </span>
              <button
                type="button"
                onClick={openAuthGate}
                className="wf-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[var(--bg-elevated)] px-3 text-[13px] font-semibold text-[var(--accent-volt)]"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>{t.auth.signInPromptBtn}</span>
              </button>
            </div>
          )}
          {platform.isIOSSafariBrowser && (
            <p className="border-l-2 border-[var(--indoor)] pl-3 text-[13px] leading-relaxed text-[var(--text-secondary)]">
              {t.progress.iosHomeScreenTip}
            </p>
          )}
        </section>

      {/* Strava Sync Card */}
      <section className="space-y-3 border-b border-[var(--rule)] pb-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            {t.progress.stravaTitle}
          </h2>
          <span
            className={`text-right text-[13px] font-semibold ${
              data.stravaConnected
                ? 'text-[var(--outdoor-text)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            {data.stravaConnected
              ? t.progress.stravaConnectedStatus
              : t.progress.stravaNotConnectedStatus}
          </span>
        </div>

        <p className="text-[13px] text-[var(--text-secondary)]">{t.progress.stravaPopupNote}</p>

        {authMode !== 'cloud' ? (
          <div className="space-y-2">
            <p className="text-[13px] text-[var(--amber-text)]">{t.progress.stravaGuestNotice}</p>
            <button
              type="button"
              onClick={handleStravaConnect}
              className="wf-btn flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--strava)] px-4 text-sm font-bold text-[var(--accent-volt-ink)]"
            >
              <span>{t.progress.stravaConnectBtn}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {!data.stravaConnected ? (
              <button
                type="button"
                disabled={stravaBusy}
                onClick={handleStravaConnect}
                className="wf-btn sm:col-span-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--strava)] px-4 text-sm font-bold text-[var(--accent-volt-ink)] disabled:opacity-60"
              >
                <span>{t.progress.stravaConnectBtn}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={stravaBusy}
                onClick={handleStravaSync}
                className="wf-btn sm:col-span-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--strava)] px-4 text-sm font-bold text-[var(--accent-volt-ink)] disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${stravaBusy ? 'animate-spin motion-reduce:animate-none' : ''}`} />
                <span>{stravaBusy ? t.progress.stravaSyncing : t.progress.stravaSyncBtn}</span>
              </button>
            )}
          </div>
        )}

        {stravaToast === 'error' && (
          <p
            role="alert"
            className="border-l-2 border-[var(--danger)] pl-3 py-2 text-[13px] font-medium text-[var(--danger)]"
          >
            {t.auth.errorGeneric}
          </p>
        )}
        {(stravaToast === 'connected' || stravaMsg) && (
          <p className="border-l-2 border-[var(--outdoor)] pl-3 py-2 text-[13px] font-medium text-[var(--outdoor-text)]">
            {stravaToast === 'connected' ? t.progress.stravaConnectedStatus : stravaMsg}
          </p>
        )}
      </section>

      {/* Schedule & Recovery Settings */}
      <section className="space-y-4">
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          {t.progress.settingsTitle}
        </h2>

        {/* Weekly Days */}
        <div className="space-y-1.5">
          <span className="block text-[13px] font-medium text-[var(--text-secondary)]">
            {t.progress.weeklyDaysLabel} ({data.profile.weeklyDays.length}/6)
          </span>
          <div className="-mx-1 flex gap-1.5 overflow-x-auto no-scrollbar px-1 py-1 scroll-px-1 snap-x snap-proximity">
            {ALL_DAYS.map((d) => {
              const active = data.profile.weeklyDays.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleWeeklyDay(d)}
                  className={`wf-btn snap-start min-h-[44px] min-w-[44px] flex-1 rounded-xl border text-[13px] font-bold ${
                    active
                      ? 'border-[var(--accent-volt)] bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
                      : 'border-transparent bg-[var(--bg-elevated)] text-[var(--text-secondary)] wf-hover-surface'
                  }`}
                >
                  {t.weekdaysShort[d]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 [&>div]:min-w-0">
          <div className="space-y-1">
            <label htmlFor="st-weekday-cap" className="block text-[13px] font-medium text-[var(--text-secondary)]">
              {t.progress.weekdayCapLabel}
            </label>
            <select
              id="st-weekday-cap"
              value={data.profile.weekdayCapMin}
              onChange={(e) => updateProfile({ weekdayCapMin: Number(e.target.value) })}
              className="tabular-nums min-h-[44px] w-full px-3"
            >
              {weekdayCapOptions.map((m) => (
                <option key={m} value={m}>
                  {m} {minLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="st-weekend-cap" className="block text-[13px] font-medium text-[var(--text-secondary)]">
              {t.progress.weekendCapLabel}
            </label>
            <select
              id="st-weekend-cap"
              value={data.profile.weekendCapMin}
              onChange={(e) => updateProfile({ weekendCapMin: Number(e.target.value) })}
              className="tabular-nums min-h-[44px] w-full px-3"
            >
              {weekendCapOptions.map((m) => (
                <option key={m} value={m}>
                  {m} {minLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="col-span-2 sm:col-span-1 space-y-1">
            <label htmlFor="st-ride-mode" className="block text-[13px] font-medium text-[var(--text-secondary)]">
              {t.progress.rideModeLabel}
            </label>
            <select
              id="st-ride-mode"
              value={data.profile.rideMode}
              onChange={(e) => updateProfile({ rideMode: e.target.value as RideMode })}
              className="min-h-[44px] w-full px-3"
            >
              <option value="hybrid">{t.rideModes.hybrid.title}</option>
              <option value="indoor">{t.rideModes.indoor.title}</option>
              <option value="outdoor">{t.rideModes.outdoor.title}</option>
            </select>
          </div>

          <div className="col-span-2 sm:col-span-1 space-y-1">
            <label htmlFor="st-sensor-tier" className="block text-[13px] font-medium text-[var(--text-secondary)]">
              {t.progress.sensorTierLabel}
            </label>
            <select
              id="st-sensor-tier"
              value={data.profile.sensorTier}
              onChange={(e) => updateProfile({ sensorTier: e.target.value as SensorTier })}
              className="min-h-[44px] w-full px-3"
            >
              <option value="power">{t.sensorTiers.power.title}</option>
              <option value="hr">{t.sensorTiers.hr.title}</option>
              <option value="rpe">{t.sensorTiers.rpe.title}</option>
            </select>
          </div>

          {data.profile.rideMode !== 'outdoor' && (
            <div className="col-span-2 space-y-1">
              <label htmlFor="st-indoor-app" className="block text-[13px] font-medium text-[var(--text-secondary)]">
                {t.progress.indoorAppLabel}
              </label>
              <select
                id="st-indoor-app"
                value={data.profile.indoorApp}
                onChange={(e) => updateProfile({ indoorApp: e.target.value as IndoorApp })}
                className="min-h-[44px] w-full px-3"
              >
                {(['MyWhoosh', 'Zwift', 'Rouvy', 'TrainerRoad', 'BikeComputer'] as const).map((app) => (
                  <option key={app} value={app}>
                    {t.indoorApps[app]}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="col-span-2 sm:col-span-1 space-y-1">
            <label htmlFor="st-baseline-vol" className="block text-[13px] font-medium text-[var(--text-secondary)]">
              {t.progress.baselineVolumeLabel}
            </label>
            <select
              id="st-baseline-vol"
              value={data.profile.baselineVolume}
              onChange={(e) =>
                updateProfile({ baselineVolume: e.target.value as BaselineVolume })
              }
              className="min-h-[44px] w-full px-3"
            >
              {(['low', 'moderate', 'high'] as const).map((vol) => (
                <option key={vol} value={vol}>
                  {t.baselineVolumes[vol].title}
                </option>
              ))}
            </select>
          </div>

          <div className="col-span-2 sm:col-span-1 space-y-1">
            <label htmlFor="st-deload-cadence" className="block text-[13px] font-medium text-[var(--text-secondary)]">
              {t.progress.deloadCadenceLabel}
            </label>
            <select
              id="st-deload-cadence"
              value={data.profile.deloadCadence}
              onChange={(e) =>
                updateProfile({ deloadCadence: e.target.value as DeloadCadence })
              }
              className="min-h-[44px] w-full px-3"
            >
              {(['3:1', '2:1'] as const).map((cad) => (
                <option key={cad} value={cad}>
                  {t.deloadCadences[cad]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {showMastersHint && (
          <p className="border-l-2 border-[var(--amber)] pl-3 py-0.5 text-[13px] leading-relaxed text-[var(--amber-text)]">
            {t.progress.mastersHint}
          </p>
        )}

        {data.profile.rideMode === 'hybrid' && (
          <label className="flex min-h-[44px] cursor-pointer items-center gap-3 border-y border-[var(--rule)] py-3">
            <input
              type="checkbox"
              checked={data.profile.clusterHybrid}
              onChange={(e) => updateProfile({ clusterHybrid: e.target.checked })}
              className="h-5 w-5 shrink-0"
            />
            <span className="text-[13px] font-medium text-[var(--text-primary)]">
              {t.progress.clusterHybridLabel}
            </span>
          </label>
        )}

        <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
          {t.progress.zonesLinkHint}
        </p>

        {/* Nutrition & Body Metrics */}
        <details className="wf-week border-y border-[var(--rule)] py-1">
          <summary className="flex min-h-[48px] items-center justify-between gap-2 py-2 select-none">
            <div className="min-w-0">
              <span className="block text-sm font-bold text-[var(--text-primary)]">
                {t.progress.nutritionProfileTitle}
              </span>
              <span className="block text-[13px] text-[var(--text-secondary)]">
                {t.progress.nutritionProfileNote}
              </span>
            </div>
            <ChevronDown className="wf-chevron h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
          </summary>

          <div className="grid grid-cols-2 gap-3 pt-2 pb-4 [&>div]:min-w-0">
            <div className="space-y-1">
              <label htmlFor="st-gender" className="block text-[13px] font-medium text-[var(--text-secondary)]">
                {t.progress.genderLabel}
              </label>
              <select
                id="st-gender"
                value={data.profile.gender}
                onChange={(e) => updateProfile({ gender: e.target.value as Gender })}
                className="min-h-[44px] w-full px-3"
              >
                <option value="male">{t.genders.male}</option>
                <option value="female">{t.genders.female}</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="st-birth-year" className="block text-[13px] font-medium text-[var(--text-secondary)]">
                {t.progress.birthYearLabel}
              </label>
              <input
                id="st-birth-year"
                type="number"
                inputMode="numeric"
                min={1940}
                max={2012}
                value={birthYearDraft}
                onChange={(e) => {
                  const raw = e.target.value;
                  setBirthYearDraft(raw);
                  const n = Math.round(Number(raw));
                  if (raw.trim() !== '' && Number.isFinite(n) && n >= 1940 && n <= 2012) {
                    updateProfile({ birthYear: n });
                  }
                }}
                onBlur={() => setBirthYearDraft(String(data.profile.birthYear))}
                className="tabular-nums min-h-[44px] w-full px-3"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="st-height" className="block text-[13px] font-medium text-[var(--text-secondary)]">
                {t.progress.heightLabel}
              </label>
              <input
                id="st-height"
                type="number"
                inputMode="numeric"
                min={120}
                max={220}
                value={heightDraft}
                onChange={(e) => {
                  const raw = e.target.value;
                  setHeightDraft(raw);
                  const n = Math.round(Number(raw));
                  if (raw.trim() !== '' && Number.isFinite(n) && n >= 120 && n <= 220) {
                    updateProfile({ heightCm: n });
                  }
                }}
                onBlur={() => setHeightDraft(String(data.profile.heightCm))}
                className="tabular-nums min-h-[44px] w-full px-3"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="st-neat-level" className="block text-[13px] font-medium text-[var(--text-secondary)]">
                {t.progress.neatLevelLabel}
              </label>
              <select
                id="st-neat-level"
                value={data.profile.neatLevel}
                onChange={(e) => updateProfile({ neatLevel: e.target.value as NeatLevel })}
                className="min-h-[44px] w-full px-3"
              >
                {(['sedentary', 'moderate', 'active'] as const).map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {t.neatLevels[lvl]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </details>

        {/* Backup & Reset */}
        <div className="space-y-3 pt-2">
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            {t.progress.backupTitle}
          </h3>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => exportBackupJson(lang)}
              className="wf-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--bg-elevated)] px-4 text-sm font-semibold text-[var(--text-primary)] wf-hover-surface"
            >
              <Download className="h-4 w-4 text-[var(--accent-volt)]" />
              <span>{t.progress.exportBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="wf-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--bg-elevated)] px-4 text-sm font-semibold text-[var(--text-primary)] wf-hover-surface"
            >
              <Upload className="h-4 w-4 text-[var(--indoor)]" />
              <span>{t.progress.importBtn}</span>
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            tabIndex={-1}
            aria-hidden="true"
            className="sr-only"
          />

          {importStatus === 'ok' && (
            <p className="border-l-2 border-[var(--outdoor)] pl-3 py-2 text-[13px] font-medium text-[var(--outdoor-text)]">
              {t.progress.importSuccess}
            </p>
          )}
          {importStatus === 'error' && (
            <p className="border-l-2 border-[var(--danger)] pl-3 py-2 text-[13px] font-medium text-[var(--danger)]">
              {t.progress.importError}
            </p>
          )}

          <div className="pt-2">
            <button
              type="button"
              onClick={() => resetDialogRef.current?.showModal()}
              className="wf-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--danger-border)] bg-transparent px-4 text-sm font-semibold text-[var(--danger)] wf-hover-elevated"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{t.progress.resetBtn}</span>
            </button>
          </div>
        </div>
      </section>

      </div>

      <ShareCardModal dialogRef={shareDialogRef} payload={sharePayload} />

      <dialog
        ref={resetDialogRef}
        aria-labelledby="reset-dialog-title"
        className="wf-dialog"
      >
        <div className="space-y-4 p-5">
          <h2 id="reset-dialog-title" className="text-lg font-bold text-[var(--text-primary)]">
            {t.progress.resetDialogTitle}
          </h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            {t.progress.resetDialogBody}
          </p>
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              autoFocus
              onClick={() => resetDialogRef.current?.close()}
              className="wf-btn min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm font-semibold text-[var(--text-primary)]"
            >
              {t.progress.resetCancel}
            </button>
            <button
              type="button"
              onClick={() => {
                resetAllData();
                resetDialogRef.current?.close();
              }}
              className="wf-btn min-h-[44px] rounded-xl bg-[var(--danger-fill)] px-3 text-sm font-bold text-white"
            >
              {t.progress.resetConfirm}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
