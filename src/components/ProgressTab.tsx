import {
  Activity,
  ChevronDown,
  Download,
  FileUp,
  LogIn,
  LogOut,
  RefreshCw,
  RotateCcw,
  Scale,
  Share2,
  ShieldAlert,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  computeHybridSplitSummary,
  getIdealWeightAtDate,
} from '../data/cycleGenerator';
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
  PlanSource,
  RideActivity,
  RideMode,
  SensorTier,
  TidModel,
} from '../types/wattflow';
import {
  addDays,
  diffDays,
  formatDateFull,
  formatDateShort,
  getTodayVN,
} from '../utils/dates';
import { parseRideFile } from '../utils/fitImporter';
import { buildNiceAxisScale } from '../utils/chartScale';
import {
  calcAgeFromBirthYear,
  calcWPerKg,
  isWeightCutCycleType,
} from '../utils/physiology';
import { detectPlatformEnv } from '../utils/platform';
import { CloudSyncSettings } from './CloudSyncSettings';
import { ShareCardModal } from './ShareCardModal';

const ALL_DAYS: DayOfWeekIndex[] = [1, 2, 3, 4, 5, 6, 7];
const WEEKDAY_CAPS = [30, 45, 60, 75, 90] as const;
const WEEKEND_CAPS = [60, 90, 120, 150, 180, 240, 300, 360] as const;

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
  onGoToToday?: () => void;
  onGoToZones?: () => void;
}

