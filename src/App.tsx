import { useEffect, useMemo, useState } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { BottomNav } from './components/BottomNav';
import { Header } from './components/Header';
import { OnboardingWizard } from './components/OnboardingWizard';
import { PlanTab } from './components/PlanTab';
import { ProgressTab } from './components/ProgressTab';
import { TodayTab } from './components/TodayTab';
import { ZonesTab } from './components/ZonesTab';
import { findDayByDateInCycle } from './data/cycleGenerator';
import { LanguageProvider } from './i18n/LanguageContext';
import { useWattFlow, WattFlowProvider } from './store/useWattFlowStore';
import type { DayKey, TabId } from './types/wattflow';
import { getTodayVN } from './utils/dates';

function WattFlowShell() {
  const { authMode, cloudLoading, data, weeks, activeCycle } = useWattFlow();
  const todayIso = getTodayVN();

  const todayLookup = useMemo(
    () => findDayByDateInCycle(weeks, todayIso),
    [weeks, todayIso],
  );

  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [selectedDayKey, setSelectedDayKey] = useState<DayKey>(
    todayLookup.day.dayKey,
  );

  useEffect(() => {
    setSelectedDayKey(todayLookup.day.dayKey);
  }, [activeCycle.id, todayLookup.day.dayKey]);

  if (cloudLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-app)] text-[var(--text-primary)]">
        <div className="h-8 w-8 animate-spin motion-reduce:animate-none rounded-full border-2 border-[var(--accent-volt)] border-t-transparent" />
      </div>
    );
  }

  if (authMode === 'auth_gate') {
    return <AuthScreen />;
  }

  if (!data.profile.onboarded) {
    return <OnboardingWizard />;
  }

  const handleOpenDayFromPlan = (dayKey: DayKey) => {
    setSelectedDayKey(dayKey);
    setActiveTab('today');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <div className="min-h-dvh bg-[var(--bg-app)] text-[var(--text-primary)]">
      <Header />

      <main className="mx-auto max-w-2xl px-4 pt-4 pb-nav-clearance">
        {activeTab === 'today' && (
          <TodayTab
            selectedDayKey={selectedDayKey}
            todayDayKey={todayLookup.day.dayKey}
            todayIso={todayIso}
            dateStatus={todayLookup.status}
            onSelectDay={setSelectedDayKey}
            onGoToZones={() => handleSelectTab('zones')}
            onGoToPlan={() => handleSelectTab('plan')}
          />
        )}

        {activeTab === 'plan' && (
          <PlanTab
            currentWeekNumber={todayLookup.day.weekNumber}
            onOpenDayInToday={handleOpenDayFromPlan}
          />
        )}

        {activeTab === 'zones' && <ZonesTab />}

        {activeTab === 'progress' && <ProgressTab />}
      </main>

      <BottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <WattFlowProvider>
        <WattFlowShell />
      </WattFlowProvider>
    </LanguageProvider>
  );
}
