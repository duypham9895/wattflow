import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  Award,
  Bike,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudRain,
  Download,
  Flame,
  Heart,
  RotateCcw,
  Sparkles,
  Timer,
  Wrench,
  Zap,
} from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { buildSeasonSummary } from '../data/cycleGenerator';
import { TOKENS } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageContext';
import { hasDayActivity, useWattFlow } from '../store/useWattFlowStore';
import type { ClimateMode, DayKey, FtpTestProtocol, PlannedDay } from '../types/wattflow';
import {
  diffDays,
  formatDateFull,
  formatDateShort,
  formatDayNumber,
} from '../utils/dates';
import {
  calcDayFueling,
  calcNutrition,
  calcOnBikeFueling,
  classifyDayFuelingTier,
  computeRecentDailyRideBurnKcal,
  estimateDayRideKcal,
  formatTargetHrRange,
  formatTargetPowerRange,
  getEffectiveFtp,
  isWeightCutCycleType,
  resolvePrimaryPowerZone,
} from '../utils/physiology';
import { downloadWorkoutFile } from '../utils/workoutExport';
import { SessionTimer } from './SessionTimer';

const FTP_PROTOCOLS: FtpTestProtocol[] = ['ramp', 'coggan_20m', 'kolie_moore'];
const CLIMATE_MODES: ClimateMode[] = ['cool', 'warm_humid', 'indoor_warm', 'hot_humid'];

const loadNewCycleModal = () => import('./NewCycleModal');
const NewCycleModal = lazy(() =>
  loadNewCycleModal().then((m) => ({ default: m.NewCycleModal })),
);

interface TodayTabProps {
  selectedDayKey: DayKey;
  todayDayKey: DayKey;
  todayIso: string;
  dateStatus: 'in_range' | 'before_start' | 'after_end';
  onSelectDay: (dayKey: DayKey) => void;
  onGoToZones: () => void;
  onGoToPlan: () => void;
  onOpenLibraryForDate?: (dateIso: string) => void;
}

function getTypeStyle(type: PlannedDay['type']) {
  if (type === 'indoor') {
    return {
      accentBar: 'bg-[var(--indoor)]',
      labelClass: 'text-[var(--indoor-text)]',
      icon: Zap,
    };
  }
  if (type === 'outdoor') {
    return {
      accentBar: 'bg-[var(--outdoor)]',
      labelClass: 'text-[var(--outdoor-text)]',
      icon: Bike,
    };
  }
  return {
    accentBar: 'bg-[var(--recovery)]',
    labelClass: 'text-[var(--recovery-text)]',
    icon: Sparkles,
  };
}

