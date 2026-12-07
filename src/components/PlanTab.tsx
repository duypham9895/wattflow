import { ArrowUpRight, CalendarPlus, Check, ChevronDown, FileUp, Plus, RefreshCw, Upload } from 'lucide-react';
import { lazy, Suspense, useRef, useState, type ChangeEvent } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  patchPersistedUiState,
  readPersistedUiState,
  type PlanFilter,
} from '../lib/router';
import type { PlanSubView } from '../lib/router';
import { useWattFlow } from '../store/useWattFlowStore';
import type { DayKey, PhaseId, PlannedDay } from '../types/wattflow';
import { addDays, formatDateFull, formatDateRange, formatDateShort } from '../utils/dates';
import { downloadCycleIcs } from '../utils/icsExport';
import { parseUploadedWorkoutFiles } from '../utils/mywhooshImport';
import { isWeightCutCycleType } from '../utils/physiology';

const loadNewCycleModal = () => import('./NewCycleModal');
const NewCycleModal = lazy(() =>
  loadNewCycleModal().then((m) => ({ default: m.NewCycleModal })),
);
const loadWorkoutLibraryView = () => import('./WorkoutLibraryView');
const WorkoutLibraryView = lazy(() =>
  loadWorkoutLibraryView().then((m) => ({ default: m.WorkoutLibraryView })),
);

interface PlanTabProps {
  currentWeekNumber: number;
  view: PlanSubView;
  onChangeView: (view: PlanSubView) => void;
  targetDateForLibrary?: string | null;
  onClearTargetDate?: () => void;
  onOpenDayInToday: (dayKey: DayKey) => void;
  onOpenDateInToday: (dateIso: string) => void;
}

function getTypeDotClass(type: PlannedDay['type']) {
  if (type === 'indoor') return 'bg-[var(--indoor)]';
  if (type === 'outdoor') return 'bg-[var(--outdoor)]';
  return 'bg-[var(--recovery)]';
}

