import {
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
import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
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
import { useLanguage } from '../i18n/LanguageContext';
import { useWattFlow } from '../store/useWattFlowStore';
import type {
  DayOfWeekIndex,
  Gender,
  IndoorApp,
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
import { calcWPerKg } from '../utils/physiology';
import { ShareCardModal } from './ShareCardModal';

const ALL_DAYS: DayOfWeekIndex[] = [1, 2, 3, 4, 5, 6, 7];

interface ChartPoint {
  dayOffset: number;
  date: string;
  target: number | null;
  actual: number | null;
}

export function ProgressTab() {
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

  const [scope, setScope] = useState<'current' | 'all'>('current');
  const [weightDate, setWeightDate] = useState(getTodayVN);
  const [weightValue, setWeightValue] = useState(String(currentWeightKg));
  const [importStatus, setImportStatus] = useState<'idle' | 'ok' | 'error'>('idle');
  const [stravaBusy, setStravaBusy] = useState(false);
  const [stravaMsg, setStravaMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const resetDialogRef = useRef<HTMLDialogElement | null>(null);
  const shareDialogRef = useRef<HTMLDialogElement | null>(null);

  const totalSpanDays = Math.max(1, activeCycle.totalWeeks * 7 - 1);
  const cycleEndDate = addDays(activeCycle.startDate, totalSpanDays);

  const allLogsCompleted = useMemo(
    () => Object.values(data.logs).filter((l) => l.completed).length,
    [data.logs],
  );

  const baselineWeight =
    scope === 'current'
      ? activeCycle.startWeightKg
      : data.weightHistory[0]?.weightKg ?? activeCycle.startWeightKg;
  const lostKg = Number((baselineWeight - currentWeightKg).toFixed(1));
  const remainingKg = Math.max(
    0,
    Number((currentWeightKg - activeCycle.targetWeightKg).toFixed(1)),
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

      const pts: ChartPoint[] = Array.from(datesSet)
        .sort((a, b) => a.localeCompare(b))
        .map((date) => ({
          dayOffset: diffDays(activeCycle.startDate, date),
          date,
          target: getIdealWeightAtDate(date, activeCycle),
          actual: byDate.get(date) ?? null,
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
    const values = [activeCycle.startWeightKg, activeCycle.targetWeightKg];
    for (const w of data.weightHistory) values.push(w.weightKg);
    return [Math.floor(Math.min(...values) - 1), Math.ceil(Math.max(...values) + 1)];
  }, [data.weightHistory, activeCycle.startWeightKg, activeCycle.targetWeightKg]);

  const handleWeightSubmit = (e: FormEvent) => {
    e.preventDefault();
    const num = Number(weightValue);
    if (!Number.isFinite(num) || num < 35 || num > 220) return;
    addWeightEntry({
      date: weightDate || getTodayVN(),
      weightKg: Number(num.toFixed(1)),
    });
  };

  const handleStravaConnect = async () => {
    clearStravaToast();
    setStravaBusy(true);
    setStravaMsg(null);
    const res = await connectStrava();
    if (!res.ok) {
      setStravaBusy(false);
      setStravaMsg(t.progress.stravaGuestNotice);
    }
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
    <div className="space-y-5">
      {/* Header + Scope Filter */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
          {t.progress.heading}
        </h1>
        <div
          role="group"
          className="inline-flex rounded-full bg-[var(--bg-surface)] p-1"
        >
          <button
            type="button"
            aria-pressed={scope === 'current'}
            onClick={() => setScope('current')}
            className={`wf-btn min-h-[36px] rounded-full px-3 text-xs font-semibold ${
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
            onClick={() => setScope('all')}
            className={`wf-btn min-h-[36px] rounded-full px-3 text-xs font-semibold ${
              scope === 'all'
                ? 'bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            {t.progress.scopeAllTime}
          </button>
        </div>
      </div>

      {/* 2x2 KPI Grid */}
      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-[var(--bg-surface)] p-4">
          <p className="text-xs font-medium text-[var(--text-muted)]">
            {t.progress.kpiWeight}
          </p>
          <p className="tabular-nums mt-1 text-2xl font-bold text-[var(--text-primary)]">
            {currentWeightKg.toFixed(1)} kg
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--bg-surface)] p-4">
          <p className="text-xs font-medium text-[var(--text-muted)]">
            {t.progress.kpiLost}
          </p>
          <p className="tabular-nums mt-1 text-2xl font-bold text-[var(--outdoor-text)]">
            {lostKg > 0 ? `−${lostKg.toFixed(1)}` : lostKg.toFixed(1)} kg
          </p>
          <p className="tabular-nums mt-0.5 text-xs text-[var(--text-secondary)]">
            {t.progress.kpiLostRemaining.replace('{kg}', remainingKg.toFixed(1))}
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--bg-surface)] p-4">
          <p className="text-xs font-medium text-[var(--text-muted)]">
            {t.progress.kpiCompletion}
          </p>
          <p className="tabular-nums mt-1 text-2xl font-bold text-[var(--accent-volt)]">
            {scope === 'current' ? `${completionPercent}%` : `${allLogsCompleted}`}
          </p>
          <p className="tabular-nums mt-0.5 text-xs text-[var(--text-secondary)]">
            {scope === 'current'
              ? `${completedRidesCount}/${totalRidesCount}`
              : t.progress.scopeAllTime}
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--bg-surface)] p-4">
          <p className="text-xs font-medium text-[var(--text-muted)]">
            {t.progress.kpiWPerKg}
          </p>
          <p className="tabular-nums mt-1 text-2xl font-bold text-[var(--text-primary)]">
            {wPerKg !== null ? `${wPerKg.toFixed(2)}` : '—'}
          </p>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {wPerKg !== null ? `${latestFtp} W` : t.progress.noFtpShort}
          </p>
        </div>
      </section>

      {/* Share Story 9:16 CTA */}
      <button
        type="button"
        onClick={() => shareDialogRef.current?.showModal()}
        className="wf-btn flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[var(--bg-surface)] px-4 text-sm font-bold text-[var(--accent-volt)] ring-1 ring-[var(--accent-volt)]/40 wf-hover-elevated"
      >
        <Share2 className="h-4 w-4" />
        <span>{t.progress.shareCardBtn}</span>
      </button>

      {/* Recharts Weight Trajectory */}
      <section className="space-y-3 rounded-2xl bg-[var(--bg-surface)] p-4 sm:p-5">
        <div>
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            {t.progress.chartTitle}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {t.progress.chartSub}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5 text-[var(--text-primary)]">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[var(--accent-volt)]" />
            <span>{t.progress.chartActual}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
            <span aria-hidden="true" className="h-0.5 w-4 border-t-2 border-dashed border-[var(--text-muted)]" />
            <span>{t.progress.chartTarget}</span>
          </span>
        </div>

        <div className="h-[240px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 10, right: 14, left: -8, bottom: 4 }}
            >
              <CartesianGrid stroke="#242D38" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="dayOffset"
                type="number"
                domain={[0, maxOffset]}
                ticks={ticks}
                tickFormatter={(val: number) => formatDateShort(addDays(originDate, val), lang)}
                stroke="#8999AC"
                tick={{ fill: '#A6B4C4', fontSize: 11 }}
                tickLine={false}
              />
              <YAxis
                width={48}
                domain={yDomain}
                stroke="#8999AC"
                tick={{ fill: '#A6B4C4', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                unit="kg"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1D242D',
                  borderColor: '#5C6B7E',
                  borderRadius: '12px',
                  color: '#F2F5F8',
                  fontSize: '12px',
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
                stroke="#8999AC"
                strokeWidth={2}
                strokeDasharray="5 5"
                connectNulls
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="actual"
                stroke="#D4F34A"
                strokeWidth={2.5}
                connectNulls
                dot={{ r: 4, fill: '#D4F34A', strokeWidth: 0 }}
                activeDot={{ r: 6, fill: '#D4F34A' }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Weight Log Form */}
      <section className="space-y-3 rounded-2xl bg-[var(--bg-surface)] p-4 sm:p-5">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <Scale className="h-4 w-4 text-[var(--accent-volt)]" />
          <h2>{t.progress.logWeightTitle}</h2>
        </div>

        <form onSubmit={handleWeightSubmit} className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="weight-date-input" className="block text-xs font-medium text-[var(--text-secondary)]">
              {t.progress.weightDateLabel}
            </label>
            <input
              id="weight-date-input"
              type="date"
              required
              value={weightDate}
              onChange={(e) => setWeightDate(e.target.value)}
              className="tabular-nums min-h-[44px] w-full px-3"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="weight-kg-input" className="block text-xs font-medium text-[var(--text-secondary)]">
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
            className="wf-btn col-span-2 min-h-[44px] w-full rounded-xl bg-[var(--accent-volt)] px-4 text-sm font-bold text-[var(--accent-volt-ink)]"
          >
            {t.progress.saveWeightBtn}
          </button>
        </form>

        {sortedWeights.length > 0 && (
          <div className="border-t border-[var(--rule)] pt-3">
            <h3 className="mb-1.5 text-xs font-semibold text-[var(--text-secondary)]">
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
                    <span className="tabular-nums ml-2.5 text-xs text-[var(--text-muted)]">
                      {formatDateFull(entry.date, lang)}
                    </span>
                  </div>
                  {sortedWeights.length > 1 && (
                    <button
                      type="button"
                      onClick={() => deleteWeightEntry(entry.id)}
                      aria-label={`${t.zones.deleteEntry} ${entry.weightKg}kg`}
                      className="wf-btn flex h-10 w-10 items-center justify-center rounded-lg text-[var(--text-muted)] wf-hover-elevated"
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

      {/* Strava Sync Card */}
      <section className="space-y-3 rounded-2xl bg-[var(--bg-surface)] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            {t.progress.stravaTitle}
          </h2>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              data.stravaConnected
                ? 'bg-[var(--outdoor-bg)] text-[var(--outdoor-text)]'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
            }`}
          >
            {data.stravaConnected
              ? t.progress.stravaConnectedStatus
              : t.progress.stravaNotConnectedStatus}
          </span>
        </div>

        <p className="text-xs text-[var(--text-secondary)]">{t.progress.stravaPopupNote}</p>

        {authMode !== 'cloud' ? (
          <div className="space-y-2">
            <p className="text-xs text-[var(--amber-text)]">{t.progress.stravaGuestNotice}</p>
            <button
              type="button"
              onClick={handleStravaConnect}
              className="wf-btn flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#FC4C02] px-4 text-sm font-bold text-[#0B0E11]"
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
                className="wf-btn sm:col-span-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#FC4C02] px-4 text-sm font-bold text-[#0B0E11] disabled:opacity-60"
              >
                <span>{t.progress.stravaConnectBtn}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={stravaBusy}
                onClick={handleStravaSync}
                className="wf-btn sm:col-span-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#FC4C02] px-4 text-sm font-bold text-[#0B0E11] disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${stravaBusy ? 'animate-spin' : ''}`} />
                <span>{stravaBusy ? t.progress.stravaSyncing : t.progress.stravaSyncBtn}</span>
              </button>
            )}
          </div>
        )}

        {(stravaToast === 'connected' || stravaMsg) && (
          <p className="rounded-xl bg-[var(--outdoor-bg)] px-3 py-2 text-xs font-medium text-[var(--outdoor-text)]">
            {stravaToast === 'connected' ? t.progress.stravaConnectedStatus : stravaMsg}
          </p>
        )}
      </section>

      {/* Account, Profile & Schedule Settings */}
      <section className="space-y-4 rounded-2xl bg-[var(--bg-surface)] p-4 sm:p-5">
        <div className="space-y-2 border-b border-[var(--rule)] pb-4">
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            {t.progress.accountTitle}
          </h2>
          {authMode === 'cloud' && sessionEmail ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[var(--text-secondary)]">
                {t.progress.signedInAs}: <strong className="text-[var(--text-primary)]">{sessionEmail}</strong>
              </span>
              <button
                type="button"
                onClick={() => signOutCloud()}
                className="wf-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{t.auth.signOutBtn}</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[var(--text-secondary)]">
                {t.progress.guestModeLabel}
              </span>
              <button
                type="button"
                onClick={openAuthGate}
                className="wf-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--accent-volt)]"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>{t.auth.signInPromptBtn}</span>
              </button>
            </div>
          )}
        </div>

        <h2 className="text-base font-bold text-[var(--text-primary)]">
          {t.progress.settingsTitle}
        </h2>

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-[var(--text-secondary)]">
            {t.progress.languageLabel}
          </span>
          <div className="inline-flex items-center rounded-full bg-[var(--bg-elevated)] p-1">
            <button
              type="button"
              onClick={() => {
                setLang('vi');
                updateProfile({ preferredLang: 'vi' });
              }}
              aria-pressed={lang === 'vi'}
              className={`wf-btn min-h-[38px] min-w-[48px] rounded-full px-3 text-sm font-semibold ${
                lang === 'vi'
                  ? 'bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              VI
            </button>
            <button
              type="button"
              onClick={() => {
                setLang('en');
                updateProfile({ preferredLang: 'en' });
              }}
              aria-pressed={lang === 'en'}
              className={`wf-btn min-h-[38px] min-w-[48px] rounded-full px-3 text-sm font-semibold ${
                lang === 'en'
                  ? 'bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        {/* Weekly Days */}
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-[var(--text-secondary)]">
            {t.progress.weeklyDaysLabel} ({data.profile.weeklyDays.length}/6)
          </span>
          <div className="grid grid-cols-7 gap-1">
            {ALL_DAYS.map((d) => {
              const active = data.profile.weeklyDays.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleWeeklyDay(d)}
                  className={`wf-btn min-h-[42px] rounded-lg text-xs font-bold ${
                    active
                      ? 'bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {t.weekdaysShort[d]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="st-gender" className="block text-xs font-medium text-[var(--text-secondary)]">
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
            <label htmlFor="st-birth-year" className="block text-xs font-medium text-[var(--text-secondary)]">
              {t.progress.birthYearLabel}
            </label>
            <input
              id="st-birth-year"
              type="number"
              inputMode="numeric"
              min={1940}
              max={2012}
              value={data.profile.birthYear}
              onChange={(e) => {
                const n = Math.round(Number(e.target.value));
                if (n >= 1940 && n <= 2012) updateProfile({ birthYear: n });
              }}
              className="tabular-nums min-h-[44px] w-full px-3"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="st-height" className="block text-xs font-medium text-[var(--text-secondary)]">
              {t.progress.heightLabel}
            </label>
            <input
              id="st-height"
              type="number"
              inputMode="numeric"
              min={120}
              max={220}
              value={data.profile.heightCm}
              onChange={(e) => {
                const n = Math.round(Number(e.target.value));
                if (n >= 120 && n <= 220) updateProfile({ heightCm: n });
              }}
              className="tabular-nums min-h-[44px] w-full px-3"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="st-max-hr" className="block text-xs font-medium text-[var(--text-secondary)]">
              {t.progress.maxHrLabel}
            </label>
            <input
              id="st-max-hr"
              type="number"
              inputMode="numeric"
              min={120}
              max={230}
              value={data.profile.maxHr}
              onChange={(e) => {
                const n = Math.round(Number(e.target.value));
                if (n >= 120 && n <= 230) updateProfile({ maxHr: n });
              }}
              className="tabular-nums min-h-[44px] w-full px-3"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="st-ride-mode" className="block text-xs font-medium text-[var(--text-secondary)]">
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

          <div className="space-y-1">
            <label htmlFor="st-sensor-tier" className="block text-xs font-medium text-[var(--text-secondary)]">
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

          <div className="col-span-2 space-y-1">
            <label htmlFor="st-indoor-app" className="block text-xs font-medium text-[var(--text-secondary)]">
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
        </div>

        {data.profile.rideMode === 'hybrid' && (
          <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl bg-[var(--bg-elevated)] px-3 py-2">
            <input
              type="checkbox"
              checked={data.profile.clusterHybrid}
              onChange={(e) => updateProfile({ clusterHybrid: e.target.checked })}
              className="h-5 w-5 shrink-0"
            />
            <span className="text-xs font-medium text-[var(--text-primary)]">
              {t.progress.clusterHybridLabel}
            </span>
          </label>
        )}

        {/* Backup & Reset */}
        <div className="space-y-3 border-t border-[var(--rule)] pt-4">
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
            className="sr-only"
          />

          {importStatus === 'ok' && (
            <p className="rounded-xl bg-[var(--outdoor-bg)] px-3 py-2 text-xs font-medium text-[var(--outdoor-text)]">
              {t.progress.importSuccess}
            </p>
          )}
          {importStatus === 'error' && (
            <p className="rounded-xl bg-[#2A1417] px-3 py-2 text-xs font-medium text-[var(--danger)]">
              {t.progress.importError}
            </p>
          )}

          <div className="pt-2">
            <button
              type="button"
              onClick={() => resetDialogRef.current?.showModal()}
              className="wf-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--danger)]/40 bg-transparent px-4 text-sm font-semibold text-[var(--danger)] wf-hover-elevated"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{t.progress.resetBtn}</span>
            </button>
          </div>
        </div>
      </section>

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
