import { Activity, ChevronDown, Flame, Heart, Info, Trash2, Zap } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { useWattFlow } from '../store/useWattFlowStore';
import type { ClimateMode, FtpEntry, FtpTestProtocol, FuelingDayTier, WorkoutType } from '../types/wattflow';
import { formatDateFull, getTodayVN } from '../utils/dates';
import {
  calcNutrition,
  calcPowerRange,
  calcWPerKg,
  computeRecentDailyRideBurnKcal,
  getEffectiveFtp,
  getIndoorFolderForZone,
  isWeightCutCycleType,
  POWER_ZONES,
  resolveHrZones,
} from '../utils/physiology';

const FTP_PROTOCOLS: FtpTestProtocol[] = ['ramp', 'coggan_20m', 'kolie_moore'];
const CLIMATE_MODES: ClimateMode[] = ['cool', 'warm_humid', 'indoor_warm', 'hot_humid'];
const FUELING_TIERS: FuelingDayTier[] = ['rest', 'easy_z2', 'key_intensity', 'long_ride'];

const LTHR_SPECTRUM_WIDTHS = [
  (23 / 75) * 100,
  (15 / 75) * 100,
  (11 / 75) * 100,
  (11 / 75) * 100,
  (15 / 75) * 100,
];

export function ZonesTab() {
  const { lang, t } = useLanguage();
  const {
    data,
    activeCycle,
    weeks,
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
  const [powerPreviewEnv, setPowerPreviewEnv] = useState<'outdoor' | 'indoor'>('outdoor');

  const [indoorFtpDraft, setIndoorFtpDraft] = useState(
    data.profile.indoorFtp !== null ? String(data.profile.indoorFtp) : '',
  );
  const [lthrDraft, setLthrDraft] = useState(
    data.profile.lthr !== null ? String(data.profile.lthr) : '',
  );
  const [restingHrDraft, setRestingHrDraft] = useState(
    data.profile.restingHr !== null ? String(data.profile.restingHr) : '',
  );
  const [maxHrDraft, setMaxHrDraft] = useState(String(data.profile.maxHr));

  useEffect(() => {
    setIndoorFtpDraft(
      data.profile.indoorFtp !== null ? String(data.profile.indoorFtp) : '',
    );
  }, [data.profile.indoorFtp]);

  useEffect(() => {
    setLthrDraft(data.profile.lthr !== null ? String(data.profile.lthr) : '');
    setRestingHrDraft(
      data.profile.restingHr !== null ? String(data.profile.restingHr) : '',
    );
    setMaxHrDraft(String(data.profile.maxHr));
  }, [data.profile.lthr, data.profile.restingHr, data.profile.maxHr]);

  const wPerKg = calcWPerKg(latestFtp, currentWeightKg);

  const periodizedWeekDays = useMemo(() => {
    const refWeek =
      weeks.find((w) => !w.isDeload && !w.hasFtpTest) ??
      weeks.find((w) => !w.isDeload) ??
      weeks[0];
    return refWeek?.days ?? [];
  }, [weeks]);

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
        todayIso: getTodayVN(),
      }),
    [data.activities, data.logs],
  );

  const nutrition = calcNutrition({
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
    referenceWeekDays: periodizedWeekDays,
  });
  const anyTierRedsProtected = FUELING_TIERS.some(
    (tier) => nutrition.dailyTiers[tier].redsFloorApplied,
  );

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

  const handleIndoorFtpChange = (raw: string) => {
    setIndoorFtpDraft(raw);
    if (raw.trim() === '') {
      if (data.profile.indoorFtp !== null) {
        updateProfile({ indoorFtp: null });
      }
      return;
    }
    const num = Math.round(Number(raw));
    if (Number.isFinite(num) && num >= 50 && num <= 600) {
      updateProfile({ indoorFtp: num });
    }
  };

  const handleLthrChange = (raw: string) => {
    setLthrDraft(raw);
    if (raw.trim() === '') {
      if (data.profile.lthr !== null) {
        updateProfile({ lthr: null });
      }
      return;
    }
    const num = Math.round(Number(raw));
    if (Number.isFinite(num) && num >= 110 && num <= 210) {
      updateProfile({ lthr: num });
    }
  };

  const handleRestingHrChange = (raw: string) => {
    setRestingHrDraft(raw);
    if (raw.trim() === '') {
      if (data.profile.restingHr !== null) {
        updateProfile({ restingHr: null });
      }
      return;
    }
    const num = Math.round(Number(raw));
    if (Number.isFinite(num) && num >= 32 && num <= 110) {
      updateProfile({ restingHr: num });
    }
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
  const isEndurance =
    !isMaint && !isPerf && !isWeightCutCycleType(activeCycle.type);
  const climateMode: ClimateMode = data.profile.climateMode ?? 'cool';
  const hasDistinctIndoorFtp =
    data.profile.sensorTier === 'power' &&
    data.profile.rideMode === 'hybrid' &&
    data.profile.indoorFtp !== null &&
    data.profile.indoorFtp !== latestFtp;
  const showOutdoorIndoorSwitch =
    data.profile.rideMode === 'hybrid' &&
    (hasDistinctIndoorFtp || climateMode === 'indoor_warm');
  const previewDayType: WorkoutType =
    showOutdoorIndoorSwitch && powerPreviewEnv === 'indoor'
      ? 'indoor'
      : !showOutdoorIndoorSwitch && data.profile.rideMode === 'indoor'
        ? 'indoor'
        : 'outdoor';
  const previewEffectiveFtp = getEffectiveFtp({
    latestFtp,
    indoorFtp: data.profile.indoorFtp,
    dayType: previewDayType,
    rideMode: data.profile.rideMode,
    climateMode,
  });
  const displayedPowerFtp = previewEffectiveFtp.ftp;

  const resolvedHr = resolveHrZones(data.profile);
  const locale = lang === 'vi' ? 'vi-VN' : 'en-US';

  // Contiguous visual ranges use shared boundaries; the reference rows retain
  // their prescribed ranges. Z7 continues beyond this finite 175% display cap.
  const powerSpectrumEdges = [0, 55, 75, 87, 94, 105, 120, 150, 175];
  const powerSection = (
    <section key="power" aria-labelledby="power-zones-heading" className="space-y-4 border-t border-[var(--rule)] pt-5">
      <div className="space-y-3">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <Activity className="h-4 w-4 text-[var(--indoor)]" />
            <h2 id="power-zones-heading">{t.zones.powerZonesTitle}</h2>
          </div>
          <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
            {t.zones.powerZonesSub.replace('{app}', data.profile.indoorApp)}
          </p>
        </div>

        {showOutdoorIndoorSwitch && (
          <div
            role="group"
            aria-label={t.zones.powerZonesTitle}
            className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-[var(--rule)] bg-[var(--bg-surface)] p-1"
          >
            {(['outdoor', 'indoor'] as const).map((env) => {
              const active = powerPreviewEnv === env;
              return (
                <button
                  key={env}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPowerPreviewEnv(env)}
                  className={`wf-btn min-h-[44px] rounded-lg px-3 text-[13px] font-semibold ${
                    active
                      ? 'bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {env === 'indoor'
                    ? data.profile.indoorFtp !== null
                      ? `${t.zones.previewIndoor} (${data.profile.indoorFtp} W)`
                      : t.zones.previewIndoor
                    : latestFtp !== null
                      ? `${t.zones.previewOutdoor} (${latestFtp} W)`
                      : t.zones.previewOutdoor}
                </button>
              );
            })}
          </div>
        )}

        <div className="space-y-1.5" data-testid="zones-climate-selector">
          <span id="zones-climate-label" className="block text-[13px] font-semibold text-[var(--text-secondary)]">
            {t.today.climateLabel}
          </span>
          <div
            role="group"
            aria-labelledby="zones-climate-label"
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
          {previewEffectiveFtp.heatDeratingPct > 0 &&
            previewEffectiveFtp.baseFtp !== null &&
            previewEffectiveFtp.ftp !== null && (
              <p className="tabular-nums border-l-2 border-[var(--amber)] pl-3 py-1 text-[13px] font-medium text-[var(--amber-text)]">
                {t.zones.heatDeratingNote
                  .replace('{pct}', String(previewEffectiveFtp.heatDeratingPct))
                  .replace('{base}', String(previewEffectiveFtp.baseFtp))
                  .replace('{eff}', String(previewEffectiveFtp.ftp))}
              </p>
            )}
        </div>
      </div>

      {!displayedPowerFtp && (
        <p className="border-l-2 border-[var(--indoor)] pl-3 py-1 text-[13px] text-[var(--indoor-text)]">
          {t.zones.enterFtpPrompt}
        </p>
      )}

      <figure aria-labelledby="power-spectrum-caption" className="space-y-2">
        <figcaption id="power-spectrum-caption" className="flex flex-wrap justify-between gap-2 text-[13px] text-[var(--text-secondary)]">
          <span>{t.zones.spectrumTitle}</span>
          <span className="tabular-nums">0–175% FTP · Z7 →</span>
        </figcaption>
        <div aria-hidden="true" className="flex h-7 w-full overflow-hidden rounded-lg">
          {POWER_ZONES.map((zone, index) => (
            <span
              key={zone.id}
              className="min-w-0"
              style={{
                backgroundColor: zone.color,
                width: `${((powerSpectrumEdges[index + 1] - powerSpectrumEdges[index]) / 175) * 100}%`,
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
          const watts = displayedPowerFtp
            ? calcPowerRange(displayedPowerFtp, zone.id).label
            : '-- W';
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
                    <span className="tabular-nums whitespace-nowrap text-[13px] font-medium text-[var(--text-muted)]">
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
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <Heart className="h-4 w-4 text-[var(--danger)]" />
            <h2 id="hr-zones-heading">{t.zones.hrZonesTitle}</h2>
          </div>
          <span className="text-[13px] font-semibold text-[var(--indoor-text)]">
            {t.zones.hrMethodLabels[resolvedHr.method]}
          </span>
        </div>
        <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
          {t.zones.hrZonesSub}
        </p>
      </div>

      <div className="grid grid-cols-3 items-end gap-2 [&>div]:min-w-0">
        <div className="space-y-1">
          <label
            htmlFor="zones-lthr"
            className="block text-[13px] font-semibold text-[var(--text-secondary)]"
          >
            {t.zones.lthrLabel}
          </label>
          <input
            id="zones-lthr"
            type="number"
            inputMode="numeric"
            min={110}
            max={210}
            placeholder={t.zones.hrOptionalPlaceholder}
            value={lthrDraft}
            onChange={(e) => handleLthrChange(e.target.value)}
            onBlur={() =>
              setLthrDraft(data.profile.lthr !== null ? String(data.profile.lthr) : '')
            }
            className="tabular-nums min-h-[44px] w-full px-2 text-center"
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="zones-resting-hr"
            className="block text-[13px] font-semibold text-[var(--text-secondary)]"
          >
            {t.zones.restingHrLabel}
          </label>
          <input
            id="zones-resting-hr"
            type="number"
            inputMode="numeric"
            min={32}
            max={110}
            placeholder={t.zones.hrOptionalPlaceholder}
            value={restingHrDraft}
            onChange={(e) => handleRestingHrChange(e.target.value)}
            onBlur={() =>
              setRestingHrDraft(
                data.profile.restingHr !== null ? String(data.profile.restingHr) : '',
              )
            }
            className="tabular-nums min-h-[44px] w-full px-2 text-center"
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="zones-max-hr"
            className="block text-[13px] font-semibold text-[var(--text-secondary)]"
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
            className="tabular-nums min-h-[44px] w-full px-2 text-center"
          />
        </div>
      </div>

      {resolvedHr.method === 'hrmax' && (
        <p className="border-l-2 border-[var(--amber)] pl-3 py-0.5 text-[13px] leading-relaxed text-[var(--amber-text)]">
          {t.zones.hrFallbackHint}
        </p>
      )}

      <figure aria-labelledby="hr-spectrum-caption" className="space-y-2">
        <figcaption id="hr-spectrum-caption" className="flex flex-wrap justify-between gap-2 text-[13px] text-[var(--text-secondary)]">
          <span>{t.zones.spectrumTitle}</span>
          <span className="tabular-nums">
            {resolvedHr.method === 'lthr'
              ? '<68–120% LTHR · Z5 →'
              : resolvedHr.method === 'hrr'
                ? '50–100% HRR'
                : '50–100% HRmax'}
          </span>
        </figcaption>
        <div aria-hidden="true" className="flex h-7 w-full overflow-hidden rounded-lg">
          {resolvedHr.zones.map((zone, idx) => (
            <span
              key={zone.id}
              className="min-w-0"
              style={{
                backgroundColor: zone.color,
                width: `${resolvedHr.method === 'lthr' ? LTHR_SPECTRUM_WIDTHS[idx] : 20}%`,
              }}
            />
          ))}
        </div>
      </figure>

      <ul className="divide-y divide-[var(--rule)]">
        {resolvedHr.zones.map((zone) => {
          const meta = t.zones.hrZoneMeta[zone.id];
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
                      ({zone.pctLabel})
                    </span>
                  </span>
                  <span className="tabular-nums shrink-0 whitespace-nowrap text-sm font-bold text-[var(--text-primary)]">
                    {zone.label}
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

        {data.profile.rideMode === 'hybrid' && data.profile.sensorTier === 'power' && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] pt-3">
            <label
              htmlFor="zones-indoor-ftp"
              className="text-[13px] font-medium text-[var(--text-secondary)]"
            >
              {t.zones.indoorFtpLabel}
            </label>
            <input
              id="zones-indoor-ftp"
              type="number"
              inputMode="numeric"
              min={50}
              max={600}
              placeholder={t.zones.indoorFtpPlaceholder}
              value={indoorFtpDraft}
              onChange={(e) => handleIndoorFtpChange(e.target.value)}
              onBlur={() =>
                setIndoorFtpDraft(
                  data.profile.indoorFtp !== null ? String(data.profile.indoorFtp) : '',
                )
              }
              className="tabular-nums min-h-[44px] w-44 max-w-full px-3"
            />
          </div>
        )}

        {data.profile.sensorTier === 'power' && (() => {
          const activeProto: FtpTestProtocol = data.profile.ftpTestProtocol ?? 'ramp';
          const activeMeta = t.zones.ftpProtocols[activeProto];
          return (
            <div className="space-y-2.5 border-t border-[var(--rule)] pt-3">
              <span
                id="zones-ftp-protocol-label"
                className="block text-[13px] font-semibold text-[var(--text-secondary)]"
              >
                {t.zones.ftpProtocolLabel}
              </span>
              <div
                role="group"
                aria-labelledby="zones-ftp-protocol-label"
                className="flex flex-wrap gap-2"
              >
                {FTP_PROTOCOLS.map((proto) => {
                  const active = activeProto === proto;
                  const meta = t.zones.ftpProtocols[proto];
                  return (
                    <button
                      key={proto}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateProfile({ ftpTestProtocol: proto })}
                      className={`wf-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-semibold whitespace-nowrap ${
                        active
                          ? 'border-[var(--accent-volt-border)] bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
                          : 'border-[var(--rule-ui)] bg-transparent text-[var(--text-secondary)] wf-hover-elevated'
                      }`}
                    >
                      <span>{meta.label}</span>
                      <span
                        className={`tabular-nums text-[13px] ${
                          active ? 'text-[var(--accent-volt-ink)] opacity-80' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {meta.duration}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="border-l-2 border-[var(--accent-volt-border)] pl-3 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--accent-volt)]">{activeMeta.formula}</span>
                {' · '}
                {activeMeta.hint}
              </p>
            </div>
          );
        })()}

        <div
          id="ftp-editor"
          hidden={!showFtpForm}
          className={`space-y-4 ${
            data.profile.sensorTier === 'power'
              ? 'border-t border-[var(--rule)] pt-4'
              : ''
          }`}
        >
          <form onSubmit={handleFtpSubmit} className="grid grid-cols-1 items-end gap-3 sm:grid-cols-3 [&>div]:min-w-0">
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
                className="min-h-[44px] w-full pl-3 pr-9"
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
                : isEndurance
                  ? t.zones.nutritionSubEndurance
                  : t.zones.nutritionSubCut}
          </p>
          {nutrition.rideBurnSource !== 'estimated' && nutrition.measuredRideDays > 0 && (
            <p className="tabular-nums mt-1.5 border-l-2 border-[var(--outdoor)] pl-2.5 text-[13px] font-medium text-[var(--outdoor-text)]">
              {t.zones.tdeeMeasuredBadge.replace('{days}', String(nutrition.measuredRideDays))}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 border-y border-[var(--rule)]">
          <div className="min-w-0 border-r border-[var(--rule)] py-4 pr-3">
            <p className="text-[13px] text-[var(--text-muted)]">{t.zones.bmrLabel}</p>
            <p className="tabular-nums mt-1 text-lg font-bold text-[var(--text-primary)]">
              {nutrition.bmr.toLocaleString(locale)}{' '}
              <span className="text-[13px] font-normal text-[var(--text-secondary)]">kcal</span>
            </p>
          </div>

          <div className="min-w-0 py-4 pl-3">
            <p className="text-[13px] text-[var(--text-muted)]">{t.zones.tdeeLabel}</p>
            <p className="tabular-nums mt-1 text-lg font-bold text-[var(--text-primary)]">
              {nutrition.tdee.toLocaleString(locale)}{' '}
              <span className="text-[13px] font-normal text-[var(--text-secondary)]">kcal</span>
            </p>
            <p className="tabular-nums mt-0.5 text-[13px] text-[var(--text-secondary)]">
              {t.zones.tdeeBreakdown
                .replace('{neat}', nutrition.nonExerciseTdee.toLocaleString(locale))
                .replace('{ride}', nutrition.avgDailyRideKcal.toLocaleString(locale))}
            </p>
          </div>

          <div className="min-w-0 border-r border-t border-[var(--rule)] py-4 pr-3">
            <p className="text-[13px] font-medium text-[var(--outdoor-text)]">
              {t.zones.targetCalLabel}
            </p>
            <p className="tabular-nums mt-1 text-xl font-bold text-[var(--text-primary)]">
              {nutrition.targetCalories.toLocaleString(locale)}{' '}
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

        <div className="space-y-2.5" data-testid="zones-periodized-tiers">
          <div>
            <h3 className="text-[13px] font-bold text-[var(--text-primary)]">
              {t.zones.periodizedTiersTitle}
            </h3>
            <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
              {t.zones.periodizedTiersSub}
            </p>
          </div>
          <ul className="divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
            {FUELING_TIERS.map((tier) => {
              const plan = nutrition.dailyTiers[tier];
              const carbKgStr = plan.carbsPerKg.toLocaleString(locale, {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1,
              });
              return (
                <li key={tier} className="py-2.5 text-[13px]">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-bold text-[var(--text-primary)]">
                      {t.today.dailyFuelTierLabels[tier]}
                    </span>
                    <span className="tabular-nums font-bold text-[var(--accent-volt)]">
                      {plan.targetKcal.toLocaleString(locale)} kcal
                    </span>
                  </div>
                  <p className="tabular-nums mt-0.5 text-[13px] text-[var(--text-secondary)]">
                    C {plan.carbsG}g ({carbKgStr} g/kg) · P {plan.proteinG}g · F {plan.fatG}g
                    {' · '}
                    {plan.rideKcal > 0
                      ? t.today.dailyFuelRideBurn.replace(
                          '{kcal}',
                          plan.rideKcal.toLocaleString(locale),
                        )
                      : t.today.dailyFuelRestTag}
                  </p>
                </li>
              );
            })}
          </ul>
          {anyTierRedsProtected && (
            <p className="border-l-2 border-[var(--amber)] pl-3 py-1 text-[13px] leading-relaxed text-[var(--amber-text)]">
              {t.today.dailyFuelRedsNote}
            </p>
          )}
        </div>

        {nutrition.aggressiveCutWarning && (
          <p className="border-l-2 border-[var(--amber)] pl-3 py-1 text-[13px] leading-relaxed text-[var(--amber-text)]">
            {t.zones.aggressiveCutNote.replace(
              '{pct}',
              nutrition.plannedWeeklyLossPct.toFixed(1),
            )}
          </p>
        )}

        <div className="space-y-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
          <p>
            {isMaint
              ? t.zones.deficitNoteMaint
              : isPerf
                ? t.zones.deficitNotePerf
                : isEndurance
                  ? t.zones.deficitNoteEndurance
                  : t.zones.deficitNoteCutDynamic.replace(
                      '{kcal}',
                      String(Math.abs(nutrition.deltaCalories)),
                    )}
          </p>
          <p>{t.zones.proteinNote}</p>
        </div>
      </section>
    </div>
  );
}
