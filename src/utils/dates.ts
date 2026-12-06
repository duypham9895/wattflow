import type { Language } from '../types/wattflow';

export const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';

export function getTodayVN(): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: VN_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date());
}

export function parseIsoDateUTC(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

export function formatIsoDateUTC(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(iso: string, offsetDays: number): string {
  const dt = parseIsoDateUTC(iso);
  dt.setUTCDate(dt.getUTCDate() + offsetDays);
  return formatIsoDateUTC(dt);
}

export function diffDays(startIso: string, endIso: string): number {
  const msPerDay = 86_400_000;
  const start = parseIsoDateUTC(startIso).getTime();
  const end = parseIsoDateUTC(endIso).getTime();
  return Math.round((end - start) / msPerDay);
}

export function formatDateShort(iso: string, lang: Language): string {
  const dt = parseIsoDateUTC(iso);
  if (lang === 'vi') {
    const d = String(dt.getUTCDate()).padStart(2, '0');
    const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
    return `${d}/${m}`;
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

export function formatDateFull(iso: string, lang: Language): string {
  const dt = parseIsoDateUTC(iso);
  if (lang === 'vi') {
    const d = String(dt.getUTCDate()).padStart(2, '0');
    const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const y = dt.getUTCFullYear();
    return `${d}/${m}/${y}`;
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

export function formatDayNumber(iso: string): string {
  const dt = parseIsoDateUTC(iso);
  return String(dt.getUTCDate());
}

export function formatDateRange(startIso: string, endIso: string, lang: Language): string {
  return `${formatDateShort(startIso, lang)} – ${formatDateShort(endIso, lang)}`;
}

export function getUpcomingMondayIso(iso: string): string {
  const dt = parseIsoDateUTC(iso);
  const dow = dt.getUTCDay();
  if (dow === 1) return iso;
  const daysUntilMonday = dow === 0 ? 1 : 8 - dow;
  return addDays(iso, daysUntilMonday);
}
