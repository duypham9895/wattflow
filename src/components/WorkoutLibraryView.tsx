import {
  ArrowUpRight,
  CalendarPlus,
  Check,
  ChevronDown,
  Download,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  WORKOUT_LIBRARY_CATEGORIES,
  filterWorkoutLibrary,
  libraryWorkoutToOverride,
} from '../data/workoutLibrary';
import { TOKENS } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageContext';
import { useWattFlow } from '../store/useWattFlowStore';
import type {
  LibraryWorkout,
  WorkoutDifficulty,
  WorkoutLibraryCategory,
} from '../types/wattflow';
import { formatDateFull } from '../utils/dates';
import { getEffectiveFtp } from '../utils/physiology';
import { downloadWorkoutFile } from '../utils/workoutExport';

interface WorkoutLibraryViewProps {
  targetDate?: string | null;
  onClearTargetDate?: () => void;
  onOpenDateInToday: (dateIso: string) => void;
}

const DURATION_BUCKETS = ['all', 'short', 'medium', 'long'] as const;
const DIFFICULTIES = ['all', 'beginner', 'intermediate', 'advanced'] as const;

function formatStepDuration(durationSec: number): string {
  const sec = Math.max(15, Math.round(durationSec));
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return rem === 0 ? `${mins}m` : `${mins}m${rem}s`;
}

function formatPctRange(low: number, high: number, isCooldown: boolean): string {
  if (low === high) return `${low}%`;
  return isCooldown ? `${high}→${low}%` : `${low}–${high}%`;
}

function formatWattsRange(
  lowPct: number,
  highPct: number,
  ftpWatts: number | null,
  isCooldown: boolean,
): string | null {
  if (!ftpWatts || ftpWatts < 40) return null;
  const lo = Math.round((ftpWatts * lowPct) / 100);
  const hi = Math.round((ftpWatts * highPct) / 100);
  if (lo === hi) return `${lo} W`;
  return isCooldown ? `${hi}→${lo} W` : `${lo}–${hi} W`;
}

function estimateWorkoutKj(workout: LibraryWorkout, ftpWatts: number | null): number | null {
  if (!ftpWatts || ftpWatts < 40) return null;
  let kj = 0;
  for (const b of workout.blocks) {
    const avgFrac = (b.powerPctLow + b.powerPctHigh) / 2 / 100;
    kj += (b.durationSec * ftpWatts * avgFrac) / 1000;
  }
  return Math.round(kj);
}

