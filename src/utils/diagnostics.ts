import { makeLogKey, resolveEffectiveTidModel } from '../data/cycleGenerator';
import type {
  CycleRecord,
  PlannedDay,
  PlannedWeek,
  RideActivity,
  UserProfile,
  WellnessEntry,
  WorkoutLog,
} from '../types/wattflow';
import { addDays, diffDays } from './dates';
import { calcAgeFromBirthYear } from './physiology';
import { computeBanisterTrimpTssEquiv, computePowerTss } from './rideAnalytics';

export type ReadinessState = 'green' | 'yellow' | 'red';
export type DataConfidenceLevel = 'none' | 'early' | 'building' | 'high';
export type RiderPhenotype =
  | 'puncheur_sprinter'
  | 'all_rounder'
  | 'diesel_tt'
  | 'unknown';
export type GapSeverity = 'high' | 'medium' | 'ok';
export type DiagnosticGapPillar =
  | 'readiness'
  | 'durability'
  | 'tid'
  | 'power_profile'
  | 'volume'
  | 'calibration'
  | 'data';

export interface PmcPoint {
  date: string;
  tss: number;
  ctl: number;
  atl: number;
  tsb: number;
}

export interface DiagnosticGap {
  id: string;
  severity: GapSeverity;
  pillar: DiagnosticGapPillar;
  titleVi: string;
  titleEn: string;
  reasonVi: string;
  reasonEn: string;
  actionVi: string;
  actionEn: string;
  actionKind: 'import_data' | 'swap_or_deload' | 'go_zones' | 'go_today' | 'none';
}

export interface DiagnosticSummary {
  confidenceLevel: DataConfidenceLevel;
  historySpanDays: number;
  ridesLast28d: number;
  weeklyHoursLast28d: number;
  plannedWeeklyHours: number;
  readiness: ReadinessState;
  readinessReasonVi: string;
  readinessReasonEn: string;
  pmcSeries: PmcPoint[];
  ctl: number;
  atl: number;
  tsb: number;
  weeklyRampRate: number;
  tid: {
    z1Pct: number;
    z2Pct: number;
    z3Pct: number;
    totalMin: number;
    greyZoneTrapped: boolean;
    targetModel: 'polarized' | 'pyramidal' | 'sweet_spot';
  };
  durability: {
    status: 'strong' | 'moderate' | 'gap' | 'no_data';
    latestPwHrPct: number | null;
    avgPwHrPct: number | null;
    latestEf: number | null;
    efDeltaPct: number | null;
    eligibleRides: number;
  };
  powerProfile: {
    s5W: number | null;
    m1W: number | null;
    m5W: number | null;
    m20W: number | null;
    s5WKg: number | null;
    m1WKg: number | null;
    m5WKg: number | null;
    m20WKg: number | null;
    fractionalUtilization: number | null;
    phenotype: RiderPhenotype;
    ftpCalibrationDeltaPct: number | null;
    impliedFtp92: number | null;
  };
  wellness: {
    latestDate: string | null;
    latestHrv: number | null;
    baselineHrv28d: number | null;
    hrvDeltaPct: number | null;
    latestRestingHr: number | null;
    baselineRestingHr28d: number | null;
    rhrDeltaBpm: number | null;
    latestSleepHours: number | null;
    status: 'good' | 'caution' | 'alert' | 'no_data';
  };
  deloadRecommendation: DeloadRecommendation;
  gaps: DiagnosticGap[];
}

export interface DeloadRecommendation {
  shouldSuggestTwoToOne: boolean;
  severity: 'info' | 'high';
  reasonsVi: string[];
  reasonsEn: string[];
  highFatigueDays14d: number;
  missedPlannedRides14d: number;
  wellnessAlertActive: boolean;
}

function isNonExpiredActivity(a: RideActivity, nowIso: string): boolean {
  if (!a.stravaTransientExpiresAt) return true;
  return a.stravaTransientExpiresAt >= nowIso;
}

