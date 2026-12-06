import { Cloud, Info, Mail, Smartphone } from 'lucide-react';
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
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.auth.magicLinkPlaceholder}
                  className="min-h-[48px] w-full px-3.5"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="wf-btn flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-volt)] px-4 text-[15px] font-bold text-[var(--accent-volt-ink)] disabled:opacity-60"
                >
                  <Mail className="h-4 w-4" />
                  <span>{t.auth.magicLinkBtn}</span>
                </button>
              </form>

              {sent && (
                <p className="border-l-2 border-[var(--outdoor)] pl-3 text-[13px] leading-relaxed text-[var(--outdoor-text)]">
                  {t.auth.magicLinkSent}
                </p>
              )}

              {errorMsg && (
                <p className="border-l-2 border-[var(--danger)] pl-3 text-[13px] leading-relaxed text-[var(--danger)]">
                  {errorMsg}
                </p>
              )}

              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleSignIn}
                className="wf-btn flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--rule-ui)] bg-transparent px-4 text-[15px] font-semibold text-[var(--text-primary)] wf-hover-surface disabled:opacity-60"
              >
                <Cloud className="h-4 w-4 text-[var(--indoor)]" />
                <span>{t.auth.googleBtn}</span>
              </button>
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
              onClick={enterGuestMode}
              className={`wf-btn flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-bold ${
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
