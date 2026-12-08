import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { BottomNav } from './components/BottomNav';
import { Header } from './components/Header';
import { TodayTab } from './components/TodayTab';
import { findDayByDateInCycle } from './data/cycleGenerator';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext';
import type { TranslationSchema } from './i18n/vi';
import {
  buildPathForRoute,
  hasAuthCallbackParams,
  parseRouteFromUrl,
  patchPersistedUiState,
  resolveInitialRoute,
  type AppRoute,
  type PlanSubView,
  type ProgressSubView,
} from './lib/router';
import { getActivePersistedTimerDayDate } from './lib/timerStorage';
import { useWattFlow, WattFlowProvider } from './store/useWattFlowStore';
import type { DayKey, Language, TabId } from './types/wattflow';

const loadAuthScreen = () => import('./components/AuthScreen');
const loadOnboardingWizard = () => import('./components/OnboardingWizard');
const loadPlanTab = () => import('./components/PlanTab');
const loadZonesTab = () => import('./components/ZonesTab');
const loadProgressTab = () => import('./components/ProgressTab');

const AuthScreen = lazy(() =>
  loadAuthScreen().then((m) => ({ default: m.AuthScreen })),
);
const OnboardingWizard = lazy(() =>
  loadOnboardingWizard().then((m) => ({ default: m.OnboardingWizard })),
);
const PlanTab = lazy(() =>
  loadPlanTab().then((m) => ({ default: m.PlanTab })),
);
const ZonesTab = lazy(() =>
  loadZonesTab().then((m) => ({ default: m.ZonesTab })),
);
const ProgressTab = lazy(() =>
  loadProgressTab().then((m) => ({ default: m.ProgressTab })),
);

function prefetchTab(tab: TabId): void {
  if (tab === 'plan') void loadPlanTab();
  else if (tab === 'zones') void loadZonesTab();
  else if (tab === 'progress') void loadProgressTab();
}

function FullScreenShellFallback() {
  return (
    <div className="min-h-dvh bg-[var(--bg-app)] text-[var(--text-primary)]">
      <div className="border-b border-[var(--rule)] bg-[var(--bg-chrome)] pt-safe">
        <div className="mx-auto flex h-12 max-w-2xl items-center px-4 pb-2">
          <div className="h-6 w-28 rounded-md bg-[var(--bg-surface)]" />
        </div>
      </div>
      <div className="mx-auto max-w-2xl space-y-4 px-4 pt-6">
        <div className="h-8 w-48 rounded-lg bg-[var(--bg-surface)]" />
        <div className="h-32 rounded-2xl bg-[var(--bg-surface)]" />
      </div>
    </div>
  );
}

function TabSkeleton() {
  const { t } = useLanguage();
  return (
    <div aria-busy="true" className="space-y-4 py-2">
      <span className="sr-only">{t.app.loadingTab}</span>
      <div className="h-7 w-40 rounded-lg bg-[var(--bg-surface)]" />
      <div className="h-24 rounded-2xl bg-[var(--bg-surface)]" />
      <div className="h-40 rounded-2xl bg-[var(--bg-surface)]" />
    </div>
  );
}