function formatTotalDuration(totalMin: number): string {
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h`;
  return `${mins}m`;
}

export function PlanTab({
  currentWeekNumber,
  view,
  onChangeView,
  targetDateForLibrary,
  onClearTargetDate,
  onOpenDayInToday,
  onOpenDateInToday,
}: PlanTabProps) {
  const { lang, t } = useLanguage();
  const {
    data,
    authMode,
    activeCycle,
    weeks,
    todayIso,
    completedRidesCount,
    totalRidesCount,
    completionPercent,
    setActiveCycle,
    getLog,
    toggleWorkoutComplete,
    pushPlanToProvider,
    pullCalendarFromIntervals,
    importWorkoutsToCycle,
    updateProfile,
  } = useWattFlow();

  const [intervalsPushBusy, setIntervalsPushBusy] = useState(false);
  const [intervalsPushMsg, setIntervalsPushMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(
    null,
  );
  const [myWhooshPullBusy, setMyWhooshPullBusy] = useState(false);
  const planFileInputRef = useRef<HTMLInputElement | null>(null);
  const importedCount = Object.values(activeCycle.customSwaps.importedWorkouts ?? {}).filter(
    (entry) => entry.source !== 'wattflow_library',
  ).length;
  const showMyWhooshControls =
    data.profile.planSource === 'mywhoosh_sync' || data.profile.indoorApp === 'MyWhoosh';

  const [filter, setFilter] = useState<PlanFilter>(
    () => readPersistedUiState()?.planFilter ?? 'all',
  );
  const [openWeeks, setOpenWeeks] = useState<Set<number>>(() => {
    const savedWeeks = readPersistedUiState()?.planOpenWeeks;
    if (savedWeeks && savedWeeks.length > 0) return new Set(savedWeeks);
    return new Set([currentWeekNumber]);
  });
  const newCycleRef = useRef<HTMLDialogElement | null>(null);

  const uniquePhases = Array.from(new Set(weeks.map((w) => w.phase))) as PhaseId[];
  const lastWeek = weeks[weeks.length - 1];
  const nextStartDate = lastWeek ? addDays(lastWeek.endDate, 1) : activeCycle.startDate;
  const isNearOrPastEnd =
    Boolean(lastWeek) &&
    !activeCycle.isRepeating &&
    (todayIso >= lastWeek.startDate ||
      currentWeekNumber >= activeCycle.totalWeeks ||
      activeCycle.status === 'completed');

  const handleOpenNewCycle = () => {
    if (newCycleRef.current) {
      newCycleRef.current.showModal();
      return;
    }
    void loadNewCycleModal().then(() => {
      window.setTimeout(() => newCycleRef.current?.showModal(), 0);
    });
  };

  const handleSelectFilter = (nextFilter: PlanFilter) => {
    setFilter(nextFilter);
    patchPersistedUiState({ planFilter: nextFilter });
  };

  const handleToggleWeek = (weekNum: number, isOpen: boolean) => {
    setOpenWeeks((prev) => {
      const next = new Set(prev);
      if (isOpen) next.add(weekNum);
      else next.delete(weekNum);
      patchPersistedUiState({ planOpenWeeks: Array.from(next) });
      return next;
    });
  };

  const handleJumpToCurrent = () => {
    setOpenWeeks((prev) => {
      if (prev.has(currentWeekNumber)) return prev;
      const next = new Set(prev);
      next.add(currentWeekNumber);
      patchPersistedUiState({ planOpenWeeks: Array.from(next) });
      return next;
    });
    window.requestAnimationFrame(() => {
      const el = document.getElementById(`plan-week-${currentWeekNumber}`);
      if (!el) return;
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    });
  };

  const dayMatchesFilter = (day: PlannedDay): boolean => {
    if (filter === 'all') return true;
    if (filter === 'remaining') {
      return day.type !== 'rest' && !getLog(day.date).completed;
    }
    return day.type === filter;
  };

  let totalVisibleDays = 0;

  return (
    <div className="wf-panel space-y-5">
      <div role="group" aria-label={t.plan.heading} className="grid grid-cols-2 border-b border-[var(--rule)]">
        {(['schedule', 'library'] as const).map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={view === item}
            aria-controls={`plan-${item}`}
            onClick={() => onChangeView(item)}
            onMouseEnter={item === 'library' ? () => void loadWorkoutLibraryView() : undefined}
            onFocus={item === 'library' ? () => void loadWorkoutLibraryView() : undefined}
            className={`wf-btn -mb-px min-h-[48px] border-b-2 px-3 text-[15px] font-semibold ${
              view === item
                ? 'border-b-[var(--accent-volt)] text-[var(--accent-volt)]'
                : 'border-b-transparent text-[var(--text-secondary)] wf-hover-surface'
            }`}
          >
            {t.plan.subTabs[item]}
          </button>
        ))}
      </div>

      <div id="plan-schedule" hidden={view !== 'schedule'} className="space-y-5">
      {/* Typographic Season Masthead (Zero outer card box) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {t.plan.heading}
          </h1>
          <button
            type="button"
            onMouseEnter={() => void loadNewCycleModal()}
            onFocus={() => void loadNewCycleModal()}
            onClick={handleOpenNewCycle}
            className="wf-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--accent-volt)] px-4 text-[13px] font-bold text-[var(--accent-volt-ink)]"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            <span>{t.plan.newCycleBtn.replace('+ ', '')}</span>
          </button>
        </div>

        {/* Hairline Season Selector */}
        <div className="border-y border-[var(--rule)] divide-y divide-[var(--rule)]">
          {data.cycles.map((c) => {
            const title = lang === 'vi' ? c.nameVi : c.nameEn;
            const statusText =
              c.status === 'active'
                ? t.plan.statusActive
                : c.status === 'completed'
                  ? t.plan.statusCompleted
                  : t.plan.statusArchived;
            const isSelected = c.id === activeCycle.id;
            const cEndDate = addDays(
              c.startDate,
              Math.max(1, c.totalWeeks) * 7 - 1,
            );
            const isNonCutCycle =
              !isWeightCutCycleType(c.type) &&
              (c.type !== 'performance_12w' || c.startWeightKg === c.targetWeightKg);
            const metaText = c.isRepeating
              ? t.plan.seasonMetaRepeating
                  .replace('{start}', formatDateFull(c.startDate, lang))
                  .replace('{weight}', c.targetWeightKg.toFixed(1))
              : isNonCutCycle
                ? t.plan.seasonMetaEndurance
                    .replace('{start}', formatDateFull(c.startDate, lang))
                    .replace('{end}', formatDateFull(cEndDate, lang))
                : t.plan.seasonMetaFixed
                    .replace('{start}', formatDateFull(c.startDate, lang))
                    .replace('{end}', formatDateFull(cEndDate, lang))
                    .replace('{from}', c.startWeightKg.toFixed(1))
                    .replace('{to}', c.targetWeightKg.toFixed(1));
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setActiveCycle(c.id)}
                className={`wf-btn flex min-h-[48px] w-full items-center justify-between gap-3 border-l-2 px-3 py-2.5 text-left ${
                  isSelected
                    ? 'border-l-[var(--accent-volt)] bg-[var(--bg-surface)]'
                    : 'border-l-transparent wf-hover-surface'
                }`}
              >
                <div className="min-w-0">
                  <span className="block text-[15px] font-semibold leading-snug text-[var(--text-primary)]">
                    {title}
                  </span>
                  <span className="tabular-nums mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[13px] text-[var(--text-secondary)]">
                    {metaText.split(' · ').map((part, idx) => (
                      <span
                        key={part}
                        className={idx > 0 ? 'whitespace-nowrap' : undefined}
                      >
                        {idx > 0 ? `· ${part}` : part}
                      </span>
                    ))}
                  </span>
                </div>
                <span
                  className={`shrink-0 text-[13px] font-semibold ${
                    c.status === 'active'
                      ? 'text-[var(--outdoor-text)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {statusText}
                </span>
              </button>
            );
          })}
        </div>

        {/* Overall Completion & Actions */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="tabular-nums text-[14px] text-[var(--text-secondary)]">
              {t.plan.overallProgress}: {completedRidesCount}/{totalRidesCount}{' '}
              {t.plan.ridesCompleted} ({completionPercent}%)
            </p>

            <button
              type="button"
              onClick={handleJumpToCurrent}
              className="inline-flex min-h-[44px] items-center text-[13px] font-semibold text-[var(--accent-volt)] underline underline-offset-2"
            >
              {t.plan.jumpToCurrent}
            </button>
          </div>

          <div
            aria-hidden="true"
            className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]"
          >
            <div
              className="wf-progress-bar h-full rounded-full bg-[var(--accent-volt)]"
              style={{ width: `${completionPercent}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {/* Segmented Filter */}
            <div
              role="group"
              aria-label={t.plan.filters.groupAria}
              className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-[var(--rule)] bg-[var(--bg-surface)] p-1"
            >
              {(['all', 'remaining', 'indoor', 'outdoor'] as const).map((key) => {
                const active = filter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectFilter(key)}
                    className={`wf-btn min-h-[44px] min-w-[44px] rounded-lg px-3 text-[13px] font-semibold ${
                      active
                        ? 'bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {t.plan.filters[key]}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => downloadCycleIcs(activeCycle, weeks, t, lang)}
                className="wf-btn inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--rule-ui)] bg-transparent px-3.5 text-[13px] font-semibold text-[var(--text-primary)] wf-hover-surface"
              >
                <CalendarPlus className="h-4 w-4 text-[var(--indoor)]" />
                <span>{t.plan.exportIcsBtn}</span>
              </button>

              {authMode === 'cloud' && data.integrations?.intervals.connected && (
                <button
                  type="button"
                  disabled={intervalsPushBusy}
                  onClick={async () => {
                    setIntervalsPushBusy(true);
                    setIntervalsPushMsg(null);
                    const res = await pushPlanToProvider('intervals', 14);
                    setIntervalsPushBusy(false);
                    if (res.ok) {
                      setIntervalsPushMsg({
                        kind: 'ok',
                        text: t.plan.pushIntervalsSuccess.replace('{n}', String(res.pushedCount ?? 0)),
                      });
                    } else {
                      setIntervalsPushMsg({ kind: 'error', text: t.plan.pushIntervalsError });
                    }
                  }}
                  className="wf-btn inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-volt)] px-3.5 text-[13px] font-bold text-[var(--accent-volt-ink)] disabled:opacity-60"
                >
                  <Upload className="h-4 w-4" />
                  <span>{intervalsPushBusy ? t.plan.pushIntervalsBusy : t.plan.pushIntervalsBtn}</span>
                </button>
              )}

              {showMyWhooshControls && authMode === 'cloud' && data.integrations?.intervals.connected && (
                <button
                  type="button"
                  disabled={myWhooshPullBusy}
                  onClick={async () => {
                    setMyWhooshPullBusy(true);
                    setIntervalsPushMsg(null);
                    const res = await pullCalendarFromIntervals(7, 35);
                    setMyWhooshPullBusy(false);
                    if (!res.ok) {
                      setIntervalsPushMsg({ kind: 'error', text: t.plan.pullIntervalsError });
                      return;
                    }
                    const count = res.importedCount ?? 0;
                    if (count > 0) {
                      updateProfile({ planSource: 'mywhoosh_sync' });
                      setIntervalsPushMsg({
                        kind: 'ok',
                        text: t.plan.pullIntervalsSuccess.replace('{n}', String(count)),
                      });
                    } else {
                      setIntervalsPushMsg({ kind: 'ok', text: t.plan.pullIntervalsEmpty });
                    }
                  }}
                  className="wf-btn inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--rule-ui)] bg-transparent px-3.5 text-[13px] font-semibold text-[var(--text-primary)] wf-hover-surface disabled:opacity-60"
                >
                  <RefreshCw className={`h-4 w-4 text-[var(--indoor)] ${myWhooshPullBusy ? 'animate-spin motion-reduce:animate-none' : ''}`} />
                  <span>{myWhooshPullBusy ? t.plan.pullIntervalsBusy : t.plan.pullIntervalsBtn}</span>
                </button>
              )}

              {showMyWhooshControls && (
                <>
                  <button
                    type="button"
                    onClick={() => planFileInputRef.current?.click()}
                    className="wf-btn inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--rule-ui)] bg-transparent px-3.5 text-[13px] font-semibold text-[var(--text-primary)] wf-hover-surface"
                  >
                    <FileUp className="h-4 w-4 text-[var(--indoor)]" />
                    <span>{t.plan.importMyWhooshBtn}</span>
                  </button>
                  <input
                    ref={planFileInputRef}
                    type="file"
                    accept=".json,.zwo,.erg,.mrc"
                    multiple
                    hidden
                    onChange={async (e: ChangeEvent<HTMLInputElement>) => {
                      const fileList = e.target.files;
                      if (!fileList || fileList.length === 0) return;
                      try {
                        const files = await Promise.all(
                          Array.from(fileList).map(async (f) => ({ name: f.name, text: await f.text() })),
                        );
                        const parsed = parseUploadedWorkoutFiles(files, {
                          startDateIso: todayIso,
                          preferredRidingDays: data.profile.weeklyDays,
                        });
                        const added = importWorkoutsToCycle(parsed);
                        if (added > 0) {
                          updateProfile({ planSource: 'mywhoosh_sync' });
                          setIntervalsPushMsg({
                            kind: 'ok',
                            text: t.plan.importMyWhooshSuccess.replace('{n}', String(added)),
                          });
                        } else {
                          setIntervalsPushMsg({ kind: 'error', text: t.plan.importMyWhooshError });
                        }
                      } catch {
                        setIntervalsPushMsg({ kind: 'error', text: t.plan.importMyWhooshError });
                      } finally {
                        e.target.value = '';
                      }
                    }}
                  />
                </>
              )}
            </div>
          </div>

          {data.profile.planSource === 'mywhoosh_sync' && (
            <p className="border-l-2 border-[var(--indoor)] pl-3 py-1 text-[13px] text-[var(--indoor-text)]">
              {t.plan.myWhooshSyncBanner.replace('{n}', String(importedCount))}
            </p>
          )}

          {intervalsPushMsg && (
            <p
              className={`border-l-2 pl-3 py-1 text-[13px] font-medium ${
                intervalsPushMsg.kind === 'error'
                  ? 'border-[var(--danger)] text-[var(--danger)]'
                  : 'border-[var(--outdoor)] text-[var(--outdoor-text)]'
              }`}
            >
              {intervalsPushMsg.text}
            </p>
          )}
        </div>
      </section>

      {/* Phases & Hairline Agenda Ledger */}
      {uniquePhases.map((phaseId) => {
        const phaseWeeks = weeks.filter((w) => w.phase === phaseId);
        const phaseCopy = t.phases[phaseId];

        const visibleWeeks = phaseWeeks
          .map((week) => ({
            week,
            matchingDays: week.days.filter(dayMatchesFilter),
          }))
          .filter((item) => filter === 'all' || item.matchingDays.length > 0);

        if (visibleWeeks.length === 0) return null;

        return (
          <section key={phaseId} className="space-y-2.5">
            <div>
              <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
                {phaseCopy.name}
              </h2>
              <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                {phaseCopy.focus}
              </p>
            </div>

            <div className="divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
              {visibleWeeks.map(({ week, matchingDays }) => {
                totalVisibleDays += matchingDays.length;
                const isCurrentWeek = week.weekNumber === currentWeekNumber;
                const ridingDays = week.days.filter((d) => d.type !== 'rest');
                const plannedMinutes = ridingDays.reduce(
                  (sum, d) => sum + d.durationMin,
                  0,
                );
                const plannedWeekTss = ridingDays.reduce(
                  (sum, d) => sum + (d.plannedTss ?? 0),
                  0,
                );
                const showTargetWeight =
                  activeCycle.startWeightKg !== activeCycle.targetWeightKg &&
                  isWeightCutCycleType(activeCycle.type);
                const doneInWeek = ridingDays.filter(
                  (d) => getLog(d.date).completed,
                ).length;

                return (
                  <details
                    key={week.weekNumber}
                    id={`plan-week-${week.weekNumber}`}
                    open={filter !== 'all' || openWeeks.has(week.weekNumber)}
                    onToggle={(e) => {
                      if (filter === 'all') {
                        handleToggleWeek(week.weekNumber, e.currentTarget.open);
                      }
                    }}
                    className={`wf-week border-l-2 pl-3 pr-1 ${
                      isCurrentWeek
                        ? 'border-l-[var(--accent-volt)] bg-[var(--bg-surface-subtle)]'
                        : 'border-l-transparent'
                    }`}
                  >
                    <summary className="flex min-h-[60px] items-center justify-between gap-3 py-3 pr-1 select-none">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <ChevronDown className="wf-chevron h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="tabular-nums text-[15px] font-bold text-[var(--text-primary)]">
                              {t.plan.weekPrefix} {week.weekNumber}
                            </span>
                            {isCurrentWeek && (
                              <span className="text-[13px] font-bold text-[var(--accent-volt)]">
                                {t.plan.currentWeekTag}
                              </span>
                            )}
                            {week.isDeload && (
                              <span className="text-[13px] font-semibold text-[var(--amber-text)]">
                                {t.plan.deloadTag}
                              </span>
                            )}
                            {week.hasFtpTest && (
                              <span className="text-[13px] font-semibold text-[var(--indoor-text)]">
                                {data.profile.sensorTier === 'hr'
                                  ? t.plan.lthrTag
                                  : data.profile.sensorTier === 'rpe'
                                    ? t.plan.rpeTag
                                    : t.plan.ftpTag}
                              </span>
                            )}
                          </div>
                          <p className="tabular-nums mt-0.5 text-[13px] text-[var(--text-secondary)]">
                            {formatDateRange(week.startDate, week.endDate, lang)} ·{' '}
                            {formatTotalDuration(plannedMinutes)} ({ridingDays.length}{' '}
                            {t.plan.filters.ridesShort})
                            {plannedWeekTss > 0 && (
                              <>
                                {' · '}
                                <span className="whitespace-nowrap">
                                  ~{plannedWeekTss} {t.plan.weeklyTssShort}
                                </span>
                              </>
                            )}
                            {showTargetWeight && (
                              <>
                                {' · '}
                                <span className="whitespace-nowrap">
                                  {t.plan.targetWeightLabel} {week.targetWeightKg.toFixed(1)} kg
                                </span>
                              </>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <span className="tabular-nums text-[14px] font-bold text-[var(--text-primary)]">
                          {doneInWeek}/{ridingDays.length}
                        </span>
                        <div
                          aria-hidden="true"
                          className="mt-1 h-1 w-14 overflow-hidden rounded-full bg-[var(--bg-elevated)]"
                        >
                          <div
                            className="wf-progress-bar h-full rounded-full bg-[var(--accent-volt)]"
                            style={{
                              width: `${
                                ridingDays.length > 0
                                  ? (doneInWeek / ridingDays.length) * 100
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    </summary>

                    <ul className="divide-y divide-[var(--rule)] border-t border-[var(--rule)] px-1">
                      {matchingDays.map((day) => {
                        const dayLog = getLog(day.date);
                        const workoutCopy = t.workouts[day.archetype];
                        const isDone = dayLog.completed;
                        const dayDurationMin =
                          day.plannedBlocks && day.plannedBlocks.length > 0
                            ? Math.round(
                                day.plannedBlocks.reduce((sum, b) => sum + b.durationSec, 0) / 60,
                              )
                            : day.durationMin;

                        return (
                          <li
                            key={day.dayKey}
                            className="flex items-center gap-2 py-1.5"
                          >
                            {day.type === 'rest' ? (
                              <span
                                aria-hidden="true"
                                className="flex h-11 w-11 shrink-0 items-center justify-center"
                              >
                                <span className="h-0.5 w-3 rounded-full bg-[var(--dot-rest)]" />
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => toggleWorkoutComplete(day.date)}
                                aria-label={`${t.plan.toggleRideAria}: ${t.weekdaysFull[day.dayOfWeek]} ${formatDateShort(day.date, lang)}`}
                                aria-pressed={isDone}
                                className="wf-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                              >
                                <span
                                  className={`flex h-6 w-6 items-center justify-center rounded-md border ${
                                    isDone
                                      ? 'border-[var(--accent-volt)] bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
                                      : 'border-[var(--rule-ui)] bg-transparent'
                                  }`}
                                >
                                  {isDone && <Check className="h-4 w-4" strokeWidth={3} />}
                                </span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => onOpenDayInToday(day.dayKey)}
                              className="wf-btn flex min-h-[44px] min-w-0 flex-1 items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-left wf-hover-surface"
                            >
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    aria-hidden="true"
                                    className={`h-2 w-2 shrink-0 rounded-full ${getTypeDotClass(day.type)}`}
                                  />
                                  <span className="tabular-nums text-[13px] font-semibold text-[var(--text-secondary)]">
                                    {t.weekdaysShort[day.dayOfWeek]} ·{' '}
                                    {formatDateShort(day.date, lang)}
                                  </span>
                                  <span className="tabular-nums text-[13px] text-[var(--text-muted)]">
                                    {day.distanceKm ?? `${dayDurationMin}m`}
                                  </span>
                                  {day.isSwapped && (
                                    <span className="text-[13px] font-semibold text-[var(--amber-text)]">
                                      {t.plan.swappedTag}
                                    </span>
                                  )}
                                  {day.importedSource && (
                                    <span className="text-[13px] font-semibold text-[var(--indoor-text)]">
                                      {day.importedSource === 'wattflow_library'
                                        ? t.plan.libraryTag
                                        : t.plan.syncedMyWhooshTag}
                                    </span>
                                  )}
                                  {day.offBike?.kind === 'heavy_strength' && (
                                    <span className="text-[13px] font-semibold text-[var(--indoor-text)]">
                                      {t.plan.strengthTag}
                                    </span>
                                  )}
                                </div>
                                <p
                                  className={`text-[15px] font-medium leading-snug ${
                                    isDone
                                      ? 'text-[var(--text-muted)] line-through'
                                      : 'text-[var(--text-primary)]'
                                  }`}
                                >
                                  {day.customTitle ?? workoutCopy.title}
                                </p>
                              </div>

                              <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                );
              })}
            </div>
          </section>
        );
      })}

      {filter !== 'all' && totalVisibleDays === 0 && (
        <p className="border-t border-[var(--rule)] py-6 text-center text-[14px] text-[var(--text-secondary)]">
          {t.plan.filters.emptyFiltered}
        </p>
      )}

      {filter === 'all' && weeks.length > 0 && (
        activeCycle.isRepeating ? (
          <section
            aria-label={t.plan.repeatingLoopHeading}
            className="space-y-1.5 border-l-2 border-[var(--outdoor)] py-1 pl-3.5"
          >
            <h2 className="text-[15px] font-bold text-[var(--outdoor-text)]">
              {t.plan.repeatingLoopHeading}
            </h2>
            <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
              {t.plan.repeatingLoopBody}
            </p>
          </section>
        ) : (
          <section
            aria-label={t.plan.afterCycleHeading
              .replace('{weeks}', String(activeCycle.totalWeeks))
              .replace('{date}', formatDateFull(nextStartDate, lang))}
            className="space-y-2.5 border-l-2 border-[var(--accent-volt)] py-1 pl-3.5"
          >
            <h2 className="text-[15px] font-bold text-[var(--text-primary)]">
              {t.plan.afterCycleHeading
                .replace('{weeks}', String(activeCycle.totalWeeks))
                .replace('{date}', formatDateFull(nextStartDate, lang))}
            </h2>
            <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
              {t.plan.afterCycleBody}
            </p>
            {isNearOrPastEnd && (
              <button
                type="button"
                onClick={handleOpenNewCycle}
                className="wf-btn inline-flex min-h-[44px] items-center rounded-xl bg-[var(--accent-volt)] px-4 text-[13px] font-bold text-[var(--accent-volt-ink)]"
              >
                {t.plan.afterCycleCta}
              </button>
            )}
          </section>
        )
      )}

      <Suspense fallback={null}>
        <NewCycleModal dialogRef={newCycleRef} />
      </Suspense>
      </div>

      {view === 'library' && (
        <div id="plan-library">
          <Suspense fallback={null}>
            <WorkoutLibraryView
              targetDate={targetDateForLibrary}
              onClearTargetDate={onClearTargetDate}
              onOpenDateInToday={onOpenDateInToday}
            />
          </Suspense>
        </div>
      )}
    </div>
  );
}
