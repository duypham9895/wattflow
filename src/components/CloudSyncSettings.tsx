import { RefreshCw, Upload } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { useWattFlow } from '../store/useWattFlowStore';

export function CloudSyncSettings() {
  const { t } = useLanguage();
  const {
    authMode,
    data,
    providerToast,
    openAuthGate,
    connectIntervals,
    startProviderOAuth,
    syncProviderNow,
    pushPlanToProvider,
    disconnectProvider,
    clearProviderToast,
  } = useWattFlow();

  const [intervalsToken, setIntervalsToken] = useState('');
  const [intervalsAthleteId, setIntervalsAthleteId] = useState('0');
  const [intervalsBusy, setIntervalsBusy] = useState(false);
  const [intervalsMsg, setIntervalsMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(
    null,
  );
  const [directBusy, setDirectBusy] = useState<'garmin' | 'wahoo' | null>(null);
  const [directMsg, setDirectMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const integrations = data.integrations;
  const intervalsState = integrations?.intervals;
  const garminState = integrations?.garmin;
  const wahooState = integrations?.wahoo;

  const handleConnectIntervals = async (e: FormEvent) => {
    e.preventDefault();
    if (!intervalsToken.trim()) return;
    clearProviderToast();
    setIntervalsBusy(true);
    setIntervalsMsg(null);
    const res = await connectIntervals(intervalsToken, intervalsAthleteId);
    setIntervalsBusy(false);
    if (res.ok) {
      setIntervalsToken('');
      setIntervalsMsg({
        kind: 'ok',
        text: t.progress.intervalsConnectedStatus,
      });
    } else {
      setIntervalsMsg({ kind: 'error', text: t.progress.intervalsError });
    }
  };

  const handleSyncIntervals = async () => {
    clearProviderToast();
    setIntervalsBusy(true);
    setIntervalsMsg(null);
    const res = await syncProviderNow('intervals');
    setIntervalsBusy(false);
    if (res.ok) {
      setIntervalsMsg({
        kind: 'ok',
        text: t.progress.intervalsSyncReceipt
          .replace('{acts}', String(res.syncedActivities ?? 0))
          .replace('{well}', String(res.syncedWellness ?? 0)),
      });
    } else {
      setIntervalsMsg({ kind: 'error', text: t.progress.intervalsError });
    }
  };

  const handlePushIntervals = async () => {
    clearProviderToast();
    setIntervalsBusy(true);
    setIntervalsMsg(null);
    const res = await pushPlanToProvider('intervals', 14);
    setIntervalsBusy(false);
    if (res.ok) {
      setIntervalsMsg({
        kind: 'ok',
        text: t.progress.intervalsPushReceipt.replace('{n}', String(res.pushedCount ?? 0)),
      });
    } else {
      setIntervalsMsg({ kind: 'error', text: t.progress.intervalsError });
    }
  };

  const handleDisconnectIntervals = async () => {
    clearProviderToast();
    setIntervalsBusy(true);
    setIntervalsMsg(null);
    await disconnectProvider('intervals');
    setIntervalsBusy(false);
  };

  const handleDirectAction = async (
    provider: 'garmin' | 'wahoo',
    action: 'connect' | 'sync' | 'push' | 'disconnect',
  ) => {
    clearProviderToast();
    setDirectBusy(provider);
    setDirectMsg(null);
    let res: { ok: boolean; error?: string } = { ok: false };
    if (action === 'connect') {
      res = await startProviderOAuth(provider);
    } else if (action === 'sync' && provider === 'wahoo') {
      res = await syncProviderNow('wahoo');
    } else if (action === 'push') {
      res = await pushPlanToProvider(provider, 14);
    } else if (action === 'disconnect') {
      res = await disconnectProvider(provider);
    }
    setDirectBusy(null);
    if (action !== 'connect') {
      setDirectMsg({
        kind: res.ok ? 'ok' : 'error',
        text: res.ok ? t.progress.providerActionDone : t.progress.providerActionError,
      });
    } else if (!res.ok) {
      setDirectMsg({ kind: 'error', text: t.progress.providerActionError });
    }
  };

  return (
    <>
      {/* Intervals.icu Two-Way Sync Hub */}
      <section className="space-y-3 border-b border-[var(--rule)] pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            {t.progress.intervalsTitle}
          </h2>
          <span
            className={`text-[13px] font-semibold ${
              intervalsState?.connected ? 'text-[var(--outdoor-text)]' : 'text-[var(--text-secondary)]'
            }`}
          >
            {intervalsState?.connected
              ? t.progress.intervalsConnectedStatus
              : t.progress.intervalsDisconnectedStatus}
          </span>
        </div>

        <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
          {t.progress.intervalsSub}
        </p>

        {authMode !== 'cloud' ? (
          <div className="space-y-2">
            <p className="text-[13px] text-[var(--amber-text)]">{t.progress.intervalsGuestNotice}</p>
            <button
              type="button"
              onClick={openAuthGate}
              className="wf-btn flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[var(--bg-elevated)] px-4 text-sm font-bold text-[var(--accent-volt)] wf-hover-surface"
            >
              {t.auth.signInPromptBtn}
            </button>
          </div>
        ) : intervalsState?.connected ? (
          <div className="space-y-2.5">
            {intervalsState.externalAthleteId && (
              <p className="tabular-nums text-[13px] text-[var(--text-muted)]">
                Athlete ID: {intervalsState.externalAthleteId}
              </p>
            )}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={intervalsBusy}
                onClick={handleSyncIntervals}
                className="wf-btn flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--accent-volt)] px-3.5 text-[13px] font-bold text-[var(--accent-volt-ink)] disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-4 w-4 ${intervalsBusy ? 'animate-spin motion-reduce:animate-none' : ''}`}
                />
                <span>{intervalsBusy ? t.progress.intervalsBusy : t.progress.intervalsSyncBtn}</span>
              </button>
              <button
                type="button"
                disabled={intervalsBusy}
                onClick={handlePushIntervals}
                className="wf-btn flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--rule-ui)] bg-transparent px-3.5 text-[13px] font-semibold text-[var(--text-primary)] wf-hover-elevated disabled:opacity-60"
              >
                <Upload className="h-4 w-4 text-[var(--indoor)]" />
                <span>{t.progress.intervalsPushBtn}</span>
              </button>
            </div>
            <button
              type="button"
              disabled={intervalsBusy}
              onClick={handleDisconnectIntervals}
              className="wf-btn inline-flex min-h-[44px] items-center px-1 text-[13px] font-semibold text-[var(--text-muted)] wf-hover-surface"
            >
              {t.progress.intervalsDisconnectBtn}
            </button>
          </div>
        ) : (
          <form onSubmit={handleConnectIntervals} className="space-y-3">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 [&>div]:min-w-0">
              <div className="space-y-1 sm:col-span-2">
                <label
                  htmlFor="intervals-token-input"
                  className="block text-[13px] font-medium text-[var(--text-secondary)]"
                >
                  {t.progress.intervalsTokenLabel}
                </label>
                <input
                  id="intervals-token-input"
                  type="password"
                  autoComplete="off"
                  placeholder={t.progress.intervalsTokenPlaceholder}
                  value={intervalsToken}
                  onChange={(e) => setIntervalsToken(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--rule-ui)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="intervals-athlete-input"
                  className="block text-[13px] font-medium text-[var(--text-secondary)]"
                >
                  {t.progress.intervalsAthleteIdLabel}
                </label>
                <input
                  id="intervals-athlete-input"
                  type="text"
                  value={intervalsAthleteId}
                  onChange={(e) => setIntervalsAthleteId(e.target.value)}
                  className="tabular-nums min-h-[44px] w-full rounded-xl border border-[var(--rule-ui)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
                />
              </div>
            </div>
            <p className="text-[13px] text-[var(--text-muted)]">{t.progress.intervalsHelper}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={intervalsBusy || !intervalsToken.trim()}
                className="wf-btn flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-[var(--accent-volt)] px-4 text-sm font-bold text-[var(--accent-volt-ink)] disabled:opacity-60"
              >
                {intervalsBusy ? t.progress.intervalsBusy : t.progress.intervalsConnectBtn}
              </button>
              {intervalsState?.oauthEnabled && (
                <button
                  type="button"
                  disabled={intervalsBusy}
                  onClick={() => void startProviderOAuth('intervals')}
                  className="wf-btn flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--rule-ui)] bg-transparent px-4 text-[13px] font-semibold text-[var(--text-primary)] wf-hover-elevated"
                >
                  {t.progress.intervalsOAuthBtn}
                </button>
              )}
            </div>
          </form>
        )}

        {(providerToast?.provider === 'intervals' || intervalsMsg) && (
          <p
            className={`border-l-2 pl-3 py-1.5 text-[13px] font-medium ${
              providerToast?.status === 'error' || intervalsMsg?.kind === 'error'
                ? 'border-[var(--danger)] text-[var(--danger)]'
                : 'border-[var(--outdoor)] text-[var(--outdoor-text)]'
            }`}
          >
            {intervalsMsg?.text ??
              (providerToast?.status === 'connected'
                ? t.progress.intervalsConnectedStatus
                : t.progress.intervalsError)}
          </p>
        )}
      </section>

      {/* Garmin Connect & Wahoo Cloud Direct Sync */}
      <section className="space-y-3 border-b border-[var(--rule)] pb-5">
        <div>
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            {t.progress.directSyncTitle}
          </h2>
          <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
            {t.progress.directSyncSub}
          </p>
        </div>

        <ul className="divide-y divide-[var(--rule)] border-t border-[var(--rule)]">
          {(
            [
              { id: 'garmin' as const, label: t.progress.garminTitle, state: garminState },
              { id: 'wahoo' as const, label: t.progress.wahooTitle, state: wahooState },
            ] as const
          ).map((item) => {
            const busy = directBusy === item.id;
            const connected = Boolean(item.state?.connected);
            const oauthReady = Boolean(item.state?.oauthEnabled);
            return (
              <li key={item.id} className="space-y-2 py-3 first:pt-2.5 last:pb-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--text-primary)]">{item.label}</span>
                  <span
                    className={`text-[13px] font-semibold ${
                      connected ? 'text-[var(--outdoor-text)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {connected ? t.progress.providerConnectedStatus : t.progress.intervalsDisconnectedStatus}
                  </span>
                </div>

                {authMode === 'cloud' && connected ? (
                  <div className="flex flex-wrap gap-2">
                    {item.id === 'wahoo' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleDirectAction('wahoo', 'sync')}
                        className="wf-btn min-h-[44px] rounded-xl bg-[var(--accent-volt)] px-3.5 text-[13px] font-bold text-[var(--accent-volt-ink)] disabled:opacity-60"
                      >
                        {t.progress.providerSyncBtn}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDirectAction(item.id, 'push')}
                      className="wf-btn min-h-[44px] rounded-xl border border-[var(--rule-ui)] bg-transparent px-3.5 text-[13px] font-semibold text-[var(--text-primary)] wf-hover-elevated disabled:opacity-60"
                    >
                      {t.progress.providerPushBtn}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDirectAction(item.id, 'disconnect')}
                      className="wf-btn min-h-[44px] px-2 text-[13px] font-semibold text-[var(--text-muted)]"
                    >
                      {t.progress.providerDisconnectBtn}
                    </button>
                  </div>
                ) : authMode === 'cloud' && oauthReady ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleDirectAction(item.id, 'connect')}
                    className="wf-btn flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[var(--rule-ui)] bg-transparent px-4 text-[13px] font-semibold text-[var(--text-primary)] wf-hover-elevated disabled:opacity-60"
                  >
                    {t.progress.providerConnectBtn} {item.label}
                  </button>
                ) : (
                  <p className="text-[13px] text-[var(--text-secondary)]">
                    {t.progress.providerReadyViaBridge}
                  </p>
                )}
              </li>
            );
          })}
        </ul>

        {(providerToast?.provider === 'garmin' ||
          providerToast?.provider === 'wahoo' ||
          directMsg) && (
          <p
            className={`border-l-2 pl-3 py-1.5 text-[13px] font-medium ${
              providerToast?.status === 'error' || directMsg?.kind === 'error'
                ? 'border-[var(--danger)] text-[var(--danger)]'
                : 'border-[var(--outdoor)] text-[var(--outdoor-text)]'
            }`}
          >
            {directMsg?.text ??
              (providerToast?.status === 'connected'
                ? t.progress.providerActionDone
                : t.progress.providerActionError)}
          </p>
        )}
      </section>
    </>
  );
}