export function TodayTab({
  selectedDayKey,
  todayDayKey,
  todayIso,
  dateStatus,
  onSelectDay,
  onGoToZones,
  onGoToPlan,
  onOpenLibraryForDate,
}: TodayTabProps) {
  const { lang, t } = useLanguage();
  const {
    data,
    activeCycle,
    weeks,
    allDaysMap,
    latestFtp,
    currentWeightKg,
    weeklyStreak,
    diagnostics,
    getLog,
    toggleWorkoutComplete,
    updateWorkoutLog,
    toggleChecklistItem,
    swapWeekDays,
    undoWeekSwap,
    setRainOverride,
    clearImportedWorkout,
    updateProfile,
  } = useWattFlow();

  const selectedDay = allDaysMap.get(selectedDayKey) ?? weeks[0].days[0];
  const currentWeek =
    weeks.find((w) => w.weekNumber === selectedDay.weekNumber) ?? weeks[0];
  const log = getLog(selectedDay.date);
  const workoutCopy = t.workouts[selectedDay.archetype];
  const displayTitle = selectedDay.customTitle ?? workoutCopy.title;
  const displayCoachTip = selectedDay.customDescription || workoutCopy.coachTip;
  const typeStyle = getTypeStyle(selectedDay.type);
  const TypeIcon = typeStyle.icon;

  const [noteDraft, setNoteDraft] = useState(log.note ?? '');
  const [savedFlag, setSavedFlag] = useState(false);
  const [adaptiveOpen, setAdaptiveOpen] = useState(false);
  const [swapOpen, setSwapOpen] = useState(false);
  const newCycleRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    setSavedFlag(false);
    setAdaptiveOpen(false);
    setSwapOpen(false);
  }, [selectedDay.date]);

  useEffect(() => {
    setNoteDraft(log.note ?? '');
  }, [selectedDay.date, log.note]);

  const sensorTier = data.profile.sensorTier;
  const climateMode: ClimateMode = data.profile.climateMode ?? 'cool';
  const effectiveFtpInfo = getEffectiveFtp({
    latestFtp,
    indoorFtp: data.profile.indoorFtp,
    dayType: selectedDay.type,
    rideMode: data.profile.rideMode,
    climateMode,
  });
  const targetPower =
    sensorTier === 'power'
      ? formatTargetPowerRange(effectiveFtpInfo.ftp, selectedDay.powerZones)
      : null;
  const targetHr =
    sensorTier === 'hr' || sensorTier === 'power'
      ? formatTargetHrRange(data.profile, selectedDay.hrZones)
      : null;

  const weeklyRideMinutes = useMemo(() => {
    const refWeek = weeks.find((w) => !w.isDeload) ?? weeks[0];
    if (!refWeek) return 240;
    return refWeek.days
      .filter((d) => d.type !== 'rest')
      .reduce((sum, d) => sum + d.durationMin, 0);
  }, [weeks]);

  const measuredBurn = useMemo(
    () =>
      computeRecentDailyRideBurnKcal({
        activities: data.activities,
        logs: data.logs,
        todayIso,
      }),
    [data.activities, data.logs, todayIso],
  );

  const baseNutrition = useMemo(
    () =>
      calcNutrition({
        weightKg: currentWeightKg,
        heightCm: data.profile.heightCm,
        birthYear: data.profile.birthYear,
        gender: data.profile.gender,
        cycleType: activeCycle.type,
        targetWeightKg: activeCycle.targetWeightKg,
        totalWeeks: activeCycle.totalWeeks,
        startWeightKg: activeCycle.startWeightKg,
        neatLevel: data.profile.neatLevel,
        weeklyRideMinutes,
        ftpWatts: latestFtp,
        actualAvgDailyRideKcal: measuredBurn.avgDailyKcal,
        rideBurnSource: measuredBurn.source,
        measuredRideDays: measuredBurn.sampleDays,
      }),
    [
      currentWeightKg,
      data.profile.heightCm,
      data.profile.birthYear,
      data.profile.gender,
      data.profile.neatLevel,
      activeCycle.type,
      activeCycle.targetWeightKg,
      activeCycle.totalWeeks,
      activeCycle.startWeightKg,
      weeklyRideMinutes,
      latestFtp,
      measuredBurn.avgDailyKcal,
      measuredBurn.source,
      measuredBurn.sampleDays,
    ],
  );

  const daysUntilStart =
    dateStatus === 'before_start'
      ? Math.max(1, diffDays(todayIso, activeCycle.startDate))
      : 0;

  const isViewingDefaultToday = selectedDay.dayKey === todayDayKey;
  const endIso = weeks[weeks.length - 1].endDate;
  const seasonTitle = lang === 'vi' ? activeCycle.nameVi : activeCycle.nameEn;
  const blocksTotalSec =
    selectedDay.plannedBlocks && selectedDay.plannedBlocks.length > 0
      ? selectedDay.plannedBlocks.reduce((sum, b) => sum + b.durationSec, 0)
      : 0;
  const effectiveDurationMin =
    blocksTotalSec > 0 ? Math.round(blocksTotalSec / 60) : selectedDay.durationMin;
  const minUnit = lang === 'vi' ? 'phút' : 'min';

  const dayMeasuredBurn = useMemo(
    () =>
      computeRecentDailyRideBurnKcal({
        activities: data.activities,
        logs: data.logs,
        todayIso: selectedDay.date,
        windowDays: 1,
      }),
    [data.activities, data.logs, selectedDay.date],
  );

  const dayPrimaryZone = resolvePrimaryPowerZone(selectedDay.powerZones);
  const dayFuelTier = classifyDayFuelingTier({
    ...selectedDay,
    durationMin: effectiveDurationMin,
    primaryZone: dayPrimaryZone,
  });
  const dayRideKcal =
    selectedDay.type === 'rest'
      ? 0
      : estimateDayRideKcal({
          durationMin: effectiveDurationMin,
          primaryZone: dayPrimaryZone,
          ftpWatts: effectiveFtpInfo.ftp,
          weightKg: currentWeightKg,
          plannedBlocks: selectedDay.plannedBlocks,
        });
  const dayFuelPlan = calcDayFueling({
    nutrition: baseNutrition,
    weightKg: currentWeightKg,
    heightCm: data.profile.heightCm,
    gender: data.profile.gender,
    tier: dayFuelTier,
    rideKcal: dayRideKcal,
    actualDayRideKcal: dayMeasuredBurn.todayActualKcal,
    isCut: isWeightCutCycleType(activeCycle.type),
  });
  const onBikeFuel = calcOnBikeFueling({
    durationMin: effectiveDurationMin,
    primaryZone: dayPrimaryZone,
    isKeyWorkout: dayFuelTier === 'key_intensity' || Boolean(selectedDay.isFtpTest),
    climateMode,
    dayType: selectedDay.type,
  });
  const locale = lang === 'vi' ? 'vi-VN' : 'en-US';
  const formatOneDecimal = (val: number) =>
    val.toLocaleString(locale, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });

  const restDaysInWeek = currentWeek.days.filter(
    (d) => d.type === 'rest' && d.dayOfWeek !== selectedDay.dayOfWeek,
  );
  const selectedDayHasActivity = hasDayActivity(log);
  const availableRestDays = restDaysInWeek.filter(
    (d) => !hasDayActivity(getLog(d.date)),
  );
  const weekPairs = activeCycle.customSwaps.swappedPairs.filter(
    (s) => s.weekNumber === currentWeek.weekNumber,
  );
  const weekHasSwaps = weekPairs.length > 0;
  const undoBlocked = weekPairs.some((pair) => {
    const fDate = currentWeek.days.find((d) => d.dayOfWeek === pair.fromDay)?.date;
    const tDate = currentWeek.days.find((d) => d.dayOfWeek === pair.toDay)?.date;
    return Boolean(
      (fDate && hasDayActivity(getLog(fDate))) ||
        (tDate && hasDayActivity(getLog(tDate))),
    );
  });

  const canSwapSelected =
    selectedDay.type !== 'rest' &&
    !selectedDay.importedSource &&
    !selectedDayHasActivity &&
    availableRestDays.length > 0;
  const canRainIndoor =
    selectedDay.originalType === 'outdoor' &&
    !selectedDay.importedSource &&
    data.profile.rideMode !== 'outdoor' &&
    !selectedDay.rainMode;
  const canQuick30 =
    selectedDay.type !== 'rest' &&
    !selectedDay.isDeload &&
    selectedDay.archetype !== 'recovery_sun' &&
    data.profile.rideMode !== 'outdoor' &&
    !selectedDay.rainMode;

  const seasonSummary =
    dateStatus === 'after_end'
      ? buildSeasonSummary(
          activeCycle,
          weeks,
          data.logs,
          data.weightHistory,
          data.ftpHistory,
        )
      : null;

  const handlePrevWeek = () => {
    if (currentWeek.weekNumber > 1) {
      const targetWeek = weeks[currentWeek.weekNumber - 2];
      onSelectDay(targetWeek.days[selectedDay.dayOfWeek - 1].dayKey);
    }
  };

  const handleNextWeek = () => {
    if (currentWeek.weekNumber < weeks.length) {
      const targetWeek = weeks[currentWeek.weekNumber];
      onSelectDay(targetWeek.days[selectedDay.dayOfWeek - 1].dayKey);
    }
  };

  const handleNoteBlur = () => {
    const trimmed = noteDraft.trim();
    if (trimmed !== (log.note ?? '')) {
      updateWorkoutLog(selectedDay.date, { note: trimmed });
      setSavedFlag(true);
      window.setTimeout(() => setSavedFlag(false), 1600);
    }
  };

  const indoorPathDisplay = selectedDay.indoorInstruction
    ? selectedDay.myWhooshSessionIndex
      ? `${selectedDay.indoorInstruction} (#${selectedDay.myWhooshSessionIndex})`
      : selectedDay.indoorInstruction
    : null;

  return (
    <div className="wf-panel space-y-5">
      {dateStatus === 'before_start' && (
        <div className="border-l-2 border-[var(--indoor)] pl-3 text-[13px] leading-relaxed text-[var(--indoor-text)]">
          {t.today.preStartBanner
            .replace('{days}', String(daysUntilStart))
            .replace('{date}', formatDateFull(activeCycle.startDate, lang))}
        </div>
      )}

      {dateStatus === 'after_end' && seasonSummary && (
        <section className="space-y-3 rounded-2xl border border-[var(--accent-volt-border)] bg-[var(--bg-surface)] p-4 sm:p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--accent-volt)]">
                {t.today.seasonRecapTitle}
              </h2>
              <p className="text-[13px] text-[var(--text-secondary)]">
                {t.today.postEndBanner.replace('{date}', formatDateFull(endIso, lang))}
              </p>
            </div>
            <Award className="h-6 w-6 shrink-0 text-[var(--accent-volt)]" />
          </div>

          <div className="grid grid-cols-3 divide-x divide-[var(--rule)] border-y border-[var(--rule)] py-3">
            <div className="min-w-0 pr-3">
              <p className="text-[13px] text-[var(--text-muted)]">{t.today.recapCompletion}</p>
              <p className="tabular-nums text-[17px] font-bold text-[var(--text-primary)]">
                {seasonSummary.completedRides}/{seasonSummary.totalRides}
              </p>
            </div>
            <div className="min-w-0 px-3">
              <p className="text-[13px] text-[var(--text-muted)]">{t.today.recapWeight}</p>
              <p className="tabular-nums text-[17px] font-bold text-[var(--outdoor-text)]">
                {seasonSummary.weightChangeKg <= 0
                  ? `${seasonSummary.weightChangeKg.toFixed(1)} kg`
                  : `+${seasonSummary.weightChangeKg.toFixed(1)} kg`}
              </p>
            </div>
            <div className="min-w-0 pl-3">
              <p className="text-[13px] text-[var(--text-muted)]">{t.today.recapFtp}</p>
              <p className="tabular-nums text-[17px] font-bold text-[var(--text-primary)]">
                {seasonSummary.endFtp ? `${seasonSummary.endFtp} W` : '--'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onMouseEnter={() => void loadNewCycleModal()}
            onFocus={() => void loadNewCycleModal()}
            onClick={() => {
              if (newCycleRef.current) {
                newCycleRef.current.showModal();
                return;
              }
              void loadNewCycleModal().then(() => {
                window.setTimeout(() => newCycleRef.current?.showModal(), 0);
              });
            }}
            className="wf-btn min-h-[44px] w-full rounded-xl bg-[var(--accent-volt)] px-4 text-[15px] font-bold text-[var(--accent-volt-ink)]"
          >
            {t.today.startNewCycleBtn}
          </button>
        </section>
      )}

      {/* Week, Season & Streak Header */}
      <section className="space-y-2">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <h1 className="font-display tabular-nums text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              {activeCycle.isRepeating && currentWeek.loopIndex > 1
                ? `${t.today.loopLabel} #${currentWeek.loopIndex} · `
                : ''}
              {t.today.weekLabel} {currentWeek.weekNumber}{' '}
              <span className="font-medium text-[var(--text-muted)]">
                {t.today.ofTotalWeeks.replace('{total}', String(activeCycle.totalWeeks))}
              </span>
            </h1>

            <div className="flex flex-wrap items-center gap-3">
              <span className="tabular-nums inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--accent-volt)]">
                <Flame className="h-4 w-4" />
                <span>
                  {t.today.streakWeeks.replace('{n}', String(weeklyStreak))}
                </span>
              </span>
              {currentWeek.isDeload && (
                <span className="border-l-2 border-[var(--amber)] pl-2 text-[13px] font-semibold text-[var(--amber-text)]">
                  {t.today.deloadBadge}
                </span>
              )}
              {selectedDay.isFtpTest && (
                <span className="border-l-2 border-[var(--accent-volt)] pl-2 text-[13px] font-bold text-[var(--accent-volt)]">
                  {sensorTier === 'hr'
                    ? t.today.lthrTestBadge
                    : sensorTier === 'rpe'
                      ? t.today.rpeTestBadge
                      : t.today.ftpTestBadge}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={onGoToPlan}
              aria-label={`${seasonTitle}: ${t.today.viewPlanSeasonAria}`}
              className="wf-btn -mx-1 inline-flex min-h-[44px] min-w-0 max-w-full items-center gap-1 rounded-lg px-1 text-left text-[14px] leading-snug text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <span className="line-clamp-2">{seasonTitle}</span>
              <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
            </button>
            {!isViewingDefaultToday && (
              <button
                type="button"
                onClick={() => onSelectDay(todayDayKey)}
                className="wf-btn inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-[var(--rule-ui)] px-3 text-[13px] font-semibold text-[var(--text-primary)] wf-hover-surface"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t.today.backToToday}</span>
              </button>
            )}
          </div>
        </div>

        {/* Hairline 7-day selector strip */}
        <div className="border-y border-[var(--rule)] py-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="tabular-nums text-[13px] font-medium text-[var(--text-secondary)]">
              {t.weekdaysFull[selectedDay.dayOfWeek]} · {formatDateFull(selectedDay.date, lang)}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevWeek}
                disabled={currentWeek.weekNumber === 1}
                aria-label={t.today.prevWeek}
                className="wf-btn flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--rule-ui)] text-[var(--text-primary)] disabled:opacity-35 wf-hover-surface"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNextWeek}
                disabled={currentWeek.weekNumber === weeks.length}
                aria-label={t.today.nextWeek}
                className="wf-btn flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--rule-ui)] text-[var(--text-primary)] disabled:opacity-35 wf-hover-surface"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="-mx-1 flex gap-1 overflow-x-auto no-scrollbar px-1 py-1 scroll-px-1 snap-x snap-proximity">
            {currentWeek.days.map((day) => {
              const dayLog = getLog(day.date);
              const isSelected = day.dayKey === selectedDay.dayKey;
              const isTodayItem = day.date === todayIso;
              const isCompleted = dayLog.completed;
              const isRest = day.type === 'rest';

              let dotClass = 'border border-[var(--text-muted)] bg-transparent';
              if (isCompleted) {
                dotClass = 'bg-[var(--accent-volt)] border border-[var(--accent-volt)]';
              } else if (isTodayItem) {
                dotClass = 'border-2 border-[var(--indoor)] bg-transparent';
              }

              return (
                <button
                  key={day.dayKey}
                  type="button"
                  onClick={() => onSelectDay(day.dayKey)}
                  aria-current={isSelected ? 'date' : undefined}
                  className={`wf-btn snap-start flex min-h-[58px] min-w-[44px] flex-1 flex-col items-center justify-center gap-1 rounded-xl border px-0.5 py-1.5 ${
                    isSelected
                      ? 'border-[var(--accent-volt)] bg-[var(--bg-surface)]'
                      : 'border-transparent wf-hover-surface'
                  }`}
                >
                  <span
                    className={`text-[13px] font-semibold ${
                      isSelected
                        ? 'text-[var(--accent-volt)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {t.weekdaysShort[day.dayOfWeek]}
                  </span>
                  <span className="tabular-nums text-[15px] font-bold text-[var(--text-primary)]">
                    {formatDayNumber(day.date)}
                  </span>
                  {isRest && !isCompleted && !isTodayItem ? (
                    <span
                      aria-hidden="true"
                      className="my-[3px] h-0.5 w-2.5 rounded-full bg-[var(--dot-rest)]"
                    />
                  ) : (
                    <span aria-hidden="true" className={`h-2 w-2 rounded-full ${dotClass}`} />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Wheel swap reminder */}
      {selectedDay.wheelSwapBanner && (
        <aside className="flex items-start gap-3 border-l-2 border-[var(--amber)] pl-3.5 py-1">
          <Wrench className="mt-0.5 h-5 w-5 shrink-0 text-[var(--amber)]" />
          <div className="min-w-0 space-y-0.5">
            <p className="text-[13px] font-bold text-[var(--amber-text)]">
              {t.today.wheelSwapHeading}
            </p>
            <p className="text-[14px] leading-relaxed text-[var(--text-primary)]">
              {selectedDay.wheelSwapBanner === 'mount'
                ? t.today.wheelSwapMount
                : t.today.wheelSwapDismount}
            </p>
          </div>
        </aside>
      )}

      {/* Adaptive Readiness Gate Banner (Yellow / Red only) */}
      {diagnostics.readiness !== 'green' &&
        selectedDay.type !== 'rest' &&
        !log.completed &&
        selectedDay.date >= todayIso && (
          <aside
            className={`space-y-2 border-l-2 pl-3.5 py-1 ${
              diagnostics.readiness === 'red'
                ? 'border-[var(--danger)]'
                : 'border-[var(--amber)]'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  diagnostics.readiness === 'red'
                    ? 'text-[var(--danger)]'
                    : 'text-[var(--amber)]'
                }`}
              />
              <div className="min-w-0 space-y-0.5">
                <p
                  className={`text-[13px] font-bold ${
                    diagnostics.readiness === 'red'
                      ? 'text-[var(--danger)]'
                      : 'text-[var(--amber-text)]'
                  }`}
                >
                  {diagnostics.readiness === 'red'
                    ? t.today.readinessRedTitle
                    : t.today.readinessYellowTitle}
                </p>
                <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  {lang === 'vi'
                    ? diagnostics.readinessReasonVi
                    : diagnostics.readinessReasonEn}
                </p>
              </div>
            </div>
            {(canQuick30 || canSwapSelected) && (
              <div className="flex flex-wrap gap-2 pl-6">
                {canQuick30 && (
                  <button
                    type="button"
                    onClick={() => setRainOverride(selectedDay.date, 'quick_30m')}
                    className="wf-btn min-h-[44px] rounded-xl border border-[var(--rule-ui)] px-3 text-[13px] font-semibold text-[var(--text-primary)] wf-hover-surface"
                  >
                    {t.today.readinessSwitchZ2Btn}
                  </button>
                )}
                {canSwapSelected && (
                  <button
                    type="button"
                    onClick={() => {
                      setAdaptiveOpen(true);
                      setSwapOpen(true);
                    }}
                    className="wf-btn min-h-[44px] rounded-xl border border-[var(--rule-ui)] px-3 text-[13px] font-semibold text-[var(--text-primary)] wf-hover-surface"
                  >
                    {t.today.readinessSwapBtn}
                  </button>
                )}
              </div>
            )}
          </aside>
        )}

      {/* Guided Ride Sheet (Flat hairline sections, zero nested card cages) */}
      <article className="relative rounded-2xl border border-[var(--rule)] bg-[var(--bg-surface)]">
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-4 left-0 h-24 w-[3px] rounded-r-full ${typeStyle.accentBar}`}
        />
        <div className="space-y-4 p-4 sm:p-5">
          {/* Header Row */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-3">
                <span className={`inline-flex items-center gap-1.5 text-[13px] font-bold ${typeStyle.labelClass}`}>
                  <TypeIcon className="h-4 w-4 shrink-0" />
                  <span>{t.today.typeBadges[selectedDay.type]}</span>
                </span>
                {selectedDay.importedSource && (
                  <span className="text-[13px] font-semibold text-[var(--indoor-text)]">
                    {selectedDay.importedSource === 'wattflow_library'
                      ? t.today.libraryBadge
                      : t.today.syncedFromMyWhooshBadge}
                  </span>
                )}
                {log.stravaActivityId && (
                  <span className="text-[13px] font-semibold text-[var(--strava-text)]">
                    {t.today.stravaSyncedBadge}
                  </span>
                )}
              </div>

              <span className="tabular-nums inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--text-secondary)]">
                <Clock className="h-4 w-4 text-[var(--text-muted)]" />
                <span>{selectedDay.timeWindow}</span>
              </span>
            </div>

            <h2 className="font-display text-2xl font-bold leading-snug text-[var(--text-primary)]">
              {displayTitle}
            </h2>
            <p className="text-[15px] leading-relaxed text-[var(--text-secondary)]">
              {displayCoachTip}
            </p>
          </div>

          {selectedDay.isFtpTest && sensorTier === 'power' && (() => {
            const isOutdoorDay = selectedDay.type === 'outdoor';
            const savedProto: FtpTestProtocol = data.profile.ftpTestProtocol ?? 'ramp';
            const activeProto: FtpTestProtocol =
              selectedDay.archetype === 'kolie_moore_ftp_test'
                ? 'kolie_moore'
                : selectedDay.archetype === 'outdoor_ftp_test'
                  ? 'coggan_20m'
                  : 'ramp';
            const isWeekendDay = selectedDay.dayOfWeek === 6 || selectedDay.dayOfWeek === 7;
            const dayCapMin = isWeekendDay
              ? data.profile.weekendCapMin
              : data.profile.weekdayCapMin;
            const exceedsDayCap = effectiveDurationMin > dayCapMin;
            return (
              <div className="space-y-2 border-t border-[var(--rule)] pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    id="today-ftp-protocol-label"
                    className="text-[13px] font-semibold text-[var(--text-secondary)]"
                  >
                    {t.today.ftpProtocolLabel}
                  </span>
                  <span className="tabular-nums text-[13px] font-medium text-[var(--accent-volt)]">
                    {t.zones.ftpProtocols[activeProto].formula}
                  </span>
                </div>
                <div
                  role="group"
                  aria-labelledby="today-ftp-protocol-label"
                  className="flex flex-wrap gap-2"
                >
                  {FTP_PROTOCOLS.map((proto) => {
                    const active = activeProto === proto;
                    const disabledOutdoorRamp = isOutdoorDay && proto === 'ramp';
                    const meta = t.zones.ftpProtocols[proto];
                    return (
                      <button
                        key={proto}
                        type="button"
                        disabled={disabledOutdoorRamp}
                        aria-pressed={active}
                        onClick={() => updateProfile({ ftpTestProtocol: proto })}
                        className={`wf-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3 py-2 text-[13px] font-semibold whitespace-nowrap ${
                          disabledOutdoorRamp
                            ? 'cursor-not-allowed border-[var(--rule)] bg-transparent text-[var(--text-muted)] opacity-50'
                            : active
                              ? 'border-[var(--accent-volt-border)] bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
                              : 'border-[var(--rule-ui)] bg-transparent text-[var(--text-secondary)] wf-hover-elevated'
                        }`}
                      >
                        <span>{meta.label}</span>
                        <span
                          className={`tabular-nums text-[13px] ${
                            active && !disabledOutdoorRamp
                              ? 'text-[var(--accent-volt-ink)] opacity-80'
                              : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {meta.duration}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {isOutdoorDay && savedProto === 'ramp' && (
                  <p className="text-[13px] text-[var(--text-muted)]">
                    {t.today.ftpProtocolOutdoorHint}
                  </p>
                )}
                {exceedsDayCap && (
                  <p className="border-l-2 border-[var(--amber)] pl-2.5 text-[13px] leading-snug text-[var(--amber-text)]">
                    {t.today.ftpProtocolCapWarning
                      .replace('{dur}', String(effectiveDurationMin))
                      .replace('{cap}', String(dayCapMin))}
                  </p>
                )}
              </div>
            );
          })()}

          {/* Quick Metrics Strip */}
          <div className="grid grid-cols-2 gap-4 border-t border-[var(--rule)] pt-3.5 sm:grid-cols-3">
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-[var(--text-muted)]">
                {selectedDay.distanceKm ? t.today.distanceLabel : t.today.durationLabel}
              </p>
              <p className="tabular-nums text-[17px] font-bold text-[var(--text-primary)]">
                {selectedDay.distanceKm
                  ? `${selectedDay.distanceKm} · ${effectiveDurationMin} ${minUnit}`
                  : `${effectiveDurationMin} ${minUnit}`}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-[var(--text-muted)]">
                {t.today.cadenceLabel}
              </p>
              <p className="tabular-nums text-[17px] font-bold text-[var(--text-primary)]">
                {selectedDay.cadenceTarget ?? '--'}
              </p>
            </div>
            {selectedDay.plannedTss && selectedDay.plannedTss > 0 && (
              <div className="col-span-2 min-w-0 border-t border-[var(--rule)] pt-3 sm:col-span-1 sm:border-t-0 sm:pt-0">
                <p className="text-[13px] font-medium text-[var(--text-muted)]">
                  {t.today.plannedTssLabel}
                </p>
                <p className="tabular-nums text-[17px] font-bold text-[var(--accent-volt)]">
                  ~{selectedDay.plannedTss} TSS
                  {selectedDay.plannedIf ? ` · IF ${selectedDay.plannedIf.toFixed(2)}` : ''}
                </p>
              </div>
            )}
          </div>

          {/* Heat & Environment Derating Selector */}
          {selectedDay.type !== 'rest' && (
            <div className="space-y-2 border-t border-[var(--rule)] pt-3.5" data-testid="today-climate-strip">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  id="today-climate-label"
                  className="text-[13px] font-semibold text-[var(--text-secondary)]"
                >
                  {t.today.climateLabel}
                </span>
                {effectiveFtpInfo.heatDeratingPct > 0 &&
                  effectiveFtpInfo.baseFtp !== null &&
                  effectiveFtpInfo.ftp !== null && (
                    <span className="tabular-nums text-[13px] font-semibold text-[var(--amber-text)]">
                      {t.today.heatDeratingBadge
                        .replace('{pct}', String(effectiveFtpInfo.heatDeratingPct))
                        .replace('{base}', String(effectiveFtpInfo.baseFtp))
                        .replace('{eff}', String(effectiveFtpInfo.ftp))}
                    </span>
                  )}
              </div>
              <div
                role="group"
                aria-labelledby="today-climate-label"
                className="grid grid-cols-2 gap-1.5 sm:grid-cols-4"
              >
                {CLIMATE_MODES.map((mode) => {
                  const active = climateMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateProfile({ climateMode: mode })}
                      className={`wf-btn min-h-[44px] rounded-xl border px-2.5 py-2 text-[13px] font-semibold ${
                        active
                          ? 'border-[var(--accent-volt-border)] bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
                          : 'border-[var(--rule-ui)] bg-transparent text-[var(--text-secondary)] wf-hover-elevated'
                      }`}
                    >
                      {t.today.climateOptions[mode]}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Structured Power Block Profile + 1-Tap Trainer Export */}
          {selectedDay.type !== 'rest' &&
            selectedDay.plannedBlocks &&
            selectedDay.plannedBlocks.length > 0 && (
              <div className="space-y-2.5 border-t border-[var(--rule)] pt-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-[var(--text-secondary)]">
                    {t.today.blocksHeading}
                  </span>
                  {selectedDay.progressionLevel && (
                    <span className="tabular-nums text-[13px] font-semibold text-[var(--indoor-text)]">
                      {t.today.progressionLabel} L{selectedDay.progressionLevel}
                    </span>
                  )}
                </div>

                {/* Proportional Block Visual Spectrum */}
                <div
                  aria-hidden="true"
                  className="flex h-12 w-full items-end gap-[2px] overflow-hidden rounded-lg bg-[var(--bg-app)] p-1.5"
                >
                  {selectedDay.plannedBlocks.map((b) => {
                    const avgPct = (b.powerPctLow + b.powerPctHigh) / 2;
                    const heightPct = Math.max(24, Math.min(100, Math.round((avgPct / 130) * 100)));
                    return (
                      <div
                        key={b.id}
                        title={`${lang === 'vi' ? b.labelVi : b.labelEn} (${Math.round(b.durationSec / 60)}m · ${b.powerPctLow}-${b.powerPctHigh}% FTP)`}
                        className="min-w-[3px] rounded-t-sm"
                        style={{
                          flexGrow: Math.max(15, b.durationSec),
                          height: `${heightPct}%`,
                          backgroundColor: TOKENS.color.zones[b.zoneId],
                        }}
                      />
                    );
                  })}
                </div>

                {/* Expandable block breakdown */}
                <details className="wf-week">
                  <summary className="flex min-h-[44px] items-center justify-between gap-2 text-[13px] font-medium text-[var(--text-secondary)] select-none">
                    <span>
                      {lang === 'vi'
                        ? `Chi tiết ${selectedDay.plannedBlocks.length} phân đoạn · ${effectiveDurationMin} phút`
                        : `View ${selectedDay.plannedBlocks.length} blocks · ${effectiveDurationMin} min`}
                    </span>
                    <ChevronDown className="wf-chevron h-4 w-4 shrink-0" />
                  </summary>
                  <ul className="divide-y divide-[var(--rule)] border-t border-[var(--rule)] px-1 pt-1 text-[13px]">
                    {selectedDay.plannedBlocks.map((b) => {
                      const eff = effectiveFtpInfo.ftp;
                      const loW = eff && eff >= 50 ? Math.round((eff * b.powerPctLow) / 100) : null;
                      const hiW = eff && eff >= 50 ? Math.round((eff * b.powerPctHigh) / 100) : null;
                      const wattLabel =
                        loW !== null && hiW !== null
                          ? loW === hiW
                            ? `${loW} W`
                            : `${loW}–${hiW} W`
                          : b.powerPctLow === b.powerPctHigh
                            ? `${b.powerPctLow}% FTP`
                            : `${b.powerPctLow}–${b.powerPctHigh}% FTP`;
                      const durLabel =
                        b.durationSec >= 60
                          ? `${Math.round(b.durationSec / 60)}m`
                          : `${b.durationSec}s`;
                      return (
                        <li key={b.id} className="flex items-center justify-between gap-2 py-1.5">
                          <span className="min-w-0 leading-snug text-[var(--text-primary)]">
                            <span
                              aria-hidden="true"
                              className="mr-2 inline-block h-2 w-2 rounded-full"
                              style={{ backgroundColor: TOKENS.color.zones[b.zoneId] }}
                            />
                            {lang === 'vi' ? b.labelVi : b.labelEn}
                          </span>
                          <span className="tabular-nums shrink-0 text-[var(--text-secondary)]">
                            {durLabel} · {wattLabel}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </details>

                {/* 1-Tap .ZWO / .ERG / .FIT Exports */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() =>
                      void downloadWorkoutFile({
                        format: 'zwo',
                        name: displayTitle,
                        description: displayCoachTip,
                        blocks: selectedDay.plannedBlocks!,
                        ftpWatts: effectiveFtpInfo.ftp,
                        dateIso: selectedDay.date,
                      })
                    }
                    className="wf-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--rule-ui)] bg-transparent px-3 py-2 text-center text-[13px] font-semibold leading-tight text-[var(--text-primary)] wf-hover-elevated"
                  >
                    <Download className="h-4 w-4 shrink-0 text-[var(--indoor)]" />
                    <span>{t.today.exportZwoBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void downloadWorkoutFile({
                        format: 'erg',
                        name: displayTitle,
                        description: displayCoachTip,
                        blocks: selectedDay.plannedBlocks!,
                        ftpWatts: effectiveFtpInfo.ftp,
                        dateIso: selectedDay.date,
                      })
                    }
                    className="wf-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--rule-ui)] bg-transparent px-3 py-2 text-center text-[13px] font-semibold leading-tight text-[var(--text-primary)] wf-hover-elevated"
                  >
                    <Download className="h-4 w-4 shrink-0 text-[var(--accent-volt)]" />
                    <span>{t.today.exportErgBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void downloadWorkoutFile({
                        format: 'fit',
                        name: displayTitle,
                        description: displayCoachTip,
                        blocks: selectedDay.plannedBlocks!,
                        ftpWatts: effectiveFtpInfo.ftp,
                        dateIso: selectedDay.date,
                      })
                    }
                    className="wf-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--rule-ui)] bg-transparent px-3 py-2 text-center text-[13px] font-semibold leading-tight text-[var(--text-primary)] wf-hover-elevated"
                  >
                    <Download className="h-4 w-4 shrink-0 text-[var(--outdoor)]" />
                    <span>{t.today.exportFitBtn}</span>
                  </button>
                </div>
              </div>
            )}

          {/* Strava Actual Telemetry Strip (when synced) */}
          {log.stravaActivityId && (
            <div className="grid grid-cols-2 gap-3 border-t border-[var(--rule)] pt-3.5 sm:grid-cols-4">
              {log.durationMin && (
                <div className="min-w-0">
                  <span className="block text-[13px] text-[var(--text-muted)]">
                    {t.today.stravaDuration}
                  </span>
                  <span className="tabular-nums text-[15px] font-bold text-[var(--text-primary)]">
                    {log.durationMin}m
                  </span>
                </div>
              )}
              {log.distanceKm && (
                <div className="min-w-0">
                  <span className="block text-[13px] text-[var(--text-muted)]">
                    {t.today.stravaDistance}
                  </span>
                  <span className="tabular-nums text-[15px] font-bold text-[var(--text-primary)]">
                    {log.distanceKm} km
                  </span>
                </div>
              )}
              {log.avgHr && (
                <div className="min-w-0">
                  <span className="block text-[13px] text-[var(--text-muted)]">
                    {t.today.stravaAvgHr}
                  </span>
                  <span className="tabular-nums text-[15px] font-bold text-[var(--text-primary)]">
                    {log.avgHr} bpm
                  </span>
                </div>
              )}
              {log.avgWatts && (
                <div className="min-w-0">
                  <span className="block text-[13px] text-[var(--text-muted)]">
                    {t.today.stravaAvgWatts}
                  </span>
                  <span className="tabular-nums text-[15px] font-bold text-[var(--accent-volt)]">
                    {log.avgWatts} W
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Live Ride Cockpit Timer (non-rest days) */}
          {selectedDay.type !== 'rest' && (
            <SessionTimer
              dayDate={selectedDay.date}
              durationMin={selectedDay.durationMin}
              targetPower={targetPower}
              targetHr={targetHr}
              cadenceTarget={selectedDay.cadenceTarget}
              blocks={selectedDay.plannedBlocks}
              ftpWatts={effectiveFtpInfo.ftp}
            />
          )}

          {/* Primary Complete CTA + Collapsible Adaptive Schedule Bar */}
          <div className="space-y-2 border-t border-[var(--rule)] pt-3.5">
            <button
              type="button"
              onClick={() => toggleWorkoutComplete(selectedDay.date)}
              className={`wf-btn flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-bold ${
                log.completed
                  ? 'border border-[var(--outdoor)] bg-[var(--outdoor-bg)] text-[var(--outdoor-text)]'
                  : 'border border-transparent bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
              }`}
            >
              <Check className="h-5 w-5" strokeWidth={2.5} />
              <span>
                {log.completed ? t.today.completedState : t.today.markCompleted}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAdaptiveOpen((v) => !v);
                setSwapOpen(false);
              }}
              aria-expanded={adaptiveOpen}
              className="wf-btn flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-2.5 text-left text-[13px] font-semibold text-[var(--text-secondary)] wf-hover-elevated"
            >
              <span className="inline-flex items-center gap-1.5">
                <ArrowLeftRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                <span>{adaptiveOpen ? t.today.adaptiveToggleClose : t.today.adaptiveToggleOpen}</span>
              </span>
              <ChevronDown
                className={`h-4 w-4 transition-transform motion-reduce:transition-none duration-150 ${
                  adaptiveOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {adaptiveOpen && (
              <div className="wf-panel space-y-2.5 border-l-2 border-[var(--rule-ui)] pl-3 pt-1">
                <div className="flex flex-wrap gap-2">
                  {selectedDay.type !== 'rest' && !selectedDay.importedSource && (
                    <button
                      type="button"
                      disabled={!canSwapSelected}
                      onClick={() => setSwapOpen((v) => !v)}
                      className="wf-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--rule-ui)] px-3.5 text-[13px] font-semibold text-[var(--text-primary)] disabled:opacity-40 wf-hover-elevated"
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5 text-[var(--accent-volt)]" />
                      <span>{t.today.swapDayBtn}</span>
                    </button>
                  )}

                  {weekHasSwaps && (
                    <button
                      type="button"
                      disabled={undoBlocked}
                      onClick={() => undoWeekSwap(currentWeek.weekNumber)}
                      className="wf-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--rule-ui)] px-3.5 text-[13px] font-semibold text-[var(--amber-text)] disabled:opacity-40 wf-hover-elevated"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>{t.today.undoSwapBtn}</span>
                    </button>
                  )}

                  {canRainIndoor && (
                    <button
                      type="button"
                      onClick={() => setRainOverride(selectedDay.date, 'indoor_equiv')}
                      className="wf-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--rule-ui)] px-3.5 text-[13px] font-semibold text-[var(--indoor-text)] wf-hover-elevated"
                    >
                      <CloudRain className="h-3.5 w-3.5" />
                      <span>{t.today.rainIndoorBtn}</span>
                    </button>
                  )}

                  {canQuick30 && (
                    <button
                      type="button"
                      onClick={() => setRainOverride(selectedDay.date, 'quick_30m')}
                      className="wf-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--rule-ui)] px-3.5 text-[13px] font-semibold text-[var(--text-primary)] wf-hover-elevated"
                    >
                      <Timer className="h-3.5 w-3.5 text-[var(--amber)]" />
                      <span>{t.today.quick30Btn}</span>
                    </button>
                  )}

                  {selectedDay.rainMode && (
                    <button
                      type="button"
                      onClick={() => setRainOverride(selectedDay.date, null)}
                      className="wf-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--rule-ui)] px-3.5 text-[13px] font-semibold text-[var(--outdoor-text)] wf-hover-elevated"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>{t.today.restoreWorkoutBtn}</span>
                    </button>
                  )}

                  {selectedDay.importedSource && (
                    <button
                      type="button"
                      onClick={() => clearImportedWorkout(selectedDay.date)}
                      className="wf-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--rule-ui)] px-3.5 text-[13px] font-semibold text-[var(--indoor-text)] wf-hover-elevated"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>
                        {selectedDay.importedSource === 'wattflow_library'
                          ? t.today.revertLibraryBtn
                          : t.today.revertImportedBtn}
                      </span>
                    </button>
                  )}

                  {onOpenLibraryForDate && (
                    <button
                      type="button"
                      onClick={() => onOpenLibraryForDate(selectedDay.date)}
                      className="wf-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--rule-ui)] px-3.5 text-[13px] font-semibold text-[var(--text-primary)] wf-hover-elevated"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-[var(--accent-volt)]" />
                      <span>{t.today.pickFromLibraryBtn}</span>
                    </button>
                  )}
                </div>

                {(
                  (selectedDay.type !== 'rest' &&
                    !selectedDay.importedSource &&
                    (selectedDayHasActivity ||
                      (availableRestDays.length === 0 && restDaysInWeek.length > 0))) ||
                  (weekHasSwaps && undoBlocked)
                ) && (
                  <p className="text-[13px] leading-relaxed text-[var(--amber-text)]">
                    {t.today.swapBlockedLogged}
                  </p>
                )}

                {swapOpen && canSwapSelected && (
                  <div className="space-y-2 border-t border-[var(--rule)] pt-2">
                    <p className="text-[13px] text-[var(--text-secondary)]">
                      {t.today.swapPickerPrompt}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {availableRestDays.map((restDay) => (
                        <button
                          key={restDay.dayKey}
                          type="button"
                          onClick={() => {
                            swapWeekDays(
                              currentWeek.weekNumber,
                              selectedDay.dayOfWeek,
                              restDay.dayOfWeek,
                            );
                            setSwapOpen(false);
                            onSelectDay(restDay.dayKey);
                          }}
                          className="wf-btn min-h-[44px] rounded-xl bg-[var(--accent-volt)] px-3.5 text-[13px] font-bold text-[var(--accent-volt-ink)]"
                        >
                          {t.weekdaysFull[restDay.dayOfWeek]} ({formatDateShort(restDay.date, lang)})
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedDay.type !== 'rest' && restDaysInWeek.length === 0 && (
                  <p className="text-[13px] text-[var(--text-muted)]">
                    {t.today.noRestDaysToSwap}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Step-by-step Guide (Hairline definition list, zero inner boxes) */}
          {(indoorPathDisplay || workoutCopy.gearing || workoutCopy.structure || workoutCopy.fuelReminder) && (
            <div className="space-y-2 border-t border-[var(--rule)] pt-3.5">
              <h3 className="text-[14px] font-bold text-[var(--text-primary)]">
                {t.today.guideHeading}
              </h3>

              <dl className="divide-y divide-[var(--rule)] text-[14px]">
                {selectedDay.type === 'indoor' && indoorPathDisplay && (
                  <div className="py-2 first:pt-0 last:pb-0">
                    <dt className="text-[13px] font-medium text-[var(--text-muted)]">
                      {t.today.indoorInstructionLabel} ({data.profile.indoorApp})
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[var(--indoor-text)]">
                      {indoorPathDisplay}
                    </dd>
                  </div>
                )}
                {selectedDay.type === 'indoor' && workoutCopy.gearing && (
                  <div className="py-2 first:pt-0 last:pb-0">
                    <dt className="text-[13px] font-medium text-[var(--text-muted)]">
                      {t.today.gearingLabel}
                    </dt>
                    <dd className="mt-0.5 text-[var(--text-primary)]">{workoutCopy.gearing}</dd>
                  </div>
                )}
                {(selectedDay.type === 'outdoor' || selectedDay.isFtpTest) && workoutCopy.structure && (
                  <div className="py-2 first:pt-0 last:pb-0">
                    <dt className="text-[13px] font-medium text-[var(--text-muted)]">
                      {t.today.structureLabel}
                    </dt>
                    <dd className="mt-0.5 text-[var(--text-primary)]">{workoutCopy.structure}</dd>
                  </div>
                )}
                {(selectedDay.type === 'outdoor' || selectedDay.isFtpTest) && workoutCopy.fuelReminder && (
                  <div className="py-2 first:pt-0 last:pb-0">
                    <dt className="text-[13px] font-medium text-[var(--text-muted)]">
                      {t.today.fuelReminderLabel}
                    </dt>
                    <dd className="mt-0.5 text-[var(--outdoor-text)]">{workoutCopy.fuelReminder}</dd>
                  </div>
                )}
              </dl>
            </div>
          )}

          {/* 3-Tier Sensor Targets (Hairline layout) */}
          <div className="space-y-3 border-t border-[var(--rule)] pt-3.5">
            <h3 className="text-[14px] font-bold text-[var(--text-primary)]">
              {t.today.zoneTargetsHeading}
            </h3>

            {(sensorTier === 'power' || sensorTier === 'hr') && (targetPower || targetHr || (sensorTier === 'power' && selectedDay.powerZones.length > 0)) && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {sensorTier === 'power' && selectedDay.powerZones.length > 0 && (
                  <div className="border-l-2 border-[var(--accent-volt)] pl-3">
                    <div className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--text-muted)]">
                      <Activity className="h-3.5 w-3.5 text-[var(--accent-volt)]" />
                      <span>
                        {effectiveFtpInfo.isIndoorOverride
                          ? t.today.powerIndoorLabel
                          : t.today.powerLabel}
                        {effectiveFtpInfo.heatDeratingPct > 0 && (
                          <span className="tabular-nums ml-1.5 font-semibold text-[var(--amber-text)]">
                            (-{effectiveFtpInfo.heatDeratingPct}%)
                          </span>
                        )}
                      </span>
                    </div>
                    {targetPower ? (
                      <p className="tabular-nums mt-0.5 text-[17px] font-bold text-[var(--accent-volt)]">
                        {targetPower}
                      </p>
                    ) : (
                      <div className="mt-0.5 space-y-1">
                        <p className="text-[13px] text-[var(--text-secondary)]">
                          {t.today.noFtpHint}
                        </p>
                        <button
                          type="button"
                          onClick={onGoToZones}
                          className="inline-flex min-h-[44px] items-center text-[13px] font-semibold text-[var(--indoor-text)] underline underline-offset-2"
                        >
                          {t.today.enterFtpLink}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {targetHr && (
                  <div className="border-l-2 border-[var(--danger)] pl-3">
                    <div className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--text-muted)]">
                      <Heart className="h-3.5 w-3.5 text-[var(--danger)]" />
                      <span>{t.today.hrLabel}</span>
                    </div>
                    <p className="tabular-nums mt-0.5 text-[17px] font-bold text-[var(--text-primary)]">
                      {targetHr}
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="border-l-2 border-[var(--amber)] pl-3">
              <div className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--text-muted)]">
                <Flame className="h-3.5 w-3.5 text-[var(--amber)]" />
                <span>{t.today.rpeLabel}</span>
              </div>
              <p className="mt-0.5 text-[14px] leading-relaxed text-[var(--text-primary)]">
                {workoutCopy.rpeText}
              </p>
            </div>
          </div>

          {/* Periodized Daily Fueling & On-Bike Hydration Strip */}
          <div className="space-y-3 border-t border-[var(--rule)] pt-3.5" data-testid="today-fueling-strip">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-[14px] font-bold text-[var(--text-primary)]">
                  {t.today.dailyFuelHeading}
                </h3>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[13px]">
                  <span className="font-semibold text-[var(--indoor-text)]">
                    {t.today.dailyFuelTierLabels[dayFuelPlan.tier]}
                  </span>
                  <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                  <span className="tabular-nums text-[var(--text-secondary)]">
                    {dayFuelPlan.rideKcal > 0
                      ? t.today.dailyFuelRideBurn.replace(
                          '{kcal}',
                          dayFuelPlan.rideKcal.toLocaleString(locale),
                        )
                      : t.today.dailyFuelRestTag}
                  </span>
                </p>
              </div>
              <span className="tabular-nums shrink-0 whitespace-nowrap text-[16px] font-bold text-[var(--accent-volt)]">
                {dayFuelPlan.targetKcal.toLocaleString(locale)} kcal
              </span>
            </div>

            <div className="grid grid-cols-3 divide-x divide-[var(--rule)] border-y border-[var(--rule)] py-2.5">
              <div className="min-w-0 pr-2">
                <p className="text-[13px] text-[var(--text-muted)]">{t.today.dailyFuelCarbsLabel}</p>
                <p className="tabular-nums text-[15px] font-bold text-[var(--text-primary)]">
                  {dayFuelPlan.carbsG} g
                </p>
                <p className="tabular-nums text-[13px] text-[var(--text-secondary)]">
                  {formatOneDecimal(dayFuelPlan.carbsPerKg)} g/kg
                </p>
              </div>
              <div className="min-w-0 px-2.5">
                <p className="text-[13px] text-[var(--text-muted)]">{t.today.dailyFuelProteinLabel}</p>
                <p className="tabular-nums text-[15px] font-bold text-[var(--text-primary)]">
                  {dayFuelPlan.proteinG} g
                </p>
              </div>
              <div className="min-w-0 pl-2.5">
                <p className="text-[13px] text-[var(--text-muted)]">{t.today.dailyFuelFatLabel}</p>
                <p className="tabular-nums text-[15px] font-bold text-[var(--text-primary)]">
                  {dayFuelPlan.fatG} g
                </p>
              </div>
            </div>

            {dayFuelPlan.deficitProtected && (
              <p className="border-l-2 border-[var(--outdoor)] pl-3 py-0.5 text-[13px] text-[var(--outdoor-text)]">
                {t.today.dailyFuelProtectedNote}
              </p>
            )}
            {dayFuelPlan.redsFloorApplied ? (
              <p className="border-l-2 border-[var(--amber)] pl-3 py-0.5 text-[13px] text-[var(--amber-text)]">
                {t.today.dailyFuelRedsNote}
              </p>
            ) : (
              dayFuelPlan.eaStatus === 'caution' && (
                <p className="border-l-2 border-[var(--rule-ui)] pl-3 py-0.5 text-[13px] text-[var(--text-secondary)]">
                  {t.today.dailyFuelEaCautionNote.replace(
                    '{ea}',
                    formatOneDecimal(dayFuelPlan.estimatedEaKcalPerKgFfm),
                  )}
                </p>
              )
            )}

            {selectedDay.type !== 'rest' && (
              <div className="space-y-2 border-t border-[var(--rule)] pt-3" data-testid="on-bike-fueling-strip">
                <h4 className="text-[13px] font-bold text-[var(--text-secondary)]">
                  {t.today.onBikeFuelHeading}
                </h4>
                <div className="grid grid-cols-3 divide-x divide-[var(--rule)] border-y border-[var(--rule)] py-2.5">
                  <div className="min-w-0 pr-2">
                    <p className="text-[13px] text-[var(--text-muted)]">{t.today.onBikeCarbsLabel}</p>
                    <p className="tabular-nums text-[15px] font-bold text-[var(--text-primary)]">
                      {onBikeFuel.carbsGPerHour} g/h
                    </p>
                    <p className="tabular-nums text-[13px] text-[var(--text-secondary)]">
                      {onBikeFuel.totalCarbsG} g
                    </p>
                  </div>
                  <div className="min-w-0 px-2.5">
                    <p className="text-[13px] text-[var(--text-muted)]">{t.today.onBikeFluidLabel}</p>
                    <p className="tabular-nums text-[15px] font-bold text-[var(--text-primary)]">
                      {onBikeFuel.fluidMlPerHour} ml/h
                    </p>
                    <p className="tabular-nums text-[13px] text-[var(--text-secondary)]">
                      {t.today.onBikeBottlesSuffix.replace('{n}', String(onBikeFuel.bottles500ml))}
                    </p>
                  </div>
                  <div className="min-w-0 pl-2.5">
                    <p className="text-[13px] text-[var(--text-muted)]">{t.today.onBikeSodiumLabel}</p>
                    <p className="tabular-nums text-[15px] font-bold text-[var(--text-primary)]">
                      {onBikeFuel.sodiumMgPerHour} mg/h
                    </p>
                    <p className="tabular-nums text-[13px] text-[var(--text-secondary)]">
                      {onBikeFuel.totalSodiumMg} mg
                    </p>
                  </div>
                </div>
                {onBikeFuel.dualSourceNeeded ? (
                  <p className="border-l-2 border-[var(--indoor)] pl-3 py-0.5 text-[13px] text-[var(--indoor-text)]">
                    {t.today.onBikeDualSourceNote}
                  </p>
                ) : onBikeFuel.carbsGPerHour === 0 ? (
                  <p className="text-[13px] text-[var(--text-secondary)]">
                    {t.today.onBikeWaterOnlyNote}
                  </p>
                ) : null}
              </div>
            )}
          </div>

          {/* Checklist */}
          <div className="space-y-2 border-t border-[var(--rule)] pt-3.5">
            <h3 className="text-[14px] font-bold text-[var(--text-primary)]">
              {t.today.checklistHeading}
            </h3>
            <ul className="divide-y divide-[var(--rule)]">
              {selectedDay.checklistKeys.map((itemKey) => {
                const checked = Boolean(log.checklist[itemKey]);
                return (
                  <li key={itemKey}>
                    <label className="flex min-h-[44px] cursor-pointer items-center gap-3 py-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleChecklistItem(selectedDay.date, itemKey)}
                        className="h-5 w-5 shrink-0 rounded"
                      />
                      <span
                        className={`text-[14px] leading-snug ${
                          checked
                            ? 'text-[var(--text-muted)] line-through'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {t.checklists[itemKey] ?? itemKey}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Off-Bike Rønnestad Strength & Mobility Session */}
          {selectedDay.offBike && (
            <div className="space-y-2 border-t border-[var(--rule)] pt-3.5" data-testid="today-offbike-section">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-[14px] font-bold text-[var(--text-primary)]">
                    {t.today.offBikeHeading}
                  </h3>
                  <span
                    className={`text-[13px] font-semibold ${
                      selectedDay.offBike.kind === 'heavy_strength'
                        ? 'text-[var(--indoor-text)]'
                        : 'text-[var(--recovery-text)]'
                    }`}
                  >
                    {selectedDay.offBike.kind === 'heavy_strength'
                      ? t.today.offBikeStrengthTag
                      : t.today.offBikeMobilityTag}
                  </span>
                </div>
                <span className="tabular-nums text-[13px] font-semibold text-[var(--text-secondary)]">
                  {selectedDay.offBike.durationMin} {minUnit}
                </span>
              </div>
              <p className="text-[14px] font-semibold text-[var(--text-primary)]">
                {lang === 'vi' ? selectedDay.offBike.titleVi : selectedDay.offBike.titleEn}
              </p>
              <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                {lang === 'vi'
                  ? selectedDay.offBike.phaseNoteVi
                  : selectedDay.offBike.phaseNoteEn}
              </p>
              <ul className="divide-y divide-[var(--rule)]">
                {selectedDay.offBike.exercises.map((ex) => {
                  const key = `offbike_${ex.id}`;
                  const checked = Boolean(log.checklist[key]);
                  return (
                    <li key={ex.id}>
                      <label className="flex min-h-[44px] cursor-pointer items-center gap-3 py-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleChecklistItem(selectedDay.date, key)}
                          className="h-5 w-5 shrink-0 rounded"
                        />
                        <div className="min-w-0 flex-1">
                          <span
                            className={`block text-[14px] leading-snug ${
                              checked
                                ? 'text-[var(--text-muted)] line-through'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {lang === 'vi' ? ex.nameVi : ex.nameEn}
                          </span>
                          <span className="tabular-nums block text-[13px] text-[var(--text-secondary)]">
                            {lang === 'vi' ? ex.setsRepsVi : ex.setsRepsEn}
                          </span>
                        </div>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Fatigue + Notes */}
          <div className="space-y-4 border-t border-[var(--rule)] pt-3.5">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-[var(--text-secondary)]">
                  {t.today.fatigueLabel}
                </span>
                {log.fatigue && (
                  <span className="text-[13px] font-medium text-[var(--accent-volt)]">
                    {t.today.fatigueScale[log.fatigue]}
                  </span>
                )}
              </div>
              <div
                role="group"
                aria-label={t.today.fatigueLabel}
                className="grid grid-cols-5 gap-1 rounded-xl border border-[var(--rule)] bg-[var(--bg-app)] p-1"
              >
                {([1, 2, 3, 4, 5] as const).map((level) => {
                  const active = log.fatigue === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        updateWorkoutLog(selectedDay.date, {
                          fatigue: active ? undefined : level,
                        })
                      }
                      className={`wf-btn tabular-nums min-h-[44px] rounded-lg text-[14px] font-bold ${
                        active
                          ? 'bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] wf-hover-elevated'
                      }`}
                    >
                      {level}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`note-${selectedDay.date}`}
                  className="text-[13px] font-semibold text-[var(--text-secondary)]"
                >
                  {t.today.noteLabel}
                </label>
                {savedFlag && (
                  <span className="text-[13px] font-medium text-[var(--outdoor-text)]">
                    {t.today.savedFeedback}
                  </span>
                )}
              </div>
              <textarea
                id={`note-${selectedDay.date}`}
                rows={2}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                onBlur={handleNoteBlur}
                placeholder={t.today.notePlaceholder}
                className="w-full resize-y px-3.5 py-2.5 text-base leading-snug placeholder:text-[var(--text-muted)]"
              />
            </div>
          </div>
        </div>
      </article>

      <Suspense fallback={null}>
        <NewCycleModal dialogRef={newCycleRef} />
      </Suspense>
    </div>
  );
}
