import type {
  AppConfig,
  JiraIssue,
  JiraPersonField,
  SessionState,
  TimeframeOption,
} from '../types/jira';

const MAX_ISSUES_CAP = 25000;
const MAX_PAGE_RETRIES = 3;

function compactPerson(person: JiraPersonField | null | undefined): JiraPersonField | null | undefined {
  if (!person) return person;
  const avatar = person.avatarUrls?.['48x48'] || person.avatarUrls?.['32x32'];
  return {
    accountId: person.accountId,
    displayName: person.displayName,
    avatarUrls: avatar ? { '48x48': avatar } : undefined,
  };
}

function compactIssue(raw: JiraIssue): JiraIssue {
  const f = raw.fields;
  return {
    id: raw.id,
    key: raw.key,
    fields: {
      summary: f.summary,
      created: f.created,
      updated: f.updated,
      resolutiondate: f.resolutiondate,
      status: f.status
        ? {
            name: f.status.name,
            statusCategory: f.status.statusCategory
              ? {
                  key: f.status.statusCategory.key,
                  name: f.status.statusCategory.name,
                }
              : undefined,
          }
        : undefined,
      issuetype: f.issuetype ? { name: f.issuetype.name } : undefined,
      priority: f.priority ? { name: f.priority.name } : undefined,
      project: f.project ? { key: f.project.key, name: f.project.name } : undefined,
      assignee: compactPerson(f.assignee),
      reporter: compactPerson(f.reporter),
      creator: compactPerson(f.creator),
      labels: f.labels,
      comment: f.comment
        ? {
            total: f.comment.total,
            comments: f.comment.comments?.map((c) => ({
              author: compactPerson(c.author) || undefined,
            })),
          }
        : undefined,
    },
  };
}

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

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

export function buildJqlForTimeframe(
  timeframe: TimeframeOption,
  includeWatched = true,
): string {
  const involvement = includeWatched
    ? '(assignee = currentUser() OR reporter = currentUser() OR creator = currentUser() OR watcher = currentUser())'
    : '(assignee = currentUser() OR reporter = currentUser() OR creator = currentUser())';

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
  includeWatched = true,
): Promise<{ issues: JiraIssue[]; truncatedAtLimit: boolean }> {
  const jql = buildJqlForTimeframe(timeframe, includeWatched);
  const issues: JiraIssue[] = [];
  let nextPageToken: string | null = null;
  let page = 0;
  let truncatedAtLimit = false;

  while (true) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    page += 1;
    let data: {
      issues?: JiraIssue[];
      nextPageToken?: string | null;
      isLast?: boolean;
      error?: string;
    } | null = null;

    for (let attempt = 0; attempt <= MAX_PAGE_RETRIES; attempt += 1) {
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

      const parsed = (await res.json()) as {
        issues?: JiraIssue[];
        nextPageToken?: string | null;
        isLast?: boolean;
        error?: string;
      };

      if (res.ok) {
        data = parsed;
        break;
      }

      const isRetryable = res.status === 429 || res.status === 502 || res.status === 503 || res.status === 504;
      if (!isRetryable || attempt === MAX_PAGE_RETRIES) {
        throw new Error(parsed.error || `Jira search failed (${res.status})`);
      }

      const retryAfterSec = Number(res.headers.get('Retry-After'));
      const waitMs =
        Number.isFinite(retryAfterSec) && retryAfterSec > 0
          ? Math.min(retryAfterSec * 1000, 15000)
          : 1200 * Math.pow(2, attempt);
      await sleepWithAbort(waitMs, signal);
    }

    if (!data) break;

    const batch = (data.issues || []).map(compactIssue);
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
