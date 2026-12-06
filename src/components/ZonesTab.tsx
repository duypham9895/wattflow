import { Activity, ChevronDown, Flame, Heart, Info, Trash2, Zap } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { useWattFlow } from '../store/useWattFlowStore';
import type { FtpEntry } from '../types/wattflow';
import { formatDateFull, getTodayVN } from '../utils/dates';
import {
  calcHrRange,
  calcNutrition,
  calcPowerRange,
  calcWPerKg,
  getIndoorFolderForZone,
  HR_ZONES,
  POWER_ZONES,
} from '../utils/physiology';

export function ZonesTab() {
  const { lang, t } = useLanguage();
  const {
    data,
    activeCycle,
    latestFtp,
    currentWeightKg,
    addFtpEntry,
    deleteFtpEntry,
    updateProfile,
  } = useWattFlow();

  const [ftpFormExpanded, setFtpFormExpanded] = useState(false);
  const showFtpForm = latestFtp === null || ftpFormExpanded;
  const [ftpWattsInput, setFtpWattsInput] = useState('');
  const [ftpDateInput, setFtpDateInput] = useState(getTodayVN);
  const [ftpMilestone, setFtpMilestone] =
    useState<FtpEntry['labelKey']>('week1');
  const [ftpError, setFtpError] = useState<string | null>(null);
  const [maxHrDraft, setMaxHrDraft] = useState(String(data.profile.maxHr));

  const wPerKg = calcWPerKg(latestFtp, currentWeightKg);
  const nutrition = calcNutrition({
    weightKg: currentWeightKg,
    heightCm: data.profile.heightCm,
    birthYear: data.profile.birthYear,
    gender: data.profile.gender,
    cycleType: activeCycle.type,
    ridesPerWeek: data.profile.weeklyDays.length,
    targetWeightKg: activeCycle.targetWeightKg,
  });

  const handleFtpSubmit = (e: FormEvent) => {
    e.preventDefault();
    const watts = Math.round(Number(ftpWattsInput));
    if (!Number.isFinite(watts) || watts < 50 || watts > 600) {
      setFtpError(t.zones.ftpValidationError);
      return;
    }
    setFtpError(null);
    addFtpEntry({
      watts,
      date: ftpDateInput || getTodayVN(),
      labelKey: ftpMilestone,
    });
    setFtpWattsInput('');
    setFtpFormExpanded(false);
  };

  const handleMaxHrChange = (val: string) => {
    setMaxHrDraft(val);
    const num = Math.round(Number(val));
    if (Number.isFinite(num) && num >= 120 && num <= 230) {
      updateProfile({ maxHr: num });
    }
  };

  const sortedFtpHistory = [...data.ftpHistory].sort((a, b) =>
    b.date.localeCompare(a.date),
  );

  const isMaint = activeCycle.type === 'maintenance_4w';
  const isPerf = activeCycle.type === 'performance_12w';

  // Contiguous visual ranges use shared boundaries; the reference rows retain
  // their prescribed ranges. Z5 continues beyond this finite 120% display cap.
  const powerSpectrumEdges = [0, 55, 75, 87, 93, 105, 120];
  const powerSection = (
    <section key="power" aria-labelledby="power-zones-heading" className="space-y-4 border-t border-[var(--rule)] pt-5">
      <div>
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <Activity className="h-4 w-4 text-[var(--indoor)]" />
          <h2 id="power-zones-heading">{t.zones.powerZonesTitle}</h2>
        </div>
        <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
          {t.zones.powerZonesSub.replace('{app}', data.profile.indoorApp)}
        </p>
        {!latestFtp && (
          <p className="mt-2 border-l-2 border-[var(--indoor)] pl-3 py-1 text-[13px] text-[var(--indoor-text)]">
            {t.zones.enterFtpPrompt}
          </p>
        )}
      </div>

      <figure aria-labelledby="power-spectrum-caption" className="space-y-2">
        <figcaption id="power-spectrum-caption" className="flex flex-wrap justify-between gap-2 text-[13px] text-[var(--text-secondary)]">
          <span>{t.zones.spectrumTitle}</span>
          <span className="tabular-nums">0–120% FTP · Z5 →</span>
        </figcaption>
        <div aria-hidden="true" className="flex h-7 w-full overflow-hidden rounded-lg">
          {POWER_ZONES.map((zone, index) => (
            <span
              key={zone.id}
              className="min-w-0"
              style={{
                backgroundColor: zone.color,
                width: `${((powerSpectrumEdges[index + 1] - powerSpectrumEdges[index]) / 120) * 100}%`,
              }}
            />
          ))}
        </div>
      </figure>

      <ul className="divide-y divide-[var(--rule)]">
        {POWER_ZONES.map((zone) => {
          const meta = t.zones.powerZoneMeta[zone.id];
          const pctLabel =
            zone.minPct === 0 && zone.maxPct !== null
              ? `< ${zone.maxPct}%`
              : zone.maxPct === null
                ? `> ${zone.minPct}%`
                : `${zone.minPct}–${zone.maxPct}%`;
          const watts = latestFtp ? calcPowerRange(latestFtp, zone.id).label : '-- W';
          const folder = getIndoorFolderForZone(data.profile.indoorApp, zone.id);

          return (
            <li key={zone.id} className="flex gap-3 py-3 first:pt-1 last:pb-1">
              <span
                aria-hidden="true"
                className="mt-1 w-1 shrink-0 rounded-full"
                style={{ backgroundColor: zone.color }}
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 text-sm font-bold text-[var(--text-primary)]">
                    {meta.name}{' '}
                    <span className="tabular-nums text-[13px] font-medium text-[var(--text-muted)]">
                      ({pctLabel})
                    </span>
                  </span>
                  <span className="tabular-nums shrink-0 whitespace-nowrap text-sm font-bold text-[var(--accent-volt)]">
                    {watts}
                  </span>
                </div>
                <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  {meta.benefit}
                </p>
                <p className="text-[13px] font-medium text-[var(--indoor-text)]">
                  {folder}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
  const hrSection = (
    <section key="hr" aria-labelledby="hr-zones-heading" className="space-y-4 border-t border-[var(--rule)] pt-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <Heart className="h-4 w-4 text-[var(--danger)]" />
            <h2 id="hr-zones-heading">{t.zones.hrZonesTitle}</h2>
          </div>
          <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
            {t.zones.hrZonesSub}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="zones-max-hr"
            className="text-[13px] font-semibold text-[var(--text-secondary)]"
          >
            {t.zones.maxHrInlineLabel}
          </label>
          <input
            id="zones-max-hr"
            type="number"
            inputMode="numeric"
            min={120}
            max={230}
            value={maxHrDraft}
            onChange={(e) => handleMaxHrChange(e.target.value)}
            onBlur={() => setMaxHrDraft(String(data.profile.maxHr))}
            className="tabular-nums min-h-[44px] w-20 px-2.5 text-center"
          />
        </div>
      </div>

      <figure aria-labelledby="hr-spectrum-caption" className="space-y-2">
        <figcaption id="hr-spectrum-caption" className="flex flex-wrap justify-between gap-2 text-[13px] text-[var(--text-secondary)]">
          <span>{t.zones.spectrumTitle}</span>
          <span className="tabular-nums">50–100% HRmax</span>
        </figcaption>
        <div aria-hidden="true" className="flex h-7 w-full overflow-hidden rounded-lg">
          {HR_ZONES.map((zone) => (
            <span
              key={zone.id}
              className="min-w-0"
              style={{ backgroundColor: zone.color, width: `${((zone.maxPct - zone.minPct) / 50) * 100}%` }}
            />
          ))}
        </div>
      </figure>

      <ul className="divide-y divide-[var(--rule)]">
        {HR_ZONES.map((zone) => {
          const meta = t.zones.hrZoneMeta[zone.id];
          const bpm = calcHrRange(data.profile.maxHr, zone.id).label;


  return (
              <li key={zone.id} className="flex gap-3 py-3 first:pt-1 last:pb-1">
                <span
                  aria-hidden="true"
                  className="mt-1 w-1 shrink-0 rounded-full"
                  style={{ backgroundColor: zone.color }}
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 text-sm font-bold text-[var(--text-primary)]">
                      {meta.name}{' '}
                      <span className="tabular-nums text-[13px] font-medium text-[var(--text-muted)]">
                        ({zone.minPct}–{zone.maxPct}%)
                      </span>
                    </span>
                    <span className="tabular-nums shrink-0 whitespace-nowrap text-sm font-bold text-[var(--text-primary)]">
                      {bpm}
                    </span>
                  </div>
                  <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                    {meta.feel}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
  );

  return (
    <div className="wf-panel space-y-5">
      <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
        {t.zones.heading}
      </h1>

      {/* FTP telemetry and optional editor */}
      <section aria-labelledby="ftp-heading" className="space-y-4 border-y border-[var(--rule)] py-4">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm font-bold text-[var(--text-primary)]">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-[var(--accent-volt)]" />
              <h2 id="ftp-heading">{t.zones.ftpCardTitle}</h2>
            </div>
            {latestFtp !== null && (
              <button
                type="button"
                aria-expanded={showFtpForm}
                aria-controls="ftp-editor"
                onClick={() => setFtpFormExpanded((expanded) => !expanded)}
                className="wf-btn inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-lg px-2 text-[13px] font-semibold text-[var(--text-secondary)] wf-hover-elevated"
              >
                {showFtpForm ? t.zones.toggleFtpFormClose : t.zones.toggleFtpFormOpen}
                <ChevronDown aria-hidden="true" className={`h-4 w-4 transition-transform motion-reduce:transition-none duration-150 ${showFtpForm ? 'rotate-180' : ''}`} />
              </button>
            )}
          </div>
          <div className="mt-2 grid grid-cols-2 divide-x divide-[var(--rule)]">
            <div className="min-w-0 pr-3">
              <span className="block text-[13px] text-[var(--text-muted)]">
                {t.zones.currentFtpLabel}
              </span>
              <span className="tabular-nums text-2xl font-bold text-[var(--accent-volt)]">
                {latestFtp !== null ? `${latestFtp} W` : '-- W'}
              </span>
            </div>
            <div className="min-w-0 pl-4">
              <span className="block text-[13px] text-[var(--text-muted)]">
                {t.zones.wPerKgLabel}
              </span>
              <span className="tabular-nums text-2xl font-bold text-[var(--text-primary)]">
                {wPerKg !== null ? `${wPerKg.toFixed(2)} W/kg` : '--'}
              </span>
            </div>
          </div>
        </div>

        <div id="ftp-editor" hidden={!showFtpForm} className="space-y-4">
          <form onSubmit={handleFtpSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-3 [&>div]:min-w-0">
            <div className="space-y-1">
              <label
                htmlFor="ftp-watts-input"
                className="block text-[13px] font-medium text-[var(--text-secondary)]"
              >
                {t.zones.ftpInputLabel}
              </label>
              <input
                id="ftp-watts-input"
                type="number"
                inputMode="numeric"
                min={50}
                max={600}
                value={ftpWattsInput}
                onChange={(e) => {
                  setFtpWattsInput(e.target.value);
                  if (ftpError) setFtpError(null);
                }}
                placeholder={t.zones.ftpInputPlaceholder}
                className="tabular-nums min-h-[44px] w-full px-3"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="ftp-date-input"
                className="block text-[13px] font-medium text-[var(--text-secondary)]"
              >
                {t.zones.ftpDateLabel}
              </label>
              <input
                id="ftp-date-input"
                type="date"
                required
                value={ftpDateInput}
                onChange={(e) => setFtpDateInput(e.target.value)}
                className="tabular-nums min-h-[44px] w-full px-3"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="ftp-milestone-select"
                className="block text-[13px] font-medium text-[var(--text-secondary)]"
              >
                {t.zones.ftpMilestoneLabel}
              </label>
              <select
                id="ftp-milestone-select"
                value={ftpMilestone}
                onChange={(e) =>
                  setFtpMilestone(e.target.value as FtpEntry['labelKey'])
                }
                className="min-h-[44px] w-full px-3"
              >
                <option value="week1">{t.zones.milestones.week1}</option>
                <option value="week9">{t.zones.milestones.week9}</option>
                <option value="week16">{t.zones.milestones.week16}</option>
                <option value="custom">{t.zones.milestones.custom}</option>
              </select>
            </div>

            {ftpError && (
              <p className="text-[13px] font-medium text-[var(--danger)] sm:col-span-3">
                {ftpError}
              </p>
            )}

            <button
              type="submit"
              className="wf-btn min-h-[44px] w-full rounded-xl bg-[var(--accent-volt)] px-4 text-sm font-bold text-[var(--accent-volt-ink)] sm:col-span-3"
            >
              {t.zones.saveFtpBtn}
            </button>
          </form>
        </div>

        {sortedFtpHistory.length > 0 && (
          <div className="border-t border-[var(--rule)] pt-3">
            <h3 className="mb-2 text-[13px] font-semibold text-[var(--text-secondary)]">
              {t.zones.ftpHistoryTitle}
            </h3>
            <ul className="divide-y divide-[var(--rule)]">
              {sortedFtpHistory.map((item) => {
                const itemWKg = calcWPerKg(item.watts, currentWeightKg);
                return (
                  <li
                    key={item.id}
                    className="flex min-h-[44px] items-center justify-between gap-2 py-1.5 text-sm"
                  >
                    <div className="min-w-0">
                      <span className="tabular-nums font-bold text-[var(--text-primary)]">
                        {item.watts} W
                      </span>
                      {itemWKg !== null && (
                        <span className="tabular-nums ml-2 text-[13px] text-[var(--accent-volt)]">
                          ({itemWKg.toFixed(2)} W/kg)
                        </span>
                      )}
                      <span className="block text-[13px] text-[var(--text-muted)]">
                        {t.zones.milestones[item.labelKey]} · {formatDateFull(item.date, lang)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteFtpEntry(item.id)}
                      aria-label={`${t.zones.deleteEntry} ${item.watts}W`}
                      className="wf-btn flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] wf-hover-elevated"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>

      {data.profile.sensorTier === 'rpe' && (
        <div className="flex items-start gap-2.5 border-l-2 border-[var(--indoor)] pl-3 text-[13px] leading-relaxed text-[var(--indoor-text)]">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{t.zones.rpeNotice}</span>
        </div>
      )}

      {data.profile.sensorTier === 'hr' && (
        <div className="flex items-start gap-2.5 border-l-2 border-[var(--outdoor)] pl-3 text-[13px] leading-relaxed text-[var(--outdoor-text)]">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{t.zones.hrOnlyNotice}</span>
        </div>
      )}

      {data.profile.sensorTier === 'hr' ? [hrSection, powerSection] : [powerSection, hrSection]}

      {/* Nutrition */}
      <section className="space-y-4 border-t border-[var(--rule)] pt-5">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <Flame className="h-4 w-4 text-[var(--amber)]" />
            <h2>{t.zones.nutritionTitle}</h2>
          </div>
          <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
            {isMaint
              ? t.zones.nutritionSubMaint
              : isPerf
                ? t.zones.nutritionSubPerf
                : t.zones.nutritionSubCut}
          </p>
        </div>

        <div className="grid grid-cols-2 border-y border-[var(--rule)]">
          <div className="min-w-0 border-r border-[var(--rule)] py-4 pr-3">
            <p className="text-[13px] text-[var(--text-muted)]">{t.zones.bmrLabel}</p>
            <p className="tabular-nums mt-1 text-lg font-bold text-[var(--text-primary)]">
              {nutrition.bmr.toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US')}{' '}
              <span className="text-[13px] font-normal text-[var(--text-secondary)]">kcal</span>
            </p>
          </div>

          <div className="min-w-0 py-4 pl-3">
            <p className="text-[13px] text-[var(--text-muted)]">{t.zones.tdeeLabel}</p>
            <p className="tabular-nums mt-1 text-lg font-bold text-[var(--text-primary)]">
              {nutrition.tdee.toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US')}{' '}
              <span className="text-[13px] font-normal text-[var(--text-secondary)]">kcal</span>
            </p>
          </div>

          <div className="min-w-0 border-r border-t border-[var(--rule)] py-4 pr-3">
            <p className="text-[13px] font-medium text-[var(--outdoor-text)]">
              {t.zones.targetCalLabel}
            </p>
            <p className="tabular-nums mt-1 text-xl font-bold text-[var(--text-primary)]">
              {nutrition.targetCalories.toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US')}{' '}
              <span className="text-[13px] font-normal text-[var(--outdoor-text)]">
                {t.zones.kcalPerDay}
              </span>
            </p>
          </div>

          <div className="min-w-0 border-t border-[var(--rule)] py-4 pl-3">
            <p className="text-[13px] font-medium text-[var(--indoor-text)]">
              {t.zones.proteinLabel}
            </p>
            <p className="tabular-nums mt-1 text-xl font-bold text-[var(--text-primary)]">
              {nutrition.proteinLabel}
            </p>
          </div>
        </div>

        <div className="space-y-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
          <p>
            {isMaint
              ? t.zones.deficitNoteMaint
              : isPerf
                ? t.zones.deficitNotePerf
                : t.zones.deficitNoteCut}
          </p>
          <p>{t.zones.proteinNote}</p>
        </div>
      </section>
    </div>
  );
}
