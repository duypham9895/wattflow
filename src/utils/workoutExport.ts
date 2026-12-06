import type { WorkoutBlock } from '../types/wattflow';

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function parseAvgCadence(cadence?: string): number | null {
  if (!cadence) return null;
  const nums = cadence.match(/\d+/g)?.map(Number).filter((n) => Number.isFinite(n));
  if (!nums || nums.length === 0) return null;
  if (nums.length === 1) return nums[0];
  return Math.round((nums[0] + nums[1]) / 2);
}

function sanitizeSlug(name: string): string {
  const cleaned = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'wattflow-workout';
}

export function buildZwoContent(params: {
  name: string;
  description: string;
  blocks: WorkoutBlock[];
  author?: string;
}): string {
  const author = params.author ?? 'WattFlow';
  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<workout_file>',
    `  <author>${escapeXml(author)}</author>`,
    `  <name>${escapeXml(params.name)}</name>`,
    `  <description>${escapeXml(params.description)}</description>`,
    '  <sportType>bike</sportType>',
    '  <tags>',
    '    <tag name="WattFlow"/>',
    '  </tags>',
    '  <workout>',
  ];

  for (const b of params.blocks) {
    const dur = Math.max(15, Math.round(b.durationSec));
    const lowFrac = Number((b.powerPctLow / 100).toFixed(2));
    const highFrac = Number((b.powerPctHigh / 100).toFixed(2));
    const midFrac = Number((((b.powerPctLow + b.powerPctHigh) / 2) / 100).toFixed(2));
    const cad = parseAvgCadence(b.cadenceRpm);
    const cadAttr = cad ? ` Cadence="${cad}"` : '';

    if (b.kind === 'warmup') {
      lines.push(
        `    <Warmup Duration="${dur}" PowerLow="${lowFrac}" PowerHigh="${highFrac}"${cadAttr}/>`,
      );
    } else if (b.kind === 'cooldown') {
      lines.push(
        `    <Cooldown Duration="${dur}" PowerLow="${highFrac}" PowerHigh="${lowFrac}"${cadAttr}/>`,
      );
    } else {
      lines.push(
        `    <SteadyState Duration="${dur}" Power="${midFrac}"${cadAttr}/>`,
      );
    }
  }

  lines.push('  </workout>');
  lines.push('</workout_file>');
  return lines.join('\n');
}

export function buildErgContent(params: {
  name: string;
  description: string;
  blocks: WorkoutBlock[];
  ftpWatts?: number | null;
}): { content: string; ext: 'erg' | 'mrc' } {
  const hasFtp = Boolean(params.ftpWatts && params.ftpWatts >= 50);
  const ext: 'erg' | 'mrc' = hasFtp ? 'erg' : 'mrc';
  const safeFtp = hasFtp ? Math.round(params.ftpWatts!) : 200;

  const headerLines = [
    '[COURSE HEADER]',
    'VERSION = 2',
    'UNITS = ENGLISH',
    `DESCRIPTION = ${params.description.replace(/[\r\n]+/g, ' ')}`,
    `FILE NAME = ${sanitizeSlug(params.name)}.${ext}`,
    ...(hasFtp ? [`FTP = ${safeFtp}`] : []),
    hasFtp ? 'MINUTES WATTS' : 'MINUTES PERCENT',
    '[END COURSE HEADER]',
    '[COURSE DATA]',
  ];

  const dataLines: string[] = [];
  let cursorMin = 0;

  for (const b of params.blocks) {
    const durMin = b.durationSec / 60;
    const startPct = b.kind === 'warmup' ? b.powerPctLow : b.kind === 'cooldown' ? b.powerPctHigh : (b.powerPctLow + b.powerPctHigh) / 2;
    const endPct = b.kind === 'warmup' ? b.powerPctHigh : b.kind === 'cooldown' ? b.powerPctLow : (b.powerPctLow + b.powerPctHigh) / 2;

    const v1 = hasFtp ? Math.round((safeFtp * startPct) / 100) : Math.round(startPct);
    const v2 = hasFtp ? Math.round((safeFtp * endPct) / 100) : Math.round(endPct);

    dataLines.push(`${cursorMin.toFixed(2)}\t${v1}`);
    cursorMin += durMin;
    dataLines.push(`${cursorMin.toFixed(2)}\t${v2}`);
  }

  dataLines.push('[END COURSE DATA]');
  return {
    content: [...headerLines, ...dataLines].join('\r\n'),
    ext,
  };
}

