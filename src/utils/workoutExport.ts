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

export function downloadWorkoutFile(params: {
  format: 'zwo' | 'erg';
  name: string;
  description: string;
  blocks: WorkoutBlock[];
  ftpWatts?: number | null;
  dateIso: string;
}): void {
  if (typeof document === 'undefined' || params.blocks.length === 0) return;

  let content = '';
  let ext = 'zwo';
  let mime = 'application/xml;charset=utf-8';

  if (params.format === 'zwo') {
    content = buildZwoContent({
      name: params.name,
      description: params.description,
      blocks: params.blocks,
    });
    ext = 'zwo';
  } else {
    const built = buildErgContent({
      name: params.name,
      description: params.description,
      blocks: params.blocks,
      ftpWatts: params.ftpWatts,
    });
    content = built.content;
    ext = built.ext;
    mime = 'text/plain;charset=utf-8';
  }

  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `wattflow-${params.dateIso}-${sanitizeSlug(params.name)}.${ext}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
