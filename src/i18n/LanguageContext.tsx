import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Language } from '../types/wattflow';
import type { TranslationSchema } from './vi';

const LANG_STORAGE_KEY = 'wattflow_lang';

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: TranslationSchema;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);
const localeCache: Partial<Record<Language, TranslationSchema>> = {};

export function readInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'vi') return saved;
  } catch {
    // Ignore storage read errors in restricted contexts
  }
  return 'vi';
}

export async function loadLocaleDictionary(
  lang: Language,
): Promise<TranslationSchema> {
  const cached = localeCache[lang];
  if (cached) return cached;
  const dict =
    lang === 'en'
      ? (await import('./en')).en
      : (await import('./vi')).vi;
  localeCache[lang] = dict;
  return dict;
}

interface LanguageProviderProps {
  initialLang: Language;
  initialDict: TranslationSchema;
  children: ReactNode;
}

export function LanguageProvider({
  initialLang,
  initialDict,
  children,
}: LanguageProviderProps) {
  localeCache[initialLang] = initialDict;

  const [state, setState] = useState<{
    lang: Language;
    dict: TranslationSchema;
  }>(() => ({ lang: initialLang, dict: initialDict }));

  const langRef = useRef<Language>(initialLang);
  const reqIdRef = useRef<number>(0);

  useEffect(() => {
    langRef.current = state.lang;
    document.documentElement.lang = state.lang;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, state.lang);
    } catch {
      // Ignore storage write errors
    }
  }, [state.lang]);

  const setLang = useCallback((next: Language) => {
    const cached = localeCache[next];
    if (cached) {
      reqIdRef.current += 1;
      langRef.current = next;
      setState((prev) =>
        prev.lang === next && prev.dict === cached ? prev : { lang: next, dict: cached },
      );
      return;
    }
    const reqId = ++reqIdRef.current;
    void loadLocaleDictionary(next)
      .then((dict) => {
        if (reqId !== reqIdRef.current) return;
        langRef.current = next;
        setState({ lang: next, dict });
      })
      .catch(() => {
        // Ignore transient dynamic import failures
      });
  }, []);

  const toggleLang = useCallback(() => {
    const next: Language = langRef.current === 'vi' ? 'en' : 'vi';
    setLang(next);
  }, [setLang]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang: state.lang,
      setLang,
      toggleLang,
      t: state.dict,
    }),
    [state.lang, state.dict, setLang, toggleLang],
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
