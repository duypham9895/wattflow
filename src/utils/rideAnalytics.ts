import type {
  PhysZoneSeconds,
  PowerPeakSnapshot,
  PowerZoneId,
  RideActivity,
  UserProfile,
} from '../types/wattflow';
import { resolveHrZones } from './physiology';

export function computeNormalizedPower(watts1Hz: number[]): number | null {
  const validCount = watts1Hz.length;
  if (validCount < 30) return null;

  let rollingSum = 0;
  let fourthSum = 0;
  let sampleCount = 0;

  for (let i = 0; i < validCount; i += 1) {
    const w = Math.max(0, Number.isFinite(watts1Hz[i]) ? watts1Hz[i] : 0);
    rollingSum += w;
    if (i >= 30) {
      const prev = Math.max(0, Number.isFinite(watts1Hz[i - 30]) ? watts1Hz[i - 30] : 0);
      rollingSum -= prev;
    }
    if (i >= 29) {
      const mean30 = rollingSum / 30;
      fourthSum += Math.pow(mean30, 4);
      sampleCount += 1;
    }
  }

  if (sampleCount === 0) return null;
  return Math.round(Math.pow(fourthSum / sampleCount, 0.25));
}

function bestWindowAvg(values: number[], windowSec: number): number | undefined {
  if (values.length < windowSec || windowSec <= 0) return undefined;
  let sum = 0;
  let best = 0;
  for (let i = 0; i < values.length; i += 1) {
    const v = Math.max(0, Number.isFinite(values[i]) ? values[i] : 0);
    sum += v;
    if (i >= windowSec) {
      const drop = Math.max(0, Number.isFinite(values[i - windowSec]) ? values[i - windowSec] : 0);
      sum -= drop;
    }
    if (i >= windowSec - 1) {
      const avg = sum / windowSec;
      if (avg > best) best = avg;
    }
  }
  return best > 0 ? Math.round(best) : undefined;
}

export function computePowerPeaks(watts1Hz: number[]): PowerPeakSnapshot {
  return {
    s5: bestWindowAvg(watts1Hz, 5),
    s15: bestWindowAvg(watts1Hz, 15),
    m1: bestWindowAvg(watts1Hz, 60),
    m5: bestWindowAvg(watts1Hz, 300),
    m20: bestWindowAvg(watts1Hz, 1200),
  };
}

export function computePowerZoneSeconds(
  watts1Hz: number[],
  ftpWatts: number,
): {
  powerZoneSec: Partial<Record<PowerZoneId, number>>;
  physZoneSec: PhysZoneSeconds;
} {
  const powerZoneSec: Partial<Record<PowerZoneId, number>> = {
    Z1: 0,
    Z2: 0,
    Z3: 0,
    SS: 0,
    Z4: 0,
    Z5: 0,
    Z6: 0,
    Z7: 0,
  };
  const physZoneSec: PhysZoneSeconds = { z1: 0, z2: 0, z3: 0 };
  if (ftpWatts <= 0 || watts1Hz.length === 0) {
    return { powerZoneSec, physZoneSec };
  }

  for (let i = 0; i < watts1Hz.length; i += 1) {
    const w = watts1Hz[i];
    if (!Number.isFinite(w) || w < 0) continue;
    const pct = (w / ftpWatts) * 100;

    if (pct <= 55) {
      powerZoneSec.Z1 = (powerZoneSec.Z1 ?? 0) + 1;
      physZoneSec.z1 += 1;
    } else if (pct <= 75) {
      powerZoneSec.Z2 = (powerZoneSec.Z2 ?? 0) + 1;
      physZoneSec.z1 += 1;
    } else if (pct <= 87) {
      powerZoneSec.Z3 = (powerZoneSec.Z3 ?? 0) + 1;
      physZoneSec.z2 += 1;
    } else if (pct <= 94) {
      powerZoneSec.SS = (powerZoneSec.SS ?? 0) + 1;
      physZoneSec.z2 += 1;
    } else if (pct <= 105) {
      powerZoneSec.Z4 = (powerZoneSec.Z4 ?? 0) + 1;
      physZoneSec.z2 += 1;
    } else if (pct <= 120) {
      powerZoneSec.Z5 = (powerZoneSec.Z5 ?? 0) + 1;
      physZoneSec.z3 += 1;
    } else if (pct <= 150) {
      powerZoneSec.Z6 = (powerZoneSec.Z6 ?? 0) + 1;
      physZoneSec.z3 += 1;
    } else {
      powerZoneSec.Z7 = (powerZoneSec.Z7 ?? 0) + 1;
      physZoneSec.z3 += 1;
    }
  }

  return { powerZoneSec, physZoneSec };
}

