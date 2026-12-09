import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  KeyRound,
  LogOut,
  Play,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { AppConfig, SessionState, TimeframeOption } from '../types/jira';

interface LandingScreenProps {
  config: AppConfig;
  session: SessionState;
  timeframe: TimeframeOption;
  timeframeOptions: TimeframeOption[];
  includeWatched: boolean;
  authError: string | null;
  loadingState: { active: boolean; loadedCount: number; page: number } | null;
  errorMessage: string | null;
  onChangeTimeframe: (tf: TimeframeOption) => void;
  onChangeIncludeWatched: (include: boolean) => void;
  onSelectSite: (siteId: string) => Promise<void>;
  onTokenConnect: (input: { siteUrl: string; email: string; apiToken: string }) => Promise<void>;
  onGenerateWrapped: () => Promise<void>;
  onCancelFetch: () => void;
  onLaunchDemo: () => void;
  onOpenOAuthGuide: () => void;
  onNavigateLegal: (kind: 'privacy' | 'terms') => void;
  onLogout: () => Promise<void>;
}

const AUTH_ERROR_LABELS: Record<string, string> = {
  oauth_not_configured:
    'Atlassian OAuth credentials are not configured in .env yet. Follow the setup guide or use a Personal API Token below.',
  invalid_state: 'OAuth verification failed or expired. Please try signing in again.',
  token_exchange_failed:
    'Atlassian rejected the token exchange. Verify ATLASSIAN_CLIENT_SECRET and Callback URL.',
  no_jira_sites: 'No Jira Cloud sites were granted access during sign-in.',
  access_denied: 'Atlassian authorization was canceled.',
};

