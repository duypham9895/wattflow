import { Cloud, Mail, ShieldCheck, Smartphone } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import { useWattFlow } from '../store/useWattFlowStore';
import { Header } from './Header';

export function AuthScreen() {
  const { t } = useLanguage();
  const { enterGuestMode } = useWattFlow();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    const client = getSupabaseClient();
    if (!client) return;
    setLoading(true);
    setErrorMsg(null);
    const { error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) {
      setErrorMsg(t.auth.errorGeneric);
      setLoading(false);
    }
  };

  const handleMagicLink = async (e: FormEvent) => {
    e.preventDefault();
    const client = getSupabaseClient();
    if (!client || !email.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    const { error } = await client.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin },
    });
    setLoading(false);
    if (error) {
      setErrorMsg(t.auth.errorGeneric);
    } else {
      setSent(true);
    }
  };

  return (
    <div className="min-h-dvh bg-[var(--bg-app)] text-[var(--text-primary)] flex flex-col">
      <Header />

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-8">
        <div className="space-y-3">
          <h1 className="text-3xl font-bold leading-tight tracking-tight text-[var(--text-primary)]">
            {t.auth.heroTitle}
          </h1>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            {t.auth.heroSub}
          </p>
        </div>

        <div className="space-y-4 rounded-2xl bg-[var(--bg-surface)] p-5">
          {isSupabaseConfigured ? (
            <>
              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleSignIn}
                className="wf-btn flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl bg-[var(--accent-volt)] px-4 text-sm font-bold text-[var(--accent-volt-ink)] disabled:opacity-60"
              >
                <Cloud className="h-4 w-4" />
                <span>{t.auth.googleBtn}</span>
              </button>

              <form onSubmit={handleMagicLink} className="space-y-2.5 border-t border-[var(--rule)] pt-4">
                <label
                  htmlFor="magic-email-input"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  {t.auth.magicLinkLabel}
                </label>
                <input
                  id="magic-email-input"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.auth.magicLinkPlaceholder}
                  className="min-h-[44px] w-full px-3.5"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="wf-btn flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--bg-elevated)] px-4 text-sm font-semibold text-[var(--text-primary)] wf-hover-surface disabled:opacity-60"
                >
                  <Mail className="h-4 w-4 text-[var(--indoor)]" />
                  <span>{t.auth.magicLinkBtn}</span>
                </button>
              </form>

              {sent && (
                <p className="rounded-xl bg-[var(--outdoor-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--outdoor-text)]">
                  {t.auth.magicLinkSent}
                </p>
              )}

              {errorMsg && (
                <p className="rounded-xl bg-[#2A1417] px-3.5 py-2.5 text-xs font-medium text-[var(--danger)]">
                  {errorMsg}
                </p>
              )}
            </>
          ) : (
            <div className="flex items-start gap-2.5 rounded-xl bg-[var(--indoor-bg)] p-3 text-xs leading-relaxed text-[var(--indoor-text)]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{t.auth.supabaseMissingNote}</span>
            </div>
          )}

          <div className="border-t border-[var(--rule)] pt-4 space-y-2">
            <button
              type="button"
              onClick={enterGuestMode}
              className={`wf-btn flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold ${
                isSupabaseConfigured
                  ? 'border border-[var(--rule-ui)] bg-transparent text-[var(--text-primary)] wf-hover-elevated'
                  : 'bg-[var(--accent-volt)] text-[var(--accent-volt-ink)]'
              }`}
            >
              <Smartphone className="h-4 w-4" />
              <span>{t.auth.guestBtn}</span>
            </button>
            <p className="text-center text-xs text-[var(--text-muted)]">
              {t.auth.guestNote}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
