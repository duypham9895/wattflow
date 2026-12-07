import type { TranslationSchema } from '../i18n/vi';
import type { CycleRecord, Language, PlannedWeek } from '../types/wattflow';

function formatIcsLocalDateTime(isoDate: string, hhmm: string): string {
  const [y, m, d] = isoDate.split('-');
  const [hh, mm] = hhmm.split(':');
  return `${y}${m}${d}T${hh}${mm}00`;
}

function addMinutesToTimeWindow(timeWindow: string, durationMin: number): {
  startHHMM: string;
  endHHMM: string;
  isEarlyMorning: boolean;
} {
  const match = timeWindow.match(/^(\d{2}:\d{2})/);
  const startHHMM = match ? match[1] : '19:00';
  const [sh, sm] = startHHMM.split(':').map(Number);
  const startTotal = sh * 60 + sm;
  const endTotal = startTotal + Math.max(20, durationMin);
  const eh = String(Math.floor(endTotal / 60) % 24).padStart(2, '0');
  const em = String(endTotal % 60).padStart(2, '0');
  return {
    startHHMM,
    endHHMM: `${eh}:${em}`,
    isEarlyMorning: sh < 8,
  };
}

function escapeIcsText(raw: string): string {
  return raw
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function buildCycleIcsContent(
  cycle: CycleRecord,
  weeks: PlannedWeek[],
  t: TranslationSchema,
  lang: Language,
): string {
  const seasonName = lang === 'vi' ? cycle.nameVi : cycle.nameEn;
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//WattFlow//Cycling Plan//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:WattFlow - ${escapeIcsText(seasonName)}`,
    'X-WR-TIMEZONE:Asia/Ho_Chi_Minh',
  ];

  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';

  for (const w of weeks) {
    for (const day of w.days) {
      const hasStrength = day.offBike?.kind === 'heavy_strength';
      if (day.type === 'rest' && !hasStrength) continue;

      if (day.type === 'rest' && day.offBike) {
        const title = lang === 'vi' ? day.offBike.titleVi : day.offBike.titleEn;
        const note = lang === 'vi' ? day.offBike.phaseNoteVi : day.offBike.phaseNoteEn;
        const { startHHMM, endHHMM } = addMinutesToTimeWindow('18:30', day.offBike.durationMin);
        const dtStart = formatIcsLocalDateTime(day.date, startHHMM);
        const dtEnd = formatIcsLocalDateTime(day.date, endHHMM);
        const exList = day.offBike.exercises
          .map((e) => `${lang === 'vi' ? e.nameVi : e.nameEn} (${lang === 'vi' ? e.setsRepsVi : e.setsRepsEn})`)
          .join('\n');
        const desc = `${t.today.weekLabel} ${day.weekNumber}/${cycle.totalWeeks}\n${note}\n${exList}`;

        lines.push('BEGIN:VEVENT');
        lines.push(`UID:wattflow-${cycle.id}-${day.date}-strength@wattflow.app`);
        lines.push(`DTSTAMP:${stamp}`);
        lines.push(`DTSTART;TZID=Asia/Ho_Chi_Minh:${dtStart}`);
        lines.push(`DTEND;TZID=Asia/Ho_Chi_Minh:${dtEnd}`);
        lines.push(`SUMMARY:${escapeIcsText(`WattFlow · ${title}`)}`);
        lines.push(`DESCRIPTION:${escapeIcsText(desc)}`);
        lines.push('BEGIN:VALARM');
        lines.push('ACTION:DISPLAY');
        lines.push(`DESCRIPTION:${escapeIcsText(title)}`);
        lines.push('TRIGGER:-PT15M');
        lines.push('END:VALARM');
        lines.push('END:VEVENT');
        continue;
      }

      const copy = t.workouts[day.archetype];
      const rideTitle = day.customTitle ?? copy.title;
      const rideTip = day.customDescription || copy.coachTip;
      const { startHHMM, endHHMM, isEarlyMorning } = addMinutesToTimeWindow(
        day.timeWindow,
        day.durationMin,
      );
      const dtStart = formatIcsLocalDateTime(day.date, startHHMM);
      const dtEnd = formatIcsLocalDateTime(day.date, endHHMM);

      const offBikeSummary =
        hasStrength && day.offBike
          ? `+ ${lang === 'vi' ? day.offBike.titleVi : day.offBike.titleEn}`
          : '';

      const descParts = [
        `${t.today.weekLabel} ${day.weekNumber}/${cycle.totalWeeks}`,
        day.indoorInstruction ? `${day.indoorInstruction}` : '',
        day.distanceKm ? `${day.distanceKm}` : `${day.durationMin} min`,
        offBikeSummary,
        rideTip,
      ].filter(Boolean);

      lines.push('BEGIN:VEVENT');
      lines.push(`UID:wattflow-${cycle.id}-${day.date}@wattflow.app`);
      lines.push(`DTSTAMP:${stamp}`);
      lines.push(`DTSTART;TZID=Asia/Ho_Chi_Minh:${dtStart}`);
      lines.push(`DTEND;TZID=Asia/Ho_Chi_Minh:${dtEnd}`);
      lines.push(
        `SUMMARY:${escapeIcsText(`WattFlow · ${rideTitle}${hasStrength ? ' + Strength' : ''}`)}`,
      );
      lines.push(`DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`);

      if (isEarlyMorning) {
        // Night-before reminder (8h prior = ~21:00) + 30m prior (04:30)
        lines.push('BEGIN:VALARM');
        lines.push('ACTION:DISPLAY');
        lines.push(`DESCRIPTION:${escapeIcsText(rideTitle)}`);
        lines.push('TRIGGER:-PT8H');
        lines.push('END:VALARM');

        lines.push('BEGIN:VALARM');
        lines.push('ACTION:DISPLAY');
        lines.push(`DESCRIPTION:${escapeIcsText(rideTitle)}`);
        lines.push('TRIGGER:-PT30M');
        lines.push('END:VALARM');
      } else {
        lines.push('BEGIN:VALARM');
        lines.push('ACTION:DISPLAY');
        lines.push(`DESCRIPTION:${escapeIcsText(rideTitle)}`);
        lines.push('TRIGGER:-PT15M');
        lines.push('END:VALARM');
      }

      lines.push('END:VEVENT');
    }
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadCycleIcs(
  cycle: CycleRecord,
  weeks: PlannedWeek[],
  t: TranslationSchema,
  lang: Language,
): void {
  const content = buildCycleIcsContent(cycle, weeks, t, lang);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `wattflow-${cycle.type}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