export function computeHrZoneSeconds(
  hr1Hz: number[],
  profile: UserProfile,
): PhysZoneSeconds {
  const { zones } = resolveHrZones(profile);
  const z2Max = zones.find((z) => z.id === 'Z2')?.maxBpm ?? Math.round(profile.maxHr * 0.72);
  const z4Max = zones.find((z) => z.id === 'Z4')?.maxBpm ?? Math.round(profile.maxHr * 0.9);
  const phys: PhysZoneSeconds = { z1: 0, z2: 0, z3: 0 };

  for (let i = 0; i < hr1Hz.length; i += 1) {
    const hr = hr1Hz[i];
    if (!Number.isFinite(hr) || hr <= 35) continue;
    if (hr <= z2Max) phys.z1 += 1;
    else if (hr <= z4Max) phys.z2 += 1;
    else phys.z3 += 1;
  }
  return phys;
}

function avgValid(arr: number[]): number | null {
  let sum = 0;
  let cnt = 0;
  for (let i = 0; i < arr.length; i += 1) {
    const v = arr[i];
    if (Number.isFinite(v) && v > 0) {
      sum += v;
      cnt += 1;
    }
  }
  return cnt > 0 ? sum / cnt : null;
}

export function computeAerobicDecoupling(
  watts1Hz: number[],
  hr1Hz: number[],
  ftpWatts?: number | null,
): {
  efficiencyFactor: number | null;
  aerobicDecouplingPct: number | null;
  variabilityIndex: number | null;
} {
  const len = Math.min(watts1Hz.length, hr1Hz.length);
  if (len < 1800) {
    const npAll = computeNormalizedPower(watts1Hz);
    const hrAll = avgValid(hr1Hz);
    const apAll = avgValid(watts1Hz);
    return {
      efficiencyFactor:
        npAll !== null && hrAll !== null && hrAll > 40
          ? Number((npAll / hrAll).toFixed(2))
          : null,
      aerobicDecouplingPct: null,
      variabilityIndex:
        npAll !== null && apAll !== null && apAll > 10
          ? Number((npAll / apAll).toFixed(2))
          : null,
    };
  }

  // Overall EF and VI on whole ride
  const npWhole = computeNormalizedPower(watts1Hz.slice(0, len));
  const apWhole = avgValid(watts1Hz.slice(0, len));
  const hrWhole = avgValid(hr1Hz.slice(0, len));
  const efficiencyFactor =
    npWhole !== null && hrWhole !== null && hrWhole > 40
      ? Number((npWhole / hrWhole).toFixed(2))
      : null;
  const variabilityIndex =
    npWhole !== null && apWhole !== null && apWhole > 10
      ? Number((npWhole / apWhole).toFixed(2))
      : null;

  // Exclude 10m warmup & 5m cooldown when ride >= 45m for Pw:HR steady-block gate
  const trimStart = len >= 2700 ? 600 : 0;
  const trimEnd = len >= 2700 ? len - 300 : len;
  const blockLen = trimEnd - trimStart;
  if (blockLen < 2400) {
    return { efficiencyFactor, aerobicDecouplingPct: null, variabilityIndex };
  }

  const blockWatts = watts1Hz.slice(trimStart, trimEnd);
  const blockHr = hr1Hz.slice(trimStart, trimEnd);
  const npBlock = computeNormalizedPower(blockWatts);
  const apBlock = avgValid(blockWatts);
  const blockVi = npBlock && apBlock && apBlock > 10 ? npBlock / apBlock : 99;
  const blockIf =
    npBlock && ftpWatts && ftpWatts > 50 ? npBlock / ftpWatts : null;

  // Eligibility gate: steady (VI <= 1.08) and mostly aerobic (IF <= 0.85 if FTP known)
  if (blockVi > 1.08 || (blockIf !== null && blockIf > 0.85)) {
    return { efficiencyFactor, aerobicDecouplingPct: null, variabilityIndex };
  }

  const mid = Math.floor(blockLen / 2);
  const np1 = computeNormalizedPower(blockWatts.slice(0, mid));
  const np2 = computeNormalizedPower(blockWatts.slice(mid));
  const hr1 = avgValid(blockHr.slice(0, mid));
  const hr2 = avgValid(blockHr.slice(mid));

  if (!np1 || !np2 || !hr1 || !hr2 || hr1 <= 40 || hr2 <= 40) {
    return { efficiencyFactor, aerobicDecouplingPct: null, variabilityIndex };
  }

  const ef1 = np1 / hr1;
  const ef2 = np2 / hr2;
  if (ef1 <= 0) {
    return { efficiencyFactor, aerobicDecouplingPct: null, variabilityIndex };
  }

  const pwHr = Number((((ef1 - ef2) / ef1) * 100).toFixed(1));
  return {
    efficiencyFactor,
    aerobicDecouplingPct: pwHr,
    variabilityIndex,
  };
}

