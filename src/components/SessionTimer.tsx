import { ChevronUp, Pause, Play, RotateCcw, Sun, Timer } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  clearPersistedTimer,
  readPersistedTimer,
  writePersistedTimer,
} from '../lib/timerStorage';
import type { WorkoutBlock } from '../types/wattflow';

interface SessionTimerProps {
  dayDate: string;
  durationMin: number;
  targetPower: string | null;
  targetHr: string | null;
  cadenceTarget?: string;
  blocks?: WorkoutBlock[];
  ftpWatts?: number | null;
}

interface WakeLockSentinelLike {
  release: () => Promise<void>;
  addEventListener?: (type: 'release', listener: () => void) => void;
  removeEventListener?: (type: 'release', listener: () => void) => void;
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) return `${hrs}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

export function SessionTimer({
  dayDate,
  durationMin,
  targetPower,
  targetHr,
  cadenceTarget,
  blocks,
  ftpWatts,
}: SessionTimerProps) {
  const { lang, t } = useLanguage();
  const [expanded, setExpanded] = useState(false);
  const [running, setRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [wakeLockHeld, setWakeLockHeld] = useState(false);

  const accumulatedMsRef = useRef(0);
  const startedAtMsRef = useRef<number | null>(null);
  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);

  const releaseWakeLock = () => {
    if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
    setWakeLockHeld(false);
  };

  useEffect(() => {
    const saved = readPersistedTimer();
    if (saved && saved.dayDate === dayDate) {
      accumulatedMsRef.current = saved.accumulatedMs;
      startedAtMsRef.current = saved.running ? saved.startedAtMs : null;
      const totalMs =
        saved.accumulatedMs +
        (saved.running && saved.startedAtMs !== null
          ? Math.max(0, Date.now() - saved.startedAtMs)
          : 0);
      setElapsedSec(Math.floor(totalMs / 1000));
      setRunning(saved.running);
      setExpanded(saved.expanded || saved.running || saved.accumulatedMs > 0);
    } else {
      setRunning(false);
      setElapsedSec(0);
      accumulatedMsRef.current = 0;
      startedAtMsRef.current = null;
      setExpanded(false);
    }
    releaseWakeLock();
  }, [dayDate]);

  useEffect(() => {
    if (!running) {
      releaseWakeLock();
      return;
    }

    let cancelled = false;
    let wakeLockPending = false;
    let activeSentinel: WakeLockSentinelLike | null = null;
    const handleSentinelRelease = () => {
      if (wakeLockRef.current === activeSentinel) {
        wakeLockRef.current = null;
      }
      if (!cancelled) setWakeLockHeld(false);
    };

    const acquireWakeLock = () => {
      if (cancelled || wakeLockRef.current || wakeLockPending) return;
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
      };
      if (!nav.wakeLock?.request) return;
      wakeLockPending = true;
      nav.wakeLock
        .request('screen')
        .then((sentinel) => {
          if (cancelled) {
            sentinel.release().catch(() => {});
            return;
          }
          activeSentinel = sentinel;
          wakeLockRef.current = sentinel;
          sentinel.addEventListener?.('release', handleSentinelRelease);
          setWakeLockHeld(true);
        })
        .catch(() => {
          if (!cancelled) setWakeLockHeld(false);
        })
        .finally(() => {
          wakeLockPending = false;
        });
    };

    acquireWakeLock();

    const tick = () => {
      if (startedAtMsRef.current === null) return;
      const totalMs =
        accumulatedMsRef.current +
        Math.max(0, Date.now() - startedAtMsRef.current);
      setElapsedSec(Math.floor(totalMs / 1000));
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        tick();
        if (!wakeLockRef.current) {
          acquireWakeLock();
        }
      }
    };

    tick();
    const id = window.setInterval(tick, 250);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      cancelled = true;
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (activeSentinel) {
        activeSentinel.removeEventListener?.('release', handleSentinelRelease);
      }
      releaseWakeLock();
    };
  }, [running]);

  const handleToggleRun = () => {
    if (running) {
      let nextAccumulated = accumulatedMsRef.current;
      if (startedAtMsRef.current !== null) {
        nextAccumulated += Math.max(0, Date.now() - startedAtMsRef.current);
        accumulatedMsRef.current = nextAccumulated;
        startedAtMsRef.current = null;
      }
      setElapsedSec(Math.floor(nextAccumulated / 1000));
      setRunning(false);
      writePersistedTimer({
        dayDate,
        running: false,
        accumulatedMs: nextAccumulated,
        startedAtMs: null,
        expanded: true,
      });
    } else {
      const now = Date.now();
      startedAtMsRef.current = now;
      setRunning(true);
      setExpanded(true);
      writePersistedTimer({
        dayDate,
        running: true,
        accumulatedMs: accumulatedMsRef.current,
        startedAtMs: now,
        expanded: true,
      });
    }
  };

  const handleReset = () => {
    setRunning(false);
    accumulatedMsRef.current = 0;
    startedAtMsRef.current = null;
    setElapsedSec(0);
    const saved = readPersistedTimer();
    if (saved?.dayDate === dayDate) {
      clearPersistedTimer();
    }
  };

  const handleToggleExpand = (nextExpanded: boolean) => {
    setExpanded(nextExpanded);
    if (running || accumulatedMsRef.current > 0) {
      writePersistedTimer({
        dayDate,
        running,
        accumulatedMs: accumulatedMsRef.current,
        startedAtMs: startedAtMsRef.current,
        expanded: nextExpanded,
      });
    }
  };

  const blocksTotalSec = useMemo(
    () => (blocks && blocks.length > 0 ? blocks.reduce((sum, b) => sum + b.durationSec, 0) : 0),
    [blocks],
  );
  const plannedSeconds = blocksTotalSec > 0 ? blocksTotalSec : Math.max(60, durationMin * 60);
  const plannedMin = Math.round(plannedSeconds / 60);
  const minUnit = lang === 'vi' ? 'phút' : 'min';
  const progressPct = Math.min(100, Math.round((elapsedSec / plannedSeconds) * 100));

  const activeBlockState = useMemo(() => {
    if (!blocks || blocks.length === 0) return null;
    let cursor = 0;
    for (let i = 0; i < blocks.length; i += 1) {
      const b = blocks[i];
      const end = cursor + b.durationSec;
      if (elapsedSec < end || i === blocks.length - 1) {
        const remainingSec = Math.max(0, end - elapsedSec);
        const next = i + 1 < blocks.length ? blocks[i + 1] : null;
        return { block: b, remainingSec, next, index: i + 1, total: blocks.length };
      }
      cursor = end;
    }
    return null;
  }, [blocks, elapsedSec]);

  const formatBlockWatts = (b: WorkoutBlock) => {
    if (ftpWatts && ftpWatts >= 50) {
      const lo = Math.round((ftpWatts * b.powerPctLow) / 100);
      const hi = Math.round((ftpWatts * b.powerPctHigh) / 100);
      return lo === hi ? `${lo} W (${b.zoneId})` : `${lo}–${hi} W (${b.zoneId})`;
    }
    return b.powerPctLow === b.powerPctHigh
      ? `${b.powerPctLow}% FTP (${b.zoneId})`
      : `${b.powerPctLow}–${b.powerPctHigh}% FTP (${b.zoneId})`;
  };

  if (!expanded) {
    return (
      <div className="border-t border-[var(--rule)] pt-3">
        <button
          type="button"
          onClick={() => handleToggleExpand(true)}
          className="wf-btn flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-2.5 text-left wf-hover-elevated"
        >
          <span className="inline-flex items-center gap-2 text-[14px] font-semibold text-[var(--accent-volt)]">
            <Timer className="h-4 w-4 shrink-0" />
            <span>{t.today.timer.openBtn}</span>
          </span>
          <span className="tabular-nums shrink-0 whitespace-nowrap text-[13px] font-medium text-[var(--text-secondary)]">
            {running || elapsedSec > 0
              ? `${formatClock(elapsedSec)} · ${plannedMin} ${minUnit}`
              : `${plannedMin} ${minUnit}`}
          </span>
        </button>
      </div>
    );
  }

  return (
    <section
      aria-label={t.today.timer.openBtn}
      className="wf-panel space-y-3 border-t border-[var(--rule)] pt-3.5"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex items-center gap-2 text-[13px] font-semibold text-[var(--text-secondary)]">
          <Timer className="h-4 w-4 shrink-0 text-[var(--accent-volt)]" />
          <span className="shrink-0 whitespace-nowrap">{t.today.timer.elapsedLabel}</span>
        </div>
        <button
          type="button"
          onClick={() => handleToggleExpand(false)}
          className="wf-btn inline-flex min-h-[44px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 text-[13px] font-medium text-[var(--text-secondary)] wf-hover-elevated"
        >
          <span>{t.today.timer.collapseBtn}</span>
          <ChevronUp className="h-4 w-4 shrink-0" />
        </button>
      </div>

      {wakeLockHeld && (
        <p className="inline-flex items-center gap-1.5 text-[13px] text-[var(--outdoor-text)]">
          <Sun className="h-3.5 w-3.5 shrink-0" />
          <span>{t.today.timer.wakeLockActive}</span>
        </p>
      )}

      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-display tabular-nums text-4xl font-bold tracking-tight text-[var(--text-primary)]">
          {formatClock(elapsedSec)}
        </p>
        <p className="tabular-nums whitespace-nowrap text-[13px] font-medium text-[var(--text-secondary)]">
          {t.today.timer.plannedLabel}: {formatClock(plannedSeconds)}
        </p>
      </div>

      <div
        aria-hidden="true"
        className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]"
      >
        <div
          className="wf-progress-bar h-full rounded-full bg-[var(--accent-volt)]"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {activeBlockState && (
        <div className="space-y-1 border-l-2 border-[var(--accent-volt)] pl-3 py-0.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
            <span className="font-bold text-[var(--text-primary)]">
              {t.today.timer.blockTargetLabel} ({activeBlockState.index}/{activeBlockState.total}):{' '}
              {lang === 'vi' ? activeBlockState.block.labelVi : activeBlockState.block.labelEn}
            </span>
            <span className="tabular-nums font-bold text-[var(--accent-volt)]">
              {t.today.timer.blockRemainingLabel}: {formatClock(activeBlockState.remainingSec)}
            </span>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[13px]">
            <span className="tabular-nums font-semibold text-[var(--accent-volt)]">
              {formatBlockWatts(activeBlockState.block)}
            </span>
            {activeBlockState.block.cadenceRpm && (
              <span className="tabular-nums text-[var(--text-secondary)]">
                {activeBlockState.block.cadenceRpm}
              </span>
            )}
          </div>
          {activeBlockState.next && (
            <p className="text-[13px] text-[var(--text-muted)]">
              {t.today.timer.upNextLabel}:{' '}
              {lang === 'vi' ? activeBlockState.next.labelVi : activeBlockState.next.labelEn} (
              {Math.round(activeBlockState.next.durationSec / 60)}m ·{' '}
              {formatBlockWatts(activeBlockState.next)})
            </p>
          )}
        </div>
      )}

      {(activeBlockState ? targetHr : targetPower || targetHr || cadenceTarget) && (
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
          {!activeBlockState && targetPower && (
            <span className="tabular-nums font-semibold text-[var(--accent-volt)]">
              {targetPower}
            </span>
          )}
          {targetHr && (
            <span className="tabular-nums font-semibold text-[var(--text-primary)]">
              {targetHr}
            </span>
          )}
          {!activeBlockState && cadenceTarget && (
            <span className="tabular-nums text-[var(--text-secondary)]">
              {cadenceTarget}
            </span>
          )}
        </div>
      )}

      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={handleToggleRun}
          className={`wf-btn inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-[14px] font-bold ${
            running
              ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] wf-hover-surface'
              : 'bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
          }`}
        >
          {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          <span>
            {running
              ? t.today.timer.pauseBtn
              : elapsedSec > 0
                ? t.today.timer.resumeBtn
                : t.today.timer.startBtn}
          </span>
        </button>

        <button
          type="button"
          onClick={handleReset}
          disabled={elapsedSec === 0 && !running}
          aria-label={t.today.timer.resetBtn}
          className="wf-btn inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--rule-ui)] bg-transparent px-4 text-[13px] font-semibold text-[var(--text-primary)] disabled:opacity-40 wf-hover-elevated"
        >
          <RotateCcw className="h-4 w-4" />
          <span>{t.today.timer.resetBtn}</span>
        </button>
      </div>
    </section>
  );
}
