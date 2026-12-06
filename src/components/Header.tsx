import { useLanguage } from '../i18n/LanguageContext';
import { useWattFlow } from '../store/useWattFlowStore';

export function Header() {
  const { lang, setLang, t } = useLanguage();
  const { authMode, data, updateProfile } = useWattFlow();

  const handleSelectLang = (next: 'vi' | 'en') => {
    setLang(next);
    if (data.profile.preferredLang !== next) {
      updateProfile({ preferredLang: next });
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--rule)] bg-[#0B0E11]/95 backdrop-blur-md pt-safe">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 pb-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <svg
            width="30"
            height="30"
            viewBox="0 0 512 512"
            fill="none"
            aria-hidden="true"
            className="shrink-0 rounded-lg"
          >
            <rect width="512" height="512" rx="112" fill="#14191F" />
            <path
              d="M126 328C96 270 104 196 150 148C198 98 274 92 332 132"
              stroke="#38BDF8"
              strokeWidth="30"
              strokeLinecap="round"
            />
            <path
              d="M278 134L198 266H262L234 378L318 242H252L278 134Z"
              fill="#D4F34A"
              stroke="#D4F34A"
              strokeWidth="10"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </svg>
          <span className="truncate text-lg font-bold tracking-tight text-[var(--text-primary)]">
            {t.app.name}
          </span>
          {authMode !== 'auth_gate' && (
            <span className="rounded-full bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
              {authMode === 'cloud' ? t.app.cloudBadge : t.app.guestBadge}
            </span>
          )}
        </div>

        <div
          role="group"
          aria-label={t.app.langSwitchAria}
          className="inline-flex shrink-0 items-center rounded-full bg-[var(--bg-surface)] p-1"
        >
          <button
            type="button"
            onClick={() => handleSelectLang('vi')}
            aria-pressed={lang === 'vi'}
            className={`wf-btn min-h-[36px] min-w-[44px] rounded-full px-3 text-sm font-semibold ${
              lang === 'vi'
                ? 'bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            {t.app.langLabelVi}
          </button>
          <button
            type="button"
            onClick={() => handleSelectLang('en')}
            aria-pressed={lang === 'en'}
            className={`wf-btn min-h-[36px] min-w-[44px] rounded-full px-3 text-sm font-semibold ${
              lang === 'en'
                ? 'bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            {t.app.langLabelEn}
          </button>
        </div>
      </div>
    </header>
  );
}
