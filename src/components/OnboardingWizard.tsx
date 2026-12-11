import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import { computeHybridSplitSummary } from '../data/cycleGenerator';
import { useLanguage } from '../i18n/LanguageContext';
import { useWattFlow } from '../store/useWattFlowStore';
import type {
  BaselineVolume,
  CycleType,
  DayOfWeekIndex,
  Gender,
  IndoorApp,
  PlanSource,
  RideMode,
  SensorTier,
} from '../types/wattflow';
import { getTodayVN, getUpcomingMondayIso } from '../utils/dates';
import {
  calcAgeFromBirthYear,
  estimateMaxHrTanaka,
  isWeightCutCycleType,
} from '../utils/physiology';
import { Header } from './Header';

const CYCLE_ORDER: CycleType[] = [
  'base_cut_16w',
  'endurance_build_12w',
  'cut_12w',
  'cut_8w',
  'performance_12w',
  'time_crunched_8w',
  'climbing_8w',
  'group_ride_8w',
  'return_to_ride_4w',
  'maintenance_4w',
];

const ALL_DAYS: DayOfWeekIndex[] = [1, 2, 3, 4, 5, 6, 7];
const WEEKDAY_CAPS = [30, 45, 60, 75, 90] as const;
const WEEKEND_CAPS = [60, 90, 120, 150, 180, 240, 300, 360] as const;

