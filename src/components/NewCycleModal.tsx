import { X } from 'lucide-react';
import { useEffect, useState, type FormEvent, type RefObject } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { useWattFlow } from '../store/useWattFlowStore';
import type { CycleType } from '../types/wattflow';
import { addDays, getTodayVN } from '../utils/dates';
import { isWeightCutCycleType } from '../utils/physiology';

interface NewCycleModalProps {
  dialogRef: RefObject<HTMLDialogElement | null>;
}

const CYCLE_LIST: CycleType[] = [
  'endurance_build_12w',
  'performance_12w',
  'time_crunched_8w',
  'climbing_8w',
  'group_ride_8w',
  'return_to_ride_4w',
  'maintenance_4w',
  'cut_8w',
  'cut_12w',
  'base_cut_16w',
];

export function NewCycleModal({ dialogRef }: NewCycleModalProps) {
  const { lang, t } = useLanguage();
  const { data, activeCycle, currentWeightKg, createNewCycle } = useWattFlow();

  const todayIso = getTodayVN();
  const runningCycle = data.cycles.find((c) => c.status === 'active') ?? activeCycle;
  const runningEndDate = addDays(
    runningCycle.startDate,
    Math.max(1, runningCycle.totalWeeks) * 7 - 1,
  );
  const isClosingEarly =
    runningCycle.status === 'active' &&
    !runningCycle.isRepeating &&
    todayIso <= runningEndDate;
  const suggestedStartDate =
    runningCycle.status === 'active' &&
    !runningCycle.isRepeating &&
    todayIso >= addDays(runningEndDate, -7) &&
    todayIso <= runningEndDate
      ? addDays(runningEndDate, 1)
      : todayIso;
  const runningTitle = lang === 'vi' ? runningCycle.nameVi : runningCycle.nameEn;

  const [type, setType] = useState<CycleType>('endurance_build_12w');
  const [customName, setCustomName] = useState('');
  const [targetWeight, setTargetWeight] = useState(
    String(Math.max(45, Number((currentWeightKg - 4).toFixed(1)))),
  );
  const [startDate, setStartDate] = useState(suggestedStartDate);

  useEffect(() => {
    setStartDate(suggestedStartDate);
  }, [suggestedStartDate]);

  useEffect(() => {
    setTargetWeight(String(Math.max(45, Number((currentWeightKg - 4).toFixed(1)))));
  }, [currentWeightKg]);

  const isWeightNeutralCycle = !isWeightCutCycleType(type);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const effectiveTarget = isWeightNeutralCycle ? currentWeightKg : Number(targetWeight);
    if (!Number.isFinite(effectiveTarget) || effectiveTarget < 35 || effectiveTarget > 200) {
      return;
    }
    createNewCycle({
      type,
      startDate: startDate || getTodayVN(),
      targetWeightKg: effectiveTarget,
      nameVi: lang === 'vi' && customName.trim() ? customName.trim() : undefined,
      nameEn: lang === 'en' && customName.trim() ? customName.trim() : undefined,
    });
    setCustomName('');
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="new-cycle-title"
      className="wf-dialog"
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="new-cycle-title" className="text-lg font-bold text-[var(--text-primary)]">
            {t.plan.newCycleModalTitle}
          </h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label={t.plan.cancelBtn}
            className="wf-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
          {CYCLE_LIST.map((ct) => {
            const copy = t.cycleTypes[ct];
            const selected = type === ct;
            return (
              <button
                key={ct}
                type="button"
                aria-pressed={selected}
                onClick={() => setType(ct)}
                className={`wf-btn flex min-h-[44px] w-full items-center justify-between gap-2 border-l-2 px-3 py-3 text-left ${
                  selected
                    ? 'border-l-[var(--accent-volt)] bg-[var(--bg-elevated)]'
                    : 'border-l-transparent wf-hover-elevated'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--text-primary)]">{copy.title}</p>
                  <p className="text-[13px] text-[var(--text-secondary)]">{copy.subtitle}</p>
                </div>
                <span className="shrink-0 text-[13px] font-bold text-[var(--accent-volt)]">
                  {copy.badge}
                </span>
              </button>
            );
          })}
        </div>

        <div className="min-w-0 space-y-1">
          <label htmlFor="nc-name" className="block text-[13px] font-medium text-[var(--text-secondary)]">
            {t.plan.newCycleNameLabel}
          </label>
          <input
            id="nc-name"
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder={t.cycleTypes[type].title}
            className="min-h-[44px] min-w-0 max-w-full w-full px-3"
          />
        </div>

        <div className="grid grid-cols-1 items-end gap-3 min-[400px]:grid-cols-2">
          <div className="min-w-0 space-y-1">
            <label htmlFor="nc-start" className="block text-[13px] font-medium text-[var(--text-secondary)]">
              {t.plan.newCycleStartDateLabel}
            </label>
            <input
              id="nc-start"
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="tabular-nums min-h-[44px] min-w-0 max-w-full w-full px-3"
            />
          </div>
          <div className="min-w-0 space-y-1">
            <label htmlFor="nc-target" className="block text-[13px] font-medium text-[var(--text-secondary)]">
              {t.plan.newCycleTargetWeightLabel}
            </label>
            <input
              id="nc-target"
              type="number"
              inputMode="decimal"
              step="0.1"
              min={35}
              max={200}
              required={!isWeightNeutralCycle}
              value={isWeightNeutralCycle ? currentWeightKg : targetWeight}
              disabled={isWeightNeutralCycle}
              onChange={(e) => setTargetWeight(e.target.value)}
              className="tabular-nums min-h-[44px] min-w-0 max-w-full w-full px-3 disabled:opacity-50"
            />
          </div>
        </div>

        {isClosingEarly ? (
          <p
            role="note"
            className="border-l-2 border-[var(--amber)] pl-3 py-1 text-[13px] leading-relaxed text-[var(--amber-text)]"
          >
            {t.plan.newCycleClosingNotice.replace('{name}', runningTitle)}
          </p>
        ) : (
          <p className="border-l-2 border-[var(--outdoor)] pl-3 py-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
            {t.plan.newCycleHistoryNote}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5 border-t border-[var(--rule)] pt-4">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
            className="wf-btn min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm font-semibold text-[var(--text-primary)]"
          >
            {t.plan.cancelBtn}
          </button>
          <button
            type="submit"
            className="wf-btn min-h-[44px] rounded-xl bg-[var(--accent-volt)] px-3 text-sm font-bold text-[var(--accent-volt-ink)]"
          >
            {t.plan.createCycleBtn}
          </button>
        </div>
      </form>
    </dialog>
  );
}
