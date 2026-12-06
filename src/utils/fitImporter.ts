import type {
  RideActivity,
  RideActivitySource,
  UserProfile,
} from '../types/wattflow';
import { getTodayVN, VN_TIMEZONE } from './dates';
import {
  computeAerobicDecoupling,
  computeBanisterTrimpTssEquiv,
  computeHrZoneSeconds,
  computeNormalizedPower,
  computePowerPeaks,
  computePowerTss,
  computePowerZoneSeconds,
} from './rideAnalytics';

interface RawSamplePoint {
  timeMs: number;
  watts?: number;
  hr?: number;
  cadence?: number;
  altitudeM?: number;
  lat?: number;
  lon?: number;
  distanceM?: number;
}

function toVnIsoDate(isoOrDate: Date | string): string {
  const dt = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (!Number.isFinite(dt.getTime())) return getTodayVN();
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: VN_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(dt);
}

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function resampleTo1Hz(points: RawSamplePoint[]): {
  watts1Hz: number[];
  hr1Hz: number[];
  cadences: number[];
  hasPowerSamples: boolean;
  hasHrSamples: boolean;
  movingSec: number;
  elevationGainM: number;
  distanceKm: number | null;
} {
  if (points.length === 0) {
    return {
      watts1Hz: [],
      hr1Hz: [],
      cadences: [],
      hasPowerSamples: false,
      hasHrSamples: false,
      movingSec: 0,
      elevationGainM: 0,
      distanceKm: null,
    };
  }

  const sorted = [...points].sort((a, b) => a.timeMs - b.timeMs);
  const watts1Hz: number[] = [];
  const hr1Hz: number[] = [];
  const cadences: number[] = [];
  let hasPowerSamples = false;
  let hasHrSamples = false;
  let movingSec = 0;
  let elevationGainM = 0;
  let maxDistM = 0;
  let geoDistM = 0;
  let prevAlt: number | undefined;
  let prevLat: number | undefined;
  let prevLon: number | undefined;

  for (let i = 0; i < sorted.length; i += 1) {
    const p = sorted[i];
    if (p.watts !== undefined && Number.isFinite(p.watts) && p.watts >= 0) {
      if (p.watts > 0) hasPowerSamples = true;
    }
    if (p.hr !== undefined && Number.isFinite(p.hr) && p.hr > 35) {
      hasHrSamples = true;
    }
    if (p.cadence !== undefined && Number.isFinite(p.cadence) && p.cadence > 0) {
      cadences.push(p.cadence);
    }
    if (p.distanceM !== undefined && Number.isFinite(p.distanceM) && p.distanceM > maxDistM) {
      maxDistM = p.distanceM;
    }
    if (p.lat !== undefined && p.lon !== undefined && prevLat !== undefined && prevLon !== undefined) {
      geoDistM += haversineMeters(prevLat, prevLon, p.lat, p.lon);
    }
    if (p.lat !== undefined && p.lon !== undefined) {
      prevLat = p.lat;
      prevLon = p.lon;
    }
    if (p.altitudeM !== undefined && Number.isFinite(p.altitudeM)) {
      if (prevAlt !== undefined && p.altitudeM - prevAlt > 0.4) {
        elevationGainM += p.altitudeM - prevAlt;
      }
      prevAlt = p.altitudeM;
    }

    const next = sorted[i + 1];
    const dtSec = next
      ? Math.max(1, Math.round((next.timeMs - p.timeMs) / 1000))
      : 1;
    // Cap large auto-pause gaps so a coffee stop does not add synthetic hours
    const fillSec = Math.min(10, dtSec);
    movingSec += fillSec;

    const wVal = p.watts !== undefined && Number.isFinite(p.watts) ? Math.max(0, p.watts) : 0;
    const hVal = p.hr !== undefined && Number.isFinite(p.hr) && p.hr > 35 ? p.hr : 0;

    for (let s = 0; s < fillSec; s += 1) {
      watts1Hz.push(wVal);
      hr1Hz.push(hVal);
    }
  }

  const finalDistM = maxDistM > 50 ? maxDistM : geoDistM > 50 ? geoDistM : 0;
  return {
    watts1Hz,
    hr1Hz,
    cadences,
    hasPowerSamples,
    hasHrSamples,
    movingSec,
    elevationGainM: Math.round(elevationGainM),
    distanceKm: finalDistM > 0 ? Number((finalDistM / 1000).toFixed(2)) : null,
  };
}