export async function buildFitWorkoutBytes(params: {
  name: string;
  blocks: WorkoutBlock[];
  ftpWatts?: number | null;
}): Promise<Uint8Array> {
  const { FitBaseType, FitEncoder } = await import('fit-file-parser/encoder');
  const enc = new FitEncoder();
  const hasFtp = Boolean(params.ftpWatts && params.ftpWatts >= 50);
  const safeFtp = hasFtp ? Math.round(params.ftpWatts!) : 0;

  const fixedAsciiBytes = (raw: string, byteWidth: number): Uint8Array => {
    const ascii = raw
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\x20-\x7e]/g, ' ')
      .trim();
    const out = new Uint8Array(byteWidth);
    const maxCopy = Math.min(byteWidth - 1, ascii.length);
    for (let i = 0; i < maxCopy; i += 1) {
      out[i] = ascii.charCodeAt(i);
    }
    return out;
  };

  enc.writeMessage(
    0,
    [
      { number: 0, size: 1, baseType: FitBaseType.Enum, value: 5 }, // workout file
      { number: 1, size: 2, baseType: FitBaseType.Uint16, value: 1 }, // development/garmin
      { number: 2, size: 2, baseType: FitBaseType.Uint16, value: 1 },
      { number: 3, size: 4, baseType: FitBaseType.Uint32z, value: 1001 },
      {
        number: 4,
        size: 4,
        baseType: FitBaseType.Uint32,
        value: FitEncoder.toFitTimestamp(new Date()),
      },
    ],
    0,
  );

  const wktNameBytes = fixedAsciiBytes(params.name || 'WattFlow Workout', 32);
  enc.writeMessage(
    26,
    [
      { number: 4, size: 1, baseType: FitBaseType.Enum, value: 2 }, // cycling
      { number: 5, size: 4, baseType: FitBaseType.Uint32z, value: 32 },
      { number: 6, size: 2, baseType: FitBaseType.Uint16, value: params.blocks.length },
      { number: 8, size: wktNameBytes.byteLength, baseType: FitBaseType.String, value: wktNameBytes },
    ],
    1,
  );

  params.blocks.forEach((b, idx) => {
    const stepLabel = fixedAsciiBytes(`${b.zoneId} ${b.kind}`, 24);
    const durMs = Math.max(15, Math.round(b.durationSec)) * 1000;
    const lowTarget = hasFtp
      ? 1000 + Math.max(40, Math.round((safeFtp * b.powerPctLow) / 100))
      : Math.max(20, Math.round(b.powerPctLow));
    const highTarget = hasFtp
      ? 1000 + Math.max(45, Math.round((safeFtp * b.powerPctHigh) / 100))
      : Math.max(25, Math.round(b.powerPctHigh));
    const intensity =
      b.kind === 'warmup' ? 2 : b.kind === 'cooldown' ? 3 : b.kind === 'rest' ? 1 : 0;

    enc.writeMessage(
      27,
      [
        { number: 254, size: 2, baseType: FitBaseType.Uint16, value: idx },
        { number: 0, size: stepLabel.byteLength, baseType: FitBaseType.String, value: stepLabel },
        { number: 1, size: 1, baseType: FitBaseType.Enum, value: 0 }, // time duration
        { number: 2, size: 4, baseType: FitBaseType.Uint32, value: durMs },
        { number: 3, size: 1, baseType: FitBaseType.Enum, value: 4 }, // power target
        { number: 4, size: 4, baseType: FitBaseType.Uint32, value: 0 }, // custom power range
        { number: 5, size: 4, baseType: FitBaseType.Uint32, value: lowTarget },
        { number: 6, size: 4, baseType: FitBaseType.Uint32, value: highTarget },
        { number: 7, size: 1, baseType: FitBaseType.Enum, value: intensity },
      ],
      2,
    );
  });

  return enc.close();
}

export async function downloadWorkoutFile(params: {
  format: 'zwo' | 'erg' | 'fit';
  name: string;
  description: string;
  blocks: WorkoutBlock[];
  ftpWatts?: number | null;
  dateIso: string;
}): Promise<void> {
  if (typeof document === 'undefined' || params.blocks.length === 0) return;

  let body: BlobPart = '';
  let ext = 'zwo';
  let mime = 'application/xml;charset=utf-8';

  if (params.format === 'zwo') {
    body = buildZwoContent({
      name: params.name,
      description: params.description,
      blocks: params.blocks,
    });
    ext = 'zwo';
  } else if (params.format === 'fit') {
    const rawBytes = await buildFitWorkoutBytes({
      name: params.name,
      blocks: params.blocks,
      ftpWatts: params.ftpWatts,
    });
    body = rawBytes.buffer.slice(
      rawBytes.byteOffset,
      rawBytes.byteOffset + rawBytes.byteLength,
    ) as ArrayBuffer;
    ext = 'fit';
    mime = 'application/octet-stream';
  } else {
    const built = buildErgContent({
      name: params.name,
      description: params.description,
      blocks: params.blocks,
      ftpWatts: params.ftpWatts,
    });
    body = built.content;
    ext = built.ext;
    mime = 'text/plain;charset=utf-8';
  }

  const blob = new Blob([body], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `wattflow-${params.dateIso}-${sanitizeSlug(params.name)}.${ext}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