export function WorkoutLibraryView({
  targetDate,
  onClearTargetDate,
  onOpenDateInToday,
}: WorkoutLibraryViewProps) {
  const { lang, t } = useLanguage();
  const {
    data,
    authMode,
    weeks,
    todayIso,
    latestFtp,
    importWorkoutsToCycle,
    pushSingleWorkoutToIntervals,
  } = useWattFlow();

  const [category, setCategory] = useState<WorkoutLibraryCategory | 'all'>('all');
  const [durationBucket, setDurationBucket] = useState<(typeof DURATION_BUCKETS)[number]>('all');
  const [difficulty, setDifficulty] = useState<WorkoutDifficulty | 'all'>('all');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [assignDate, setAssignDate] = useState(targetDate || todayIso);
  const [assignNotice, setAssignNotice] = useState<{
    workoutId: string;
    date: string;
    title: string;
    inCycle: boolean;
  } | null>(null);
  const [pushNotice, setPushNotice] = useState<{
    workoutId: string;
    kind: 'ok' | 'error';
    text: string;
  } | null>(null);
  const [pushingId, setPushingId] = useState<string | null>(null);

  useEffect(() => {
    setAssignDate(targetDate || todayIso);
  }, [targetDate, todayIso]);

  const effectiveFtp = useMemo(
    () =>
      getEffectiveFtp({
        latestFtp,
        indoorFtp: data.profile.indoorFtp,
        dayType: 'indoor',
        rideMode: data.profile.rideMode,
        climateMode: data.profile.climateMode,
      }).ftp,
    [latestFtp, data.profile.indoorFtp, data.profile.rideMode, data.profile.climateMode],
  );

  const cycleDates = useMemo(() => {
    const set = new Set<string>();
    for (const w of weeks) {
      for (const d of w.days) set.add(d.date);
    }
    return set;
  }, [weeks]);

  const filtered = useMemo(
    () =>
      filterWorkoutLibrary({
        category,
        durationBucket,
        difficulty,
        query,
      }),
    [category, durationBucket, difficulty, query],
  );

  const minUnit = lang === 'vi' ? 'phút' : 'min';
  const hasActiveFilters =
    category !== 'all' || durationBucket !== 'all' || difficulty !== 'all' || query.trim().length > 0;

  const handleResetFilters = () => {
    setCategory('all');
    setDurationBucket('all');
    setDifficulty('all');
    setQuery('');
  };

  const handleAssignWorkout = (workout: LibraryWorkout) => {
    const chosenDate = assignDate || todayIso;
    const override = libraryWorkoutToOverride(workout, chosenDate, lang);
    const added = importWorkoutsToCycle([override]);
    if (added > 0) {
      const title = lang === 'vi' ? workout.titleVi : workout.titleEn;
      setAssignNotice({
        workoutId: workout.id,
        date: chosenDate,
        title,
        inCycle: cycleDates.has(chosenDate),
      });
    }
  };

  const handlePushToIntervals = async (workout: LibraryWorkout) => {
    const chosenDate = assignDate || todayIso;
    const title = lang === 'vi' ? workout.titleVi : workout.titleEn;
    const desc =
      lang === 'vi'
        ? `${workout.focusVi}. ${workout.coachNoteVi}`
        : `${workout.focusEn}. ${workout.coachNoteEn}`;

    setPushingId(workout.id);
    setPushNotice(null);
    const res = await pushSingleWorkoutToIntervals({
      date: chosenDate,
      name: title,
      description: desc,
      isIndoor: true,
      durationMin: workout.durationMin,
      blocks: workout.blocks,
    });
    setPushingId(null);
    if (res.ok) {
      setPushNotice({
        workoutId: workout.id,
        kind: 'ok',
        text: t.library.pushIntervalsSuccess
          .replace('{title}', title)
          .replace('{date}', formatDateFull(chosenDate, lang)),
      });
    } else {
      setPushNotice({
        workoutId: workout.id,
        kind: 'error',
        text: t.library.pushIntervalsError,
      });
    }
  };

  return (
    <section className="wf-panel space-y-4" data-testid="workout-library-view">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          {t.library.heading}
        </h1>
        <p className="text-[14px] leading-relaxed text-[var(--text-secondary)]">
          {t.library.subheading}
        </p>
      </div>

      {targetDate && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-l-2 border-[var(--accent-volt)] bg-[var(--bg-surface)] px-3 py-2">
          <p className="text-[13px] font-semibold text-[var(--text-primary)]">
            {t.library.targetBanner.replace('{date}', formatDateFull(targetDate, lang))}
          </p>
          {onClearTargetDate && (
            <button
              type="button"
              onClick={onClearTargetDate}
              className="wf-btn inline-flex min-h-[44px] items-center gap-1 px-2 text-[13px] font-semibold text-[var(--text-secondary)] wf-hover-elevated"
            >
              <X className="h-3.5 w-3.5" />
              <span>{t.library.clearTargetBtn}</span>
            </button>
          )}
        </div>
      )}

      {/* Search + Category + Filter Controls */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            type="text"
            inputMode="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.library.searchPlaceholder}
            aria-label={t.library.searchAria}
            className="min-h-[44px] w-full rounded-xl border border-[var(--rule-ui)] bg-[var(--bg-surface)] py-2 pr-12 pl-10 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={t.library.resetFiltersBtn}
              className="wf-btn absolute top-1/2 right-0 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-[var(--text-muted)] wf-hover-surface"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div
          role="group"
          aria-label={t.library.categoryGroupAria}
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          <button
            type="button"
            aria-pressed={category === 'all'}
            onClick={() => setCategory('all')}
            className={`wf-btn min-h-[44px] shrink-0 whitespace-nowrap rounded-xl px-3.5 text-[13px] font-semibold ${
              category === 'all'
                ? 'bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] wf-hover-elevated'
            }`}
          >
            {t.library.allCategories}
          </button>
          {WORKOUT_LIBRARY_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(cat)}
                className={`wf-btn min-h-[44px] shrink-0 whitespace-nowrap rounded-xl px-3.5 text-[13px] font-semibold ${
                  active
                    ? 'bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] wf-hover-elevated'
                }`}
              >
                {t.library.categories[cat]}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2 [&>div]:min-w-0">
          <div className="space-y-1">
            <label
              htmlFor="lib-duration-filter"
              className="block text-[13px] font-medium text-[var(--text-secondary)]"
            >
              {t.library.durationLabel}
            </label>
            <select
              id="lib-duration-filter"
              value={durationBucket}
              onChange={(e) =>
                setDurationBucket(e.target.value as (typeof DURATION_BUCKETS)[number])
              }
              className="min-h-[44px] w-full pl-3 pr-9"
            >
              {DURATION_BUCKETS.map((b) => (
                <option key={b} value={b}>
                  {t.library.durationOptions[b]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="lib-difficulty-filter"
              className="block text-[13px] font-medium text-[var(--text-secondary)]"
            >
              {t.library.difficultyLabel}
            </label>
            <select
              id="lib-difficulty-filter"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as WorkoutDifficulty | 'all')}
              className="min-h-[44px] w-full pl-3 pr-9"
            >
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {t.library.difficulties[d]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="tabular-nums text-[13px] font-medium text-[var(--text-secondary)]">
            {t.library.resultsCount.replace('{n}', String(filtered.length))}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="wf-btn inline-flex min-h-[44px] items-center px-2 text-[13px] font-semibold text-[var(--accent-volt)] underline underline-offset-2"
            >
              {t.library.resetFiltersBtn}
            </button>
          )}
        </div>
      </div>

      {/* Hairline Workout List */}
      {filtered.length === 0 ? (
        <div className="border-y border-[var(--rule)] py-8 text-center">
          <p className="text-[14px] text-[var(--text-secondary)]">{t.library.emptyState}</p>
        </div>
      ) : (
        <div className="divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
          {filtered.map((workout) => {
            const isOpen = expandedId === workout.id;
            const title = lang === 'vi' ? workout.titleVi : workout.titleEn;
            const focus = lang === 'vi' ? workout.focusVi : workout.focusEn;
            const coachNote = lang === 'vi' ? workout.coachNoteVi : workout.coachNoteEn;
            const estKj = estimateWorkoutKj(workout, effectiveFtp);
            const chosenDate = assignDate || todayIso;

            return (
              <div key={workout.id} className="py-2">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-label={`${title} (${isOpen ? t.library.collapseAria : t.library.expandAria})`}
                  onClick={() => setExpandedId(isOpen ? null : workout.id)}
                  className="wf-btn block min-h-[44px] w-full rounded-xl px-2 py-2 text-left wf-hover-surface"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[13px]">
                        <span className="font-semibold text-[var(--indoor-text)]">
                          {t.library.categories[workout.category]}
                        </span>
                        <span className="tabular-nums font-semibold text-[var(--text-secondary)]">
                          {workout.primaryZone}
                        </span>
                        <span className="text-[var(--text-muted)]">
                          {t.library.difficulties[workout.difficulty]}
                        </span>
                      </div>

                      <p className="text-[15px] font-bold leading-snug text-[var(--text-primary)]">
                        {title}
                      </p>

                      <p className="text-[13px] leading-snug text-[var(--text-secondary)]">
                        {focus}
                      </p>

                      <p className="tabular-nums text-[13px] font-semibold text-[var(--text-primary)]">
                        {workout.durationMin} {minUnit} · ~{workout.plannedTss} TSS · IF{' '}
                        {workout.plannedIf.toFixed(2)}
                      </p>
                    </div>

                    <ChevronDown
                      aria-hidden="true"
                      className={`mt-1 h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform motion-reduce:transition-none duration-150 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </div>

                  {/* Proportional Zone Spectrum Bar */}
                  <div
                    aria-hidden="true"
                    className="mt-2 flex h-6 w-full items-end gap-[2px] overflow-hidden rounded-lg bg-[var(--bg-app)] p-1"
                  >
                    {workout.blocks.map((b) => {
                      const avgPct = (b.powerPctLow + b.powerPctHigh) / 2;
                      const heightPct = Math.max(
                        24,
                        Math.min(100, Math.round((avgPct / 135) * 100)),
                      );
                      return (
                        <div
                          key={b.id}
                          className="min-w-[2px] rounded-t-sm"
                          style={{
                            flexGrow: Math.max(15, b.durationSec),
                            height: `${heightPct}%`,
                            backgroundColor: TOKENS.color.zones[b.zoneId],
                          }}
                        />
                      );
                    })}
                  </div>
                </button>

                {isOpen && (
                  <div className="wf-panel mt-2 space-y-3 border-t border-[var(--rule)] px-2 pt-3 pb-2">
                    <div className="border-l-2 border-[var(--accent-volt)] pl-3">
                      <p className="text-[13px] font-semibold text-[var(--text-secondary)]">
                        {t.library.coachNoteLabel} · {workout.cadenceTarget}
                      </p>
                      <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--text-primary)]">
                        {coachNote}
                      </p>
                    </div>

                    {/* Step Breakdown with live FTP Watts */}
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-[var(--text-secondary)]">
                          {t.library.stepsHeading}
                        </span>
                        {estKj !== null && (
                          <span className="tabular-nums text-[13px] font-semibold text-[var(--accent-volt)]">
                            {t.library.estimatedKjLabel.replace('{kj}', String(estKj))}
                          </span>
                        )}
                      </div>

                      <div className="max-h-64 divide-y divide-[var(--rule)] overflow-y-auto border-y border-[var(--rule)]">
                        {workout.blocks.map((b) => {
                          const isCd = b.kind === 'cooldown';
                          const pctText = formatPctRange(b.powerPctLow, b.powerPctHigh, isCd);
                          const wattsText = formatWattsRange(
                            b.powerPctLow,
                            b.powerPctHigh,
                            effectiveFtp,
                            isCd,
                          );
                          return (
                            <div
                              key={b.id}
                              className="flex items-center justify-between gap-2 py-1.5 text-[13px]"
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                <span
                                  aria-hidden="true"
                                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                                  style={{ backgroundColor: TOKENS.color.zones[b.zoneId] }}
                                />
                                <span className="font-medium leading-snug text-[var(--text-primary)]">
                                  {lang === 'vi' ? b.labelVi : b.labelEn}
                                </span>
                              </div>
                              <span className="tabular-nums shrink-0 text-[var(--text-secondary)]">
                                {formatStepDuration(b.durationSec)} · {pctText}
                                {wattsText ? ` (${wattsText})` : ''}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Assign to Schedule Date */}
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:items-end [&>div]:min-w-0">
                      <div className="space-y-1">
                        <label
                          htmlFor={`lib-assign-date-${workout.id}`}
                          className="block text-[13px] font-medium text-[var(--text-secondary)]"
                        >
                          {t.library.assignDateLabel}
                        </label>
                        <input
                          id={`lib-assign-date-${workout.id}`}
                          type="date"
                          value={chosenDate}
                          onChange={(e) => setAssignDate(e.target.value)}
                          className="tabular-nums min-h-[44px] w-full rounded-xl border border-[var(--rule-ui)] bg-[var(--bg-surface)] px-3 text-base text-[var(--text-primary)]"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAssignWorkout(workout)}
                        className="wf-btn flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-volt)] px-4 py-2 text-center text-[13px] font-bold text-[var(--accent-volt-ink)]"
                      >
                        <CalendarPlus className="h-4 w-4 shrink-0" />
                        <span>{t.library.assignBtn}</span>
                      </button>
                    </div>

                    {assignNotice?.workoutId === workout.id && (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-l-2 border-[var(--outdoor)] pl-3 py-1">
                        <p className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--outdoor-text)]">
                          <Check className="h-4 w-4 shrink-0" />
                          <span>
                            {t.library.assignedSuccess
                              .replace('{title}', assignNotice.title)
                              .replace('{date}', formatDateFull(assignNotice.date, lang))}
                          </span>
                        </p>
                        {assignNotice.inCycle && (
                          <button
                            type="button"
                            onClick={() => onOpenDateInToday(assignNotice.date)}
                            className="wf-btn inline-flex min-h-[44px] items-center gap-1 px-2 text-[13px] font-semibold text-[var(--accent-volt)] underline underline-offset-2"
                          >
                            <span>{t.library.openInTodayBtn}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    )}

                    {/* 1-Tap Export & Intervals.icu / MyWhoosh Push */}
                    <div className="flex flex-wrap gap-2">
                      {(['zwo', 'erg', 'fit'] as const).map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() =>
                            void downloadWorkoutFile({
                              format: fmt,
                              name: title,
                              description: `${focus}. ${coachNote}`,
                              blocks: workout.blocks,
                              ftpWatts: effectiveFtp,
                              dateIso: chosenDate,
                            })
                          }
                          className="wf-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--rule-ui)] bg-transparent px-3 text-[13px] font-semibold text-[var(--text-primary)] wf-hover-elevated"
                        >
                          <Download className="h-3.5 w-3.5 text-[var(--indoor)]" />
                          <span>.{fmt.toUpperCase()}</span>
                        </button>
                      ))}

                      {authMode === 'cloud' && data.integrations?.intervals.connected && (
                        <button
                          type="button"
                          disabled={pushingId === workout.id}
                          onClick={() => void handlePushToIntervals(workout)}
                          className="wf-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--rule-ui)] bg-transparent px-3.5 text-[13px] font-semibold text-[var(--indoor-text)] wf-hover-elevated disabled:opacity-60"
                        >
                          <Upload className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {pushingId === workout.id
                              ? t.library.pushIntervalsBusy
                              : t.library.pushIntervalsBtn}
                          </span>
                        </button>
                      )}
                    </div>

                    {pushNotice?.workoutId === workout.id && (
                      <p
                        className={`border-l-2 pl-3 py-1 text-[13px] font-medium ${
                          pushNotice.kind === 'error'
                            ? 'border-[var(--danger)] text-[var(--danger)]'
                            : 'border-[var(--outdoor)] text-[var(--outdoor-text)]'
                        }`}
                      >
                        {pushNotice.text}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