function finalizeActivityFromStreams(params: {
  source: RideActivitySource;
  fileName: string;
  startTimeIso: string;
  isIndoor: boolean;
  points: RawSamplePoint[];
  sessionOverrides?: {
    durationSec?: number;
    movingSec?: number;
    distanceKm?: number | null;
    elevationGainM?: number | null;
    avgWatts?: number | null;
    normalizedPower?: number | null;
    maxWatts?: number | null;
    avgHr?: number | null;
    maxHr?: number | null;
    avgCadence?: number | null;
    kilojoules?: number | null;
  };
  profile: UserProfile;
  latestFtp: number | null;
}): RideActivity {
  const {
    source,
    fileName,
    startTimeIso,
    isIndoor,
    points,
    sessionOverrides,
    profile,
    latestFtp,
  } = params;

  const stream = resampleTo1Hz(points);
  const movingSec = sessionOverrides?.movingSec || stream.movingSec || sessionOverrides?.durationSec || 0;
  const durationSec = sessionOverrides?.durationSec || movingSec;
  const workoutDate = toVnIsoDate(startTimeIso);

  const hasPowerMeter =
    stream.hasPowerSamples ||
    Boolean(sessionOverrides?.avgWatts && sessionOverrides.avgWatts > 0);

  const effectiveFtp =
    isIndoor && profile.rideMode === 'hybrid' && profile.indoorFtp && profile.indoorFtp >= 50
      ? profile.indoorFtp
      : latestFtp;

  let avgWatts: number | null = sessionOverrides?.avgWatts ?? null;
  if (avgWatts === null && stream.hasPowerSamples && stream.watts1Hz.length > 0) {
    const sum = stream.watts1Hz.reduce((acc, v) => acc + v, 0);
    avgWatts = Math.round(sum / stream.watts1Hz.length);
  }

  let maxWatts: number | null = sessionOverrides?.maxWatts ?? null;
  if (maxWatts === null && stream.hasPowerSamples && stream.watts1Hz.length > 0) {
    maxWatts = Math.round(Math.max(...stream.watts1Hz));
  }

  const streamNp = stream.hasPowerSamples ? computeNormalizedPower(stream.watts1Hz) : null;
  const normalizedPower = sessionOverrides?.normalizedPower ?? streamNp ?? avgWatts;

  let avgHr: number | null = sessionOverrides?.avgHr ?? null;
  if (avgHr === null && stream.hasHrSamples) {
    const validHr = stream.hr1Hz.filter((h) => h > 35);
    if (validHr.length > 0) {
      avgHr = Math.round(validHr.reduce((a, b) => a + b, 0) / validHr.length);
    }
  }

  let maxHr: number | null = sessionOverrides?.maxHr ?? null;
  if (maxHr === null && stream.hasHrSamples) {
    const validHr = stream.hr1Hz.filter((h) => h > 35);
    if (validHr.length > 0) maxHr = Math.round(Math.max(...validHr));
  }

  let avgCadence: number | null = sessionOverrides?.avgCadence ?? null;
  if (avgCadence === null && stream.cadences.length > 0) {
    avgCadence = Math.round(
      stream.cadences.reduce((a, b) => a + b, 0) / stream.cadences.length,
    );
  }

  const kilojoules =
    sessionOverrides?.kilojoules ??
    (avgWatts && movingSec > 0 ? Math.round((avgWatts * movingSec) / 1000) : null);

  const peaks =
    hasPowerMeter && stream.hasPowerSamples
      ? computePowerPeaks(stream.watts1Hz)
      : undefined;

  const zoneCalc =
    hasPowerMeter && stream.hasPowerSamples && effectiveFtp && effectiveFtp >= 50
      ? computePowerZoneSeconds(stream.watts1Hz, effectiveFtp)
      : undefined;

  const physZoneSec =
    zoneCalc?.physZoneSec ??
    (stream.hasHrSamples ? computeHrZoneSeconds(stream.hr1Hz, profile) : undefined);

  const decouple =
    hasPowerMeter && stream.hasPowerSamples && stream.hasHrSamples
      ? computeAerobicDecoupling(stream.watts1Hz, stream.hr1Hz, effectiveFtp)
      : {
          efficiencyFactor:
            normalizedPower && avgHr && avgHr > 40
              ? Number((normalizedPower / avgHr).toFixed(2))
              : null,
          aerobicDecouplingPct: null,
          variabilityIndex:
            normalizedPower && avgWatts && avgWatts > 10
              ? Number((normalizedPower / avgWatts).toFixed(2))
              : null,
        };

  let tss: number | null = null;
  let intensityFactor: number | null = null;
  let tssSource: RideActivity['tssSource'] = 'estimated';

  if (hasPowerMeter && normalizedPower && effectiveFtp && effectiveFtp >= 50 && movingSec > 0) {
    const pTss = computePowerTss(movingSec, normalizedPower, effectiveFtp);
    tss = pTss.tss;
    intensityFactor = pTss.intensityFactor;
    tssSource = 'power';
  } else if (avgHr && avgHr > 40 && movingSec > 0) {
    tss = computeBanisterTrimpTssEquiv({
      durationMin: movingSec / 60,
      avgHr,
      restingHr: profile.restingHr,
      maxHr: profile.maxHr,
      lthr: profile.lthr,
      gender: profile.gender,
    });
    tssSource = 'hr_trimp';
  } else if (movingSec > 0) {
    tss = Math.max(5, Math.round((movingSec / 3600) * 45));
    tssSource = 'estimated';
  }

  const cleanTitle = fileName.replace(/\.(fit|tcx|gpx)$/i, '').replace(/[_-]+/g, ' ').trim();
  const id =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  return {
    id,
    source,
    name: cleanTitle || (isIndoor ? 'Indoor Ride' : 'Outdoor Ride'),
    startTimeIso,
    workoutDate,
    isIndoor,
    durationSec: Math.round(durationSec),
    movingSec: Math.round(movingSec),
    distanceKm: sessionOverrides?.distanceKm ?? stream.distanceKm,
    elevationGainM: sessionOverrides?.elevationGainM ?? stream.elevationGainM,
    avgWatts: hasPowerMeter ? avgWatts : null,
    normalizedPower: hasPowerMeter ? normalizedPower : null,
    maxWatts: hasPowerMeter ? maxWatts : null,
    hasPowerMeter,
    kilojoules,
    avgHr,
    maxHr,
    avgCadence,
    tss,
    tssSource,
    intensityFactor,
    variabilityIndex: decouple.variabilityIndex,
    efficiencyFactor: decouple.efficiencyFactor,
    aerobicDecouplingPct: decouple.aerobicDecouplingPct,
    peaks,
    powerZoneSec: zoneCalc?.powerZoneSec,
    physZoneSec,
    stravaTransientExpiresAt: null,
  };
}

