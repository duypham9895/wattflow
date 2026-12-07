import type {
  DayOfWeekIndex,
  HrZoneId,
  ImportedWorkoutOverride,
  PowerZoneId,
  WorkoutArchetype,
  WorkoutBlock,
  WorkoutBlockKind,
} from '../types/wattflow';
import { addDays, getTodayVN, parseIsoDateUTC, VN_TIMEZONE } from './dates';
import { computeBlockMetrics, zoneForPct } from './workoutBlocks';

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

function cleanText(raw: unknown, maxLen = 140): string {
  if (typeof raw !== 'string') return '';
  return decodeXmlEntities(raw).replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function clampPct(raw: number): number {
  if (!Number.isFinite(raw)) return 65;
  return Math.max(25, Math.min(250, Math.round(raw)));
}

function extractDateFromName(fileName?: string): string | null {
  if (!fileName) return null;
  const match = fileName.match(/(20\d{2}-\d{2}-\d{2})/);
  return match ? match[1] : null;
}

function stripExt(fileName?: string): string {
  if (!fileName) return 'MyWhoosh Workout';
  const base = fileName.split(/[\\/]/).pop() ?? fileName;
  return base.replace(/\.(json|zwo|erg|mrc)$/i, '').replace(/[_-]+/g, ' ').trim() || 'MyWhoosh Workout';
}

function epochToVnIsoDate(rawEpoch: unknown): string | null {
  const num = Number(rawEpoch);
  if (!Number.isFinite(num) || num <= 0) return null;
  const ms = num > 1e12 ? num : num * 1000;
  const dt = new Date(ms);
  if (Number.isNaN(dt.getTime())) return null;
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: VN_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(dt);
}

function deriveCadenceTarget(blocks: WorkoutBlock[]): string | undefined {
  const rpms: number[] = [];
  for (const b of blocks) {
    if (!b.cadenceRpm) continue;
    const nums = b.cadenceRpm.match(/\d+/g)?.map(Number).filter((n) => n >= 40 && n <= 140) ?? [];
    rpms.push(...nums);
  }
  if (rpms.length === 0) return undefined;
  const minRpm = Math.min(...rpms);
  const maxRpm = Math.max(...rpms);
  return minRpm === maxRpm ? `${minRpm} rpm` : `${minRpm}–${maxRpm} rpm`;
}

function makeImportedBlock(
  id: string,
  kind: WorkoutBlockKind,
  durationSec: number,
  lowPct: number,
  highPct: number,
  cadenceRpm?: string,
): WorkoutBlock {
  const lo = clampPct(Math.min(lowPct, highPct));
  const hi = clampPct(Math.max(lowPct, highPct));
  const mid = (lo + hi) / 2;
  const labelMap: Record<WorkoutBlockKind, { vi: string; en: string }> = {
    warmup: { vi: 'Khởi động', en: 'Warm-up' },
    steady: { vi: 'Đạp đều', en: 'Steady' },
    work: { vi: `Vào nhịp ${zoneForPct(mid)}`, en: `${zoneForPct(mid)} Work` },
    rest: { vi: 'Hồi phục nhẹ', en: 'Recovery' },
    cooldown: { vi: 'Thả lỏng', en: 'Cool-down' },
  };
  return {
    id,
    kind,
    labelVi: labelMap[kind].vi,
    labelEn: labelMap[kind].en,
    durationSec: Math.max(15, Math.round(durationSec)),
    powerPctLow: lo,
    powerPctHigh: hi,
    zoneId: zoneForPct(mid),
    ...(cadenceRpm ? { cadenceRpm } : {}),
  };
}

function parseXmlAttrs(attrStr: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRe = /([A-Za-z0-9_:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let match: RegExpExecArray | null;
  while ((match = attrRe.exec(attrStr)) !== null) {
    attrs[match[1].toLowerCase()] = decodeXmlEntities(match[2] ?? match[3] ?? '');
  }
  return attrs;
}

function toPctFromZwo(val: string | undefined, fallback = 65): number {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return num <= 3.5 ? clampPct(num * 100) : clampPct(num);
}

/**
 * Parse a .ZWO XML workout (MyWhoosh / Zwift / Intervals.icu export) into a WattFlow override.
 */
export function parseZwoContent(
  xmlText: string,
  fileName?: string,
  fallbackDateIso?: string,
): ImportedWorkoutOverride | null {
  if (!xmlText || typeof xmlText !== 'string') return null;
  const cleanXml = xmlText.replace(/<!--[\s\S]*?-->/g, '');
  if (!/<workout_file\b/i.test(cleanXml) && !/<workout\b/i.test(cleanXml)) {
    return null;
  }

  const sportMatch = cleanXml.match(/<sportType>\s*([^<]+?)\s*<\/sportType>/i);
  const sport = sportMatch ? sportMatch[1].trim().toLowerCase() : 'bike';
  if (sport && sport !== 'bike' && sport !== 'cycling' && sport !== 'ride') {
    return null;
  }

  const nameMatch = cleanXml.match(/<name>([\s\S]*?)<\/name>/i);
  const descMatch = cleanXml.match(/<description>([\s\S]*?)<\/description>/i);
  const name = cleanText(nameMatch?.[1], 140) || stripExt(fileName);
  const description = cleanText(descMatch?.[1], 600);

  const workoutBodyMatch = cleanXml.match(/<workout\b[^>]*>([\s\S]*?)<\/workout>/i);
  const body = workoutBodyMatch ? workoutBodyMatch[1] : cleanXml;

  const blocks: WorkoutBlock[] = [];
  const tagRe = /<(Warmup|Cooldown|SteadyState|Ramp|FreeRide|IntervalsT)\b([^>]*?)(?:\/>|>[\s\S]*?<\/\1>)/gi;
  let idx = 0;
  let tagMatch: RegExpExecArray | null;
  while ((tagMatch = tagRe.exec(body)) !== null) {
    const tag = tagMatch[1].toLowerCase();
    const attrs = parseXmlAttrs(tagMatch[2] ?? '');

    if (tag === 'intervalst') {
      const repeat = Math.max(1, Math.min(40, Math.round(Number(attrs.repeat) || 1)));
      const rawOnDur = attrs.onduration !== undefined ? Number(attrs.onduration) : 60;
      if (!Number.isFinite(rawOnDur) || rawOnDur <= 0) continue;
      const onDur = Math.max(15, Math.round(rawOnDur));
      const rawOffDur = Number(attrs.offduration ?? 0);
      const offDur = Number.isFinite(rawOffDur) && rawOffDur > 0 ? Math.max(15, Math.round(rawOffDur)) : 0;
      const onPower = toPctFromZwo(attrs.onpower ?? attrs.power, 95);
      const offPower = toPctFromZwo(attrs.offpower, 55);
      const onCad = Number(attrs.cadence) > 0 ? `${Math.round(Number(attrs.cadence))} rpm` : undefined;
      const offCad =
        Number(attrs.cadenceresting) > 0
          ? `${Math.round(Number(attrs.cadenceresting))} rpm`
          : undefined;

      for (let r = 1; r <= repeat; r += 1) {
        idx += 1;
        blocks.push(
          makeImportedBlock(
            `zwo-${idx}`,
            onPower >= 76 ? 'work' : 'steady',
            onDur,
            onPower,
            onPower,
            onCad,
          ),
        );
        if (offDur > 0) {
          idx += 1;
          blocks.push(
            makeImportedBlock(
              `zwo-${idx}`,
              offPower <= 58 ? 'rest' : 'steady',
              offDur,
              offPower,
              offPower,
              offCad,
            ),
          );
        }
      }
      continue;
    }

    const rawDur = Number(attrs.duration);
    if (!Number.isFinite(rawDur) || rawDur <= 0) continue;
    const dur = Math.max(15, Math.round(rawDur));
    const cad = Number(attrs.cadence) > 0 ? `${Math.round(Number(attrs.cadence))} rpm` : undefined;

    if (tag === 'warmup') {
      const pLow = toPctFromZwo(attrs.powerlow ?? attrs.power, 50);
      const pHigh = toPctFromZwo(attrs.powerhigh ?? attrs.power, 70);
      idx += 1;
      blocks.push(makeImportedBlock(`zwo-${idx}`, 'warmup', dur, pLow, pHigh, cad));
    } else if (tag === 'cooldown') {
      const pLow = toPctFromZwo(attrs.powerlow ?? attrs.power, 45);
      const pHigh = toPctFromZwo(attrs.powerhigh ?? attrs.power, 65);
      idx += 1;
      blocks.push(makeImportedBlock(`zwo-${idx}`, 'cooldown', dur, pLow, pHigh, cad));
    } else if (tag === 'ramp') {
      const pLow = toPctFromZwo(attrs.powerlow ?? attrs.power, 60);
      const pHigh = toPctFromZwo(attrs.powerhigh ?? attrs.power, 85);
      const kind: WorkoutBlockKind =
        pHigh < pLow && pLow - pHigh >= 12 ? 'cooldown' : Math.max(pLow, pHigh) >= 76 ? 'work' : 'warmup';
      idx += 1;
      blocks.push(makeImportedBlock(`zwo-${idx}`, kind, dur, pLow, pHigh, cad));
    } else if (tag === 'freeride') {
      const pct = attrs.power ? toPctFromZwo(attrs.power, 65) : 65;
      idx += 1;
      blocks.push(makeImportedBlock(`zwo-${idx}`, 'steady', dur, Math.max(50, pct - 5), pct + 5, cad));
    } else {
      const pLow = toPctFromZwo(attrs.powerlow ?? attrs.power, 65);
      const pHigh = toPctFromZwo(attrs.powerhigh ?? attrs.power, pLow);
      const avg = (pLow + pHigh) / 2;
      const kind: WorkoutBlockKind = avg >= 76 ? 'work' : avg <= 58 ? 'rest' : 'steady';
      idx += 1;
      blocks.push(makeImportedBlock(`zwo-${idx}`, kind, dur, pLow, pHigh, cad));
    }
  }

  if (blocks.length === 0) return null;
  const metrics = computeBlockMetrics(blocks);
  const date = extractDateFromName(fileName) ?? fallbackDateIso ?? getTodayVN();
  return {
    id: `zwo-${date}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}`,
    date,
    name,
    ...(description ? { description } : {}),
    source: 'mywhoosh_zwo',
    isIndoor: true,
    durationMin: Math.max(10, Math.round(metrics.totalSec / 60)),
    blocks,
    plannedIf: metrics.plannedIf,
    plannedTss: metrics.plannedTss,
    cadenceTarget: deriveCadenceTarget(blocks),
    syncedAt: new Date().toISOString(),
  };
}

/**
 * Parse .ERG or .MRC structured trainer files into a WattFlow override.
 */
export function parseErgMrcContent(
  text: string,
  fileName?: string,
  fallbackDateIso?: string,
): ImportedWorkoutOverride | null {
  if (!text || typeof text !== 'string') return null;
  if (!/\[COURSE DATA\]/i.test(text)) return null;

  const lines = text.split(/\r?\n/).map((l) => l.trim());
  let isWatts = /\.erg$/i.test(fileName ?? '');
  let ftp = 200;
  let description = '';
  let nameFromHeader = '';

  let section: 'none' | 'header' | 'data' = 'none';
  const points: Array<{ min: number; val: number }> = [];

  for (const line of lines) {
    if (!line) continue;
    if (/^\[COURSE HEADER\]$/i.test(line)) {
      section = 'header';
      continue;
    }
    if (/^\[END COURSE HEADER\]$/i.test(line)) {
      section = 'none';
      continue;
    }
    if (/^\[COURSE DATA\]$/i.test(line)) {
      section = 'data';
      continue;
    }
    if (/^\[END COURSE DATA\]$/i.test(line)) {
      section = 'none';
      continue;
    }

    if (section === 'header') {
      if (/^MINUTES WATTS$/i.test(line)) isWatts = true;
      else if (/^MINUTES PERCENT$/i.test(line)) isWatts = false;
      else if (/^FTP\s*=/i.test(line)) {
        const parsedFtp = Number(line.split('=')[1]?.trim());
        if (Number.isFinite(parsedFtp) && parsedFtp >= 50) ftp = parsedFtp;
      } else if (/^DESCRIPTION\s*=/i.test(line)) {
        description = cleanText(line.slice(line.indexOf('=') + 1), 600);
      } else if (/^FILE NAME\s*=/i.test(line)) {
        nameFromHeader = stripExt(line.slice(line.indexOf('=') + 1).trim());
      }
      continue;
    }

    if (section === 'data') {
      const parts = line.split(/\s+/);
      if (parts.length < 2) continue;
      const min = Number(parts[0]);
      const val = Number(parts[1]);
      if (Number.isFinite(min) && Number.isFinite(val)) {
        points.push({ min, val });
      }
    }
  }

  if (points.length < 2) return null;

  const blocks: WorkoutBlock[] = [];
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const curr = points[i];
    const dtMin = curr.min - prev.min;
    if (dtMin <= 0.001) continue;
    const durSec = Math.max(15, Math.round(dtMin * 60));
    const pct1 = isWatts ? Math.round((prev.val / ftp) * 100) : Math.round(prev.val);
    const pct2 = isWatts ? Math.round((curr.val / ftp) * 100) : Math.round(curr.val);
    const diff = pct2 - pct1;
    const avg = (pct1 + pct2) / 2;
    let kind: WorkoutBlockKind;
    if (blocks.length === 0 && diff >= 8) kind = 'warmup';
    else if (i === points.length - 1 && diff <= -8) kind = 'cooldown';
    else if (avg >= 76) kind = 'work';
    else if (avg <= 58) kind = 'rest';
    else kind = 'steady';
    blocks.push(makeImportedBlock(`erg-${blocks.length + 1}`, kind, durSec, pct1, pct2));
  }

  if (blocks.length === 0) return null;
  const metrics = computeBlockMetrics(blocks);
  const date = extractDateFromName(fileName) ?? fallbackDateIso ?? getTodayVN();
  const name = stripExt(fileName) !== 'MyWhoosh Workout' ? stripExt(fileName) : nameFromHeader || 'MyWhoosh ERG Workout';

  return {
    id: `erg-${date}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}`,
    date,
    name,
    ...(description ? { description } : {}),
    source: 'erg_mrc',
    isIndoor: true,
    durationMin: Math.max(10, Math.round(metrics.totalSec / 60)),
    blocks,
    plannedIf: metrics.plannedIf,
    plannedTss: metrics.plannedTss,
    syncedAt: new Date().toISOString(),
  };
}

function normalizeMyWhooshStepPower(rawPower: unknown, fallback = 65): number {
  const num = Number(rawPower);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return num <= 3.5 ? clampPct(num * 100) : clampPct(num);
}

function parseMyWhooshCustomWorkout(
  raw: Record<string, unknown>,
  fallbackDateIso: string,
): { entry: ImportedWorkoutOverride; hasExplicitDate: boolean } | null {
  const name = cleanText(raw.Name ?? raw.name, 140);
  if (!name) return null;

  let rawSteps: Array<Record<string, unknown>> = [];
  if (Array.isArray(raw.WorkoutStepsArray)) {
    rawSteps = raw.WorkoutStepsArray.filter(
      (s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'),
    );
  } else if (raw.WorkoutSteps && typeof raw.WorkoutSteps === 'object' && !Array.isArray(raw.WorkoutSteps)) {
    rawSteps = Object.values(raw.WorkoutSteps as Record<string, unknown>)
      .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
      .sort((a, b) => Number(a.Id ?? 0) - Number(b.Id ?? 0));
  }
  if (rawSteps.length === 0) return null;

  const blocks: WorkoutBlock[] = [];
  for (let i = 0; i < rawSteps.length; i += 1) {
    const step = rawSteps[i];
    const rawDur = Number(step.Time);
    if (!Number.isFinite(rawDur) || rawDur <= 0) continue;
    const durSec = Math.max(15, Math.round(rawDur));

    const stepType = String(step.StepType ?? 'E_Normal');
    const rpmNum = Number(step.Rpm ?? 0);
    const cad = Number.isFinite(rpmNum) && rpmNum > 0 ? `${Math.round(rpmNum)} rpm` : undefined;

    if (stepType === 'E_WarmUp') {
      const startP = normalizeMyWhooshStepPower(step.StartPower ?? step.Power, 50);
      const endP = normalizeMyWhooshStepPower(step.EndPower ?? step.Power, 68);
      blocks.push(makeImportedBlock(`mw-${i + 1}`, 'warmup', durSec, startP, endP, cad));
    } else if (stepType === 'E_CoolDown') {
      const startP = normalizeMyWhooshStepPower(step.StartPower ?? step.Power, 60);
      const endP = normalizeMyWhooshStepPower(step.EndPower ?? step.Power, 45);
      blocks.push(makeImportedBlock(`mw-${i + 1}`, 'cooldown', durSec, startP, endP, cad));
    } else if (stepType === 'E_FreeRide') {
      const pct = normalizeMyWhooshStepPower(step.Power, 62);
      blocks.push(makeImportedBlock(`mw-${i + 1}`, 'steady', durSec, Math.max(50, pct - 6), pct + 6, cad));
    } else {
      const pct = normalizeMyWhooshStepPower(step.Power ?? step.StartPower, 65);
      const kind: WorkoutBlockKind = pct >= 76 ? 'work' : pct <= 58 ? 'rest' : 'steady';
      blocks.push(makeImportedBlock(`mw-${i + 1}`, kind, durSec, pct, pct, cad));
    }
  }

  if (blocks.length === 0) return null;

  const metrics = computeBlockMetrics(blocks);
  const rawSched = typeof raw.ScheduledDate === 'string' ? raw.ScheduledDate.slice(0, 10) : '';
  const hasExplicitDate = /^\d{4}-\d{2}-\d{2}$/.test(rawSched);
  const date = hasExplicitDate ? rawSched : fallbackDateIso;
  const providedTss = Number(raw.TSS ?? raw.StressPoint ?? 0);
  const providedIf = Number(raw.IF ?? 0);

  return {
    hasExplicitDate,
    entry: {
      id: raw.Id != null ? `mw-${String(raw.Id)}` : `mw-${date}`,
      date,
      name,
      ...(cleanText(raw.Description ?? raw.description, 600)
        ? { description: cleanText(raw.Description ?? raw.description, 600) }
        : {}),
      source: 'mywhoosh_json',
      isIndoor: true,
      durationMin: Math.max(10, Math.round(metrics.totalSec / 60)),
      blocks,
      plannedIf:
        metrics.plannedIf > 0
          ? metrics.plannedIf
          : Number.isFinite(providedIf) && providedIf > 0
            ? Number(providedIf.toFixed(2))
            : undefined,
      plannedTss:
        metrics.plannedTss > 0
          ? metrics.plannedTss
          : Number.isFinite(providedTss) && providedTss > 0
            ? Math.round(providedTss)
            : undefined,
      cadenceTarget: deriveCadenceTarget(blocks),
      ...(raw.Id != null ? { externalId: `mywhoosh:${String(raw.Id)}` } : {}),
      syncedAt: new Date().toISOString(),
    },
  };
}

function parseMyWhooshCalendarTask(
  raw: Record<string, unknown>,
  fallbackDateIso: string,
): ImportedWorkoutOverride | null {
  const name = cleanText(raw.TaskName ?? raw.workoutName, 140);
  if (!name) return null;

  const sportMode = String(raw.SportMode ?? raw.sportMode ?? 'E_Cycling').toLowerCase();
  if (sportMode.includes('run') || sportMode.includes('row')) {
    return null;
  }

  const startEpoch = Number(raw.TaskStartedTimeEpoc ?? 0);
  const endEpoch = Number(raw.TaskEndEpochTime ?? 0);
  const date = epochToVnIsoDate(startEpoch) ?? fallbackDateIso;

  let durationMin = 45;
  if (Number.isFinite(startEpoch) && Number.isFinite(endEpoch) && endEpoch > startEpoch) {
    const diffSec = endEpoch > 1e12 ? (endEpoch - startEpoch) / 1000 : endEpoch - startEpoch;
    if (diffSec >= 600 && diffSec <= 8 * 3600) {
      durationMin = Math.round(diffSec / 60);
    }
  }

  const rawTss = Number(raw.TSS ?? 0);
  let targetPct = 68;
  if (Number.isFinite(rawTss) && rawTss > 0) {
    const estIf = Math.sqrt(rawTss / (Math.max(10, durationMin) / 60 * 100));
    targetPct = Math.max(52, Math.min(98, Math.round(estIf * 100)));
  }

  const wuSec = durationMin >= 35 ? 480 : 300;
  const cdSec = durationMin >= 35 ? 360 : 240;
  const mainSec = Math.max(300, durationMin * 60 - wuSec - cdSec);
  const mainKind: WorkoutBlockKind = targetPct >= 76 ? 'work' : 'steady';
  const blocks: WorkoutBlock[] = [
    makeImportedBlock('mw-cal-wu', 'warmup', wuSec, 50, 65),
    makeImportedBlock('mw-cal-main', mainKind, mainSec, Math.max(48, targetPct - 3), Math.min(115, targetPct + 3)),
    makeImportedBlock('mw-cal-cd', 'cooldown', cdSec, 45, 55),
  ];

  const metrics = computeBlockMetrics(blocks);
  const taskId = raw.TaskTypeId ?? raw.TaskId ?? raw.workoutId ?? date;

  return {
    id: `mw-task-${String(taskId)}-${date}`,
    date,
    name,
    ...(cleanText(raw.TaskDescription, 600) ? { description: cleanText(raw.TaskDescription, 600) } : {}),
    source: 'mywhoosh_json',
    isIndoor: true,
    durationMin,
    blocks,
    plannedTss: Number.isFinite(rawTss) && rawTss > 0 ? Math.round(rawTss) : metrics.plannedTss,
    plannedIf: metrics.plannedIf,
    externalId: `mywhoosh:${String(taskId)}`,
    syncedAt: new Date().toISOString(),
  };
}

function parseMyWhooshJsonInternal(
  raw: unknown,
  fallbackDateIso?: string,
): Array<{ entry: ImportedWorkoutOverride; hasExplicitDate: boolean }> {
  const baseDate = fallbackDateIso ?? getTodayVN();
  if (!raw || typeof raw !== 'object') return [];

  let candidates: Array<Record<string, unknown>> = [];
  if (Array.isArray(raw)) {
    candidates = raw.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'));
  } else {
    const obj = raw as Record<string, unknown>;
    const nested =
      obj.workouts ??
      obj.WorkoutsData ??
      obj.tasks ??
      (obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)
        ? ((obj.data as Record<string, unknown>).listOfTask ??
           (obj.data as Record<string, unknown>).tasks ??
           (obj.data as Record<string, unknown>).workouts)
        : obj.data);

    if (Array.isArray(nested)) {
      candidates = nested.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'));
    } else if (Array.isArray(obj.listOfTask)) {
      candidates = obj.listOfTask.filter(
        (item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'),
      );
    } else {
      candidates = [obj];
    }
  }

  const results: Array<{ entry: ImportedWorkoutOverride; hasExplicitDate: boolean }> = [];
  for (let i = 0; i < candidates.length; i += 1) {
    const item = candidates[i];
    const defaultDate = addDays(baseDate, i);
    const custom = parseMyWhooshCustomWorkout(item, defaultDate);
    if (custom) {
      results.push(custom);
      continue;
    }
    const task = parseMyWhooshCalendarTask(item, defaultDate);
    if (task) {
      results.push({
        entry: task,
        hasExplicitDate: epochToVnIsoDate(item.TaskStartedTimeEpoc) !== null,
      });
    }
  }

  return results;
}

/**
 * Parse JSON payloads from MyWhoosh custom workout exports (`downloadCustomWorkoutsFromS3`)
 * or MyWhoosh calendar task lists (`getDateRangeTaskList`, `downloadCalendarWorkouts`).
 */
export function parseMyWhooshWorkoutJson(
  raw: unknown,
  fallbackDateIso?: string,
): ImportedWorkoutOverride[] {
  return parseMyWhooshJsonInternal(raw, fallbackDateIso).map((r) => r.entry);
}

function getIsoDayOfWeek(isoDate: string): DayOfWeekIndex {
  const dow = parseIsoDateUTC(isoDate).getUTCDay(); // 0=Sun..6=Sat
  return (dow === 0 ? 7 : dow) as DayOfWeekIndex;
}

function nextAvailableDate(
  cursorIso: string,
  usedDates: Set<string>,
  preferredDays?: DayOfWeekIndex[],
): string {
  const allowed = preferredDays && preferredDays.length > 0 ? new Set(preferredDays) : null;
  let probe = cursorIso;
  for (let step = 0; step < 365; step += 1) {
    if (!usedDates.has(probe) && (!allowed || allowed.has(getIsoDayOfWeek(probe)))) {
      return probe;
    }
    probe = addDays(probe, 1);
  }
  while (usedDates.has(probe)) {
    probe = addDays(probe, 1);
  }
  return probe;
}

/**
 * Parse a batch of uploaded workout/calendar files (`.json`, `.zwo`, `.erg`, `.mrc`)
 * and map undated entries sequentially onto upcoming riding days starting at `startDateIso`.
 */
export function parseUploadedWorkoutFiles(
  files: Array<{ name: string; text: string }>,
  options: { startDateIso: string; preferredRidingDays?: DayOfWeekIndex[] },
): ImportedWorkoutOverride[] {
  const usedDates = new Set<string>();
  const resolved: ImportedWorkoutOverride[] = [];
  const startIso = /^\d{4}-\d{2}-\d{2}$/.test(options.startDateIso)
    ? options.startDateIso
    : getTodayVN();

  for (const file of files) {
    const lower = file.name.toLowerCase();
    const trimmed = file.text.trim();
    if (!trimmed) continue;

    if (lower.endsWith('.json') || trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        const parsedJson = JSON.parse(trimmed) as unknown;
        const parsedEntries = parseMyWhooshJsonInternal(parsedJson, startIso);
        for (const { entry, hasExplicitDate } of parsedEntries) {
          const assignedDate = hasExplicitDate
            ? entry.date
            : nextAvailableDate(startIso, usedDates, options.preferredRidingDays);
          usedDates.add(assignedDate);
          resolved.push({ ...entry, date: assignedDate });
        }
        continue;
      } catch {
        // Fall through to XML/ERG checks if JSON parse fails
      }
    }

    if (lower.endsWith('.zwo') || /<workout_file\b/i.test(trimmed)) {
      const explicitDate = extractDateFromName(file.name);
      const assignedDate =
        explicitDate ?? nextAvailableDate(startIso, usedDates, options.preferredRidingDays);
      const parsed = parseZwoContent(trimmed, file.name, assignedDate);
      if (parsed) {
        usedDates.add(parsed.date);
        resolved.push(parsed);
      }
      continue;
    }

    if (lower.endsWith('.erg') || lower.endsWith('.mrc') || /\[COURSE DATA\]/i.test(trimmed)) {
      const explicitDate = extractDateFromName(file.name);
      const assignedDate =
        explicitDate ?? nextAvailableDate(startIso, usedDates, options.preferredRidingDays);
      const parsed = parseErgMrcContent(trimmed, file.name, assignedDate);
      if (parsed) {
        usedDates.add(parsed.date);
        resolved.push(parsed);
      }
    }
  }

  return resolved.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Map an imported workout's power spectrum to the closest WattFlow archetype and zone bands
 * so fueling tiers, kJ expenditure, heat derating, and Zones guidance stay coherent.
 */
export function inferArchetypeAndZones(
  blocks: WorkoutBlock[],
  isIndoor: boolean,
  durationMin: number,
): { archetype: WorkoutArchetype; powerZones: PowerZoneId[]; hrZones: HrZoneId[] } {
  let maxWorkPct = 0;
  let totalSec = 0;
  let highIntensitySec = 0;
  let midTempoSec = 0;

  for (const b of blocks) {
    totalSec += b.durationSec;
    const mid = (b.powerPctLow + b.powerPctHigh) / 2;
    if (mid >= 76) {
      maxWorkPct = Math.max(maxWorkPct, Math.max(mid, b.powerPctHigh));
      highIntensitySec += b.durationSec;
    } else if (mid >= 62) {
      midTempoSec += b.durationSec;
    }
  }

  const effectiveDur = totalSec > 0 ? Math.round(totalSec / 60) : durationMin;

  if (highIntensitySec === 0 && midTempoSec === 0) {
    return {
      archetype: isIndoor ? 'recovery_sun' : 'outdoor_recovery',
      powerZones: ['Z1', 'Z2'],
      hrZones: ['Z1', 'Z2'],
    };
  }

  if (maxWorkPct >= 106 && highIntensitySec >= 45) {
    return {
      archetype: isIndoor ? 'vo2max' : 'outdoor_vo2max',
      powerZones: ['Z5'],
      hrZones: ['Z4', 'Z5'],
    };
  }

  if (maxWorkPct >= 95 && highIntensitySec >= 90) {
    return {
      archetype: isIndoor ? 'threshold' : 'outdoor_threshold',
      powerZones: ['Z4'],
      hrZones: ['Z4'],
    };
  }

  if (maxWorkPct >= 87 && highIntensitySec >= 120) {
    return {
      archetype: isIndoor ? 'sweet_spot' : 'outdoor_sweet_spot',
      powerZones: ['SS'],
      hrZones: ['Z3', 'Z4'],
    };
  }

  if (maxWorkPct >= 76 && highIntensitySec >= 120) {
    return {
      archetype: isIndoor ? 'indoor_tempo_equiv' : 'outdoor_thu_tempo',
      powerZones: ['Z3'],
      hrZones: ['Z3'],
    };
  }

  if (effectiveDur >= 85) {
    return {
      archetype: isIndoor ? 'indoor_long_equiv' : 'outdoor_sat_long',
      powerZones: ['Z2'],
      hrZones: ['Z2'],
    };
  }

  return {
    archetype: isIndoor ? 'endurance_tue' : 'outdoor_endurance',
    powerZones: ['Z2'],
    hrZones: ['Z2'],
  };
}
