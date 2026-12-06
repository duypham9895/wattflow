import { CalendarRange, Gauge, TrendingDown, Zap } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { TabId } from '../types/wattflow';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onPrefetchTab?: (tab: TabId) => void;
}

const TAB_ITEMS: Array<{ id: TabId; icon: typeof Zap }> = [
  { id: 'today', icon: Zap },
  { id: 'plan', icon: CalendarRange },
  { id: 'zones', icon: Gauge },
  { id: 'progress', icon: TrendingDown },
];

export function BottomNav({
  activeTab,
  onSelectTab,
  onPrefetchTab,
}: BottomNavProps) {
  const { lang, t } = useLanguage();

  return (
    <nav
      aria-label={lang === 'vi' ? 'Điều hướng chính' : 'Primary navigation'}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--rule)] bg-[var(--bg-chrome)] backdrop-blur-md pb-safe"
    >
      <div className="mx-auto grid max-w-2xl grid-cols-4 px-1 pt-1">
        {TAB_ITEMS.map(({ id, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(id)}
              onMouseEnter={() => onPrefetchTab?.(id)}
              onFocus={() => onPrefetchTab?.(id)}
              onTouchStart={() => onPrefetchTab?.(id)}
              className={`wf-btn relative flex min-h-[54px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-1.5 text-center ${
                isActive
                  ? 'text-[var(--accent-volt)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-0.5 w-8 rounded-full bg-[var(--accent-volt)]"
                />
              )}
              <Icon className="h-5 w-5 shrink-0" strokeWidth={isActive ? 2.2 : 1.75} />
              <span className="text-[13px] font-semibold leading-tight">
                {t.tabs[id]}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
