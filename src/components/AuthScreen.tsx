import { Info, Mail, Smartphone } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  fetchAuthProviderStatus,
  getSupabaseClient,
  isSupabaseConfigured,
} from '../lib/supabase';
import { useWattFlow } from '../store/useWattFlowStore';
import { Header } from './Header';

function GoogleMark() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-[18px] w-[18px] shrink-0"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function AuthScreen() {
  const { t } = useLanguage();
  const { enterGuestMode, authError, clearAuthError } = useWattFlow();
  const [email, setEmail] = useState('');
  const [busyAction, setBusyAction] = useState<'email' | 'google' | null>(null);
  const [googleStatus, setGoogleStatus] = useState<
    'checking' | 'enabled' | 'disabled' | 'unknown'
  >('checking');
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const isMountedRef = useRef(true);
  const oauthRedirectStartedRef = useRef(false);
  const oauthFallbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    let cancelled = false;

    const clearOAuthFallbackTimer = () => {
      if (oauthFallbackTimerRef.current !== null) {
        window.clearTimeout(oauthFallbackTimerRef.current);
        oauthFallbackTimerRef.current = null;
      }
    };

    if (isSupabaseConfigured) {
      fetchAuthProviderStatus().then((status) => {
        if (cancelled) return;
        if (status.google === true) setGoogleStatus('enabled');
        else if (status.google === false) setGoogleStatus('disabled');
        else setGoogleStatus('unknown');
      });
    }

    const handlePageShow = (event: PageTransitionEvent) => {
      if (!oauthRedirectStartedRef.current && !event.persisted) return;
      oauthRedirectStartedRef.current = false;
      clearOAuthFallbackTimer();
      setBusyAction((prev) => (prev === 'google' ? null : prev));
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && oauthRedirectStartedRef.current) {
        oauthRedirectStartedRef.current = false;
        clearOAuthFallbackTimer();
        setBusyAction((prev) => (prev === 'google' ? null : prev));
      }
    };

    window.addEventListener('pageshow', handlePageShow);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      isMountedRef.current = false;
      cancelled = true;
      clearOAuthFallbackTimer();
      window.removeEventListener('pageshow', handlePageShow);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const handleMagicLink = async (e: FormEvent) => {
    e.preventDefault();
    const client = getSupabaseClient();
    if (!client || !email.trim() || busyAction !== null) return;
    setBusyAction('email');
    setErrorMsg(null);
    setSent(false);
    clearAuthError();
    try {
      const { error } = await client.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: window.location.origin },
      });
      if (!isMountedRef.current) return;
      if (error) {
        setErrorMsg(t.auth.errorGeneric);
      } else {
        setSent(true);
      }
    } catch {
      if (isMountedRef.current) {
        setErrorMsg(t.auth.errorGeneric);
      }
    } finally {
      if (isMountedRef.current) {
        setBusyAction(null);
      }
    }
  };

  const handleGoogleSignIn = async () => {
    const client = getSupabaseClient();
    if (!client || busyAction !== null) return;
    oauthRedirectStartedRef.current = false;
    if (oauthFallbackTimerRef.current !== null) {
      window.clearTimeout(oauthFallbackTimerRef.current);
      oauthFallbackTimerRef.current = null;
    }
    setBusyAction('google');
    setErrorMsg(null);
    setSent(false);
    clearAuthError();
    try {
      const status = await fetchAuthProviderStatus({
        forceRefresh: googleStatus !== 'enabled',
      });
      if (!isMountedRef.current) return;
      if (status.google === false) {
        setGoogleStatus('disabled');
        setErrorMsg(t.auth.googleUnavailable);
        setBusyAction(null);
        return;
      }
      if (!status.reachable) {
        setErrorMsg(t.auth.errorGeneric);
        setBusyAction(null);
        return;
      }
      if (status.google === true) {
        setGoogleStatus('enabled');
      }
      oauthRedirectStartedRef.current = true;
      // Recover if browser blocks/aborts navigation without firing pageshow or visibilitychange.
      oauthFallbackTimerRef.current = window.setTimeout(() => {
        oauthFallbackTimerRef.current = null;
        if (!isMountedRef.current || !oauthRedirectStartedRef.current) return;
        oauthRedirectStartedRef.current = false;
        setBusyAction((prev) => (prev === 'google' ? null : prev));
      }, 12000);
      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
          queryParams: { prompt: 'select_account' },
        },
      });
      if (!isMountedRef.current) return;
      if (error) {
        oauthRedirectStartedRef.current = false;
        if (oauthFallbackTimerRef.current !== null) {
          window.clearTimeout(oauthFallbackTimerRef.current);
          oauthFallbackTimerRef.current = null;
        }
        setErrorMsg(t.auth.errorGeneric);
        setBusyAction(null);
      }
    } catch {
      oauthRedirectStartedRef.current = false;
      if (oauthFallbackTimerRef.current !== null) {
        window.clearTimeout(oauthFallbackTimerRef.current);
        oauthFallbackTimerRef.current = null;
      }
      if (isMountedRef.current) {
        setErrorMsg(t.auth.errorGeneric);
        setBusyAction(null);
      }
    }
  };

  const displayError =
    errorMsg ??
    (authError === 'cancelled'
      ? t.auth.errorCancelled
      : authError
        ? t.auth.errorGeneric
        : null);

  return (
    <div className="min-h-dvh bg-[var(--bg-app)] text-[var(--text-primary)] flex flex-col">
      <Header />

      <main className="wf-panel mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-8">
        <div className="space-y-2.5">
          <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-[var(--text-primary)]">
            {t.auth.heroTitle}
          </h1>
          <p className="text-[15px] leading-relaxed text-[var(--text-secondary)]">
            {t.auth.heroSub}
          </p>
        </div>

        <div className="space-y-5 border-t border-[var(--rule)] pt-5">
          {isSupabaseConfigured ? (
            <>
              <form onSubmit={handleMagicLink} className="space-y-3">
                <label
                  htmlFor="magic-email-input"
                  className="block text-[13px] font-semibold text-[var(--text-secondary)]"
                >
                  {t.auth.magicLinkLabel}
                </label>
                <input
                  id="magic-email-input"
                  type="email"
                  required
                  disabled={busyAction !== null}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.auth.magicLinkPlaceholder}
                  className="min-h-[48px] w-full px-3.5 disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={busyAction !== null}
                  aria-busy={busyAction === 'email'}
                  className="wf-btn flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-volt)] px-4 text-[15px] font-bold text-[var(--accent-volt-ink)] disabled:opacity-60"
                >
                  <Mail className="h-4 w-4" />
                  <span>
                    {busyAction === 'email'
                      ? t.auth.magicLinkSending
                      : t.auth.magicLinkBtn}
                  </span>
                </button>
              </form>

              {sent && (
                <p
                  role="status"
                  className="border-l-2 border-[var(--outdoor)] pl-3 text-[13px] leading-relaxed text-[var(--outdoor-text)]"
                >
                  {t.auth.magicLinkSent}
                </p>
              )}

              {displayError && (
                <p
                  role="alert"
                  className="border-l-2 border-[var(--danger)] pl-3 text-[13px] leading-relaxed text-[var(--danger)]"
                >
                  {displayError}
                </p>
              )}

              {googleStatus !== 'disabled' && (
                <>
                  <div className="flex items-center gap-3" aria-hidden="true">
                    <div className="h-px flex-1 bg-[var(--rule)]" />
                    <span className="text-[13px] font-medium text-[var(--text-muted)]">
                      {t.auth.orDivider}
                    </span>
                    <div className="h-px flex-1 bg-[var(--rule)]" />
                  </div>

                  <button
                    type="button"
                    disabled={busyAction !== null}
                    aria-busy={busyAction === 'google'}
                    onClick={handleGoogleSignIn}
                    className="wf-btn flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl border border-[var(--rule-ui)] bg-transparent px-4 text-[15px] font-semibold text-[var(--text-primary)] wf-hover-surface disabled:opacity-60"
                  >
                    <GoogleMark />
                    <span>
                      {busyAction === 'google'
                        ? t.auth.googleRedirecting
                        : t.auth.googleBtn}
                    </span>
                  </button>
                </>
              )}
            </>
          ) : (
            <div className="flex items-start gap-2.5 border-l-2 border-[var(--indoor)] pl-3 text-[13px] leading-relaxed text-[var(--text-secondary)]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--indoor-text)]" />
              <span>{t.auth.supabaseMissingNote}</span>
            </div>
          )}

          <div className="space-y-2 border-t border-[var(--rule)] pt-5">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={enterGuestMode}
              className={`wf-btn flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-bold disabled:opacity-60 ${
                isSupabaseConfigured
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] wf-hover-surface'
                  : 'bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
              }`}
            >
              <Smartphone className="h-4 w-4" />
              <span>{t.auth.guestBtn}</span>
            </button>
            <p className="text-[13px] leading-relaxed text-[var(--text-muted)]">
              {t.auth.guestNote}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
