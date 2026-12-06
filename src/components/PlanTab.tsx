import { ArrowUpRight, CalendarPlus, Check, ChevronDown, Plus } from 'lucide-react';
import { useRef } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { useWattFlow } from '../store/useWattFlowStore';
import type { DayKey, PhaseId, PlannedDay } from '../types/wattflow';
import { formatDateRange, formatDateShort } from '../utils/dates';
import { downloadCycleIcs } from '../utils/icsExport';
import { NewCycleModal } from './NewCycleModal';

interface PlanTabProps {
  currentWeekNumber: number;
  onOpenDayInToday: (dayKey: DayKey) => void;
}

function getTypeDotClass(type: PlannedDay['type']) {
  if (type === 'indoor') return 'bg-[var(--indoor)]';
  if (type === 'outdoor') return 'bg-[var(--outdoor)]';
  return 'bg-[var(--recovery)]';
}

export function PlanTab({ currentWeekNumber, onOpenDayInToday }: PlanTabProps) {
  const { lang, t } = useLanguage();
  const {
    data,
    activeCycle,
    weeks,
    completedRidesCount,
    totalRidesCount,
    completionPercent,
    setActiveCycle,
    getLog,
    toggleWorkoutComplete,
  } = useWattFlow();

  const newCycleRef = useRef<HTMLDialogElement | null>(null);

  const uniquePhases = Array.from(new Set(weeks.map((w) => w.phase))) as PhaseId[];

  const handleJumpToCurrent = () => {
    const el = document.getElementById(`plan-week-${currentWeekNumber}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-5">
      {/* Season Switcher + .ics Export + New Cycle */}
      <section className="space-y-3 rounded-2xl bg-[var(--bg-surface)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
            {t.plan.heading}
          </h1>
          <button
            type="button"
            onClick={() => newCycleRef.current?.showModal()}
            className="wf-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--accent-volt)] px-3.5 text-xs font-bold text-[var(--accent-volt-ink)]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
            <span>{t.plan.newCycleBtn.replace('+ ', '')}</span>
          </button>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-medium text-[var(--text-secondary)]">
            {t.plan.seasonLabel}
          </span>
          <div className="space-y-1.5">
            {data.cycles.map((c) => {
              const title = lang === 'vi' ? c.nameVi : c.nameEn;
              const statusText =
                c.status === 'active'
                  ? t.plan.statusActive
                  : c.status === 'completed'
                    ? t.plan.statusCompleted
                    : t.plan.statusArchived;
              const isSelected = c.id === activeCycle.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setActiveCycle(c.id)}
                  className={`wf-btn flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-left ${
                    isSelected
                      ? 'bg-[var(--bg-elevated)] ring-1 ring-[var(--accent-volt)]'
                      : 'bg-[var(--bg-app)] wf-hover-elevated'
                  }`}
                >
                  <span className="min-w-0 text-sm font-semibold leading-snug text-[var(--text-primary)]">
                    {title}
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      c.status === 'active'
                        ? 'bg-[var(--outdoor-bg)] text-[var(--outdoor-text)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {statusText}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <p className="tabular-nums text-sm text-[var(--text-secondary)]">
            {t.plan.overallProgress}: {completedRidesCount}/{totalRidesCount}{' '}
            {t.plan.ridesCompleted} ({completionPercent}%)
          </p>

          <button
            type="button"
            onClick={handleJumpToCurrent}
            className="text-xs font-semibold text-[var(--accent-volt)] underline underline-offset-2"
          >
            {t.plan.jumpToCurrent}
          </button>
        </div>

        <div
          aria-hidden="true"
          className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]"
        >
          <div
            className="h-full rounded-full bg-[var(--accent-volt)] transition-[width] duration-300"
            style={{ width: `${completionPercent}%` }}
          />
        </div>

        <button
          type="button"
          onClick={() => downloadCycleIcs(activeCycle, weeks, t, lang)}
          className="wf-btn flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm font-semibold text-[var(--text-primary)] wf-hover-surface"
        >
          <CalendarPlus className="h-4 w-4 text-[var(--indoor)]" />
          <span>{t.plan.exportIcsBtn}</span>
        </button>
      </section>

      {/* Phases & Weeks */}
      {uniquePhases.map((phaseId) => {
        const phaseWeeks = weeks.filter((w) => w.phase === phaseId);
        const phaseCopy = t.phases[phaseId];

        return (
          <section key={phaseId} className="space-y-2.5">
            <div className="px-1">
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                {phaseCopy.name}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                {phaseCopy.focus}
              </p>
            </div>

            <div className="space-y-2.5">
              {phaseWeeks.map((week) => {
                const isCurrentWeek = week.weekNumber === currentWeekNumber;
                const ridingDays = week.days.filter((d) => d.type !== 'rest');
                const doneInWeek = ridingDays.filter(
                  (d) => getLog(d.date).completed,
                ).length;

                return (
                  <details
                    key={week.weekNumber}
                    id={`plan-week-${week.weekNumber}`}
                    open={isCurrentWeek}
                    className={`wf-week overflow-hidden rounded-2xl bg-[var(--bg-surface)] ${
                      isCurrentWeek ? 'ring-1 ring-[var(--accent-volt)]/60' : ''
                    }`}
                  >
                    <summary className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-3 select-none">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <ChevronDown className="wf-chevron h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="tabular-nums text-sm font-bold text-[var(--text-primary)]">
                              {t.plan.weekPrefix} {week.weekNumber}
                            </span>
                            {isCurrentWeek && (
                              <span className="rounded-full bg-[var(--accent-volt)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-volt-ink)]">
                                {t.plan.currentWeekTag}
                              </span>
                            )}
                            {week.isDeload && (
                              <span className="rounded-full bg-[var(--amber-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--amber-text)]">
                                {t.plan.deloadTag}
                              </span>
                            )}
                            {week.hasFtpTest && (
                              <span className="rounded-full bg-[var(--indoor-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--indoor-text)]">
                                {t.plan.ftpTag}
                              </span>
                            )}
                          </div>
                          <p className="tabular-nums mt-0.5 text-xs text-[var(--text-secondary)]">
                            {formatDateRange(week.startDate, week.endDate, lang)} ·{' '}
                            {t.plan.targetWeightLabel} {week.targetWeightKg.toFixed(1)} kg
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <span className="tabular-nums text-sm font-bold text-[var(--text-primary)]">
                          {doneInWeek}/{ridingDays.length}
                        </span>
                        <div
                          aria-hidden="true"
                          className="mt-1 h-1.5 w-14 overflow-hidden rounded-full bg-[var(--bg-elevated)]"
                        >
                          <div
                            className="h-full rounded-full bg-[var(--accent-volt)]"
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

                    <ul className="divide-y divide-[var(--rule)] border-t border-[var(--rule)]">
                      {week.days.map((day) => {
                        const dayLog = getLog(day.date);
                        const workoutCopy = t.workouts[day.archetype];
                        const isDone = dayLog.completed;

                        return (
                          <li
                            key={day.dayKey}
                            className="flex items-center gap-2 px-3 py-1.5"
                          >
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

                            <button
                              type="button"
                              onClick={() => onOpenDayInToday(day.dayKey)}
                              className="wf-btn flex min-h-[44px] min-w-0 flex-1 items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-left wf-hover-elevated"
                            >
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    aria-hidden="true"
                                    className={`h-2 w-2 shrink-0 rounded-full ${getTypeDotClass(day.type)}`}
                                  />
                                  <span className="tabular-nums text-xs font-semibold text-[var(--text-secondary)]">
                                    {t.weekdaysShort[day.dayOfWeek]} ·{' '}
                                    {formatDateShort(day.date, lang)}
                                  </span>
                                  <span className="tabular-nums text-xs text-[var(--text-muted)]">
                                    {day.distanceKm ?? `${day.durationMin}m`}
                                  </span>
                                  {day.isSwapped && (
                                    <span className="rounded bg-[var(--amber-bg)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--amber-text)]">
                                      {t.plan.swappedTag}
                                    </span>
                                  )}
                                </div>
                                <p
                                  className={`truncate text-sm font-medium ${
                                    isDone
                                      ? 'text-[var(--text-muted)] line-through'
                                      : 'text-[var(--text-primary)]'
                                  }`}
                                >
                                  {workoutCopy.title}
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

      <NewCycleModal dialogRef={newCycleRef} />
    </div>
  );
}
