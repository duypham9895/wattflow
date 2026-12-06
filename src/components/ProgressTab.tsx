import {
  Download,
  RotateCcw,
  Scale,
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
import { getIdealWeightAtDate, TOTAL_WEEKS } from '../data/trainingPlan';
import { useLanguage } from '../i18n/LanguageContext';
import { useWattFlow } from '../store/useWattFlowStore';
import {
  addDays,
  diffDays,
  formatDateFull,
  formatDateShort,
  getTodayVN,
} from '../utils/dates';
import { calcWPerKg } from '../utils/physiology';

interface ChartPoint {
  dayOffset: number;
  date: string;
  target: number;
  actual: number | null;
}

export function ProgressTab() {
  const { lang, setLang, t } = useLanguage();
  const {
    data,
    latestFtp,
    currentWeightKg,
    completedRidesCount,
    totalRidesCount,
    completionPercent,
    addWeightEntry,
    deleteWeightEntry,
    updateProfile,
    exportBackupJson,
    importBackupJson,
    resetAllData,
  } = useWattFlow();

  const [weightDate, setWeightDate] = useState(getTodayVN);
  const [weightValue, setWeightValue] = useState(String(currentWeightKg));
  const [importStatus, setImportStatus] = useState<'idle' | 'ok' | 'error'>('idle');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const resetDialogRef = useRef<HTMLDialogElement | null>(null);

  const lostKg = Number(
    (data.profile.startWeightKg - currentWeightKg).toFixed(1),
  );
  const remainingKg = Math.max(
    0,
    Number((currentWeightKg - data.profile.targetWeightKg).toFixed(1)),
  );
  const wPerKg = calcWPerKg(latestFtp, currentWeightKg);

  const chartData = useMemo<ChartPoint[]>(() => {
    const totalSpanDays = TOTAL_WEEKS * 7 - 1;
    const byDate = new Map<string, number>();
    for (const w of data.weightHistory) {
      byDate.set(w.date, w.weightKg);
    }

    const datesSet = new Set<string>();
    for (let w = 0; w <= TOTAL_WEEKS; w += 1) {
      const offset = Math.min(totalSpanDays, w * 7);
      datesSet.add(addDays(data.profile.startDate, offset));
    }
    for (const entry of data.weightHistory) {
      const offset = diffDays(data.profile.startDate, entry.date);
      if (offset >= 0 && offset <= totalSpanDays) {
        datesSet.add(entry.date);
      }
    }

    return Array.from(datesSet)
      .sort((a, b) => a.localeCompare(b))
      .map((date) => ({
        dayOffset: diffDays(data.profile.startDate, date),
        date,
        target: getIdealWeightAtDate(
          date,
          data.profile.startDate,
          data.profile.startWeightKg,
          data.profile.targetWeightKg,
        ),
        actual: byDate.get(date) ?? null,
      }));
  }, [
    data.weightHistory,
    data.profile.startDate,
    data.profile.startWeightKg,
    data.profile.targetWeightKg,
  ]);

  const yDomain = useMemo<[number, number]>(() => {
    const values = [data.profile.startWeightKg, data.profile.targetWeightKg];
    for (const w of data.weightHistory) {
      values.push(w.weightKg);
    }
    const minVal = Math.floor(Math.min(...values) - 1);
    const maxVal = Math.ceil(Math.max(...values) + 1);
    return [minVal, maxVal];
  }, [data.weightHistory, data.profile.startWeightKg, data.profile.targetWeightKg]);

  const handleWeightSubmit = (e: FormEvent) => {
    e.preventDefault();
    const num = Number(weightValue);
    if (!Number.isFinite(num) || num < 35 || num > 220) return;
    addWeightEntry({
      date: weightDate || getTodayVN(),
      weightKg: Number(num.toFixed(1)),
    });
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

  const handleConfirmReset = () => {
    resetAllData();
    setWeightValue(String(data.profile.startWeightKg));
    resetDialogRef.current?.close();
  };

  const sortedWeights = [...data.weightHistory].sort((a, b) =>
    b.date.localeCompare(a.date),
  );

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
        {t.progress.heading}
      </h1>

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
            {completionPercent}%
          </p>
          <p className="tabular-nums mt-0.5 text-xs text-[var(--text-secondary)]">
            {completedRidesCount}/{totalRidesCount}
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

      {/* Weight Chart (Recharts) */}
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
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full bg-[var(--accent-volt)]"
            />
            <span>{t.progress.chartActual}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
            <span
              aria-hidden="true"
              className="h-0.5 w-4 border-t-2 border-dashed border-[var(--text-muted)]"
            />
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
                domain={[0, TOTAL_WEEKS * 7 - 1]}
                ticks={[0, 28, 56, 84, 111]}
                tickFormatter={(val: number) =>
                  formatDateShort(addDays(data.profile.startDate, val), lang)
                }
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
                labelFormatter={(val) =>
                  formatDateFull(
                    addDays(data.profile.startDate, Number(val)),
                    lang,
                  )
                }
                formatter={(value, name) => [
                  `${Number(value).toFixed(1)} kg`,
                  name === 'actual'
                    ? t.progress.chartActual
                    : t.progress.chartTarget,
                ]}
              />
              <Line
                type="linear"
                dataKey="target"
                stroke="#8999AC"
                strokeWidth={2}
                strokeDasharray="5 5"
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

      {/* Quick Monday Weigh-In Form */}
      <section className="space-y-3 rounded-2xl bg-[var(--bg-surface)] p-4 sm:p-5">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <Scale className="h-4 w-4 text-[var(--accent-volt)]" />
          <h2>{t.progress.logWeightTitle}</h2>
        </div>

        <form onSubmit={handleWeightSubmit} className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label
              htmlFor="weight-date-input"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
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
            <label
              htmlFor="weight-kg-input"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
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

      {/* Settings */}
      <section className="space-y-4 rounded-2xl bg-[var(--bg-surface)] p-4 sm:p-5">
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          {t.progress.settingsTitle}
        </h2>

        {/* Synced Language Toggle */}
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-[var(--text-secondary)]">
            {t.progress.languageLabel}
          </span>
          <div
            role="group"
            aria-label={t.app.langSwitchAria}
            className="inline-flex items-center rounded-full bg-[var(--bg-elevated)] p-1"
          >
            <button
              type="button"
              onClick={() => setLang('vi')}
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
              onClick={() => setLang('en')}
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

        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2 space-y-1 sm:col-span-1">
            <label
              htmlFor="setting-start-date"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              {t.progress.startDateLabel}
            </label>
            <input
              id="setting-start-date"
              type="date"
              value={data.profile.startDate}
              onChange={(e) => {
                if (e.target.value) updateProfile({ startDate: e.target.value });
              }}
              className="tabular-nums min-h-[44px] w-full px-3"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="setting-max-hr"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              {t.progress.maxHrLabel}
            </label>
            <input
              id="setting-max-hr"
              type="number"
              inputMode="numeric"
              min={120}
              max={230}
              value={data.profile.maxHr}
              onChange={(e) => {
                const n = Math.round(Number(e.target.value));
                if (Number.isFinite(n) && n >= 120 && n <= 230) {
                  updateProfile({ maxHr: n });
                }
              }}
              className="tabular-nums min-h-[44px] w-full px-3"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="setting-start-weight"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              {t.progress.startWeightLabel}
            </label>
            <input
              id="setting-start-weight"
              type="number"
              inputMode="decimal"
              step="0.1"
              min={40}
              max={200}
              value={data.profile.startWeightKg}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (Number.isFinite(n) && n >= 40 && n <= 200) {
                  updateProfile({ startWeightKg: Number(n.toFixed(1)) });
                }
              }}
              className="tabular-nums min-h-[44px] w-full px-3"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="setting-target-weight"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              {t.progress.targetWeightLabel}
            </label>
            <input
              id="setting-target-weight"
              type="number"
              inputMode="decimal"
              step="0.1"
              min={40}
              max={180}
              value={data.profile.targetWeightKg}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (Number.isFinite(n) && n >= 40 && n <= 180) {
                  updateProfile({ targetWeightKg: Number(n.toFixed(1)) });
                }
              }}
              className="tabular-nums min-h-[44px] w-full px-3"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="setting-height"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              {t.progress.heightLabel}
            </label>
            <input
              id="setting-height"
              type="number"
              inputMode="numeric"
              min={120}
              max={230}
              value={data.profile.heightCm}
              onChange={(e) => {
                const n = Math.round(Number(e.target.value));
                if (Number.isFinite(n) && n >= 120 && n <= 230) {
                  updateProfile({ heightCm: n });
                }
              }}
              className="tabular-nums min-h-[44px] w-full px-3"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="setting-age"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              {t.progress.ageLabel}
            </label>
            <input
              id="setting-age"
              type="number"
              inputMode="numeric"
              min={14}
              max={95}
              value={data.profile.age}
              onChange={(e) => {
                const n = Math.round(Number(e.target.value));
                if (Number.isFinite(n) && n >= 14 && n <= 95) {
                  updateProfile({ age: n });
                }
              }}
              className="tabular-nums min-h-[44px] w-full px-3"
            />
          </div>
        </div>

        <div className="rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2.5">
          <p className="text-xs font-semibold text-[var(--text-muted)]">
            {t.progress.equipmentTitle}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            {t.progress.equipmentSummary}
          </p>
        </div>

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

      {/* Native top-layer Reset Confirmation Dialog */}
      <dialog
        ref={resetDialogRef}
        aria-labelledby="reset-dialog-title"
        className="wf-dialog"
      >
        <div className="space-y-4 p-5">
          <h2
            id="reset-dialog-title"
            className="text-lg font-bold text-[var(--text-primary)]"
          >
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
              onClick={handleConfirmReset}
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
