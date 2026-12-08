import type { DayKey, TabId } from '../types/wattflow';

export type ProgressSubView = 'analytics' | 'settings';
export type PlanSubView = 'schedule' | 'library';
export type PlanFilter = 'all' | 'remaining' | 'indoor' | 'outdoor';
export type ProgressScope = 'current' | 'all';

export interface AppRoute {
  tab: TabId;
  dayKey?: DayKey;
  planView: PlanSubView;
  progressView: ProgressSubView;
}

export interface PersistedUiState {
  path: string;
  savedAt: number;
  savedDate: string;
  planFilter?: PlanFilter;
  planOpenWeeks?: number[];
  progressScope?: ProgressScope;
}

export const UI_STATE_STORAGE_KEY = 'wattflow_ui_state_v1';
export const RESTORE_TTL_MS = 6 * 60 * 60 * 1000;

const DAY_KEY_RE = /^w\d+-d[1-7]$/;
const KNOWN_PATHS = new Set([
  '/today',
  '/plan',
  '/plan/library',
  '/zones',
  '/progress',
  '/progress/settings',
]);
const VALID_PLAN_FILTERS = new Set<PlanFilter>([
  'all',
  'remaining',
  'indoor',
  'outdoor',
]);

export function hasAuthCallbackParams(loc?: Location): boolean {
  const target =
    loc ?? (typeof window !== 'undefined' ? window.location : undefined);
  if (!target) return false;
  const search = new URLSearchParams(target.search);
  const rawHash = target.hash.startsWith('#')
    ? target.hash.slice(1)
    : target.hash;
  const hash = new URLSearchParams(rawHash);

  return Boolean(
    search.has('code') ||
      search.has('error') ||
      search.has('error_code') ||
      search.has('error_description') ||
      hash.has('access_token') ||
      hash.has('refresh_token') ||
      hash.has('error') ||
      hash.has('error_code') ||
      hash.has('error_description'),
  );
}

const PROVIDER_CALLBACK_KEYS = ['strava', 'intervals', 'wahoo', 'garmin'] as const;

export function parseRouteFromUrl(
  pathname: string,
  search: string,
): {
  route: AppRoute;
  isRootBare: boolean;
  hasStravaParam: boolean;
  hasProviderParam: boolean;
} {
  const params = new URLSearchParams(search);
  const hasProviderParam = PROVIDER_CALLBACK_KEYS.some((key) => {
    const val = params.get(key);
    return val === 'connected' || val === 'error';
  });

  if (hasProviderParam) {
    return {
      route: { tab: 'progress', planView: 'schedule', progressView: 'settings' },
      isRootBare: false,
      hasStravaParam: true,
      hasProviderParam: true,
    };
  }

  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  const rawDay = params.get('day');
  const dayKey = rawDay && DAY_KEY_RE.test(rawDay) ? (rawDay as DayKey) : undefined;

  if (cleanPath === '/plan/library') {
    return {
      route: { tab: 'plan', planView: 'library', progressView: 'analytics' },
      isRootBare: false,
      hasStravaParam: false,
      hasProviderParam: false,
    };
  }

  if (cleanPath === '/plan') {
    return {
      route: { tab: 'plan', planView: 'schedule', progressView: 'analytics' },
      isRootBare: false,
      hasStravaParam: false,
      hasProviderParam: false,
    };
  }

  if (cleanPath === '/zones') {
    return {
      route: { tab: 'zones', planView: 'schedule', progressView: 'analytics' },
      isRootBare: false,
      hasStravaParam: false,
      hasProviderParam: false,
    };
  }

  if (cleanPath === '/progress/settings') {
    return {
      route: { tab: 'progress', planView: 'schedule', progressView: 'settings' },
      isRootBare: false,
      hasStravaParam: false,
      hasProviderParam: false,
    };
  }

  if (cleanPath === '/progress') {
    return {
      route: { tab: 'progress', planView: 'schedule', progressView: 'analytics' },
      isRootBare: false,
      hasStravaParam: false,
      hasProviderParam: false,
    };
  }

  if (cleanPath === '/today') {
    return {
      route: { tab: 'today', dayKey, planView: 'schedule', progressView: 'analytics' },
      isRootBare: false,
      hasStravaParam: false,
      hasProviderParam: false,
    };
  }

  if (cleanPath === '/' || cleanPath === '/app') {
    return {
      route: { tab: 'today', dayKey, planView: 'schedule', progressView: 'analytics' },
      isRootBare: !params.has('day'),
      hasStravaParam: false,
      hasProviderParam: false,
    };
  }

  return {
    route: { tab: 'today', planView: 'schedule', progressView: 'analytics' },
    isRootBare: false,
    hasStravaParam: false,
    hasProviderParam: false,
  };
}