export function ProgressTab({
  isActive,
  view,
  onChangeView,
  onGoToToday,
  onGoToZones,
}: ProgressTabProps) {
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
    diagnostics,
    stravaToast,
    openAuthGate,
    signOutCloud,
    addWeightEntry,
    deleteWeightEntry,
    updateProfile,
    connectStrava,
    syncStravaNow,
    importRideActivities,
    deleteRideActivity,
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
  const [fitImportBusy, setFitImportBusy] = useState(false);
  const [fitImportMsg, setFitImportMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [stravaBusy, setStravaBusy] = useState(false);
  const [stravaMsg, setStravaMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [birthYearDraft, setBirthYearDraft] = useState(String(data.profile.birthYear));
  const [heightDraft, setHeightDraft] = useState(String(data.profile.heightCm));
  const [showAllRides, setShowAllRides] = useState(false);

  const fitInputRef = useRef<HTMLInputElement | null>(null);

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

  const yScale = useMemo(() => {
    const values = chartData.flatMap(({ actual, target }) =>
      [actual, target].filter((value): value is number => value !== null && Number.isFinite(value)),
    );
    return buildNiceAxisScale(values, { padding: 0.8, targetIntervals: 4, minStep: 1 });
  }, [chartData]);

  const pmcYScale = useMemo(() => {
    const values = diagnostics.pmcSeries.flatMap((p) => [p.ctl, p.atl, p.tsb]);
    return buildNiceAxisScale(values, {
      padding: 4,
      targetIntervals: 4,
      includeZero: true,
      minStep: 5,
    });
  }, [diagnostics.pmcSeries]);

  const pmcDateTicks = useMemo(() => {
    const n = diagnostics.pmcSeries.length;
    if (n === 0) return [];
    const indices = Array.from(
      new Set([0, Math.round((n - 1) / 3), Math.round(((n - 1) * 2) / 3), n - 1]),
    );
    return indices.map((idx) => diagnostics.pmcSeries[idx].date);
  }, [diagnostics.pmcSeries]);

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
      setStravaMsg({
        kind: 'error',
        text:
          res.error === 'not_signed_in'
            ? t.progress.stravaGuestNotice
            : res.error === 'not_configured'
              ? t.progress.stravaNotConfigured
              : t.progress.stravaConnectError,
      });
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
      setStravaMsg({
        kind: 'ok',
        text: t.progress.stravaSyncedCount.replace('{n}', String(res.syncedCount ?? 0)),
      });
    } else {
      setStravaMsg({ kind: 'error', text: t.progress.stravaSyncError });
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

  const handleFitFilesChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files ?? []);
    if (fileList.length === 0) return;
    setFitImportBusy(true);
    setFitImportMsg(null);
    const parsed: RideActivity[] = [];
    let failedCount = 0;

    for (const file of fileList) {
      try {
        const act = await parseRideFile(file, data.profile, latestFtp);
        parsed.push(act);
      } catch {
        failedCount += 1;
      }
    }

    if (parsed.length > 0) {
      const receipt = importRideActivities(parsed);
      const okMsg = t.progress.fitImportReceipt
        .replace('{added}', String(receipt.addedCount))
        .replace('{replaced}', String(receipt.replacedCount))
        .replace('{skipped}', String(receipt.skippedDuplicates));
      setFitImportMsg({
        kind: failedCount > 0 ? 'error' : 'ok',
        text: failedCount > 0 ? `${okMsg} (${failedCount} failed)` : okMsg,
      });
    } else {
      setFitImportMsg({ kind: 'error', text: t.progress.fitImportError });
    }

    setFitImportBusy(false);
    e.target.value = '';
  };

  const toggleWeeklyDay = (d: DayOfWeekIndex) => {
    const cur = data.profile.weeklyDays;
    if (cur.includes(d)) {
      if (cur.length <= 3) return;
      const nextDays = cur.filter((x) => x !== d);
      updateProfile({
        weeklyDays: nextDays,
        ...(Array.isArray(data.profile.hybridOutdoorDays)
          ? { hybridOutdoorDays: data.profile.hybridOutdoorDays.filter((x) => x !== d) }
          : {}),
      });
    } else {
      if (cur.length >= 6) return;
      updateProfile({ weeklyDays: [...cur, d].sort((a, b) => a - b) });
    }
  };

  const hybridSummary = computeHybridSplitSummary(
    data.profile.weeklyDays,
    data.profile.hybridOutdoorDays,
    data.profile.clusterHybrid,
  );

  const toggleHybridOutdoorDay = (d: DayOfWeekIndex) => {
    const next = hybridSummary.resolvedOutdoorDays.includes(d)
      ? hybridSummary.resolvedOutdoorDays.filter((x) => x !== d)
      : [...hybridSummary.resolvedOutdoorDays, d].sort((a, b) => a - b);
    updateProfile({ hybridOutdoorDays: next });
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

  const sortedActivities = useMemo(
    () => [...(data.activities ?? [])].sort((a, b) => b.startTimeIso.localeCompare(a.startTimeIso)),
    [data.activities],
  );
  const isWeightCutCycle = isWeightCutCycleType(activeCycle.type);

  const readinessColorClass =
    diagnostics.readiness === 'red'
      ? 'text-[var(--danger)]'
      : diagnostics.readiness === 'yellow'
        ? 'text-[var(--amber-text)]'
        : 'text-[var(--outdoor-text)]';

  const riderDiagnosticsSection = (
    <section aria-labelledby="diag-heading" className="space-y-3 border-y border-[var(--rule)] py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldAlert className={`h-4 w-4 shrink-0 ${readinessColorClass}`} />
          <h2 id="diag-heading" className="text-base font-bold text-[var(--text-primary)]">
            {t.progress.diagTitle}
          </h2>
        </div>
        <span className={`text-[13px] font-semibold ${readinessColorClass}`}>
          {t.progress.diagReadinessLabels[diagnostics.readiness]}
        </span>
      </div>

      <p className="tabular-nums text-[13px] text-[var(--text-secondary)]">
        {t.progress.diagConfidence[diagnostics.confidenceLevel]} · {diagnostics.ridesLast28d}{' '}
        {t.plan.filters.ridesShort} ({lang === 'vi' ? '28 ngày' : '28d'}) ·{' '}
        {diagnostics.weeklyHoursLast28d}{' '}
        {lang === 'vi' ? 'giờ/tuần' : 'h/wk'}
      </p>

      {diagnostics.wellness.status !== 'no_data' && (
        <div className="space-y-1.5 border-t border-[var(--rule)] pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-[var(--text-secondary)]">
              {t.progress.wellnessTitle}
            </span>
            {diagnostics.wellness.latestDate && (
              <span className="tabular-nums text-[13px] text-[var(--text-muted)]">
                {formatDateShort(diagnostics.wellness.latestDate, lang)}
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2 pt-0.5 [&>div]:min-w-0">
            <div>
              <span className="block text-[13px] text-[var(--text-muted)]">
                {t.progress.wellnessHrvLabel}
              </span>
              <span
                className={`tabular-nums text-base font-bold ${
                  diagnostics.wellness.status === 'alert'
                    ? 'text-[var(--danger)]'
                    : diagnostics.wellness.status === 'caution'
                      ? 'text-[var(--amber-text)]'
                      : 'text-[var(--text-primary)]'
                }`}
              >
                {diagnostics.wellness.latestHrv !== null ? `${diagnostics.wellness.latestHrv} ms` : '--'}
              </span>
              {diagnostics.wellness.hrvDeltaPct !== null && (
                <span className="tabular-nums block text-[13px] text-[var(--text-muted)]">
                  {diagnostics.wellness.hrvDeltaPct > 0 ? '+' : ''}
                  {diagnostics.wellness.hrvDeltaPct}% ({t.progress.wellnessBaselineUnit})
                </span>
              )}
            </div>
            <div>
              <span className="block text-[13px] text-[var(--text-muted)]">
                {t.progress.wellnessRhrLabel}
              </span>
              <span className="tabular-nums text-base font-bold text-[var(--text-primary)]">
                {diagnostics.wellness.latestRestingHr !== null
                  ? `${diagnostics.wellness.latestRestingHr} bpm`
                  : '--'}
              </span>
              {diagnostics.wellness.rhrDeltaBpm !== null && (
                <span className="tabular-nums block text-[13px] text-[var(--text-muted)]">
                  {diagnostics.wellness.rhrDeltaBpm > 0 ? '+' : ''}
                  {diagnostics.wellness.rhrDeltaBpm} bpm ({t.progress.wellnessBaselineUnit})
                </span>
              )}
            </div>
            <div>
              <span className="block text-[13px] text-[var(--text-muted)]">
                {t.progress.wellnessSleepLabel}
              </span>
              <span className="tabular-nums text-base font-bold text-[var(--text-primary)]">
                {diagnostics.wellness.latestSleepHours !== null
                  ? `${diagnostics.wellness.latestSleepHours}h`
                  : '--'}
              </span>
            </div>
          </div>
        </div>
      )}

      {diagnostics.deloadRecommendation.shouldSuggestTwoToOne && (
        <aside
          data-testid="deload-2to1-banner"
          className="space-y-2.5 border-l-2 border-[var(--amber)] pl-3 py-1"
        >
          <p className="text-[14px] font-bold text-[var(--amber-text)]">
            {t.progress.deload21Title}
          </p>
          <ul className="space-y-0.5 text-[13px] text-[var(--text-secondary)]">
            {(lang === 'vi'
              ? diagnostics.deloadRecommendation.reasonsVi
              : diagnostics.deloadRecommendation.reasonsEn
            ).map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2 pt-0.5">
            <button
              type="button"
              onClick={() =>
                updateProfile({ deloadCadence: '2:1', dismissedTwoToOneUntil: null })
              }
              className="wf-btn min-h-[44px] rounded-xl bg-[var(--accent-volt)] px-3.5 text-[13px] font-bold text-[var(--accent-volt-ink)]"
            >
              {t.progress.deload21AcceptBtn}
            </button>
            <button
              type="button"
              onClick={() =>
                updateProfile({
                  dismissedTwoToOneUntil: addDays(getTodayVN(), 28),
                })
              }
              className="wf-btn min-h-[44px] rounded-xl border border-[var(--rule-ui)] px-3.5 text-[13px] font-semibold text-[var(--text-secondary)] wf-hover-elevated"
            >
              {t.progress.deload21DismissBtn}
            </button>
          </div>
        </aside>
      )}

      <ul className="divide-y divide-[var(--rule)] border-t border-[var(--rule)]">
        {diagnostics.gaps.map((gap) => {
          const borderCls =
            gap.severity === 'high'
              ? 'border-l-[var(--danger)]'
              : gap.severity === 'medium'
                ? 'border-l-[var(--amber)]'
                : 'border-l-[var(--outdoor)]';
          const titleCls =
            gap.severity === 'high'
              ? 'text-[var(--danger)]'
              : gap.severity === 'medium'
                ? 'text-[var(--amber-text)]'
                : 'text-[var(--outdoor-text)]';
          const actionLabel =
            gap.actionKind === 'import_data'
              ? t.progress.diagActionImport
              : gap.actionKind === 'go_zones'
                ? t.progress.diagActionZones
                : gap.actionKind === 'go_today'
                  ? t.progress.diagActionToday
                  : null;

          return (
            <li key={gap.id} className={`space-y-1.5 border-l-2 py-3 pl-3 ${borderCls}`}>
              <p className={`text-sm font-bold leading-snug ${titleCls}`}>
                {lang === 'vi' ? gap.titleVi : gap.titleEn}
              </p>
              <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                {lang === 'vi' ? gap.reasonVi : gap.reasonEn}
              </p>
              <p className="text-[13px] text-[var(--text-primary)]">
                {lang === 'vi' ? gap.actionVi : gap.actionEn}
              </p>
              {actionLabel && (
                <div className="pt-1">
                  <button
                    type="button"
                    disabled={gap.actionKind === 'import_data' && fitImportBusy}
                    onClick={() => {
                      if (gap.actionKind === 'import_data') fitInputRef.current?.click();
                      else if (gap.actionKind === 'go_zones') onGoToZones?.();
                      else if (gap.actionKind === 'go_today') onGoToToday?.();
                    }}
                    className="wf-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--rule-ui)] bg-transparent px-3.5 text-[13px] font-semibold text-[var(--text-primary)] wf-hover-elevated"
                  >
                    {gap.actionKind === 'import_data' && (
                      <FileUp className="h-3.5 w-3.5 text-[var(--accent-volt)]" />
                    )}
                    <span>{actionLabel}</span>
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {fitImportMsg && (
        <p
          className={`border-l-2 pl-3 py-1 text-[13px] font-medium ${
            fitImportMsg.kind === 'error'
              ? 'border-[var(--danger)] text-[var(--danger)]'
              : 'border-[var(--outdoor)] text-[var(--outdoor-text)]'
          }`}
        >
          {fitImportMsg.text}
        </p>
      )}
    </section>
  );

  const enduranceAnalyticsSections = (
    <>
      {/* 42-Day PMC: CTL / ATL / TSB */}
      <section className="space-y-3 border-b border-[var(--rule)] pb-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
              <Activity className="h-4 w-4 text-[var(--indoor)]" />
              <h2>{t.progress.pmcTitle}</h2>
            </div>
            <span className="tabular-nums text-[13px] text-[var(--text-secondary)]">
              {t.progress.pmcRampLabel}: {diagnostics.weeklyRampRate > 0 ? '+' : ''}
              {diagnostics.weeklyRampRate.toFixed(1)} TSS/d
            </span>
          </div>
          <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">{t.progress.pmcSub}</p>
        </div>

        <div className="grid grid-cols-3 divide-x divide-[var(--rule)] border-y border-[var(--rule)]">
          <div className="min-w-0 py-3 pr-2">
            <p className="text-[13px] text-[var(--text-muted)]">{t.progress.pmcCtlLabel}</p>
            <p className="tabular-nums mt-0.5 text-xl font-bold text-[var(--indoor-text)]">
              {diagnostics.ctl.toFixed(1)}
            </p>
          </div>
          <div className="min-w-0 px-3 py-3">
            <p className="text-[13px] text-[var(--text-muted)]">{t.progress.pmcAtlLabel}</p>
            <p className="tabular-nums mt-0.5 text-xl font-bold text-[var(--amber-text)]">
              {diagnostics.atl.toFixed(1)}
            </p>
          </div>
          <div className="min-w-0 py-3 pl-3">
            <p className="text-[13px] text-[var(--text-muted)]">{t.progress.pmcTsbLabel}</p>
            <p
              className={`tabular-nums mt-0.5 text-xl font-bold ${
                diagnostics.tsb < -25
                  ? 'text-[var(--danger)]'
                  : diagnostics.tsb >= 0
                    ? 'text-[var(--outdoor-text)]'
                    : 'text-[var(--accent-volt)]'
              }`}
            >
              {diagnostics.tsb > 0 ? '+' : ''}
              {diagnostics.tsb.toFixed(1)}
            </p>
          </div>
        </div>

        {diagnostics.confidenceLevel !== 'none' && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px]">
              <span className="inline-flex items-center gap-1.5 text-[var(--indoor-text)]">
                <span
                  aria-hidden="true"
                  className="h-0.5 w-4 rounded-full"
                  style={{ backgroundColor: TOKENS.color.mode.indoor.base }}
                />
                <span>{t.progress.pmcCtlLabel}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[var(--amber-text)]">
                <span
                  aria-hidden="true"
                  className="h-0.5 w-4 rounded-full"
                  style={{ backgroundColor: TOKENS.color.status.amber.base }}
                />
                <span>{t.progress.pmcAtlLabel}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[var(--accent-volt)]">
                <svg
                  width="20"
                  height="4"
                  viewBox="0 0 20 4"
                  aria-hidden="true"
                  className="shrink-0"
                  style={{ color: TOKENS.color.brand.volt }}
                >
                  <line
                    x1="0"
                    y1="2"
                    x2="20"
                    y2="2"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                    strokeLinecap="round"
                  />
                </svg>
                <span>{t.progress.pmcTsbLabel}</span>
              </span>
            </div>

            <div className="h-[220px] min-h-[210px] w-full min-w-0">
              {isActive && view === 'analytics' ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={diagnostics.pmcSeries} margin={{ top: 12, right: 20, left: 4, bottom: 8 }}>
                    <CartesianGrid stroke="var(--rule)" strokeDasharray="3 3" vertical={false} />
                    <ReferenceLine y={0} stroke="var(--rule-ui)" strokeWidth={1.25} />
                    <XAxis
                      dataKey="date"
                      ticks={pmcDateTicks}
                      tickFormatter={(val: string) => formatDateShort(val, lang)}
                      interval="preserveStartEnd"
                      minTickGap={14}
                      padding={{ left: 16, right: 16 }}
                      tickMargin={10}
                      stroke="var(--text-muted)"
                      tick={{ fill: 'var(--text-secondary)', fontSize: 13 }}
                      tickLine={false}
                    />
                    <YAxis
                      width={44}
                      domain={pmcYScale.domain}
                      ticks={pmcYScale.ticks}
                      tickMargin={8}
                      stroke="var(--text-muted)"
                      tick={{ fill: 'var(--text-secondary)', fontSize: 13 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--rule-ui)',
                        borderRadius: '12px',
                        color: 'var(--text-primary)',
                        fontSize: '13px',
                      }}
                      labelFormatter={(val) => formatDateFull(String(val), lang)}
                    />
                    <Line
                      type="monotone"
                      dataKey="ctl"
                      name={t.progress.pmcCtlLabel}
                      stroke={TOKENS.color.mode.indoor.base}
                      strokeWidth={2.2}
                      dot={false}
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="atl"
                      name={t.progress.pmcAtlLabel}
                      stroke={TOKENS.color.status.amber.base}
                      strokeWidth={1.8}
                      dot={false}
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="tsb"
                      name={t.progress.pmcTsbLabel}
                      stroke={TOKENS.color.brand.volt}
                      strokeWidth={1.8}
                      strokeDasharray="4 4"
                      dot={false}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : null}
            </div>
          </div>
        )}
      </section>

      {/* 28-Day Intensity Distribution & Aerobic Durability */}
      <section className="space-y-4 border-b border-[var(--rule)] pb-5">
        <div>
          <h2 className="text-base font-bold text-[var(--text-primary)]">{t.progress.tidTitle}</h2>
          <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">{t.progress.tidSub}</p>
        </div>

        {diagnostics.tid.totalMin > 0 ? (
          <div className="space-y-2.5">
            <div aria-hidden="true" className="flex h-5 w-full overflow-hidden rounded-lg bg-[var(--bg-elevated)]">
              <span
                style={{ width: `${diagnostics.tid.z1Pct}%`, backgroundColor: TOKENS.color.zones.Z2 }}
              />
              <span
                style={{ width: `${diagnostics.tid.z2Pct}%`, backgroundColor: TOKENS.color.zones.SS }}
              />
              <span
                style={{ width: `${diagnostics.tid.z3Pct}%`, backgroundColor: TOKENS.color.zones.Z5 }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2 text-[13px]">
              <div className="min-w-0">
                <span className="block text-[var(--text-secondary)]">{t.progress.tidZ1Label}</span>
                <strong className="tabular-nums text-sm font-bold text-[var(--indoor-text)]">
                  {diagnostics.tid.z1Pct}%
                </strong>
              </div>
              <div className="min-w-0">
                <span className="block text-[var(--text-secondary)]">{t.progress.tidZ2Label}</span>
                <strong className="tabular-nums text-sm font-bold text-[var(--amber-text)]">
                  {diagnostics.tid.z2Pct}%
                </strong>
              </div>
              <div className="min-w-0">
                <span className="block text-[var(--text-secondary)]">{t.progress.tidZ3Label}</span>
                <strong className="tabular-nums text-sm font-bold text-[var(--danger)]">
                  {diagnostics.tid.z3Pct}%
                </strong>
              </div>
            </div>
            <p
              className={`border-l-2 pl-3 py-0.5 text-[13px] ${
                diagnostics.tid.greyZoneTrapped
                  ? 'border-[var(--amber)] text-[var(--amber-text)]'
                  : 'border-[var(--outdoor)] text-[var(--outdoor-text)]'
              }`}
            >
              {diagnostics.tid.greyZoneTrapped
                ? t.progress.tidGreyWarning
                : diagnostics.tid.targetModel === 'sweet_spot'
                  ? t.progress.tidSweetSpotAligned
                  : t.progress.tidHealthy}
            </p>
          </div>
        ) : (
          <p className="text-[13px] text-[var(--text-secondary)]">{t.progress.ridesLedgerEmpty}</p>
        )}

        <div className="space-y-2 border-t border-[var(--rule)] pt-4">
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              {t.progress.durabilityTitle}
            </h3>
            <p className="text-[13px] text-[var(--text-secondary)]">{t.progress.durabilitySub}</p>
          </div>
          {diagnostics.durability.avgPwHrPct !== null ? (
            <>
              <div className="grid grid-cols-2 divide-x divide-[var(--rule)] border-y border-[var(--rule)]">
                <div className="min-w-0 py-3 pr-3">
                  <p className="text-[13px] text-[var(--text-muted)]">
                    {t.progress.durabilityPwHrLabel}
                  </p>
                  <p
                    className={`tabular-nums mt-0.5 text-xl font-bold ${
                      diagnostics.durability.status === 'strong'
                        ? 'text-[var(--outdoor-text)]'
                        : diagnostics.durability.status === 'moderate'
                          ? 'text-[var(--amber-text)]'
                          : 'text-[var(--danger)]'
                    }`}
                  >
                    {diagnostics.durability.avgPwHrPct.toFixed(1)}%
                  </p>
                </div>
                <div className="min-w-0 py-3 pl-3">
                  <p className="text-[13px] text-[var(--text-muted)]">
                    {t.progress.durabilityEfLabel}
                  </p>
                  <p className="tabular-nums mt-0.5 text-xl font-bold text-[var(--text-primary)]">
                    {diagnostics.durability.latestEf !== null
                      ? diagnostics.durability.latestEf.toFixed(2)
                      : '--'}
                  </p>
                </div>
              </div>
              {(diagnostics.durability.status === 'moderate' ||
                diagnostics.durability.status === 'gap') && (
                <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  {t.progress.durabilityHeatNote}
                </p>
              )}
            </>
          ) : (
            <p className="text-[13px] text-[var(--text-secondary)]">{t.progress.durabilityNoData}</p>
          )}
        </div>
      </section>

      {/* 4-Point Power Profile (only when Power Meter peaks exist) */}
      {(diagnostics.powerProfile.s5W ||
        diagnostics.powerProfile.m1W ||
        diagnostics.powerProfile.m5W ||
        diagnostics.powerProfile.m20W) && (
        <section className="space-y-3 border-b border-[var(--rule)] pb-5">
          <div>
            <div className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
              <Zap className="h-4 w-4 text-[var(--accent-volt)]" />
              <h2>{t.progress.profileTitle}</h2>
            </div>
            <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
              {t.progress.profileSub}
            </p>
          </div>

          <div className="grid grid-cols-2 border-y border-[var(--rule)] sm:grid-cols-4">
            {(
              [
                ['s5', diagnostics.powerProfile.s5W, diagnostics.powerProfile.s5WKg],
                ['m1', diagnostics.powerProfile.m1W, diagnostics.powerProfile.m1WKg],
                ['m5', diagnostics.powerProfile.m5W, diagnostics.powerProfile.m5WKg],
                ['m20', diagnostics.powerProfile.m20W, diagnostics.powerProfile.m20WKg],
              ] as const
            ).map(([key, watts, wkg], idx) => (
              <div
                key={key}
                className={`min-w-0 py-3 ${idx % 2 === 0 ? 'pr-3 border-r border-[var(--rule)]' : 'pl-3'} ${idx >= 2 ? 'border-t border-[var(--rule)] sm:border-t-0' : ''} ${idx < 3 ? 'sm:border-r sm:border-[var(--rule)]' : 'sm:border-r-0'} sm:px-3 sm:first:pl-0 sm:last:pr-0`}
              >
                <p className="text-[13px] text-[var(--text-muted)]">{t.progress.profileLabels[key]}</p>
                <p className="tabular-nums mt-0.5 text-lg font-bold text-[var(--accent-volt)]">
                  {watts ? `${watts} W` : '--'}
                </p>
                <p className="tabular-nums text-[13px] text-[var(--text-secondary)]">
                  {wkg ? `${wkg.toFixed(2)} W/kg` : '--'}
                </p>
              </div>
            ))}
          </div>

          <p className="border-l-2 border-[var(--indoor)] pl-3 py-0.5 text-[13px] text-[var(--indoor-text)]">
            {t.progress.profilePhenotypes[diagnostics.powerProfile.phenotype]}
          </p>
        </section>
      )}

      {/* Imported & Synced Rides Ledger */}
      <section className="border-b border-[var(--rule)] pb-4">
        <details className="wf-week">
          <summary className="flex min-h-[48px] items-center justify-between gap-2 py-2 select-none">
            <span className="text-sm font-bold text-[var(--text-primary)]">
              {t.progress.ridesLedgerTitle.replace('{n}', String(sortedActivities.length))}
            </span>
            <ChevronDown className="wf-chevron h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
          </summary>

          {sortedActivities.length === 0 ? (
            <p className="pb-2 text-[13px] text-[var(--text-secondary)]">
              {t.progress.ridesLedgerEmpty}
            </p>
          ) : (
            <div className="space-y-2 border-t border-[var(--rule)] pt-1">
              <ul className="divide-y divide-[var(--rule)] px-1">
                {(showAllRides ? sortedActivities : sortedActivities.slice(0, 15)).map((act) => (
                  <li
                    key={act.id}
                    className="flex min-h-[48px] items-center justify-between gap-2 py-2 text-[13px]"
                  >
                    <div className="min-w-0">
                      <p className="line-clamp-2 break-words font-semibold text-[var(--text-primary)]">{act.name}</p>
                      <p className="tabular-nums text-[var(--text-secondary)]">
                        {formatDateFull(act.workoutDate, lang)} ·{' '}
                        {t.progress.rideSourceLabels[act.source]} ·{' '}
                        {Math.max(1, Math.round(act.movingSec / 60))}m
                        {act.normalizedPower ? ` · ${act.normalizedPower} W NP` : ''}
                        {act.avgHr ? ` · ${act.avgHr} bpm` : ''}
                        {act.tss ? ` · ${act.tss} TSS` : ''}
                        {act.aerobicDecouplingPct !== null && act.aerobicDecouplingPct !== undefined
                          ? ` · Pw:HR ${act.aerobicDecouplingPct}%`
                          : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteRideActivity(act.id)}
                      aria-label={`${t.zones.deleteEntry} ${act.name}`}
                      className="wf-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] wf-hover-elevated"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
              {sortedActivities.length > 15 && (
                <button
                  type="button"
                  onClick={() => setShowAllRides((v) => !v)}
                  className="wf-btn inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[var(--rule)] px-3 text-[13px] font-semibold text-[var(--text-secondary)] wf-hover-elevated"
                >
                  {showAllRides
                    ? lang === 'vi'
                      ? 'Thu gọn danh sách'
                      : 'Show fewer'
                    : lang === 'vi'
                      ? `Xem thêm ${sortedActivities.length - 15} buổi`
                      : `Show ${sortedActivities.length - 15} more`}
                </button>
              )}
            </div>
          )}
        </details>
      </section>
    </>
  );

  return (
    <div className="wf-panel space-y-5">
      <input
        ref={fitInputRef}
        type="file"
        accept=".fit,.tcx,.gpx"
        multiple
        onChange={handleFitFilesChange}
        tabIndex={-1}
        aria-hidden="true"
        className="hidden"
      />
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

      {/* Diagnostics-First Overview + Smart Weight vs Endurance Ordering */}
      {riderDiagnosticsSection}

      {!isWeightCutCycle && enduranceAnalyticsSections}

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
              {t.progress.ftpGainLabel}: {ftpDelta > 0 ? '+' : ''}{ftpDelta} W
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
            <svg width="20" height="4" viewBox="0 0 20 4" aria-hidden="true" className="shrink-0 text-[var(--text-muted)]">
              <line x1="0" y1="2" x2="20" y2="2" stroke="currentColor" strokeWidth="2" strokeDasharray="5 3" strokeLinecap="round" />
            </svg>
            <span>{t.progress.chartTarget}</span>
          </span>
        </div>

        <div className="h-[260px] min-h-[240px] w-full min-w-0">
          {isActive && view === 'analytics' ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={chartData}
                margin={{ top: 12, right: 20, left: 4, bottom: 8 }}
              >
                <CartesianGrid stroke="var(--rule)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="dayOffset"
                  type="number"
                  domain={[0, maxOffset]}
                  ticks={ticks}
                  tickFormatter={(val: number) => formatDateShort(addDays(originDate, val), lang)}
                  interval="preserveStartEnd"
                  minTickGap={14}
                  padding={{ left: 16, right: 16 }}
                  tickMargin={10}
                  stroke="var(--text-muted)"
                  tick={{ fill: 'var(--text-secondary)', fontSize: 13 }}
                  tickLine={false}
                />
                <YAxis
                  width={60}
                  domain={yScale.domain}
                  ticks={yScale.ticks}
                  tickFormatter={(val: number) => `${val} kg`}
                  tickMargin={8}
                  stroke="var(--text-muted)"
                  tick={{ fill: 'var(--text-secondary)', fontSize: 13 }}
                  tickLine={false}
                  axisLine={false}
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
      <section className="grid gap-2 border-b border-[var(--rule)] pb-5 sm:grid-cols-2 sm:items-center">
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

        <form onSubmit={handleWeightSubmit} className="grid grid-cols-1 items-end gap-3 min-[400px]:grid-cols-2 [&>div]:min-w-0">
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

      {isWeightCutCycle && enduranceAnalyticsSections}

      {/* Share Story 9:16 CTA */}
      <button
        type="button"
        onClick={() => shareDialogRef.current?.showModal()}
        className="wf-btn flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--rule-ui)] bg-[var(--bg-surface)] px-4 text-sm font-bold text-[var(--accent-volt)] wf-hover-elevated"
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
                className="wf-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] px-3 text-[13px] font-semibold text-[var(--text-primary)]"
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
                className="wf-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] px-3 text-[13px] font-semibold text-[var(--accent-volt)]"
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

      {/* Multi-App .FIT / .TCX / .GPX Importer */}
      <section className="space-y-3 border-b border-[var(--rule)] pb-5">
        <div className="flex items-center gap-2">
          <FileUp className="h-4 w-4 text-[var(--accent-volt)]" />
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            {t.progress.fitImportTitle}
          </h2>
        </div>
        <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
          {t.progress.fitImportSub}
        </p>

        <button
          type="button"
          disabled={fitImportBusy}
          onClick={() => fitInputRef.current?.click()}
          className="wf-btn flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-volt)] px-4 text-sm font-bold text-[var(--accent-volt-ink)] disabled:opacity-60"
        >
          <FileUp className="h-4 w-4" />
          <span>{fitImportBusy ? t.progress.fitImportBusy : t.progress.fitImportBtn}</span>
        </button>

        {fitImportMsg && (
          <p
            className={`border-l-2 pl-3 py-1.5 text-[13px] font-medium ${
              fitImportMsg.kind === 'error'
                ? 'border-[var(--danger)] text-[var(--danger)]'
                : 'border-[var(--outdoor)] text-[var(--outdoor-text)]'
            }`}
          >
            {fitImportMsg.text}
          </p>
        )}

        <div className="space-y-1 text-[13px] leading-relaxed text-[var(--text-muted)]">
          <p>{t.progress.fitGuideMagene}</p>
          <p>{t.progress.fitGuidePlatforms}</p>
        </div>
      </section>

      <CloudSyncSettings />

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
              onClick={openAuthGate}
              className="wf-btn flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[var(--bg-elevated)] px-4 text-sm font-bold text-[var(--accent-volt)] wf-hover-surface"
            >
              {t.auth.signInPromptBtn}
            </button>
          </div>
        ) : !data.stravaConnected && data.stravaOAuthEnabled === false ? (
          <p className="text-[13px] text-[var(--text-secondary)]">
            {t.progress.stravaNotConfigured}
          </p>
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
            {t.progress.stravaConnectError}
          </p>
        )}
        {(stravaToast === 'connected' || stravaMsg) && (
          <p
            role={stravaToast !== 'connected' && stravaMsg?.kind === 'error' ? 'alert' : undefined}
            className={`border-l-2 pl-3 py-2 text-[13px] font-medium ${
              stravaToast !== 'connected' && stravaMsg?.kind === 'error'
                ? 'border-[var(--danger)] text-[var(--danger)]'
                : 'border-[var(--outdoor)] text-[var(--outdoor-text)]'
            }`}
          >
            {stravaToast === 'connected' ? t.progress.stravaConnectedStatus : stravaMsg?.text}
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

        <div className="grid grid-cols-2 items-end gap-3 [&>div]:min-w-0">
          <div className="space-y-1">
            <label htmlFor="st-weekday-cap" className="block text-[13px] font-medium text-[var(--text-secondary)]">
              {t.progress.weekdayCapLabel}
            </label>
            <select
              id="st-weekday-cap"
              value={data.profile.weekdayCapMin}
              onChange={(e) => updateProfile({ weekdayCapMin: Number(e.target.value) })}
              className="tabular-nums min-h-[44px] w-full pl-3 pr-9"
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
              className="tabular-nums min-h-[44px] w-full pl-3 pr-9"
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
              className="min-h-[44px] w-full pl-3 pr-9"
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
              className="min-h-[44px] w-full pl-3 pr-9"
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
                className="min-h-[44px] w-full pl-3 pr-9"
              >
                {(['MyWhoosh', 'Zwift', 'Rouvy', 'TrainerRoad', 'BikeComputer'] as const).map((app) => (
                  <option key={app} value={app}>
                    {t.indoorApps[app]}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="col-span-2 space-y-1">
            <label htmlFor="st-plan-source" className="block text-[13px] font-medium text-[var(--text-secondary)]">
              {t.progress.planSourceLabel}
            </label>
            <select
              id="st-plan-source"
              value={data.profile.planSource ?? 'wattflow'}
              onChange={(e) => updateProfile({ planSource: e.target.value as PlanSource })}
              className="min-h-[44px] w-full pl-3 pr-9"
            >
              {(['wattflow', 'mywhoosh_sync'] as const).map((src) => (
                <option key={src} value={src}>
                  {t.planSources[src].title}
                </option>
              ))}
            </select>
          </div>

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
              className="min-h-[44px] w-full pl-3 pr-9"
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
              className="min-h-[44px] w-full pl-3 pr-9"
            >
              {(['3:1', '2:1'] as const).map((cad) => (
                <option key={cad} value={cad}>
                  {t.deloadCadences[cad]}
                </option>
              ))}
            </select>
          </div>

          <div className="col-span-2 space-y-1">
            <label htmlFor="st-tid-model" className="block text-[13px] font-medium text-[var(--text-secondary)]">
              {t.progress.tidModelLabel}
            </label>
            <select
              id="st-tid-model"
              value={data.profile.tidModel}
              onChange={(e) => updateProfile({ tidModel: e.target.value as TidModel })}
              className="min-h-[44px] w-full pl-3 pr-9"
            >
              {(['auto', 'polarized', 'pyramidal', 'sweet_spot'] as const).map((m) => (
                <option key={m} value={m}>
                  {t.tidModels[m].title}
                </option>
              ))}
            </select>
            <p className="text-[13px] text-[var(--text-muted)]">
              {t.tidModels[data.profile.tidModel ?? 'auto'].desc}
            </p>
          </div>
        </div>

        {data.profile.rideMode === 'hybrid' && (
          <div
            data-testid="hybrid-outdoor-picker"
            className="space-y-3 border-t border-[var(--rule)] pt-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                {t.progress.hybridOutdoorDaysLabel}
              </span>
              <span
                data-testid="hybrid-split-summary"
                className="tabular-nums text-[13px] font-bold text-[var(--accent-volt)]"
              >
                {t.progress.hybridSplitSummary
                  .replace('{in}', String(hybridSummary.indoorCount))
                  .replace('{out}', String(hybridSummary.outdoorCount))
                  .replace('{pct}', String(hybridSummary.indoorPct))}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="preset-mostly-indoor"
                aria-pressed={hybridSummary.isMostlyIndoorPreset}
                onClick={() => updateProfile({ hybridOutdoorDays: null })}
                className={`wf-btn min-h-[44px] rounded-xl border px-2.5 py-2 text-[13px] font-bold leading-snug ${
                  hybridSummary.isMostlyIndoorPreset
                    ? 'border-[var(--accent-volt)] bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
                    : 'border-transparent bg-[var(--bg-elevated)] text-[var(--text-secondary)] wf-hover-surface'
                }`}
              >
                {t.progress.hybridPresetMostlyIndoor}
              </button>
              <button
                type="button"
                data-testid="preset-balanced-hybrid"
                aria-pressed={hybridSummary.isBalancedPreset}
                onClick={() =>
                  updateProfile({ hybridOutdoorDays: hybridSummary.balancedDays })
                }
                className={`wf-btn min-h-[44px] rounded-xl border px-2.5 py-2 text-[13px] font-bold leading-snug ${
                  hybridSummary.isBalancedPreset
                    ? 'border-[var(--accent-volt)] bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
                    : 'border-transparent bg-[var(--bg-elevated)] text-[var(--text-secondary)] wf-hover-surface'
                }`}
              >
                {t.progress.hybridPresetBalanced}
              </button>
            </div>

            <div className="-mx-1 flex gap-1.5 overflow-x-auto no-scrollbar px-1 py-0.5 scroll-px-1 snap-x snap-proximity">
              {hybridSummary.sortedWeeklyDays.map((d) => {
                const isOut = hybridSummary.resolvedOutdoorDays.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    data-testid={`hybrid-day-${d}`}
                    aria-pressed={isOut}
                    onClick={() => toggleHybridOutdoorDay(d)}
                    className={`wf-btn snap-start flex min-h-[48px] min-w-[52px] flex-1 flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-center ${
                      isOut
                        ? 'border-[var(--outdoor)] bg-[var(--outdoor-bg)] text-[var(--outdoor-text)]'
                        : 'border-transparent bg-[var(--indoor-bg)] text-[var(--indoor-text)] wf-hover-surface'
                    }`}
                  >
                    <span className="text-[13px] font-bold leading-tight">
                      {t.weekdaysShort[d]}
                    </span>
                    <span className="text-[13px] font-semibold leading-tight">
                      {isOut ? t.progress.hybridDayOutShort : t.progress.hybridDayInShort}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="text-[13px] leading-relaxed text-[var(--text-muted)]">
              {t.progress.hybridOutdoorDaysHint}
            </p>

            <label className="flex min-h-[44px] cursor-pointer items-center gap-3 border-t border-[var(--rule)] pt-3">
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
          </div>
        )}

        <label className="flex min-h-[44px] cursor-pointer items-start gap-3 border-t border-[var(--rule)] py-3">
          <input
            id="st-reverse-periodization"
            type="checkbox"
            checked={Boolean(data.profile.reversePeriodization)}
            onChange={(e) => updateProfile({ reversePeriodization: e.target.checked })}
            className="mt-0.5 h-5 w-5 shrink-0"
          />
          <span className="min-w-0">
            <span className="block text-[13px] font-semibold text-[var(--text-primary)]">
              {t.progress.reversePeriodizationLabel}
            </span>
            <span className="block text-[13px] text-[var(--text-secondary)]">
              {t.progress.reversePeriodizationHint}
            </span>
          </span>
        </label>

        <label className="flex min-h-[44px] cursor-pointer items-start gap-3 border-t border-[var(--rule)] py-3">
          <input
            id="st-include-strength"
            type="checkbox"
            checked={Boolean(data.profile.includeStrength)}
            onChange={(e) => updateProfile({ includeStrength: e.target.checked })}
            className="mt-0.5 h-5 w-5 shrink-0"
          />
          <span className="min-w-0">
            <span className="block text-[13px] font-semibold text-[var(--text-primary)]">
              {t.progress.includeStrengthLabel}
            </span>
            <span className="block text-[13px] text-[var(--text-secondary)]">
              {t.progress.includeStrengthHint}
            </span>
          </span>
        </label>

        {showMastersHint && (
          <p className="border-l-2 border-[var(--amber)] pl-3 py-0.5 text-[13px] leading-relaxed text-[var(--amber-text)]">
            {t.progress.mastersHint}
          </p>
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

          <div className="grid grid-cols-2 items-end gap-3 px-1 pt-2 pb-4 [&>div]:min-w-0">
            <div className="space-y-1">
              <label htmlFor="st-gender" className="block text-[13px] font-medium text-[var(--text-secondary)]">
                {t.progress.genderLabel}
              </label>
              <select
                id="st-gender"
                value={data.profile.gender}
                onChange={(e) => updateProfile({ gender: e.target.value as Gender })}
                className="min-h-[44px] w-full pl-3 pr-9"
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

            <div className="col-span-2 sm:col-span-1 space-y-1">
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

            <div className="col-span-2 sm:col-span-1 space-y-1">
              <label htmlFor="st-neat-level" className="block text-[13px] font-medium text-[var(--text-secondary)]">
                {t.progress.neatLevelLabel}
              </label>
              <select
                id="st-neat-level"
                value={data.profile.neatLevel}
                onChange={(e) => updateProfile({ neatLevel: e.target.value as NeatLevel })}
                className="min-h-[44px] w-full pl-3 pr-9"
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
            className="hidden"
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