export function OnboardingWizard() {
  const { lang, t } = useLanguage();
  const { data, completeOnboarding } = useWattFlow();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [saving, setSaving] = useState(false);

  // Step 1: Body & Goal
  const [gender, setGender] = useState<Gender>(data.profile.gender);
  const [heightCm, setHeightCm] = useState(String(data.profile.heightCm || 170));
  const [birthYear, setBirthYear] = useState(String(data.profile.birthYear || 1998));
  const [currentWeight, setCurrentWeight] = useState('72.0');
  const [targetWeight, setTargetWeight] = useState('68.0');

  // Step 2: Schedule & Gear
  const [weeklyDays, setWeeklyDays] = useState<DayOfWeekIndex[]>([1, 2, 4, 6, 7]);
  const [weekdayCapMin, setWeekdayCapMin] = useState<number>(60);
  const [weekendCapMin, setWeekendCapMin] = useState<number>(120);
  const [baselineVolume, setBaselineVolume] = useState<BaselineVolume>('moderate');
  const [rideMode, setRideMode] = useState<RideMode>('hybrid');
  const [clusterHybrid, setClusterHybrid] = useState(true);
  const [hybridOutdoorDays, setHybridOutdoorDays] = useState<DayOfWeekIndex[] | null>(null);
  const [indoorApp, setIndoorApp] = useState<IndoorApp>('MyWhoosh');
  const [planSource, setPlanSource] = useState<PlanSource>('wattflow');
  const [sensorTier, setSensorTier] = useState<SensorTier>('hr');

  // Step 3: Season & Start Date
  const [cycleType, setCycleType] = useState<CycleType>('base_cut_16w');
  const [startDate, setStartDate] = useState(() => getUpcomingMondayIso(getTodayVN()));

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [step]);

  const minLabel = lang === 'vi' ? 'phút' : 'min';

  const toggleDay = (d: DayOfWeekIndex) => {
    if (weeklyDays.includes(d)) {
      if (weeklyDays.length <= 3) return;
      setWeeklyDays(weeklyDays.filter((x) => x !== d));
      setHybridOutdoorDays((outPrev) =>
        Array.isArray(outPrev) ? outPrev.filter((x) => x !== d) : outPrev,
      );
    } else {
      if (weeklyDays.length >= 6) return;
      setWeeklyDays([...weeklyDays, d].sort((a, b) => a - b));
    }
  };

  const hybridSummary = computeHybridSplitSummary(
    weeklyDays,
    hybridOutdoorDays,
    clusterHybrid,
  );

  const toggleHybridOutdoorDay = (d: DayOfWeekIndex) => {
    const next = hybridSummary.resolvedOutdoorDays.includes(d)
      ? hybridSummary.resolvedOutdoorDays.filter((x) => x !== d)
      : [...hybridSummary.resolvedOutdoorDays, d].sort((a, b) => a - b);
    setHybridOutdoorDays(next);
  };

  const handleFinish = async () => {
    setSaving(true);
    const h = Math.max(120, Math.min(220, Math.round(Number(heightCm) || 170)));
    const by = Math.max(1940, Math.min(2012, Math.round(Number(birthYear) || 1998)));
    const cw = Math.max(35, Math.min(200, Number(currentWeight) || 70));
    const tw = Math.max(35, Math.min(200, Number(targetWeight) || 66));
    const age = calcAgeFromBirthYear(by);
    const estMaxHr = estimateMaxHrTanaka(by);

    await completeOnboarding({
      profilePatch: {
        gender,
        heightCm: h,
        birthYear: by,
        maxHr: estMaxHr,
        weeklyDays,
        weekdayCapMin,
        weekendCapMin,
        baselineVolume,
        deloadCadence: age >= 40 ? '2:1' : '3:1',
        rideMode,
        clusterHybrid,
        hybridOutdoorDays,
        indoorApp,
        planSource,
        sensorTier,
        preferredLang: lang,
      },
      currentWeightKg: cw,
      targetWeightKg: !isWeightCutCycleType(cycleType) ? cw : tw,
      cycleType,
      startDate: startDate || getTodayVN(),
    });
    setSaving(false);
  };

  return (
    <div className="min-h-dvh bg-[var(--bg-app)] text-[var(--text-primary)] flex flex-col">
      <Header />

      <main className="mx-auto w-full max-w-xl flex-1 space-y-5 px-4 py-6">
        <div className="flex items-center justify-between gap-2">
          <span className="tabular-nums text-[13px] font-bold uppercase tracking-wide text-[var(--accent-volt)]">
            {t.onboarding.stepLabel.replace('{step}', String(step))}
          </span>
          <div className="flex gap-1.5" aria-hidden="true">
            {[1, 2, 3].map((idx) => (
              <span
                key={idx}
                className={`h-1.5 w-8 rounded-full ${
                  idx <= step ? 'bg-[var(--accent-volt)]' : 'bg-[var(--bg-elevated)]'
                }`}
              />
            ))}
          </div>
        </div>

        {step === 1 && (
          <section className="wf-panel space-y-5 border-t border-[var(--rule)] py-5">
            <div>
              <h1 className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)]">
                {t.onboarding.step1Title}
              </h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {t.onboarding.step1Sub}
              </p>
            </div>

            <div className="space-y-2">
              <span className="block text-[13px] font-semibold text-[var(--text-secondary)]">
                {t.onboarding.genderLabel}
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {(['male', 'female'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={gender === g}
                    onClick={() => setGender(g)}
                    className={`wf-btn min-h-[44px] rounded-xl text-sm font-bold ${
                      gender === g
                        ? 'bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {t.genders[g]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 items-end gap-3">
              <div className="min-w-0 space-y-1">
                <label htmlFor="ob-height" className="block text-[13px] font-medium text-[var(--text-secondary)]">
                  {t.onboarding.heightLabel}
                </label>
                <input
                  id="ob-height"
                  type="number"
                  inputMode="numeric"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className="tabular-nums min-h-[44px] min-w-0 max-w-full w-full px-3"
                />
              </div>
              <div className="min-w-0 space-y-1">
                <label htmlFor="ob-birth-year" className="block text-[13px] font-medium text-[var(--text-secondary)]">
                  {t.onboarding.birthYearLabel}
                </label>
                <input
                  id="ob-birth-year"
                  type="number"
                  inputMode="numeric"
                  value={birthYear}
                  onChange={(e) => setBirthYear(e.target.value)}
                  className="tabular-nums min-h-[44px] min-w-0 max-w-full w-full px-3"
                />
              </div>
              <div className="min-w-0 space-y-1">
                <label htmlFor="ob-cur-weight" className="block text-[13px] font-medium text-[var(--text-secondary)]">
                  {t.onboarding.currentWeightLabel}
                </label>
                <input
                  id="ob-cur-weight"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={currentWeight}
                  onChange={(e) => setCurrentWeight(e.target.value)}
                  className="tabular-nums min-h-[44px] min-w-0 max-w-full w-full px-3"
                />
              </div>
              <div className="min-w-0 space-y-1">
                <label htmlFor="ob-tgt-weight" className="block text-[13px] font-medium text-[var(--text-secondary)]">
                  {t.onboarding.targetWeightLabel}
                </label>
                <input
                  id="ob-tgt-weight"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={targetWeight}
                  onChange={(e) => setTargetWeight(e.target.value)}
                  className="tabular-nums min-h-[44px] min-w-0 max-w-full w-full px-3"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStep(2)}
              className="wf-btn flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-volt)] px-4 text-sm font-bold text-[var(--accent-volt-ink)]"
            >
              <span>{t.onboarding.nextBtn}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </section>
        )}

        {step === 2 && (
          <section className="wf-panel space-y-5 border-t border-[var(--rule)] py-5">
            <div>
              <h1 className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)]">
                {t.onboarding.step2Title}
              </h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {t.onboarding.step2Sub}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold text-[var(--text-secondary)]">
                  {t.onboarding.weeklyDaysLabel}
                </span>
                <span className="tabular-nums text-[13px] font-bold text-[var(--accent-volt)]">
                  {weeklyDays.length}/6
                </span>
              </div>
              <div className="-mx-1 flex gap-1.5 overflow-x-auto no-scrollbar px-1 py-1 scroll-px-1 snap-x snap-proximity">
                {ALL_DAYS.map((d) => {
                  const active = weeklyDays.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleDay(d)}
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
              <p className="text-[13px] text-[var(--text-muted)]">{t.onboarding.weeklyDaysHint}</p>
            </div>

            <div className="grid grid-cols-2 items-end gap-3 [&>div]:min-w-0">
              <div className="space-y-1">
                <label htmlFor="ob-weekday-cap" className="block text-[13px] font-medium text-[var(--text-secondary)]">
                  {t.onboarding.weekdayCapLabel}
                </label>
                <select
                  id="ob-weekday-cap"
                  value={weekdayCapMin}
                  onChange={(e) => setWeekdayCapMin(Number(e.target.value))}
                  className="tabular-nums min-h-[44px] w-full pl-3 pr-9"
                >
                  {WEEKDAY_CAPS.map((m) => (
                    <option key={m} value={m}>
                      {m} {minLabel}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="ob-weekend-cap" className="block text-[13px] font-medium text-[var(--text-secondary)]">
                  {t.onboarding.weekendCapLabel}
                </label>
                <select
                  id="ob-weekend-cap"
                  value={weekendCapMin}
                  onChange={(e) => setWeekendCapMin(Number(e.target.value))}
                  className="tabular-nums min-h-[44px] w-full pl-3 pr-9"
                >
                  {WEEKEND_CAPS.map((m) => (
                    <option key={m} value={m}>
                      {m} {minLabel}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-[13px] font-semibold text-[var(--text-secondary)]">
                {t.onboarding.baselineVolumeLabel}
              </span>
              <div className="divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
                {(['low', 'moderate', 'high'] as const).map((vol) => (
                  <button
                    key={vol}
                    type="button"
                    aria-pressed={baselineVolume === vol}
                    onClick={() => setBaselineVolume(vol)}
                    className={`wf-btn flex min-h-[48px] w-full flex-col items-start border-l-2 px-3 py-3 text-left ${
                      baselineVolume === vol
                        ? 'border-l-[var(--accent-volt)] bg-[var(--bg-elevated)]'
                        : 'border-l-transparent wf-hover-elevated'
                    }`}
                  >
                    <span className="text-sm font-bold text-[var(--text-primary)]">
                      {t.baselineVolumes[vol].title}
                    </span>
                    <span className="text-[13px] text-[var(--text-secondary)]">
                      {t.baselineVolumes[vol].desc}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-[13px] font-semibold text-[var(--text-secondary)]">
                {t.onboarding.rideModeLabel}
              </span>
              <div className="divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
                {(['hybrid', 'indoor', 'outdoor'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={rideMode === m}
                    onClick={() => setRideMode(m)}
                    className={`wf-btn flex min-h-[48px] w-full flex-col items-start border-l-2 px-3 py-3 text-left ${
                      rideMode === m
                        ? 'border-l-[var(--accent-volt)] bg-[var(--bg-elevated)]'
                        : 'border-l-transparent wf-hover-elevated'
                    }`}
                  >
                    <span className="text-sm font-bold text-[var(--text-primary)]">
                      {t.rideModes[m].title}
                    </span>
                    <span className="text-[13px] text-[var(--text-secondary)]">
                      {t.rideModes[m].desc}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {rideMode === 'hybrid' && (
              <div className="space-y-3 border-y border-[var(--rule)] py-3">
                <div
                  data-testid="hybrid-outdoor-picker"
                  className="space-y-2.5"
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
                      onClick={() => setHybridOutdoorDays(null)}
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
                      onClick={() => setHybridOutdoorDays(hybridSummary.balancedDays)}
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
                </div>

                <label className="flex min-h-[44px] cursor-pointer items-start gap-3 border-t border-[var(--rule)] pt-3">
                  <input
                    type="checkbox"
                    checked={clusterHybrid}
                    onChange={(e) => setClusterHybrid(e.target.checked)}
                    className="mt-0.5 h-5 w-5 shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="block text-sm font-semibold text-[var(--text-primary)]">
                      {t.onboarding.clusterLabel}
                    </span>
                    <span className="block text-[13px] text-[var(--text-secondary)]">
                      {t.onboarding.clusterHint}
                    </span>
                  </div>
                </label>
              </div>
            )}

            {rideMode !== 'outdoor' && (
              <>
                <div className="min-w-0 space-y-1">
                  <label htmlFor="ob-indoor-app" className="block text-[13px] font-semibold text-[var(--text-secondary)]">
                    {t.onboarding.indoorAppLabel}
                  </label>
                  <select
                    id="ob-indoor-app"
                    value={indoorApp}
                    onChange={(e) => setIndoorApp(e.target.value as IndoorApp)}
                    className="min-h-[44px] min-w-0 max-w-full w-full pl-3 pr-9"
                  >
                    {(['MyWhoosh', 'Zwift', 'Rouvy', 'TrainerRoad', 'BikeComputer'] as const).map((app) => (
                      <option key={app} value={app}>
                        {t.indoorApps[app]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <span className="block text-[13px] font-semibold text-[var(--text-secondary)]">
                    {t.onboarding.planSourceLabel}
                  </span>
                  <div className="divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
                    {(['wattflow', 'mywhoosh_sync'] as const).map((src) => (
                      <button
                        key={src}
                        type="button"
                        aria-pressed={planSource === src}
                        onClick={() => setPlanSource(src)}
                        className={`wf-btn flex min-h-[48px] w-full flex-col items-start border-l-2 px-3 py-3 text-left ${
                          planSource === src
                            ? 'border-l-[var(--accent-volt)] bg-[var(--bg-elevated)]'
                            : 'border-l-transparent wf-hover-elevated'
                        }`}
                      >
                        <span className="text-sm font-bold text-[var(--text-primary)]">
                          {t.planSources[src].title}
                        </span>
                        <span className="text-[13px] text-[var(--text-secondary)]">
                          {t.planSources[src].desc}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <div className="space-y-2">
              <span className="block text-[13px] font-semibold text-[var(--text-secondary)]">
                {t.onboarding.sensorTierLabel}
              </span>
              <div className="divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
                {(['rpe', 'hr', 'power'] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    aria-pressed={sensorTier === tier}
                    onClick={() => setSensorTier(tier)}
                    className={`wf-btn flex min-h-[48px] w-full flex-col items-start border-l-2 px-3 py-3 text-left ${
                      sensorTier === tier
                        ? 'border-l-[var(--accent-volt)] bg-[var(--bg-elevated)]'
                        : 'border-l-transparent wf-hover-elevated'
                    }`}
                  >
                    <span className="text-sm font-bold text-[var(--text-primary)]">
                      {t.sensorTiers[tier].title}
                    </span>
                    <span className="text-[13px] text-[var(--text-secondary)]">
                      {t.sensorTiers[tier].desc}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="wf-btn flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] px-3 text-sm font-semibold text-[var(--text-primary)]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{t.onboarding.backBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="wf-btn flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-volt)] px-3 text-sm font-bold text-[var(--accent-volt-ink)]"
              >
                <span>{t.onboarding.nextBtn}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="wf-panel space-y-5 border-t border-[var(--rule)] py-5">
            <div>
              <h1 className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)]">
                {t.onboarding.step3Title}
              </h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {t.onboarding.step3Sub}
              </p>
            </div>

            <div className="divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
              {CYCLE_ORDER.map((ct) => {
                const copy = t.cycleTypes[ct];
                const active = cycleType === ct;
                return (
                  <button
                    key={ct}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCycleType(ct)}
                    className={`wf-btn flex min-h-[56px] w-full items-center justify-between gap-3 border-l-2 px-3 py-3 text-left ${
                      active
                        ? 'border-l-[var(--accent-volt)] bg-[var(--bg-elevated)]'
                        : 'border-l-transparent wf-hover-elevated'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--text-primary)]">
                        {copy.title}
                      </p>
                      <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
                        {copy.subtitle}
                      </p>
                    </div>
                    <span className="tabular-nums shrink-0 px-1 py-1 text-[13px] font-semibold text-[var(--accent-volt)]">
                      {copy.badge}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="min-w-0 space-y-1">
              <label htmlFor="ob-start-date" className="block text-[13px] font-medium text-[var(--text-secondary)]">
                {t.onboarding.startDateLabel}
              </label>
              <input
                id="ob-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="tabular-nums min-h-[44px] min-w-0 max-w-full w-full px-3"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="wf-btn flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] px-3 text-sm font-semibold text-[var(--text-primary)]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{t.onboarding.backBtn}</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleFinish}
                className="wf-btn flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-volt)] px-3 text-sm font-bold text-[var(--accent-volt-ink)] disabled:opacity-60"
              >
                <Check className="h-4 w-4" strokeWidth={2.5} />
                <span>{t.onboarding.finishBtn}</span>
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