export function runRiderDiagnostics(params: {
  activities: RideActivity[];
  wellnessHistory?: WellnessEntry[];
  logs: Record<string, WorkoutLog>;
  weeks: PlannedWeek[];
  profile: UserProfile;
  latestFtp: number | null;
  currentWeightKg: number;
  activeCycle: CycleRecord;
  todayIso: string;
}): DiagnosticSummary {
  const {
    activities,
    wellnessHistory = [],
    logs,
    weeks,
    profile,
    latestFtp,
    currentWeightKg,
    activeCycle,
    todayIso,
  } = params;

  const nowIso = new Date().toISOString();
  const validActivities = activities.filter((a) => isNonExpiredActivity(a, nowIso));

  // Index planned days by date for fallback TSS estimation when user ticks completion manually
  const plannedByDate = new Map<string, PlannedDay>();
  for (const w of weeks) {
    for (const d of w.days) {
      plannedByDate.set(d.date, d);
    }
  }
  const refWeek = weeks.find((w) => !w.isDeload) ?? weeks[0];
  const plannedWeeklyMin = refWeek
    ? refWeek.days.filter((d) => d.type !== 'rest').reduce((s, d) => s + d.durationMin, 0)
    : 240;
  const plannedWeeklyHours = Number((plannedWeeklyMin / 60).toFixed(1));

  // Build daily TSS & duration map over up to 90 days for proper CTL EMA convergence
  const dailyTss = new Map<string, number>();
  const dailyMin = new Map<string, number>();
  const actDatesWithData = new Set<string>();
  let earliestDate = todayIso;

  for (const act of validActivities) {
    if (act.workoutDate > todayIso) continue;
    if (act.workoutDate < earliestDate) earliestDate = act.workoutDate;
    actDatesWithData.add(act.workoutDate);
    const tssVal = act.tss ?? Math.round((act.movingSec / 3600) * 45);
    dailyTss.set(act.workoutDate, (dailyTss.get(act.workoutDate) ?? 0) + tssVal);
    dailyMin.set(
      act.workoutDate,
      (dailyMin.get(act.workoutDate) ?? 0) + Math.round(act.movingSec / 60),
    );
  }

  for (const [key, log] of Object.entries(logs)) {
    if (!log.completed) continue;
    if (log.workoutDate > todayIso) continue;
    if (key.startsWith(`${activeCycle.id}:`) || !actDatesWithData.has(log.workoutDate)) {
      if (actDatesWithData.has(log.workoutDate)) continue;
      if (log.workoutDate < earliestDate) earliestDate = log.workoutDate;
      const planned = plannedByDate.get(log.workoutDate);
      const durMin = log.durationMin ?? planned?.durationMin ?? 45;
      let fallbackTss = planned?.plannedTss ?? Math.round((durMin / 60) * 48);

      if (log.avgWatts && latestFtp && latestFtp >= 50) {
        fallbackTss = computePowerTss(durMin * 60, log.avgWatts, latestFtp).tss;
      } else if (log.avgHr && log.avgHr > 40) {
        fallbackTss = computeBanisterTrimpTssEquiv({
          durationMin: durMin,
          avgHr: log.avgHr,
          restingHr: profile.restingHr,
          maxHr: profile.maxHr,
          lthr: profile.lthr,
          gender: profile.gender,
        });
      } else if (log.rpe) {
        fallbackTss = Math.round((durMin / 60) * log.rpe * 10);
      }

      dailyTss.set(log.workoutDate, (dailyTss.get(log.workoutDate) ?? 0) + fallbackTss);
      dailyMin.set(log.workoutDate, (dailyMin.get(log.workoutDate) ?? 0) + durMin);
      actDatesWithData.add(log.workoutDate);
    }
  }

  const window90Start = addDays(todayIso, -89);
  const simStart = earliestDate < window90Start ? window90Start : earliestDate;
  const totalSimDays = Math.max(42, diffDays(simStart, todayIso) + 1);

  const kCtl = 1 - Math.exp(-1 / 42);
  const kAtl = 1 - Math.exp(-1 / 7);
  let ctl = 0;
  let atl = 0;
  const fullPmc: PmcPoint[] = [];

  for (let i = 0; i < totalSimDays; i += 1) {
    const dIso = addDays(todayIso, -(totalSimDays - 1 - i));
    const tss = dailyTss.get(dIso) ?? 0;
    const tsbStart = Number((ctl - atl).toFixed(1));
    ctl = ctl + (tss - ctl) * kCtl;
    atl = atl + (tss - atl) * kAtl;
    fullPmc.push({
      date: dIso,
      tss: Math.round(tss),
      ctl: Number(ctl.toFixed(1)),
      atl: Number(atl.toFixed(1)),
      tsb: tsbStart,
    });
  }

  const pmcSeries = fullPmc.slice(-42);
  const latestPmc = pmcSeries[pmcSeries.length - 1] ?? {
    date: todayIso,
    tss: 0,
    ctl: 0,
    atl: 0,
    tsb: 0,
  };
  const prev7Pmc = pmcSeries[Math.max(0, pmcSeries.length - 8)] ?? latestPmc;
  const endTsb = Number((latestPmc.ctl - latestPmc.atl).toFixed(1));
  const weeklyRampRate = Number((latestPmc.ctl - prev7Pmc.ctl).toFixed(1));

  // 28-day window counts
  const start28 = addDays(todayIso, -27);
  const activities28 = validActivities.filter(
    (a) => a.workoutDate >= start28 && a.workoutDate <= todayIso,
  );
  let ridesLast28d = 0;
  let totalMin28 = 0;
  for (const [dIso, mins] of dailyMin.entries()) {
    if (dIso >= start28 && dIso <= todayIso) {
      ridesLast28d += 1;
      totalMin28 += mins;
    }
  }
  const weeklyHoursLast28d = Number((totalMin28 / 60 / 4).toFixed(1));

  const historySpanDays = actDatesWithData.size > 0 ? Math.max(1, diffDays(earliestDate, todayIso) + 1) : 0;
  let confidenceLevel: DataConfidenceLevel = 'none';
  if (actDatesWithData.size === 0) {
    confidenceLevel = 'none';
  } else if (historySpanDays < 14 || ridesLast28d < 4) {
    confidenceLevel = 'early';
  } else if (historySpanDays < 28 || ridesLast28d < 8) {
    confidenceLevel = 'building';
  } else {
    confidenceLevel = 'high';
  }

  // Readiness gate
  const last3Days = [todayIso, addDays(todayIso, -1), addDays(todayIso, -2)];
  const recentFatigueVals = last3Days
    .map((d) => logs[makeLogKey(activeCycle.id, d)]?.fatigue)
    .filter((f): f is 1 | 2 | 3 | 4 | 5 => f !== undefined);
  const highFatigueCount = recentFatigueVals.filter((f) => f >= 4).length;
  const latestFatigue = recentFatigueVals[0];

  let readiness: ReadinessState = 'green';
  let readinessReasonVi = 'Nhịp tải và cảm giác chân đang cân bằng, sẵn sàng đạp theo kế hoạch.';
  let readinessReasonEn = 'Training load and leg freshness are balanced for your planned ride.';

  if (
    highFatigueCount >= 2 ||
    (confidenceLevel !== 'early' && confidenceLevel !== 'none' && endTsb < -30) ||
    (historySpanDays >= 21 && weeklyRampRate > 7)
  ) {
    readiness = 'red';
    readinessReasonVi =
      highFatigueCount >= 2
        ? 'Bạn báo mệt mức 4-5/5 liên tiếp gần đây. Cần chuyển Z1-Z2 nhẹ hoặc nghỉ phục hồi hôm nay.'
        : `Độ tươi (TSB ${endTsb}) đang âm sâu hoặc tăng tải nhanh (+${weeklyRampRate} TSS/ngày). Nên hạ tải ngay.`;
    readinessReasonEn =
      highFatigueCount >= 2
        ? 'Fatigue rated 4-5/5 repeatedly over recent days. Switch to easy Z1-Z2 or rest today.'
        : `Freshness (TSB ${endTsb}) or ramp rate (+${weeklyRampRate} TSS/d) is red-lined. Back off today.`;
  } else if (
    (latestFatigue !== undefined && latestFatigue >= 4) ||
    (confidenceLevel !== 'early' && confidenceLevel !== 'none' && endTsb < -20) ||
    (historySpanDays >= 21 && weeklyRampRate > 5.5)
  ) {
    readiness = 'yellow';
    readinessReasonVi =
      latestFatigue && latestFatigue >= 4
        ? 'Cơ thể đang báo mệt mức 4-5/5 hôm gần nhất. Tránh đẩy quá sức nếu cảm giác chân chưa hồi.'
        : `Tải tích luỹ đang cao (TSB ${endTsb}, tốc độ tăng +${weeklyRampRate}). Giữ đúng ngưỡng hoặc đổi sang Z2 nếu mệt.`;
    readinessReasonEn =
      latestFatigue && latestFatigue >= 4
        ? 'Recent fatigue rated 4-5/5. Hold intensity strictly or switch to steady Z2 if legs feel heavy.'
        : `Acute load is building fast (TSB ${endTsb}, ramp +${weeklyRampRate}). Keep easy days truly easy.`;
  }

  // Wellness recovery analysis (HRV RMSSD, Resting HR, Sleep duration vs 28d baseline)
  const validWellness = [...wellnessHistory]
    .filter((w) => w.date <= todayIso)
    .sort((a, b) => a.date.localeCompare(b.date));
  const latestWell = validWellness.length > 0 ? validWellness[validWellness.length - 1] : null;
  const wellBaseStart = addDays(todayIso, -28);
  const priorWellness = validWellness.filter(
    (w) => w.date >= wellBaseStart && latestWell && w.date < latestWell.date,
  );
  const hrvSamples = priorWellness
    .map((w) => w.hrvRmssd)
    .filter((v): v is number => typeof v === 'number' && v > 0);
  const rhrSamples = priorWellness
    .map((w) => w.restingHr)
    .filter((v): v is number => typeof v === 'number' && v > 25);

  const baselineHrv28d =
    hrvSamples.length >= 5
      ? Number((hrvSamples.reduce((s, v) => s + v, 0) / hrvSamples.length).toFixed(1))
      : null;
  const baselineRestingHr28d =
    rhrSamples.length >= 5
      ? Math.round(rhrSamples.reduce((s, v) => s + v, 0) / rhrSamples.length)
      : null;

  const latestHrv = latestWell?.hrvRmssd ?? null;
  const latestRestingHr = latestWell?.restingHr ?? null;
  const latestSleepHours =
    latestWell?.sleepSec && latestWell.sleepSec > 0
      ? Number((latestWell.sleepSec / 3600).toFixed(1))
      : null;

  const hrvDeltaPct =
    latestHrv !== null && baselineHrv28d !== null && baselineHrv28d > 0
      ? Math.round(((latestHrv - baselineHrv28d) / baselineHrv28d) * 100)
      : null;
  const rhrDeltaBpm =
    latestRestingHr !== null && baselineRestingHr28d !== null
      ? latestRestingHr - baselineRestingHr28d
      : null;

  let wellnessStatus: 'good' | 'caution' | 'alert' | 'no_data' = latestWell ? 'good' : 'no_data';
  if ((hrvDeltaPct !== null && hrvDeltaPct <= -20) || (rhrDeltaBpm !== null && rhrDeltaBpm >= 7)) {
    wellnessStatus = 'alert';
    if (readiness === 'yellow' || (latestFatigue !== undefined && latestFatigue >= 4)) {
      readiness = 'red';
    } else if (readiness === 'green') {
      readiness = 'yellow';
    }
    const detailVi =
      hrvDeltaPct !== null && hrvDeltaPct <= -20
        ? `HRV tụt ${hrvDeltaPct}% so với nền 28 ngày`
        : `HR nghỉ tăng +${rhrDeltaBpm} bpm so với nền 28 ngày`;
    const detailEn =
      hrvDeltaPct !== null && hrvDeltaPct <= -20
        ? `HRV dropped ${hrvDeltaPct}% below 28d baseline`
        : `Resting HR jumped +${rhrDeltaBpm} bpm over 28d baseline`;
    readinessReasonVi = `${detailVi}. Ưu tiên đạp nhẹ Z1-Z2 hoặc ngủ hồi phục hôm nay.`;
    readinessReasonEn = `${detailEn}. Favor easy Z1-Z2 spinning or extra sleep today.`;
  } else if (
    (hrvDeltaPct !== null && hrvDeltaPct <= -10) ||
    (rhrDeltaBpm !== null && rhrDeltaBpm >= 4) ||
    (latestSleepHours !== null && latestSleepHours < 6)
  ) {
    wellnessStatus = 'caution';
  }

  // 28-day TID
  let z1Sec = 0;
  let z2Sec = 0;
  let z3Sec = 0;
  for (const a of activities28) {
    if (a.physZoneSec && a.physZoneSec.z1 + a.physZoneSec.z2 + a.physZoneSec.z3 > 0) {
      z1Sec += a.physZoneSec.z1;
      z2Sec += a.physZoneSec.z2;
      z3Sec += a.physZoneSec.z3;
    } else if (a.intensityFactor && a.movingSec > 0) {
      if (a.intensityFactor <= 0.75) z1Sec += a.movingSec;
      else if (a.intensityFactor <= 1.05) z2Sec += a.movingSec;
      else z3Sec += a.movingSec;
    }
  }
  const totalTidSec = z1Sec + z2Sec + z3Sec;
  const z1Pct = totalTidSec > 0 ? Math.round((z1Sec / totalTidSec) * 100) : 0;
  const z2Pct = totalTidSec > 0 ? Math.round((z2Sec / totalTidSec) * 100) : 0;
  const z3Pct = totalTidSec > 0 ? Math.max(0, 100 - z1Pct - z2Pct) : 0;
  const targetModel = resolveEffectiveTidModel(
    profile.tidModel,
    activeCycle.type,
    profile.weeklyDays.length,
    plannedWeeklyMin,
  );
  const greyZoneTrapped =
    totalTidSec >= 4 * 3600 &&
    (targetModel === 'sweet_spot'
      ? z2Pct > 45 && z1Pct < 45
      : targetModel === 'polarized'
        ? z2Pct >= 22 && z1Pct < 72
        : z2Pct >= 28 && z1Pct < 68);

  // Durability (Pw:HR & EF over 42 days)
  const start42 = addDays(todayIso, -41);
  const decRides = validActivities
    .filter(
      (a) =>
        a.workoutDate >= start42 &&
        a.workoutDate <= todayIso &&
        a.aerobicDecouplingPct !== null &&
        a.aerobicDecouplingPct !== undefined,
    )
    .sort((a, b) => a.startTimeIso.localeCompare(b.startTimeIso));

  const latestDec = decRides.length > 0 ? decRides[decRides.length - 1] : null;
  const avgPwHrPct =
    decRides.length > 0
      ? Number(
          (
            decRides.reduce((s, r) => s + (r.aerobicDecouplingPct ?? 0), 0) /
            decRides.length
          ).toFixed(1),
        )
      : null;

  const efRides = validActivities
    .filter(
      (a) =>
        a.workoutDate >= start42 &&
        a.workoutDate <= todayIso &&
        a.efficiencyFactor !== null &&
        a.efficiencyFactor !== undefined &&
        (a.intensityFactor ?? 0.7) <= 0.85,
    )
    .sort((a, b) => a.startTimeIso.localeCompare(b.startTimeIso));
  const latestEf = efRides.length > 0 ? (efRides[efRides.length - 1].efficiencyFactor ?? null) : null;
  let efDeltaPct: number | null = null;
  if (efRides.length >= 2) {
    const firstEf = efRides[0].efficiencyFactor!;
    const lastEf = efRides[efRides.length - 1].efficiencyFactor!;
    if (firstEf > 0) {
      efDeltaPct = Number((((lastEf - firstEf) / firstEf) * 100).toFixed(1));
    }
  }

  let durabilityStatus: DiagnosticSummary['durability']['status'] = 'no_data';
  if (avgPwHrPct !== null) {
    if (avgPwHrPct < 5) durabilityStatus = 'strong';
    else if (avgPwHrPct <= 10) durabilityStatus = 'moderate';
    else durabilityStatus = 'gap';
  }

  // 90-day 4-point Power Profile
  const start90 = addDays(todayIso, -89);
  const powerRides90 = validActivities.filter(
    (a) =>
      a.workoutDate >= start90 &&
      a.workoutDate <= todayIso &&
      a.hasPowerMeter &&
      a.peaks,
  );
  const maxPeak = (pick: (a: RideActivity) => number | undefined): number | null => {
    let best = 0;
    for (const r of powerRides90) {
      const val = pick(r);
      if (val && val > best) best = val;
    }
    return best > 0 ? best : null;
  };
  const s5W = maxPeak((a) => a.peaks?.s5);
  const m1W = maxPeak((a) => a.peaks?.m1);
  const m5W = maxPeak((a) => a.peaks?.m5);
  const m20W = maxPeak((a) => a.peaks?.m20);

  const wKg = (w: number | null) =>
    w !== null && currentWeightKg > 0 ? Number((w / currentWeightKg).toFixed(2)) : null;

  const impliedFtp92 = m20W ? Math.round(m20W * 0.92) : null;
  const refFtp = latestFtp ?? impliedFtp92;
  const fractionalUtilization =
    refFtp && m5W && m5W > 0 ? Number((refFtp / m5W).toFixed(2)) : null;

  let phenotype: RiderPhenotype = 'unknown';
  if (fractionalUtilization !== null) {
    if (fractionalUtilization < 0.75) phenotype = 'puncheur_sprinter';
    else if (fractionalUtilization > 0.84) phenotype = 'diesel_tt';
    else phenotype = 'all_rounder';
  }

  const ftpCalibrationDeltaPct =
    latestFtp && impliedFtp92
      ? Number((((impliedFtp92 - latestFtp) / latestFtp) * 100).toFixed(1))
      : null;

  // Build ranked Gaps ("What am I missing & what do I need?")
  const gaps: DiagnosticGap[] = [];

  if (confidenceLevel === 'none' || confidenceLevel === 'early') {
    gaps.push({
      id: 'need_data',
      severity: 'medium',
      pillar: 'data',
      titleVi:
        confidenceLevel === 'none'
          ? 'Chưa đủ dữ liệu để chẩn đoán thể lực'
          : `Mới có ${ridesLast28d} buổi trong 28 ngày gần nhất`,
      titleEn:
        confidenceLevel === 'none'
          ? 'Not enough ride telemetry to diagnose limiters'
          : `Only ${ridesLast28d} ride(s) in the last 28 days`,
      reasonVi:
        'Chỉ số nền tảng (CTL 42 ngày), phân bố 3 vùng và độ trôi nhịp tim cần tối thiểu 14–28 ngày dữ liệu từ Power/HR thật để tránh kết luận sai.',
      reasonEn:
        '42-day CTL, 3-zone intensity balance, and Pw:HR decoupling need at least 14-28 days of real ride streams to avoid noisy guesses.',
      actionVi: 'Nhập file .FIT / .TCX / .GPX (Magene, Garmin, MyWhoosh, Zwift) hoặc đồng bộ Strava trong Cài đặt.',
      actionEn: 'Import .FIT / .TCX / .GPX ride files or connect Strava in Settings.',
      actionKind: 'import_data',
    });
  }

  if (readiness !== 'green') {
    gaps.push({
      id: 'readiness_gate',
      severity: readiness === 'red' ? 'high' : 'medium',
      pillar: 'readiness',
      titleVi:
        readiness === 'red'
          ? 'Cơ thể đang quá tải, cần giảm nhịp ngay'
          : 'Mệt mỏi tích luỹ đang nhích cao',
      titleEn:
        readiness === 'red'
          ? 'High fatigue load: back off today'
          : 'Fatigue is climbing: monitor recovery',
      reasonVi: readinessReasonVi,
      reasonEn: readinessReasonEn,
      actionVi: 'Vào tab Hôm nay đổi buổi sang Z2 nhẹ hoặc hoán đổi sang ngày nghỉ.',
      actionEn: 'Open Today and switch the session to easy Z2 or swap to a rest day.',
      actionKind: 'go_today',
    });
  }

  if (durabilityStatus === 'gap' || durabilityStatus === 'moderate') {
    gaps.push({
      id: 'aerobic_durability',
      severity: durabilityStatus === 'gap' ? 'high' : 'medium',
      pillar: 'durability',
      titleVi: `Độ trôi nhịp tim Pw:HR ${avgPwHrPct}% (${durabilityStatus === 'gap' ? 'hụt nền hiếu khí' : 'chớm mỏi cuối buổi'})`,
      titleEn: `Aerobic decoupling Pw:HR at ${avgPwHrPct}% (${durabilityStatus === 'gap' ? 'endurance limiter' : 'moderate late-ride drift'})`,
      reasonVi:
        'Mốc bền chuẩn dưới 5% trên buổi Z2 đều từ 60 phút. Lưu ý ở khí hậu nóng ẩm (>28°C) hoặc đạp trong nhà thiếu quạt, trôi tim có thể do mất nước hơn là yếu nền.',
      reasonEn:
        'Solid base durability holds Pw:HR below 5% on steady 60+ min Z2 rides. In hot/humid weather or low indoor airflow, verify hydration and cooling first.',
      actionVi: 'Ưu tiên thêm 1 buổi Z2 đều 60–90 phút/tuần và kiểm tra 2 bình nước + quạt gió.',
      actionEn: 'Keep easy rides steady in Z2 (60-90m+) and check cooling airflow and hydration.',
      actionKind: 'go_today',
    });
  }

  if (greyZoneTrapped) {
    gaps.push({
      id: 'grey_zone_trap',
      severity: 'high',
      pillar: 'tid',
      titleVi: `Kẹt "Vùng Xám": ${z2Pct}% thời lượng nằm ở Tempo / Sub-Threshold`,
      titleEn: `Grey-Zone Trap: ${z2Pct}% of time spent in Tempo / Sub-Threshold`,
      reasonVi: `Tỷ lệ Z1-Z2 nhẹ hiện chỉ đạt ${z1Pct}% (chuẩn mục tiêu >=70–75%). Đạp quá gắt vào ngày nhẹ làm tích mệt mỏi mà không đẩy được trần VO2max.`,
      reasonEn: `Easy Z1-Z2 share is only ${z1Pct}% (target >=70-75%). Pushing too hard on easy days adds fatigue without raising your aerobic ceiling.`,
      actionVi: 'Giữ chặt ngày Z2 dưới 75% FTP (nói chuyện trọn câu) và dồn sức đúng 1–2 buổi bài nặng/tuần.',
      actionEn: 'Cap easy rides strictly below 75% FTP and save effort for 1-2 dedicated key workouts.',
      actionKind: 'go_zones',
    });
  }

  if (phenotype === 'puncheur_sprinter' && fractionalUtilization !== null) {
    gaps.push({
      id: 'limiter_threshold',
      severity: 'medium',
      pillar: 'power_profile',
      titleVi: `Trần VO2max 5p tốt nhưng hụt sức bền ngưỡng (${Math.round(fractionalUtilization * 100)}% công suất 5p)`,
      titleEn: `Strong 5m VO2max ceiling, lagging Threshold stamina (${Math.round(fractionalUtilization * 100)}% of 5m)`,
      reasonVi:
        'Công suất ngưỡng FTP dưới 75% mức 5 phút cho thấy khả năng bứt phá ngắn khoẻ hơn sức giữ tốc độ đường dài.',
      reasonEn:
        'FTP below 75% of 5-min power points to strong short surges but shorter Time-to-Exhaustion at threshold.',
      actionVi: 'Tập trung chuỗi Sweet Spot (88–94% FTP) và Threshold tăng thời lượng giữ lực liên tục.',
      actionEn: 'Prioritize Sweet Spot (88-94% FTP) and Threshold time-in-zone progressions.',
      actionKind: 'go_today',
    });
  } else if (phenotype === 'diesel_tt' && fractionalUtilization !== null) {
    gaps.push({
      id: 'limiter_vo2max',
      severity: 'medium',
      pillar: 'power_profile',
      titleVi: `Ngưỡng FTP chạm trần 5p (${Math.round(fractionalUtilization * 100)}%): cần mở trần VO2max`,
      titleEn: `FTP pushing close to 5m ceiling (${Math.round(fractionalUtilization * 100)}%): raise VO2max`,
      reasonVi:
        'Khi FTP đã vượt 84% mức 5 phút, trần hấp thụ oxy tối đa đang chặn ngưỡng kéo FTP đi tiếp.',
      reasonEn:
        'When FTP reaches >84% of 5-min power, your aerobic ceiling caps further threshold gains.',
      actionVi: 'Chuyển sang các tổ VO2max (4×4m hoặc 30/15s ở 110–118% FTP) ở giai đoạn Build.',
      actionEn: 'Introduce VO2max intervals (4x4m or 30/15s at 110-118% FTP) during Build weeks.',
      actionKind: 'go_today',
    });
  }

  if (
    ftpCalibrationDeltaPct !== null &&
    Math.abs(ftpCalibrationDeltaPct) >= 8 &&
    m20W !== null
  ) {
    const dirHigher = ftpCalibrationDeltaPct > 0;
    gaps.push({
      id: 'ftp_calibration',
      severity: 'medium',
      pillar: 'calibration',
      titleVi: dirHigher
        ? `FTP thực tế từ file .FIT cao hơn mốc đang cài (~${impliedFtp92} W)`
        : `FTP đang đặt (${latestFtp} W) cao hơn công suất 20p gần nhất (~${impliedFtp92} W)`,
      titleEn: dirHigher
        ? `Recent 20m .FIT peak points to higher FTP (~${impliedFtp92} W)`
        : `Stored FTP (${latestFtp} W) sits above recent 20m effort (~${impliedFtp92} W)`,
      reasonVi:
        'Lưu ý sai 4% FTP làm lệch >8% TSS, và bài test ngắn ở người tập phong trào thường quy đổi sát ở mức 0.88–0.92 × công suất 20 phút.',
      reasonEn:
        'A 4% FTP error skews TSS by >8%. For amateurs, 0.90-0.92x 20m power is often safer than 0.95x.',
      actionVi: 'Kiểm tra lại mốc FTP hoặc tách riêng Indoor FTP trong tab Vùng tập.',
      actionEn: 'Review your FTP and optional Indoor FTP in the Zones tab.',
      actionKind: 'go_zones',
    });
  }

  if (
    confidenceLevel === 'high' &&
    plannedWeeklyHours > 0 &&
    weeklyHoursLast28d < plannedWeeklyHours * 0.7
  ) {
    gaps.push({
      id: 'volume_consistency',
      severity: 'medium',
      pillar: 'volume',
      titleVi: `Thời lượng thực tế 4 tuần qua (${weeklyHoursLast28d}h/tuần) thấp hơn mục tiêu (${plannedWeeklyHours}h)`,
      titleEn: `4-week ride volume (${weeklyHoursLast28d}h/wk) trails plan (${plannedWeeklyHours}h/wk)`,
      reasonVi:
        'Thiếu giờ đạp đều là nguyên nhân số 1 khiến nền sức bền chậm lên dù các bài interval nặng vẫn đủ.',
      reasonEn:
        'Consistent weekly saddle hours drive mitochondrial endurance gains more than occasional hard sessions.',
      actionVi: 'Giảm bớt mục tiêu ngày thường xuống 45 phút hoặc dùng nút Rút gọn 30p khi bận.',
      actionEn: 'Adjust your weekday time cap or use Quick 30m overrides to protect weekly consistency.',
      actionKind: 'go_today',
    });
  }

  if (gaps.length === 0) {
    gaps.push({
      id: 'all_balanced',
      severity: 'ok',
      pillar: 'durability',
      titleVi: 'Cấu trúc tập luyện và hồi phục đang cân bằng tốt',
      titleEn: 'Training distribution and durability look balanced',
      reasonVi: `Tỷ lệ dễ/nặng (${z1Pct}% Z1-Z2), độ tươi TSB (${endTsb}) và tải tích luỹ CTL (${latestPmc.ctl}) đang đi đúng quỹ đạo.`,
      reasonEn: `Easy/hard balance (${z1Pct}% Z1-Z2), TSB freshness (${endTsb}), and CTL (${latestPmc.ctl}) are tracking cleanly.`,
      actionVi: 'Tiếp tục bám sát thang tăng tải từng tuần và kiểm tra lại FTP ở tuần mốc.',
      actionEn: 'Keep executing weekly progressions and re-test threshold at scheduled checkpoints.',
      actionKind: 'none',
    });
  }

  const severityOrder: Record<GapSeverity, number> = { high: 0, medium: 1, ok: 2 };
  gaps.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  // Adaptive 2:1 deload recommendation combining Masters/Female signals with fatigue, missed rides & HRV/RHR
  const start14 = addDays(todayIso, -13);
  let highFatigueDays14d = 0;
  for (const log of Object.values(logs)) {
    if (
      log.workoutDate >= start14 &&
      log.workoutDate <= todayIso &&
      log.fatigue !== undefined &&
      log.fatigue >= 4
    ) {
      highFatigueDays14d += 1;
    }
  }
  let missedPlannedRides14d = 0;
  for (const [dIso, dPlan] of plannedByDate.entries()) {
    if (
      dPlan.type !== 'rest' &&
      dIso >= start14 &&
      dIso < todayIso &&
      !actDatesWithData.has(dIso)
    ) {
      missedPlannedRides14d += 1;
    }
  }
  const wellnessAlertActive = wellnessStatus === 'alert' || wellnessStatus === 'caution';
  const refYear = Number(todayIso.slice(0, 4));
  const age = calcAgeFromBirthYear(profile.birthYear, Number.isFinite(refYear) ? refYear : undefined);
  const canSuggest =
    profile.deloadCadence === '3:1' &&
    (!profile.dismissedTwoToOneUntil || todayIso > profile.dismissedTwoToOneUntil);
  const isMasters50 = age >= 50;
  const isMasters40OrFemale = age >= 40 || profile.gender === 'female';
  const shouldSuggestTwoToOne =
    canSuggest &&
    ((isMasters50 && (highFatigueDays14d >= 1 || missedPlannedRides14d >= 2 || wellnessAlertActive)) ||
      (isMasters40OrFemale &&
        (highFatigueDays14d >= 2 ||
          missedPlannedRides14d >= 2 ||
          (highFatigueDays14d >= 1 && wellnessAlertActive))) ||
      highFatigueDays14d >= 3 ||
      (highFatigueDays14d >= 2 && missedPlannedRides14d >= 2));

  const reasonsVi: string[] = [];
  const reasonsEn: string[] = [];
  if (age >= 40) {
    reasonsVi.push(`Nhóm Masters ${age} tuổi hồi phục chậm hơn sau 3 tuần tải liên tiếp.`);
    reasonsEn.push(`Masters age ${age} clears fatigue better on 2-week loading waves.`);
  }
  if (profile.gender === 'female') {
    reasonsVi.push('Chu kỳ sinh lý nữ nhạy cảm hơn với khối tải 3:1 kéo dài.');
    reasonsEn.push('Female recovery balance responds better to 2:1 deload pacing under load.');
  }
  if (highFatigueDays14d > 0) {
    reasonsVi.push(`Ghi nhận ${highFatigueDays14d} buổi mệt mức 4-5/5 trong 14 ngày qua.`);
    reasonsEn.push(`${highFatigueDays14d} high-fatigue day(s) (4-5/5) logged in last 14 days.`);
  }
  if (missedPlannedRides14d > 0) {
    reasonsVi.push(`Lỡ ${missedPlannedRides14d} buổi đạp theo lịch trong 14 ngày gần đây.`);
    reasonsEn.push(`${missedPlannedRides14d} planned ride(s) missed in the last 14 days.`);
  }
  if (wellnessAlertActive) {
    reasonsVi.push('Chỉ số HRV / HR nghỉ cảnh báo cơ thể đang cần xả tải sớm.');
    reasonsEn.push('HRV / resting HR recovery alert active.');
  }

  const deloadRecommendation: DeloadRecommendation = {
    shouldSuggestTwoToOne,
    severity:
      (isMasters50 && highFatigueDays14d >= 2) ||
      highFatigueDays14d >= 3 ||
      wellnessStatus === 'alert' ||
      (highFatigueDays14d >= 2 && missedPlannedRides14d >= 2)
        ? 'high'
        : 'info',
    reasonsVi,
    reasonsEn,
    highFatigueDays14d,
    missedPlannedRides14d,
    wellnessAlertActive,
  };

  return {
    confidenceLevel,
    historySpanDays,
    ridesLast28d,
    weeklyHoursLast28d,
    plannedWeeklyHours,
    readiness,
    readinessReasonVi,
    readinessReasonEn,
    pmcSeries,
    ctl: latestPmc.ctl,
    atl: latestPmc.atl,
    tsb: endTsb,
    weeklyRampRate,
    tid: {
      z1Pct,
      z2Pct,
      z3Pct,
      totalMin: Math.round(totalTidSec / 60),
      greyZoneTrapped,
      targetModel,
    },
    durability: {
      status: durabilityStatus,
      latestPwHrPct: latestDec?.aerobicDecouplingPct ?? null,
      avgPwHrPct,
      latestEf,
      efDeltaPct,
      eligibleRides: decRides.length,
    },
    powerProfile: {
      s5W,
      m1W,
      m5W,
      m20W,
      s5WKg: wKg(s5W),
      m1WKg: wKg(m1W),
      m5WKg: wKg(m5W),
      m20WKg: wKg(m20W),
      fractionalUtilization,
      phenotype,
      ftpCalibrationDeltaPct,
      impliedFtp92,
    },
    wellness: {
      latestDate: latestWell?.date ?? null,
      latestHrv,
      baselineHrv28d,
      hrvDeltaPct,
      latestRestingHr,
      baselineRestingHr28d,
      rhrDeltaBpm,
      latestSleepHours,
      status: wellnessStatus,
    },
    deloadRecommendation,
    gaps: gaps.slice(0, 3),
  };
}
