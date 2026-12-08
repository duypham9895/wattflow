import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import {
  loadLocaleDictionary,
  readInitialLanguage,
} from './i18n/LanguageContext';
import type { TranslationSchema } from './i18n/vi';
import type { Language } from './types/wattflow';
import './index.css';

window.addEventListener('vite:preloadError', () => {
  try {
    if (sessionStorage.getItem('wf_chunk_reloaded') === '1') return;
    sessionStorage.setItem('wf_chunk_reloaded', '1');
  } catch {
    // Ignore sessionStorage errors
  }
  window.location.reload();
});

async function resolveInitialLocale(): Promise<{
  lang: Language;
  dict: TranslationSchema;
}> {
  const preferred = readInitialLanguage();
  try {
    const dict = await loadLocaleDictionary(preferred);
    return { lang: preferred, dict };
  } catch {
    const fallbackDict = await loadLocaleDictionary('vi');
    return { lang: 'vi', dict: fallbackDict };
  }
}

void resolveInitialLocale().then(({ lang, dict }) => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App initialLang={lang} initialDict={dict} />
    </StrictMode>,
  );
});
