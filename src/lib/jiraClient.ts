import type { AppConfig, JiraIssue, SessionState, TimeframeOption } from '../types/jira';

const MAX_ISSUES_CAP = 2000;

export async function fetchAppConfig(): Promise<AppConfig> {
  const res = await fetch('/api/config');
  if (!res.ok) {
    return { oauthConfigured: false, redirectUri: `${window.location.origin}/api/auth/callback` };
  }
  return (await res.json()) as AppConfig;
}

export async function fetchSession(): Promise<SessionState> {
  const res = await fetch('/api/session');
  if (!res.ok) return { authenticated: false };
  return (await res.json()) as SessionState;
}

export async function createTokenSession(input: {
  siteUrl: string;
  email: string;
  apiToken: string;
}): Promise<SessionState> {
  const res = await fetch('/api/auth/token-session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = (await res.json()) as SessionState & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Could not connect to Jira.');
  }
  return data;
}

export async function selectSite(siteId: string): Promise<SessionState> {
  const res = await fetch('/api/session/site', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ siteId }),
  });
  const data = (await res.json()) as SessionState & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Could not switch Jira site.');
  }
  return data;
}

export async function logoutSession(): Promise<void> {
  await fetch('/api/auth/logout', { method: 'POST' });
}

export function buildJqlForTimeframe(timeframe: TimeframeOption): string {
  const involvement =
    '(assignee = currentUser() OR reporter = currentUser() OR creator = currentUser() OR watcher = currentUser())';

  if (timeframe.kind === 'rolling_year') {
    return `${involvement} AND updated >= -365d ORDER BY updated DESC`;
  }

  const start = `${timeframe.year}-01-01`;
  const end = `${timeframe.year}-12-31`;
  return `${involvement} AND updated >= "${start}" AND created <= "${end}" ORDER BY updated DESC`;
}

export async function fetchAllInvolvedIssues(
  timeframe: TimeframeOption,
  onProgress: (loadedCount: number, page: number) => void,
  signal?: AbortSignal,
): Promise<{ issues: JiraIssue[]; truncatedAtLimit: boolean }> {
  const jql = buildJqlForTimeframe(timeframe);
  const issues: JiraIssue[] = [];
  let nextPageToken: string | null = null;
  let page = 0;
  let truncatedAtLimit = false;

  while (true) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    page += 1;
    const res = await fetch('/api/jira/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        jql,
        nextPageToken,
        maxResults: 100,
      }),
    });

    const data = (await res.json()) as {
      issues?: JiraIssue[];
      nextPageToken?: string | null;
      isLast?: boolean;
      error?: string;
    };

    if (!res.ok) {
      throw new Error(data.error || `Jira search failed (${res.status})`);
    }

    const batch = data.issues || [];
    issues.push(...batch);
    onProgress(issues.length, page);

    if (issues.length >= MAX_ISSUES_CAP) {
      truncatedAtLimit = !data.isLast && Boolean(data.nextPageToken);
      break;
    }

    if (data.isLast || !data.nextPageToken || batch.length === 0) {
      break;
    }

    nextPageToken = data.nextPageToken;
  }

  return { issues, truncatedAtLimit };
}