function WattFlowActiveShell() {
  const { weeks, allDaysMap, activeCycle, todayIso } = useWattFlow();

  const todayLookup = useMemo(
    () => findDayByDateInCycle(weeks, todayIso),
    [weeks, todayIso],
  );

  const activeTimerDayDate = useMemo(
    () => getActivePersistedTimerDayDate(),
    [],
  );
  const activeTimerDayKey = useMemo(() => {
    if (!activeTimerDayDate) return null;
    for (const w of weeks) {
      for (const d of w.days) {
        if (d.date === activeTimerDayDate) return d.dayKey;
      }
    }
    return null;
  }, [weeks, activeTimerDayDate]);

  const initialResolution = useMemo(() => {
    const resolved = resolveInitialRoute(todayIso, activeTimerDayKey);
    if (resolved.route.dayKey && !allDaysMap.has(resolved.route.dayKey)) {
      return {
        route: { ...resolved.route, dayKey: undefined },
        shouldReplaceUrl: true,
      };
    }
    return resolved;
    // Resolve initial URL & iOS PWA restore once on active shell mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [route, setRoute] = useState<AppRoute>(initialResolution.route);
  const [visitedTabs, setVisitedTabs] = useState<Set<TabId>>(
    () => new Set([initialResolution.route.tab]),
  );
  const [selectedDayKey, setSelectedDayKey] = useState<DayKey>(() => {
    const initialDay = initialResolution.route.dayKey;
    if (initialDay && allDaysMap.has(initialDay)) {
      return initialDay;
    }
    return todayLookup.day.dayKey;
  });
  const [libraryTargetDate, setLibraryTargetDate] = useState<string | null>(null);

  const scrollPositionsRef = useRef<Partial<Record<TabId, number>>>({});
  const prevCycleIdRef = useRef(activeCycle.id);
  const prevTodayIsoRef = useRef(todayIso);
  const prevTodayDayKeyRef = useRef(todayLookup.day.dayKey);
  const didInitialUrlSyncRef = useRef(false);

  // Reset day selection only when active cycle switches or selectedDayKey disappears
  useEffect(() => {
    if (
      prevCycleIdRef.current !== activeCycle.id ||
      !allDaysMap.has(selectedDayKey)
    ) {
      prevCycleIdRef.current = activeCycle.id;
      setSelectedDayKey(todayLookup.day.dayKey);
    }
  }, [activeCycle.id, allDaysMap, selectedDayKey, todayLookup.day.dayKey]);

  // Advance default Today selection on midnight rollover unless a ride timer is running
  useEffect(() => {
    if (prevTodayIsoRef.current !== todayIso) {
      const wasOnPrevToday = selectedDayKey === prevTodayDayKeyRef.current;
      prevTodayIsoRef.current = todayIso;
      prevTodayDayKeyRef.current = todayLookup.day.dayKey;
      if (wasOnPrevToday && !getActivePersistedTimerDayDate()) {
        setSelectedDayKey(todayLookup.day.dayKey);
      }
    } else {
      prevTodayDayKeyRef.current = todayLookup.day.dayKey;
    }
  }, [todayIso, todayLookup.day.dayKey, selectedDayKey]);

  // Normalize initial URL once mounted and record persisted route
  useEffect(() => {
    if (didInitialUrlSyncRef.current) return;
    if (hasAuthCallbackParams()) return;
    didInitialUrlSyncRef.current = true;

    const hasProviderQuery = parseRouteFromUrl(
      window.location.pathname,
      window.location.search,
    ).hasProviderParam;
    const targetPath = buildPathForRoute(route, todayLookup.day.dayKey);
    if (
      !hasProviderQuery &&
      (initialResolution.shouldReplaceUrl ||
        window.location.pathname === '/' ||
        window.location.pathname === '/app') &&
      window.location.pathname + window.location.search !== targetPath
    ) {
      window.history.replaceState(null, '', targetPath);
    }
    patchPersistedUiState({
      path: targetPath,
      savedAt: Date.now(),
      savedDate: todayIso,
    });
  }, [
    initialResolution.shouldReplaceUrl,
    route,
    todayIso,
    todayLookup.day.dayKey,
  ]);

  // Sync browser Back/Forward navigation
  useEffect(() => {
    const handlePopState = () => {
      const parsed = parseRouteFromUrl(
        window.location.pathname,
        window.location.search,
      );
      const validDayKey =
        parsed.route.dayKey && allDaysMap.has(parsed.route.dayKey)
          ? parsed.route.dayKey
          : undefined;
      const cleanRoute: AppRoute = { ...parsed.route, dayKey: validDayKey };

      setRoute(cleanRoute);
      setVisitedTabs((prev) => {
        if (prev.has(cleanRoute.tab)) return prev;
        const next = new Set(prev);
        next.add(cleanRoute.tab);
        return next;
      });
      if (cleanRoute.tab === 'today') {
        setSelectedDayKey(validDayKey ?? todayLookup.day.dayKey);
      }
      const currentPath = buildPathForRoute(cleanRoute, todayLookup.day.dayKey);
      patchPersistedUiState({
        path: currentPath,
        savedAt: Date.now(),
        savedDate: todayIso,
      });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [allDaysMap, todayIso, todayLookup.day.dayKey]);

  const navigate = useCallback(
    (
      nextRoute: AppRoute,
      options?: { replace?: boolean; resetScroll?: boolean },
    ) => {
      const isSameDestination =
        nextRoute.tab === route.tab &&
        nextRoute.planView === route.planView &&
        nextRoute.progressView === route.progressView &&
        nextRoute.dayKey === route.dayKey;

      if (isSameDestination && !options?.resetScroll) {
        const reduced =
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
        scrollPositionsRef.current[route.tab] = 0;
        return;
      }

      scrollPositionsRef.current[route.tab] = window.scrollY;
      setRoute(nextRoute);
      setVisitedTabs((prev) => {
        if (prev.has(nextRoute.tab)) return prev;
        const next = new Set(prev);
        next.add(nextRoute.tab);
        return next;
      });

      const nextPath = buildPathForRoute(nextRoute, todayLookup.day.dayKey);
      if (!hasAuthCallbackParams()) {
        const currentFull = window.location.pathname + window.location.search;
        if (currentFull !== nextPath) {
          if (options?.replace) {
            window.history.replaceState(null, '', nextPath);
          } else {
            window.history.pushState(null, '', nextPath);
          }
        }
      }

      patchPersistedUiState({
        path: nextPath,
        savedAt: Date.now(),
        savedDate: todayIso,
      });

      const targetScroll = options?.resetScroll
        ? 0
        : (scrollPositionsRef.current[nextRoute.tab] ?? 0);
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: targetScroll, behavior: 'auto' });
      });
    },
    [
      route.dayKey,
      route.planView,
      route.progressView,
      route.tab,
      todayIso,
      todayLookup.day.dayKey,
    ],
  );

  const handleOpenDayFromPlan = useCallback(
    (dayKey: DayKey) => {
      setSelectedDayKey(dayKey);
      navigate(
        {
          tab: 'today',
          dayKey,
          planView: route.planView,
          progressView: route.progressView,
        },
        { resetScroll: true },
      );
    },
    [navigate, route.planView, route.progressView],
  );

  const handleOpenDateInToday = useCallback(
    (dateIso: string) => {
      for (const w of weeks) {
        for (const d of w.days) {
          if (d.date === dateIso) {
            setLibraryTargetDate(null);
            setSelectedDayKey(d.dayKey);
            navigate(
              {
                tab: 'today',
                dayKey: d.dayKey,
                planView: route.planView,
                progressView: route.progressView,
              },
              { resetScroll: true },
            );
            return;
          }
        }
      }
    },
    [weeks, navigate, route.planView, route.progressView],
  );

  const handleSelectDay = useCallback(
    (dayKey: DayKey) => {
      setSelectedDayKey(dayKey);
      const nextRoute: AppRoute = {
        ...route,
        tab: 'today',
        dayKey,
      };
      setRoute(nextRoute);
      const nextPath = buildPathForRoute(nextRoute, todayLookup.day.dayKey);
      if (!hasAuthCallbackParams()) {
        window.history.replaceState(null, '', nextPath);
      }
      patchPersistedUiState({
        path: nextPath,
        savedAt: Date.now(),
        savedDate: todayIso,
      });
    },
    [route, todayIso, todayLookup.day.dayKey],
  );

  const handleSelectTab = useCallback(
    (tab: TabId) => {
      navigate({
        tab,
        dayKey: tab === 'today' ? selectedDayKey : route.dayKey,
        planView: route.planView,
        progressView: route.progressView,
      });
    },
    [navigate, route.dayKey, route.planView, route.progressView, selectedDayKey],
  );

  const handleChangePlanView = useCallback(
    (nextView: PlanSubView) => {
      if (nextView !== 'library') {
        setLibraryTargetDate(null);
      }
      navigate({
        tab: 'plan',
        dayKey: route.dayKey,
        planView: nextView,
        progressView: route.progressView,
      });
    },
    [navigate, route.dayKey, route.progressView],
  );

  const handleOpenLibraryForDate = useCallback(
    (dateIso: string) => {
      setLibraryTargetDate(dateIso);
      navigate(
        {
          tab: 'plan',
          dayKey: route.dayKey,
          planView: 'library',
          progressView: route.progressView,
        },
        { resetScroll: true },
      );
    },
    [navigate, route.dayKey, route.progressView],
  );

  const handleChangeProgressView = useCallback(
    (nextView: ProgressSubView) => {
      navigate({
        tab: 'progress',
        dayKey: route.dayKey,
        planView: route.planView,
        progressView: nextView,
      });
    },
    [navigate, route.dayKey, route.planView],
  );

  return (
    <div className="min-h-dvh bg-[var(--bg-app)] text-[var(--text-primary)]">
      <Header />

      <main className="mx-auto max-w-2xl px-4 pt-4 pb-nav-clearance">
        <div hidden={route.tab !== 'today'}>
          <TodayTab
            selectedDayKey={selectedDayKey}
            todayDayKey={todayLookup.day.dayKey}
            todayIso={todayIso}
            dateStatus={todayLookup.status}
            onSelectDay={handleSelectDay}
            onGoToZones={() => handleSelectTab('zones')}
            onGoToPlan={() => handleSelectTab('plan')}
            onOpenLibraryForDate={handleOpenLibraryForDate}
          />
        </div>

        {visitedTabs.has('plan') && (
          <div hidden={route.tab !== 'plan'}>
            <Suspense fallback={<TabSkeleton />}>
              <PlanTab
                currentWeekNumber={todayLookup.day.weekNumber}
                view={route.planView}
                onChangeView={handleChangePlanView}
                targetDateForLibrary={libraryTargetDate}
                onClearTargetDate={() => setLibraryTargetDate(null)}
                onOpenDayInToday={handleOpenDayFromPlan}
                onOpenDateInToday={handleOpenDateInToday}
              />
            </Suspense>
          </div>
        )}

        {visitedTabs.has('zones') && (
          <div hidden={route.tab !== 'zones'}>
            <Suspense fallback={<TabSkeleton />}>
              <ZonesTab />
            </Suspense>
          </div>
        )}

        {visitedTabs.has('progress') && (
          <div hidden={route.tab !== 'progress'}>
            <Suspense fallback={<TabSkeleton />}>
              <ProgressTab
                isActive={route.tab === 'progress'}
                view={route.progressView}
                onChangeView={handleChangeProgressView}
                onGoToToday={() => handleSelectTab('today')}
                onGoToZones={() => handleSelectTab('zones')}
              />
            </Suspense>
          </div>
        )}
      </main>

      <BottomNav
        activeTab={route.tab}
        onSelectTab={handleSelectTab}
        onPrefetchTab={prefetchTab}
      />
    </div>
  );
}