export async function parseFitArrayBuffer(
  buffer: ArrayBuffer,
  fileName: string,
  profile: UserProfile,
  latestFtp: number | null,
): Promise<RideActivity> {
  const { default: FitParser } = await import('fit-file-parser');
  const parser = new FitParser({
    force: true,
    speedUnit: 'm/s',
    lengthUnit: 'm',
    mode: 'list',
  });
  const parsed = (await parser.parseAsync(buffer)) as unknown as {
    sessions?: Array<Record<string, unknown>>;
    records?: Array<Record<string, unknown>>;
    activity?: Record<string, unknown>;
    file_ids?: Array<Record<string, unknown>>;
  };

  const sessions = Array.isArray(parsed.sessions) ? parsed.sessions : [];
  const primarySession = sessions[0] ?? {};
  const records = Array.isArray(parsed.records) ? parsed.records : [];

  if (records.length === 0 && sessions.length === 0) {
    throw new Error('Empty FIT activity file');
  }

  const rawStart =
    primarySession.start_time ??
    primarySession.timestamp ??
    records[0]?.timestamp ??
    parsed.activity?.timestamp ??
    new Date();
  const startDate =
    rawStart instanceof Date ? rawStart : new Date(String(rawStart));
  const startTimeIso = Number.isFinite(startDate.getTime())
    ? startDate.toISOString()
    : new Date().toISOString();

  const sportStr = String(primarySession.sport ?? '').toLowerCase();
  const subSportStr = String(primarySession.sub_sport ?? '').toLowerCase();
  const lowerName = fileName.toLowerCase();
  const isIndoor =
    subSportStr.includes('indoor') ||
    subSportStr.includes('virtual') ||
    sportStr.includes('virtual') ||
    lowerName.includes('mywhoosh') ||
    lowerName.includes('zwift') ||
    lowerName.includes('rouvy') ||
    lowerName.includes('indoor');

  const points: RawSamplePoint[] = [];
  for (const r of records) {
    const ts = r.timestamp instanceof Date ? r.timestamp.getTime() : Date.parse(String(r.timestamp ?? ''));
    if (!Number.isFinite(ts)) continue;
    const alt =
      typeof r.enhanced_altitude === 'number'
        ? r.enhanced_altitude
        : typeof r.altitude === 'number'
          ? r.altitude
          : undefined;
    points.push({
      timeMs: ts,
      watts: typeof r.power === 'number' ? r.power : undefined,
      hr: typeof r.heart_rate === 'number' ? r.heart_rate : undefined,
      cadence: typeof r.cadence === 'number' ? r.cadence : undefined,
      altitudeM: alt,
      lat: typeof r.position_lat === 'number' ? r.position_lat : undefined,
      lon: typeof r.position_long === 'number' ? r.position_long : undefined,
      distanceM: typeof r.distance === 'number' ? r.distance : undefined,
    });
  }

  const totalTimerSec =
    typeof primarySession.total_timer_time === 'number'
      ? Math.round(primarySession.total_timer_time)
      : undefined;
  const totalElapsedSec =
    typeof primarySession.total_elapsed_time === 'number'
      ? Math.round(primarySession.total_elapsed_time)
      : undefined;
  const totalDistM =
    typeof primarySession.total_distance === 'number'
      ? primarySession.total_distance
      : undefined;
  const totalWorkJ =
    typeof primarySession.total_work === 'number'
      ? primarySession.total_work
      : undefined;

  return finalizeActivityFromStreams({
    source: 'fit_file',
    fileName,
    startTimeIso,
    isIndoor,
    points,
    sessionOverrides: {
      durationSec: totalElapsedSec ?? totalTimerSec,
      movingSec: totalTimerSec ?? totalElapsedSec,
      distanceKm:
        totalDistM && totalDistM > 50 ? Number((totalDistM / 1000).toFixed(2)) : undefined,
      elevationGainM:
        typeof primarySession.total_ascent === 'number'
          ? Math.round(primarySession.total_ascent)
          : undefined,
      avgWatts:
        typeof primarySession.avg_power === 'number' && primarySession.avg_power > 0
          ? Math.round(primarySession.avg_power)
          : undefined,
      normalizedPower:
        typeof primarySession.normalized_power === 'number' &&
        primarySession.normalized_power > 0
          ? Math.round(primarySession.normalized_power)
          : undefined,
      maxWatts:
        typeof primarySession.max_power === 'number' && primarySession.max_power > 0
          ? Math.round(primarySession.max_power)
          : undefined,
      avgHr:
        typeof primarySession.avg_heart_rate === 'number' && primarySession.avg_heart_rate > 35
          ? Math.round(primarySession.avg_heart_rate)
          : undefined,
      maxHr:
        typeof primarySession.max_heart_rate === 'number' && primarySession.max_heart_rate > 35
          ? Math.round(primarySession.max_heart_rate)
          : undefined,
      avgCadence:
        typeof primarySession.avg_cadence === 'number' && primarySession.avg_cadence > 0
          ? Math.round(primarySession.avg_cadence)
          : undefined,
      kilojoules: totalWorkJ && totalWorkJ > 1000 ? Math.round(totalWorkJ / 1000) : undefined,
    },
    profile,
    latestFtp,
  });
}