export function computePowerTss(
  durationSec: number,
  normalizedPower: number,
  ftpWatts: number,
): { intensityFactor: number; tss: number } {
  if (ftpWatts <= 0 || normalizedPower <= 0 || durationSec <= 0) {
    return { intensityFactor: 0, tss: 0 };
  }
  const intensityFactor = Number((normalizedPower / ftpWatts).toFixed(2));
  const rawIf = normalizedPower / ftpWatts;
  const tss = Math.round(((durationSec * normalizedPower * rawIf) / (ftpWatts * 3600)) * 100);
  return { intensityFactor, tss };
}

/**
 * Banister TRIMP normalized to 100 TSS-equivalent for 60 min steady at LTHR
 * (or 0.85 HRR when LTHR is unset).
 */
export function computeBanisterTrimpTssEquiv(params: {
  durationMin: number;
  avgHr: number;
  restingHr: number | null;
  maxHr: number;
  lthr: number | null;
  gender: 'male' | 'female';
}): number {
  const safeMax = Math.max(120, Math.min(230, params.maxHr || 190));
  const safeRest =
    params.restingHr && params.restingHr >= 32 && params.restingHr <= safeMax - 40
      ? params.restingHr
      : 60;
  const denom = Math.max(30, safeMax - safeRest);
  const hrr = Math.max(0.05, Math.min(1.05, (params.avgHr - safeRest) / denom));

  const a = params.gender === 'female' ? 0.86 : 0.64;
  const b = params.gender === 'female' ? 1.67 : 1.92;
  const rawTrimp = params.durationMin * hrr * a * Math.exp(b * hrr);

  const lthrTarget =
    params.lthr && params.lthr >= 100 && params.lthr <= safeMax
      ? params.lthr
      : safeRest + denom * 0.85;
  const lthrHrr = Math.max(0.4, Math.min(1.0, (lthrTarget - safeRest) / denom));
  const ref60MinTrimp = 60 * lthrHrr * a * Math.exp(b * lthrHrr);
  if (ref60MinTrimp <= 0) return 0;

  return Math.max(1, Math.round((rawTrimp / ref60MinTrimp) * 100));
}

function sourceRichnessScore(a: RideActivity): number {
  let score = 0;
  if (a.source === 'fit_file') score += 50;
  else if (a.source === 'garmin') score += 42;
  else if (a.source === 'wahoo') score += 40;
  else if (a.source === 'intervals') score += 38;
  else if (a.source === 'tcx_file') score += 35;
  else if (a.source === 'gpx_file') score += 20;
  else if (a.source === 'strava') score += 10;

  if (a.hasPowerMeter) score += 25;
  if (a.peaks && (a.peaks.m5 || a.peaks.m20)) score += 20;
  if (a.aerobicDecouplingPct !== null && a.aerobicDecouplingPct !== undefined) score += 10;
  if (a.physZoneSec) score += 10;
  return score;
}

export function isSameRideWindow(a: RideActivity, b: RideActivity): boolean {
  if (a.externalId && b.externalId && a.externalId === b.externalId) return true;
  if (a.workoutDate !== b.workoutDate) return false;
  const tA = Date.parse(a.startTimeIso);
  const tB = Date.parse(b.startTimeIso);
  if (Number.isFinite(tA) && Number.isFinite(tB)) {
    const startDiffSec = Math.abs(tA - tB) / 1000;
    const maxDur = Math.max(a.durationSec, b.durationSec, 60);
    const durRatioDiff = Math.abs(a.durationSec - b.durationSec) / maxDur;
    if (startDiffSec <= 180 && durRatioDiff <= 0.18) {
      return true;
    }
  }
  return false;
}

export function deduplicateActivities(
  existing: RideActivity[],
  incoming: RideActivity[],
): {
  merged: RideActivity[];
  addedCount: number;
  replacedCount: number;
  skippedDuplicates: number;
} {
  const list = [...existing];
  let addedCount = 0;
  let replacedCount = 0;
  let skippedDuplicates = 0;

  for (const item of incoming) {
    const dupIdx = list.findIndex((cur) => isSameRideWindow(cur, item));
    if (dupIdx === -1) {
      list.push(item);
      addedCount += 1;
      continue;
    }
    const existingScore = sourceRichnessScore(list[dupIdx]);
    const incomingScore = sourceRichnessScore(item);
    if (incomingScore > existingScore) {
      list[dupIdx] = {
        ...item,
        id: list[dupIdx].id,
      };
      replacedCount += 1;
    } else {
      skippedDuplicates += 1;
    }
  }

  list.sort((a, b) => b.startTimeIso.localeCompare(a.startTimeIso));
  return {
    merged: list,
    addedCount,
    replacedCount,
    skippedDuplicates,
  };
}