export function buildPathForRoute(
  route: AppRoute,
  todayDayKey?: DayKey,
): string {
  if (route.tab === 'plan') {
    return route.planView === 'library' ? '/plan/library' : '/plan';
  }
  if (route.tab === 'zones') return '/zones';
  if (route.tab === 'progress') {
    return route.progressView === 'settings'
      ? '/progress/settings'
      : '/progress';
  }
  if (route.dayKey && route.dayKey !== todayDayKey) {
    return `/today?day=${route.dayKey}`;
  }
  return '/today';
}

export function readPersistedUiState(): PersistedUiState | null {
  try {
    const raw = localStorage.getItem(UI_STATE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedUiState>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (
      typeof parsed.path !== 'string' ||
      typeof parsed.savedAt !== 'number' ||
      !Number.isFinite(parsed.savedAt) ||
      typeof parsed.savedDate !== 'string'
    ) {
      return null;
    }

    const planFilter =
      typeof parsed.planFilter === 'string' &&
      VALID_PLAN_FILTERS.has(parsed.planFilter as PlanFilter)
        ? (parsed.planFilter as PlanFilter)
        : undefined;

    const planOpenWeeks = Array.isArray(parsed.planOpenWeeks)
      ? parsed.planOpenWeeks.filter(
          (w): w is number =>
            typeof w === 'number' && Number.isInteger(w) && w >= 1 && w <= 52,
        )
      : undefined;

    const progressScope =
      parsed.progressScope === 'current' || parsed.progressScope === 'all'
        ? parsed.progressScope
        : undefined;

    return {
      path: parsed.path,
      savedAt: parsed.savedAt,
      savedDate: parsed.savedDate,
      planFilter,
      planOpenWeeks,
      progressScope,
    };
  } catch {
    return null;
  }
}

export function patchPersistedUiState(
  patch: Partial<PersistedUiState>,
): void {
  try {
    const existing = readPersistedUiState();
    const next: PersistedUiState = {
      path: existing?.path ?? '/today',
      savedAt: existing?.savedAt ?? Date.now(),
      savedDate: existing?.savedDate ?? '',
      ...existing,
      ...patch,
    };
    localStorage.setItem(UI_STATE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage write errors
  }
}

export function clearPersistedUiState(): void {
  try {
    localStorage.removeItem(UI_STATE_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

export function resolveInitialRoute(
  todayIso: string,
  activeTimerDayKey?: DayKey | null,
): { route: AppRoute; shouldReplaceUrl: boolean } {
  if (typeof window === 'undefined') {
    return {
      route: { tab: 'today', planView: 'schedule', progressView: 'analytics' },
      shouldReplaceUrl: false,
    };
  }

  if (hasAuthCallbackParams()) {
    return {
      route: { tab: 'today', planView: 'schedule', progressView: 'analytics' },
      shouldReplaceUrl: false,
    };
  }

  const parsed = parseRouteFromUrl(
    window.location.pathname,
    window.location.search,
  );

  if (parsed.hasStravaParam) {
    return { route: parsed.route, shouldReplaceUrl: false };
  }

  if (!parsed.isRootBare) {
    const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
    return {
      route: parsed.route,
      shouldReplaceUrl:
        cleanPath === '/' || cleanPath === '/app' || !KNOWN_PATHS.has(cleanPath),
    };
  }

  if (activeTimerDayKey) {
    return {
      route: {
        tab: 'today',
        dayKey: activeTimerDayKey,
        planView: 'schedule',
        progressView: 'analytics',
      },
      shouldReplaceUrl: true,
    };
  }

  const saved = readPersistedUiState();
  if (
    saved?.path &&
    saved.savedDate === todayIso &&
    Date.now() - saved.savedAt <= RESTORE_TTL_MS
  ) {
    const restoredUrl = new URL(saved.path, 'https://wattflow.local');
    const restored = parseRouteFromUrl(restoredUrl.pathname, restoredUrl.search);
    return { route: restored.route, shouldReplaceUrl: true };
  }

  return {
    route: { tab: 'today', planView: 'schedule', progressView: 'analytics' },
    shouldReplaceUrl: true,
  };
}