function readTagNum(block: string, tagRegex: RegExp): number | undefined {
  const m = block.match(tagRegex);
  if (!m) return undefined;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : undefined;
}

export function parseTcxString(
  xmlText: string,
  fileName: string,
  profile: UserProfile,
  latestFtp: number | null,
): RideActivity {
  const trackpoints = xmlText.match(/<Trackpoint\b[\s\S]*?<\/Trackpoint>/gi) ?? [];
  const points: RawSamplePoint[] = [];

  for (const tp of trackpoints) {
    const timeMatch = tp.match(/<Time>([^<]+)<\/Time>/i);
    if (!timeMatch) continue;
    const ms = Date.parse(timeMatch[1].trim());
    if (!Number.isFinite(ms)) continue;

    const hrMatch = tp.match(/<HeartRateBpm[\s\S]*?<Value>([^<]+)<\/Value>/i);
    const hr = hrMatch ? Number(hrMatch[1]) : undefined;
    const watts = readTagNum(tp, /<(?:[a-z0-9]+:)?Watts>([^<]+)<\/(?:[a-z0-9]+:)?Watts>/i);
    const cadence = readTagNum(tp, /<(?:[a-z0-9]+:)?Cadence>([^<]+)<\/(?:[a-z0-9]+:)?Cadence>/i);
    const alt = readTagNum(tp, /<AltitudeMeters>([^<]+)<\/AltitudeMeters>/i);
    const dist = readTagNum(tp, /<DistanceMeters>([^<]+)<\/DistanceMeters>/i);
    const lat = readTagNum(tp, /<LatitudeDegrees>([^<]+)<\/LatitudeDegrees>/i);
    const lon = readTagNum(tp, /<LongitudeDegrees>([^<]+)<\/LongitudeDegrees>/i);

    points.push({
      timeMs: ms,
      watts,
      hr: hr && Number.isFinite(hr) ? hr : undefined,
      cadence,
      altitudeM: alt,
      distanceM: dist,
      lat,
      lon,
    });
  }

  if (points.length === 0) {
    throw new Error('No trackpoints found in TCX file');
  }

  const startTimeIso = new Date(points[0].timeMs).toISOString();
  const isIndoor = /indoor|virtual|trainer|zwift|mywhoosh|rouvy/i.test(fileName + xmlText.slice(0, 600));

  return finalizeActivityFromStreams({
    source: 'tcx_file',
    fileName,
    startTimeIso,
    isIndoor,
    points,
    profile,
    latestFtp,
  });
}