export function LandingScreen({
  config,
  session,
  timeframe,
  timeframeOptions,
  includeWatched,
  authError,
  loadingState,
  errorMessage,
  onChangeTimeframe,
  onChangeIncludeWatched,
  onSelectSite,
  onTokenConnect,
  onGenerateWrapped,
  onCancelFetch,
  onLaunchDemo,
  onOpenOAuthGuide,
  onNavigateLegal,
  onLogout,
}: LandingScreenProps) {
  const [showTokenForm, setShowTokenForm] = useState(false);
  const [siteUrl, setSiteUrl] = useState('');
  const [email, setEmail] = useState('');
  const [apiToken, setApiToken] = useState('');
  const [submittingToken, setSubmittingToken] = useState(false);
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [switchingSite, setSwitchingSite] = useState(false);

  const [compactSetup, setCompactSetup] = useState(() => window.matchMedia('(max-width: 1023px)').matches);
  const [setupOpen, setSetupOpen] = useState(Boolean(session.authenticated || authError));
  const setupDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 1023px)');
    const update = () => setCompactSetup(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (authError || errorMessage || session.authenticated || loadingState?.active) setSetupOpen(true);
  }, [authError, errorMessage, session.authenticated, loadingState?.active]);

  useEffect(() => {
    const dialog = setupDialogRef.current;
    if (!dialog) return;
    if (compactSetup && setupOpen && !dialog.open) dialog.showModal();
    else if (dialog.open && !setupOpen) dialog.close();
  }, [compactSetup, setupOpen]);

  const handleTokenSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTokenError(null);
    setSubmittingToken(true);
    try {
      await onTokenConnect({ siteUrl, email, apiToken });
      setApiToken('');
    } catch (err) {
      setTokenError(err instanceof Error ? err.message : 'Connection failed.');
    } finally {
      setSubmittingToken(false);
    }
  };

  const handleSiteChange = async (siteId: string) => {
    setSwitchingSite(true);
    try {
      await onSelectSite(siteId);
    } finally {
      setSwitchingSite(false);
    }
  };

  const activeError =
    errorMessage ||
    (authError ? AUTH_ERROR_LABELS[authError] || `Authentication error: ${authError}` : null);

  const connectionCard = (
          <section
            aria-label="Connect Jira Account"
            className="jira-connection-card rounded-3xl border border-[#272130]/30 bg-slate-900/80 p-6 shadow-2xl backdrop-blur-xl sm:p-7"
          >
            {activeError && (
              <div
                role="alert"
                className="mb-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-[#92263a]"
              >
                {activeError}
              </div>
            )}

            {loadingState?.active ? (
              <div className="py-6 text-center">
                <p className="text-xs font-semibold tracking-widest text-[#5720ca] uppercase">
                  Fetching From Jira Cloud
                </p>
                <h2 className="mt-2 text-2xl font-bold text-[#272130]">
                  {loadingState.loadedCount} tickets loaded
                </h2>
                <p className="mt-1 text-sm text-[#65596e]">
                  Scanning page {loadingState.page} in memory&hellip;
                </p>

                <div className="mt-6">
                  <progress
                    aria-label="Loading Jira tickets"
                    className="h-2.5 w-full overflow-hidden rounded-full [&::-webkit-progress-bar]:bg-slate-800 [&::-webkit-progress-value]:bg-gradient-to-r [&::-webkit-progress-value]:from-sky-400 [&::-webkit-progress-value]:to-fuchsia-500"
                  />
                </div>

                <button
                  type="button"
                  onClick={onCancelFetch}
                  className="mt-6 rounded-xl border border-[#272130]/30 px-4 py-2 text-xs font-medium text-[#51465b] transition hover:bg-[#b7a2ef]/40 hover:text-[#272130]"
                >
                  Cancel
                </button>
              </div>
            ) : session.authenticated && session.user ? (
              <div>
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#272130] bg-[#e9f866] p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    {session.user.avatarUrl ? (
                      <img
                        src={session.user.avatarUrl}
                        alt=""
                        className="h-10 w-10 rounded-full border border-[#272130]/30 object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#b7a2ef] text-sm font-bold text-[#5720ca]">
                        {session.user.displayName.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-[#5720ca]">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Connected ({session.mode === 'oauth' ? 'OAuth 2.0' : 'API Token'})
                      </p>
                      <p className="truncate text-sm font-bold text-[#272130]">{session.user.displayName}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onLogout}
                    title="Sign out and wipe session"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#272130]/30 bg-[#fff3df] px-3 py-2 text-xs font-medium text-[#272130] transition hover:bg-[#b7a2ef]/40"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Sign out
                  </button>
                </div>

                <div className="mt-5 space-y-4">
                  {session.sites && session.sites.length > 0 && (
                    <div>
                      <label htmlFor="site-select" className="block text-xs font-semibold text-[#51465b]">
                        Jira Cloud Site
                      </label>
                      <select
                        id="site-select"
                        disabled={switchingSite || session.sites.length === 1}
                        value={session.selectedSiteId}
                        onChange={(e) => handleSiteChange(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#272130]/30 bg-[#fff3df] px-3.5 py-2.5 text-sm text-[#272130] focus:border-[#5720ca] focus:outline-none disabled:opacity-75"
                      >
                        {session.sites.map((site) => (
                          <option key={site.id} value={site.id}>
                            {site.name} ({site.url.replace(/^https?:\/\//, '')})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label htmlFor="timeframe-select" className="block text-xs font-semibold text-[#51465b]">
                      Time Window
                    </label>
                    <select
                      id="timeframe-select"
                      value={
                        timeframe.kind === 'rolling_year' ? 'rolling_year' : `year_${timeframe.year}`
                      }
                      onChange={(e) => {
                        const val = e.target.value;
                        const match = timeframeOptions.find((opt) =>
                          opt.kind === 'rolling_year'
                            ? val === 'rolling_year'
                            : val === `year_${opt.year}`,
                        );
                        if (match) onChangeTimeframe(match);
                      }}
                      className="mt-1.5 w-full rounded-xl border border-[#272130]/30 bg-[#fff3df] px-3.5 py-2.5 text-sm text-[#272130] focus:border-[#5720ca] focus:outline-none"
                    >
                      {timeframeOptions.map((opt) => {
                        const val = opt.kind === 'rolling_year' ? 'rolling_year' : `year_${opt.year}`;
                        return (
                          <option key={val} value={val}>
                            {opt.label}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="flex items-start gap-3 rounded-xl border border-[#272130]/25 bg-[#b7a2ef]/20 p-3">
                    <input
                      id="include-watched"
                      type="checkbox"
                      checked={includeWatched}
                      onChange={(e) => onChangeIncludeWatched(e.target.checked)}
                      aria-describedby="include-watched-hint"
                      className="mt-0.5 h-4 w-4 rounded border-[#272130]/30 bg-slate-900 text-[#5720ca] focus:ring-sky-400"
                    />
                    <div className="text-xs">
                      <label htmlFor="include-watched" className="font-semibold text-[#272130]">
                        Include watched tickets
                      </label>
                      <p id="include-watched-hint" className="mt-0.5 text-[11px] text-[#65596e]">
                        Uncheck for faster scans (assigned &amp; created only) if you&rsquo;re auto-watched on
                        high-volume boards.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={switchingSite}
                    onClick={onGenerateWrapped}
                    className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-2xl connection-primary px-5 py-3.5 text-sm font-bold text-[#272130] shadow-lg shadow-indigo-500/25 transition hover:brightness-110 disabled:opacity-60"
                  >
                    Generate My Jira Wrapped
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <h2 className="text-xl font-bold text-[#272130]">Connect Your Jira Account</h2>
                <p className="mt-1 text-sm text-[#65596e]">
                  Read-only access. Your ticket data isn’t saved.
                </p>

                {/* Primary OAuth CTA */}
                <div className="mt-5">
                  {config.oauthConfigured ? (
                    <a
                      href="/api/auth/login"
                      className="inline-flex w-full items-center justify-center gap-2.5 rounded-2xl connection-primary px-5 py-3.5 text-sm font-bold text-[#272130] shadow-lg shadow-blue-900/40 transition hover:brightness-110"
                    >
                      Sign in with Atlassian (OAuth 2.0)
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  ) : (
                    <div className="rounded-2xl border border-sky-400/25 bg-sky-500/10 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-[#5720ca]">
                            Atlassian OAuth 2.0 ready to wire
                          </p>
                          <p className="mt-1 text-xs text-[#51465b]">
                            Add <code className="text-[#5720ca]">ATLASSIAN_CLIENT_ID</code> &amp;{' '}
                            <code className="text-[#5720ca]">ATLASSIAN_CLIENT_SECRET</code> to{' '}
                            <code>.env</code> to enable one-click Sign in with Atlassian.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onOpenOAuthGuide}
                        className="mt-3 rounded-xl bg-sky-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-sky-300"
                      >
                        View 2-Minute Setup Steps
                      </button>
                    </div>
                  )}
                </div>

                {/* Divider */}
                <div className="my-5 flex items-center gap-3 text-xs text-[#65596e]">
                  <div className="h-px flex-1 bg-white/10" />
                  <span>OR CONNECT IMMEDIATELY</span>
                  <div className="h-px flex-1 bg-white/10" />
                </div>

                {/* Secondary Personal API Token Proxy */}
                <div>
                  <button
                    type="button"
                    aria-expanded={showTokenForm}
                    onClick={() => setShowTokenForm((prev) => !prev)}
                    className="flex w-full items-center justify-between rounded-2xl border border-[#272130]/25 bg-[#b7a2ef]/20 px-4 py-3 text-left text-sm font-semibold text-[#272130] transition hover:bg-[#b7a2ef]/40"
                  >
                    <span className="inline-flex items-center gap-2">
                      <KeyRound className="h-4 w-4 text-[#5720ca]" aria-hidden="true" />
                      Use Personal API Token (No OAuth app needed)
                    </span>
                    {showTokenForm ? (
                      <ChevronUp className="h-4 w-4 text-[#65596e]" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[#65596e]" aria-hidden="true" />
                    )}
                  </button>

                  {showTokenForm && (
                    <form onSubmit={handleTokenSubmit} className="mt-4 space-y-3.5">
                      {tokenError && (
                        <div
                          role="alert"
                          className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-[#92263a]"
                        >
                          {tokenError}
                        </div>
                      )}

                      <div>
                        <label htmlFor="jira-site-url" className="block text-xs font-semibold text-[#51465b]">
                          Jira Cloud Site
                        </label>
                        <p id="jira-site-hint" className="mt-0.5 text-[11px] text-[#65596e]">
                          Your workspace domain (for example, your-company.atlassian.net).
                        </p>
                        <input
                          id="jira-site-url"
                          type="text"
                          required
                          aria-describedby="jira-site-hint"
                          value={siteUrl}
                          onChange={(e) => setSiteUrl(e.target.value)}
                          placeholder="your-company.atlassian.net"
                          className="mt-1.5 w-full rounded-xl border border-[#272130]/30 bg-[#fff3df] px-3.5 py-2.5 text-sm text-[#272130] placeholder:text-[#65596e] focus:border-[#5720ca] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label htmlFor="jira-email" className="block text-xs font-semibold text-[#51465b]">
                          Atlassian Email
                        </label>
                        <input
                          id="jira-email"
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@company.com"
                          className="mt-1.5 w-full rounded-xl border border-[#272130]/30 bg-[#fff3df] px-3.5 py-2.5 text-sm text-[#272130] placeholder:text-[#65596e] focus:border-[#5720ca] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label htmlFor="jira-api-token" className="block text-xs font-semibold text-[#51465b]">
                          Personal API Token
                        </label>
                        <p id="jira-token-hint" className="mt-0.5 text-[11px] text-[#65596e]">
                          Held only in server RAM for this session.{' '}
                          <a
                            href="https://id.atlassian.com/manage-profile/security/api-tokens"
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#5720ca] underline underline-offset-2"
                          >
                            Create a read-scoped token
                          </a>
                          .
                        </p>
                        <input
                          id="jira-api-token"
                          type="password"
                          required
                          aria-describedby="jira-token-hint"
                          value={apiToken}
                          onChange={(e) => setApiToken(e.target.value)}
                          placeholder="ATATT3x..."
                          className="mt-1.5 w-full rounded-xl border border-[#272130]/30 bg-[#fff3df] px-3.5 py-2.5 text-sm text-[#272130] placeholder:text-[#65596e] focus:border-[#5720ca] focus:outline-none"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={submittingToken}
                        className="w-full rounded-xl bg-[#e9f866] px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-[#dce94f] disabled:opacity-60"
                      >
                        {submittingToken ? 'Verifying with Jira...' : 'Connect with API Token'}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            )}
          </section>
  );

  return (
    <div className="wrapped-landing relative min-h-screen overflow-hidden bg-slate-950 text-slate-50">
      {/* Decorative ambient glows */}
      <div
        aria-hidden="true"
        className="orb-motion pointer-events-none fixed -top-36 -left-36 h-[32rem] w-[32rem] rounded-full bg-fuchsia-600/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="orb-motion pointer-events-none fixed -right-32 -bottom-40 h-[34rem] w-[34rem] rounded-full bg-sky-500/20 blur-3xl"
      />

      <header className="relative z-10 mx-auto flex max-w-5xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-3">
          <img
            src="/jw_logo.png"
            alt=""
            className="h-12 w-12 rounded-2xl object-cover shadow-lg shadow-indigo-500/25"
          />
          <div>
            <span className="text-lg font-bold tracking-tight text-white">Jira Wrapped</span>
            <p className="text-xs text-slate-400">Big ticket energy.</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenOAuthGuide}
          className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
        >
          OAuth Setup Guide
        </button>
      </header>

      <main className="relative z-10 mx-auto max-w-5xl px-6 pt-6 pb-20">
        <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
          {/* Left Hero */}
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-medium text-emerald-300">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Zero ticket data stored &bull; Processed strictly in memory
            </div>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-6xl sm:leading-[1.05]">
              Your year deserves{' '}
              <span className="bg-gradient-to-r from-sky-400 via-fuchsia-400 to-amber-300 bg-clip-text text-transparent">
                a demo
              </span>
              .
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Connect your Atlassian account to uncover every ticket you touched over the past year: how many you
              closed, your longest open slow-burn, most commented threads, peak shipping month, and Jira persona.
            </p>

            <div className="landing-actions mt-8 flex flex-wrap items-center gap-3">
              {compactSetup && <button type="button" className="connect-jira-primary" onClick={() => setSetupOpen(true)} aria-haspopup="dialog">
                {session.authenticated ? 'Your Jira setup' : 'Connect Jira'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>}
              <button
                type="button"
                onClick={onLaunchDemo}
                className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
              >
                <Play className="h-4 w-4 text-fuchsia-300" aria-hidden="true" />
                Play the demo
              </button>
              <span className="text-xs text-slate-400">
                9 chapters. A soundtrack. A gentle roast.
              </span>
            </div>

            {/* Preview Highlights */}
            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {[
                ['Tickets Closed & Velocity', 'Close rate, median turnaround, fastest fix'],
                ['Longest Ticket Open', 'Spotlight on your oldest survivor on the board'],
                ['Most Commented Thread', 'Discussion magnets & top collaborators'],
                ['Shareable Summary Card', 'Export a PNG bento card or browse all tickets'],
              ].map(([title, desc]) => (
                <li
                  key={title}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-sm"
                >
                  <p className="text-sm font-semibold text-white">{title}</p>
                  <p className="mt-1 text-xs text-slate-400">{desc}</p>
                </li>
              ))}
            </ul>


          </div>

          {/* Right Auth / Generator Card */}
          {compactSetup ? (
            <dialog ref={setupDialogRef} className="landing-setup-dialog" aria-label="Jira account setup" onClose={() => setSetupOpen(false)}>
              <button type="button" className="setup-close" aria-label="Close Jira setup" onClick={() => setSetupOpen(false)}>
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
              {connectionCard}
            </dialog>
          ) : connectionCard}
        </div>
      </main>

      <footer className="relative z-10 mx-auto max-w-5xl border-t border-white/10 px-6 py-8 text-xs text-slate-400">
        <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
          <span>Jira Wrapped &bull; Zero ticket data stored</span>

          <a
            href="https://social.magician.dev/?utmsrc=jira-wrapped"
            target="_blank"
            rel="noopener noreferrer"
            title="Made by a modern magician"
            aria-label="Made by a modern magician"
            className="group relative flex items-center justify-center text-slate-400 transition hover:text-white focus-visible:text-white"
          >
            <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 rounded-lg border border-white/15 bg-slate-900/95 px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
              Made by a modern magician
            </span>
            <img
              src="/mm_logo.png"
              alt=""
              className="h-20 w-auto rounded-lg object-contain transition-transform duration-200 group-hover:scale-105"
            />
          </a>

          <nav aria-label="Footer" className="flex items-center gap-5">
            <a
              href="https://github.com/DavidBates/Jira-Wrapped"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white"
            >
              GitHub
            </a>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigateLegal('privacy');
              }}
              className="hover:text-white"
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigateLegal('terms');
              }}
              className="hover:text-white"
            >
              Terms of Service
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