function WattFlowShell() {
  const { authMode, cloudLoading, data } = useWattFlow();

  useEffect(() => {
    if (
      !cloudLoading &&
      (authMode === 'auth_gate' || !data.profile.onboarded) &&
      !hasAuthCallbackParams() &&
      window.location.pathname !== '/app'
    ) {
      window.history.replaceState(null, '', '/app');
    }
  }, [authMode, cloudLoading, data.profile.onboarded]);

  if (cloudLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-app)] text-[var(--text-primary)]">
        <div className="h-8 w-8 animate-spin motion-reduce:animate-none rounded-full border-2 border-[var(--accent-volt)] border-t-transparent" />
      </div>
    );
  }

  if (authMode === 'auth_gate') {
    return (
      <Suspense fallback={<FullScreenShellFallback />}>
        <AuthScreen />
      </Suspense>
    );
  }

  if (!data.profile.onboarded) {
    return (
      <Suspense fallback={<FullScreenShellFallback />}>
        <OnboardingWizard />
      </Suspense>
    );
  }

  return <WattFlowActiveShell />;
}

export interface AppProps {
  initialLang: Language;
  initialDict: TranslationSchema;
}

export default function App({ initialLang, initialDict }: AppProps) {
  return (
    <LanguageProvider initialLang={initialLang} initialDict={initialDict}>
      <WattFlowProvider>
        <WattFlowShell />
      </WattFlowProvider>
    </LanguageProvider>
  );
}
