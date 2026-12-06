const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const TIMER_STORAGE_KEY = 'wattflow_session_timer_v1';

export interface PersistedTimerState {
  dayDate: string;
  running: boolean;
  accumulatedMs: number;
  startedAtMs: number | null;
  expanded: boolean;
}

export function readPersistedTimer(): PersistedTimerState | null {
  try {
    const raw = localStorage.getItem(TIMER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedTimerState>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (typeof parsed.dayDate !== 'string' || !ISO_DATE_RE.test(parsed.dayDate)) {
      return null;
    }
    const accumulatedMs =
      typeof parsed.accumulatedMs === 'number' &&
      Number.isFinite(parsed.accumulatedMs) &&
      parsed.accumulatedMs >= 0
        ? parsed.accumulatedMs
        : 0;
    const startedAtMs =
      typeof parsed.startedAtMs === 'number' &&
      Number.isFinite(parsed.startedAtMs) &&
      parsed.startedAtMs > 0
        ? parsed.startedAtMs
        : null;
    const running = Boolean(parsed.running && startedAtMs !== null);
    return {
      dayDate: parsed.dayDate,
      running,
      accumulatedMs,
      startedAtMs: running ? startedAtMs : null,
      expanded: Boolean(parsed.expanded || running || accumulatedMs > 0),
    };
  } catch {
    return null;
  }
}

export function writePersistedTimer(state: PersistedTimerState): void {
  try {
    localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage write errors in restricted contexts
  }
}

export function clearPersistedTimer(): void {
  try {
    localStorage.removeItem(TIMER_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

export function getActivePersistedTimerDayDate(): string | null {
  const saved = readPersistedTimer();
  if (!saved || !saved.running || saved.startedAtMs === null) return null;
  return saved.dayDate;
}
