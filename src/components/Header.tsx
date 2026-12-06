import { WattFlowMark } from '../design/WattFlowMark';
import { useLanguage } from '../i18n/LanguageContext';
import { useWattFlow } from '../store/useWattFlowStore';

export function Header() {
  const { lang, setLang, t } = useLanguage();
  const { data, syncing, updateProfile } = useWattFlow();

  const handleSelectLang = (next: 'vi' | 'en') => {
    setLang(next);
    if (data.profile.preferredLang !== next) {
      updateProfile({ preferredLang: next });
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--rule)] bg-[var(--bg-chrome)] backdrop-blur-md pt-safe">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 pb-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <WattFlowMark size={30} className="shrink-0 rounded-lg" />
          <span className="font-display truncate text-[18px] font-bold tracking-tight text-[var(--text-primary)]">
            {t.app.name}
          </span>
          {syncing && (
            <span
              role="status"
              aria-label={t.app.syncingAria}
              title={t.app.syncingAria}
              className="inline-block h-2 w-2 shrink-0 rounded-full bg-[var(--accent-volt)] animate-pulse motion-reduce:animate-none"
            />
          )}
        </div>

        <div
          role="group"
          aria-label={t.app.langSwitchAria}
          className="inline-flex shrink-0 items-center rounded-full border border-[var(--rule)] bg-[var(--bg-surface)] p-0.5"
        >
          <button
            type="button"
            onClick={() => handleSelectLang('vi')}
            aria-pressed={lang === 'vi'}
            className={`wf-btn min-h-[44px] min-w-[44px] rounded-full px-3 text-[13px] font-semibold ${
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
            className={`wf-btn min-h-[44px] min-w-[44px] rounded-full px-3 text-[13px] font-semibold ${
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
