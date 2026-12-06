import { Activity, Flame, Heart, Info, Trash2, Zap } from 'lucide-react';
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

  const [ftpWattsInput, setFtpWattsInput] = useState('');
  const [ftpDateInput, setFtpDateInput] = useState(getTodayVN);
  const [ftpMilestone, setFtpMilestone] =
    useState<FtpEntry['labelKey']>('week1');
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
    if (!Number.isFinite(watts) || watts < 50 || watts > 600) return;
    addFtpEntry({
      watts,
      date: ftpDateInput || getTodayVN(),
      labelKey: ftpMilestone,
    });
    setFtpWattsInput('');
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

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
        {t.zones.heading}
      </h1>

      {data.profile.sensorTier === 'rpe' && (
        <div className="flex items-start gap-2.5 rounded-2xl bg-[var(--indoor-bg)] p-3.5 text-xs leading-relaxed text-[var(--indoor-text)]">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{t.zones.rpeNotice}</span>
        </div>
      )}

      {data.profile.sensorTier === 'hr' && (
        <div className="flex items-start gap-2.5 rounded-2xl bg-[var(--outdoor-bg)] p-3.5 text-xs leading-relaxed text-[var(--outdoor-text)]">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{t.zones.hrOnlyNotice}</span>
        </div>
      )}

      {/* FTP Card */}
      <section className="space-y-4 rounded-2xl bg-[var(--bg-surface)] p-4 sm:p-5">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <Zap className="h-4 w-4 text-[var(--accent-volt)]" />
            <h2>{t.zones.ftpCardTitle}</h2>
          </div>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-5 gap-y-1">
            <div>
              <span className="block text-xs text-[var(--text-muted)]">
                {t.zones.currentFtpLabel}
              </span>
              <span className="tabular-nums text-2xl font-bold text-[var(--accent-volt)]">
                {latestFtp ? `${latestFtp} W` : t.zones.notMeasuredYet}
              </span>
            </div>
            <div>
              <span className="block text-xs text-[var(--text-muted)]">
                {t.zones.wPerKgLabel}
              </span>
              <span className="tabular-nums text-2xl font-bold text-[var(--text-primary)]">
                {wPerKg !== null ? `${wPerKg.toFixed(2)} W/kg` : '—'}
              </span>
            </div>
          </div>
        </div>

        <form onSubmit={handleFtpSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1">
            <label
              htmlFor="ftp-watts-input"
              className="block text-xs font-medium text-[var(--text-secondary)]"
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
              onChange={(e) => setFtpWattsInput(e.target.value)}
              placeholder={t.zones.ftpInputPlaceholder}
              className="tabular-nums min-h-[44px] w-full px-3"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="ftp-date-input"
              className="block text-xs font-medium text-[var(--text-secondary)]"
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
              className="block text-xs font-medium text-[var(--text-secondary)]"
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

          <button
            type="submit"
            className="wf-btn min-h-[44px] w-full rounded-xl bg-[var(--accent-volt)] px-4 text-sm font-bold text-[var(--accent-volt-ink)] sm:col-span-3"
          >
            {t.zones.saveFtpBtn}
          </button>
        </form>

        {sortedFtpHistory.length > 0 && (
          <div className="border-t border-[var(--rule)] pt-3">
            <h3 className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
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
                        <span className="tabular-nums ml-2 text-xs text-[var(--accent-volt)]">
                          ({itemWKg.toFixed(2)} W/kg)
                        </span>
                      )}
                      <span className="block text-xs text-[var(--text-muted)]">
                        {t.zones.milestones[item.labelKey]} · {formatDateFull(item.date, lang)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteFtpEntry(item.id)}
                      aria-label={`${t.zones.deleteEntry} ${item.watts}W`}
                      className="wf-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] wf-hover-elevated"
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

      {/* 6 Power Zones */}
      <section className="space-y-3 rounded-2xl bg-[var(--bg-surface)] p-4 sm:p-5">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <Activity className="h-4 w-4 text-[var(--indoor)]" />
            <h2>{t.zones.powerZonesTitle}</h2>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {t.zones.powerZonesSub.replace('{app}', data.profile.indoorApp)}
          </p>
          {!latestFtp && (
            <p className="mt-2 rounded-xl bg-[var(--indoor-bg)] px-3 py-2 text-xs text-[var(--indoor-text)]">
              {t.zones.enterFtpPrompt}
            </p>
          )}
        </div>

        <ul className="divide-y divide-[var(--rule)]">
          {POWER_ZONES.map((zone) => {
            const meta = t.zones.powerZoneMeta[zone.id];
            const pctLabel =
              zone.minPct === 0 && zone.maxPct !== null
                ? `< ${zone.maxPct}%`
                : zone.maxPct === null
                  ? `> ${zone.minPct}%`
                  : `${zone.minPct}–${zone.maxPct}%`;
            const watts = latestFtp ? calcPowerRange(latestFtp, zone.id).label : '— W';
            const folder = getIndoorFolderForZone(data.profile.indoorApp, zone.id);

            return (
              <li key={zone.id} className="flex gap-3 py-3 first:pt-1 last:pb-1">
                <span
                  aria-hidden="true"
                  className="mt-1 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: zone.color }}
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-bold text-[var(--text-primary)]">
                      {meta.name}{' '}
                      <span className="tabular-nums text-xs font-medium text-[var(--text-muted)]">
                        ({pctLabel})
                      </span>
                    </span>
                    <span className="tabular-nums text-sm font-bold text-[var(--accent-volt)]">
                      {watts}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {meta.benefit}
                  </p>
                  <p className="text-xs font-medium text-[var(--indoor-text)]">
                    {folder}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* 5 Heart Rate Zones */}
      <section className="space-y-3 rounded-2xl bg-[var(--bg-surface)] p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <Heart className="h-4 w-4 text-[var(--danger)]" />
              <h2>{t.zones.hrZonesTitle}</h2>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {t.zones.hrZonesSub}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="zones-max-hr"
              className="text-xs font-semibold text-[var(--text-secondary)]"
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

        <ul className="divide-y divide-[var(--rule)]">
          {HR_ZONES.map((zone) => {
            const meta = t.zones.hrZoneMeta[zone.id];
            const bpm = calcHrRange(data.profile.maxHr, zone.id).label;

            return (
              <li key={zone.id} className="flex gap-3 py-3 first:pt-1 last:pb-1">
                <span
                  aria-hidden="true"
                  className="mt-1 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: zone.color }}
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-bold text-[var(--text-primary)]">
                      {meta.name}{' '}
                      <span className="tabular-nums text-xs font-medium text-[var(--text-muted)]">
                        ({zone.minPct}–{zone.maxPct}%)
                      </span>
                    </span>
                    <span className="tabular-nums text-sm font-bold text-[var(--text-primary)]">
                      {bpm}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {meta.feel}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Nutrition */}
      <section className="space-y-3 rounded-2xl bg-[var(--bg-surface)] p-4 sm:p-5">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <Flame className="h-4 w-4 text-[var(--amber)]" />
            <h2>{t.zones.nutritionTitle}</h2>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {isMaint
              ? t.zones.nutritionSubMaint
              : isPerf
                ? t.zones.nutritionSubPerf
                : t.zones.nutritionSubCut}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
            <p className="text-xs text-[var(--text-muted)]">{t.zones.bmrLabel}</p>
            <p className="tabular-nums mt-1 text-lg font-bold text-[var(--text-primary)]">
              {nutrition.bmr.toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US')}{' '}
              <span className="text-xs font-normal text-[var(--text-secondary)]">kcal</span>
            </p>
          </div>

          <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
            <p className="text-xs text-[var(--text-muted)]">{t.zones.tdeeLabel}</p>
            <p className="tabular-nums mt-1 text-lg font-bold text-[var(--text-primary)]">
              {nutrition.tdee.toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US')}{' '}
              <span className="text-xs font-normal text-[var(--text-secondary)]">kcal</span>
            </p>
          </div>

          <div className="rounded-xl bg-[var(--outdoor-bg)] p-3">
            <p className="text-xs font-medium text-[var(--outdoor-text)]">
              {t.zones.targetCalLabel}
            </p>
            <p className="tabular-nums mt-1 text-xl font-bold text-[var(--text-primary)]">
              {nutrition.targetCalories.toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US')}{' '}
              <span className="text-xs font-normal text-[var(--outdoor-text)]">
                {t.zones.kcalPerDay}
              </span>
            </p>
          </div>

          <div className="rounded-xl bg-[var(--indoor-bg)] p-3">
            <p className="text-xs font-medium text-[var(--indoor-text)]">
              {t.zones.proteinLabel}
            </p>
            <p className="tabular-nums mt-1 text-xl font-bold text-[var(--text-primary)]">
              {nutrition.proteinLabel}
            </p>
          </div>
        </div>

        <div className="space-y-1 text-xs leading-relaxed text-[var(--text-secondary)]">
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
