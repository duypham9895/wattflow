import { X } from 'lucide-react';
import { useState, type FormEvent, type RefObject } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { useWattFlow } from '../store/useWattFlowStore';
import type { CycleType } from '../types/wattflow';
import { getTodayVN } from '../utils/dates';

interface NewCycleModalProps {
  dialogRef: RefObject<HTMLDialogElement | null>;
}

const CYCLE_LIST: CycleType[] = [
  'cut_8w',
  'cut_12w',
  'maintenance_4w',
  'performance_12w',
  'base_cut_16w',
];

export function NewCycleModal({ dialogRef }: NewCycleModalProps) {
  const { lang, t } = useLanguage();
  const { currentWeightKg, createNewCycle } = useWattFlow();

  const [type, setType] = useState<CycleType>('cut_8w');
  const [customName, setCustomName] = useState('');
  const [targetWeight, setTargetWeight] = useState(
    String(Math.max(45, Number((currentWeightKg - 4).toFixed(1)))),
  );
  const [startDate, setStartDate] = useState(getTodayVN);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const tw = Number(targetWeight);
    if (!Number.isFinite(tw) || tw < 35 || tw > 200) return;
    createNewCycle({
      type,
      startDate: startDate || getTodayVN(),
      targetWeightKg: type === 'maintenance_4w' ? currentWeightKg : tw,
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

        <div className="border-y border-[var(--rule)]">
          {CYCLE_LIST.map((ct) => {
            const copy = t.cycleTypes[ct];
            const selected = type === ct;
            return (
              <button
                key={ct}
                type="button"
                aria-pressed={selected}
                onClick={() => setType(ct)}
                className={`wf-btn flex min-h-[44px] w-full items-center justify-between gap-2 border-b border-[var(--rule)] px-3 py-3 text-left ${
                  selected
                    ? 'border-l-2 border-l-[var(--accent-volt)] pl-3'
                    : 'border-l-2 border-l-transparent pl-3 wf-hover-elevated'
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

        <div className="grid grid-cols-2 gap-3">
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
                required={type !== 'maintenance_4w'}
                value={type === 'maintenance_4w' ? currentWeightKg : targetWeight}
                disabled={type === 'maintenance_4w'}
                onChange={(e) => setTargetWeight(e.target.value)}
                className="tabular-nums min-h-[44px] min-w-0 max-w-full w-full px-3 disabled:opacity-50"
              />
            </div>
          </div>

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
