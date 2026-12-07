import { useEffect, useMemo, useRef, useState } from 'react';
import { LandingScreen } from './components/LandingScreen';
import { LegalPage } from './components/LegalPage';
import { OAuthSetupDialog } from './components/OAuthSetupDialog';
import { WrappedDeck } from './components/WrappedDeck';
import { DEMO_USER, generateDemoIssues } from './lib/demoData';
import { trackEvent } from './lib/analytics';
import { audioEngine, getTrackForPersona } from './lib/audioEngine';
import {
  createTokenSession,
  fetchAllInvolvedIssues,
  fetchAppConfig,
  fetchSession,
  logoutSession,
  selectSite,
} from './lib/jiraClient';
import { computeWrappedStats } from './lib/wrappedStats';
import type { AppConfig, SessionState, TimeframeOption, WrappedStats } from './types/jira';

export function App() {
  const currentYear = new Date().getFullYear();
  const timeframeOptions = useMemo<TimeframeOption[]>(
    () => [
      { kind: 'rolling_year', label: 'Past 12 Months' },
      { kind: 'calendar_year', year: currentYear, label: `Calendar Year ${currentYear}` },
      { kind: 'calendar_year', year: currentYear - 1, label: `Calendar Year ${currentYear - 1}` },
    ],
    [currentYear],
  );

  const [config, setConfig] = useState<AppConfig>({
    oauthConfigured: false,
    redirectUri: `${window.location.origin}/api/auth/callback`,
  });
  const [session, setSession] = useState<SessionState>({ authenticated: false });
  const [timeframe, setTimeframe] = useState<TimeframeOption>(timeframeOptions[0]);
  const [includeWatched, setIncludeWatched] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadingState, setLoadingState] = useState<{
    active: boolean;
    loadedCount: number;
    page: number;
  } | null>(null);
  const [wrappedStats, setWrappedStats] = useState<WrappedStats | null>(null);
  const [oauthGuideOpen, setOauthGuideOpen] = useState(false);
  const [pathname, setPathname] = useState(() => window.location.pathname);

  const abortRef = useRef<AbortController | null>(null);
  const visitTrackedRef = useRef(false);

  useEffect(() => {
    if (!visitTrackedRef.current) {
      visitTrackedRef.current = true;
      const cleanPath =
        window.location.pathname === '/privacy'
          ? '/privacy'
          : window.location.pathname === '/terms'
            ? '/terms'
            : '/';
      trackEvent('app_visit', { page_path: cleanPath });
    }
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigatePath = (nextPath: string) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
      setPathname(nextPath);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const err = params.get('authError');
    if (err) {
      setAuthError(err);
      params.delete('authError');
      const nextUrl = params.toString()
        ? `${window.location.pathname}?${params.toString()}`
        : window.location.pathname;
      window.history.replaceState({}, '', nextUrl);
    }

    void (async () => {
      const [cfg, sess] = await Promise.all([fetchAppConfig(), fetchSession()]);
      setConfig(cfg);
      setSession(sess);
    })();
  }, []);

  const handleTokenConnect = async (input: {
    siteUrl: string;
    email: string;
    apiToken: string;
  }) => {
    setAuthError(null);
    setErrorMessage(null);
    const nextSession = await createTokenSession(input);
    setSession(nextSession);
  };

  const handleSelectSite = async (siteId: string) => {
    setErrorMessage(null);
    const nextSession = await selectSite(siteId);
    setSession(nextSession);
  };

  const handleGenerateWrapped = async () => {
    if (!session.authenticated || !session.user) return;
    audioEngine.stopMusic();
    void audioEngine.unlock();
    setAuthError(null);
    setErrorMessage(null);

    const controller = new AbortController();
    abortRef.current = controller;
    setLoadingState({ active: true, loadedCount: 0, page: 1 });

    try {
      const { issues, truncatedAtLimit } = await fetchAllInvolvedIssues(
        timeframe,
        (loadedCount, page) => {
          setLoadingState({ active: true, loadedCount, page });
        },
        controller.signal,
        includeWatched,
      );

      const activeSite =
        session.sites?.find((s) => s.id === session.selectedSiteId) || session.sites?.[0];

      const computed = computeWrappedStats({
        issues,
        user: session.user,
        siteName: activeSite?.name || 'Jira Cloud',
        siteUrl: activeSite?.url || 'https://atlassian.net',
        timeframe,
        isDemo: false,
        truncatedAtLimit,
      });

      const track = getTrackForPersona(computed.persona.id);
      void audioEngine.startMusic(track.url);
      trackEvent('auth_wrapped_started', {
        auth_mode: session.mode === 'oauth' ? 'oauth' : 'token',
      });
      setWrappedStats(computed);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setErrorMessage('Ticket fetch canceled.');
      } else {
        setErrorMessage(err instanceof Error ? err.message : 'Failed to fetch Jira tickets.');
      }
    } finally {
      abortRef.current = null;
      setLoadingState(null);
    }
  };

  const handleCancelFetch = () => {
    abortRef.current?.abort();
  };

  const handleLaunchDemo = () => {
    setErrorMessage(null);
    const demoIssues = generateDemoIssues();
    const computed = computeWrappedStats({
      issues: demoIssues,
      user: DEMO_USER,
      siteName: 'fakecorp.atlassian.net (Demo)',
      siteUrl: 'https://fakecorp.atlassian.net',
      timeframe,
      isDemo: true,
      truncatedAtLimit: false,
    });
    const track = getTrackForPersona(computed.persona.id);
    void audioEngine.startMusic(track.url);
    trackEvent('demo_started', { mode: 'demo' });
    setWrappedStats(computed);
  };

  const handleBackHome = () => {
    audioEngine.stopMusic();
    setWrappedStats(null);
  };

  const handleLogout = async () => {
    abortRef.current?.abort();
    audioEngine.stopMusic();
    await logoutSession();
    setWrappedStats(null);
    setSession({ authenticated: false });
    setErrorMessage(null);
    setAuthError(null);
  };

  if (pathname === '/privacy') {
    return <LegalPage kind="privacy" onBack={() => navigatePath('/')} />;
  }

  if (pathname === '/terms') {
    return <LegalPage kind="terms" onBack={() => navigatePath('/')} />;
  }

  return (
    <>
      {wrappedStats ? (
        <WrappedDeck
          stats={wrappedStats}
          onBackHome={handleBackHome}
          onLogout={handleLogout}
        />
      ) : (
        <LandingScreen
          config={config}
          session={session}
          timeframe={timeframe}
          timeframeOptions={timeframeOptions}
          authError={authError}
          loadingState={loadingState}
          errorMessage={errorMessage}
          onChangeTimeframe={setTimeframe}
          includeWatched={includeWatched}
          onChangeIncludeWatched={setIncludeWatched}
          onSelectSite={handleSelectSite}
          onTokenConnect={handleTokenConnect}
          onGenerateWrapped={handleGenerateWrapped}
          onCancelFetch={handleCancelFetch}
          onLaunchDemo={handleLaunchDemo}
          onOpenOAuthGuide={() => setOauthGuideOpen(true)}
          onNavigateLegal={(kind) => navigatePath(kind === 'privacy' ? '/privacy' : '/terms')}
          onLogout={handleLogout}
        />
      )}

      <OAuthSetupDialog
        open={oauthGuideOpen}
        onClose={() => setOauthGuideOpen(false)}
        redirectUri={config.redirectUri}
      />
    </>
  );
}

export default App;