export function parseGpxString(
  xmlText: string,
  fileName: string,
  profile: UserProfile,
  latestFtp: number | null,
): RideActivity {
  const trkpts = xmlText.match(/<trkpt\b[\s\S]*?<\/trkpt>/gi) ?? [];
  const points: RawSamplePoint[] = [];

  for (const pt of trkpts) {
    const timeMatch = pt.match(/<time>([^<]+)<\/time>/i);
    if (!timeMatch) continue;
    const ms = Date.parse(timeMatch[1].trim());
    if (!Number.isFinite(ms)) continue;

    const latMatch = pt.match(/\blat=["']([^"']+)["']/i);
    const lonMatch = pt.match(/\blon=["']([^"']+)["']/i);
    const hr = readTagNum(pt, /<(?:[a-z0-9]+:)?hr>([^<]+)<\/(?:[a-z0-9]+:)?hr>/i);
    const watts = readTagNum(
      pt,
      /<(?:[a-z0-9]+:)?(?:power|watts)>([^<]+)<\/(?:[a-z0-9]+:)?(?:power|watts)>/i,
    );
    const cadence = readTagNum(pt, /<(?:[a-z0-9]+:)?cad>([^<]+)<\/(?:[a-z0-9]+:)?cad>/i);
    const alt = readTagNum(pt, /<ele>([^<]+)<\/ele>/i);

    points.push({
      timeMs: ms,
      watts,
      hr,
      cadence,
      altitudeM: alt,
      lat: latMatch ? Number(latMatch[1]) : undefined,
      lon: lonMatch ? Number(lonMatch[1]) : undefined,
    });
  }

  if (points.length === 0) {
    throw new Error('No trackpoints found in GPX file');
  }

  const nameMatch = xmlText.match(/<name>([^<]+)<\/name>/i);
  const startTimeIso = new Date(points[0].timeMs).toISOString();
  const isIndoor = /indoor|virtual|trainer|zwift|mywhoosh|rouvy/i.test(fileName);

  return finalizeActivityFromStreams({
    source: 'gpx_file',
    fileName: nameMatch?.[1]?.trim() || fileName,
    startTimeIso,
    isIndoor,
    points,
    profile,
    latestFtp,
  });
}

export async function parseRideFile(
  file: File,
  profile: UserProfile,
  latestFtp: number | null,
): Promise<RideActivity> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.fit')) {
    const buf = await file.arrayBuffer();
    return parseFitArrayBuffer(buf, file.name, profile, latestFtp);
  }
  if (lower.endsWith('.tcx')) {
    const text = await file.text();
    return parseTcxString(text, file.name, profile, latestFtp);
  }
  if (lower.endsWith('.gpx')) {
    const text = await file.text();
    return parseGpxString(text, file.name, profile, latestFtp);
  }
  throw new Error('Unsupported file type (use .fit, .tcx, or .gpx)');
}
