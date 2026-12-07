import { buildCookie, parseCookies, sealJson, unsealJson } from './crypto.js';

export interface WorkerEnv {
  ATLASSIAN_CLIENT_ID?: string;
  ATLASSIAN_CLIENT_SECRET?: string;
  ATLASSIAN_REDIRECT_URI?: string;
  SESSION_SECRET?: string;
  APP_ORIGIN?: string;
}

export interface JiraSite {
  id: string;
  name: string;
  url: string;
  avatarUrl?: string;
}

export interface JiraUserSummary {
  accountId: string;
  displayName: string;
  emailAddress?: string;
  avatarUrl?: string;
}

interface SealedSession {
  m: 'oauth' | 'token';
  t: string; // accessToken (oauth) or Basic header (token)
  sid: string; // selectedSiteId (cloudId or normalized URL)
  sn: string; // site name
  su: string; // site url
  uid: string;
  un: string;
  ua?: string;
  exp: number;
}

interface SealedOAuthState {
  s: string;
  exp: number;
}

interface AtlassianMyselfPayload {
  accountId: string;
  displayName: string;
  emailAddress?: string;
  avatarUrls?: Record<string, string>;
}

const SESSION_COOKIE = 'jw_session';
const OAUTH_STATE_COOKIE = 'jw_oauth_state';
const SESSION_TTL_SECONDS = 2 * 60 * 60; // 2 hours
const OAUTH_STATE_TTL_SECONDS = 10 * 60; // 10 minutes
const OAUTH_SCOPES = 'read:jira-work read:jira-user read:me';

const WRAPPED_FIELDS = [
  'summary',
  'status',
  'issuetype',
  'priority',
  'project',
  'created',
  'updated',
  'resolutiondate',
  'assignee',
  'reporter',
  'creator',
  'comment',
  'labels',
  'components',
];

let devEphemeralSecret: string | null = null;

function getSessionSecret(env: WorkerEnv, isHttps: boolean): string | null {
  const configured = env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) return configured;
  if (!isHttps) {
    if (!devEphemeralSecret) {
      devEphemeralSecret = crypto.randomUUID() + crypto.randomUUID();
    }
    return devEphemeralSecret;
  }
  // In production HTTPS without explicit SESSION_SECRET, derive fallback if client secret exists,
  // otherwise require SESSION_SECRET.
  if (env.ATLASSIAN_CLIENT_SECRET?.trim()) {
    return `jw-derived-${env.ATLASSIAN_CLIENT_SECRET.trim()}`;
  }
  return null;
}

function getAppOrigin(request: Request, env: WorkerEnv): string {
  const configured = env.APP_ORIGIN?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  return new URL(request.url).origin;
}

function getRedirectUri(request: Request, env: WorkerEnv): string {
  const configured = env.ATLASSIAN_REDIRECT_URI?.trim();
  if (configured) return configured;
  return `${getAppOrigin(request, env)}/api/auth/callback`;
}

function withPrivacyHeaders(headers: Headers): Headers {
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'geolocation=(), camera=(), microphone=()');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  return headers;
}

function jsonResponse(data: unknown, status = 200, extraHeaders?: Headers): Response {
  const headers = new Headers(extraHeaders);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  withPrivacyHeaders(headers);
  return new Response(JSON.stringify(data), { status, headers });
}

function redirectResponse(location: string, extraHeaders?: Headers): Response {
  const headers = new Headers(extraHeaders);
  headers.set('Location', location);
  withPrivacyHeaders(headers);
  return new Response(null, { status: 302, headers });
}

function normalizeJiraSiteUrl(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;
  const candidate =
    trimmed.startsWith('http://') || trimmed.startsWith('https://')
      ? trimmed
      : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;
  if (parsed.username || parsed.password || parsed.port) return null;

  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(host) ||
    host.includes(':')
  ) {
    return null;
  }

  if (!host.includes('.')) return null;
  return `https://${host}`;
}

function toUserSummary(payload: AtlassianMyselfPayload): JiraUserSummary {
  const avatarUrl =
    payload.avatarUrls?.['48x48'] ||
    payload.avatarUrls?.['32x32'] ||
    payload.avatarUrls?.['24x24'];
  return {
    accountId: payload.accountId,
    displayName: payload.displayName,
    emailAddress: payload.emailAddress,
    avatarUrl,
  };
}

function getJiraApiBase(session: SealedSession, siteId?: string): string {
  const targetId = siteId || session.sid;
  if (session.m === 'oauth') {
    return `https://api.atlassian.com/ex/jira/${encodeURIComponent(targetId)}/rest/api/3`;
  }
  return `${session.su}/rest/api/3`;
}

function getJiraAuthHeaders(session: SealedSession): Record<string, string> {
  if (session.m === 'oauth') {
    return {
      Authorization: `Bearer ${session.t}`,
      Accept: 'application/json',
    };
  }
  return {
    Authorization: session.t,
    Accept: 'application/json',
  };
}

async function fetchOAuthSites(accessToken: string): Promise<JiraSite[]> {
  const resourcesRes = await fetch('https://api.atlassian.com/oauth/token/accessible-resources', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });
  if (!resourcesRes.ok) return [];
  const rawSites = (await resourcesRes.json()) as Array<{
    id: string;
    name: string;
    url: string;
    avatarUrl?: string;
    scopes?: string[];
  }>;

  return rawSites
    .filter((s) => !s.scopes || s.scopes.some((sc) => sc.includes('jira')))
    .map((s) => ({
      id: s.id,
      name: s.name,
      url: s.url.replace(/\/+$/, ''),
      avatarUrl: s.avatarUrl,
    }));
}

async function readSession(
  request: Request,
  env: WorkerEnv,
  isHttps: boolean,
): Promise<SealedSession | null> {
  const secret = getSessionSecret(env, isHttps);
  if (!secret) return null;
  const cookies = parseCookies(request.headers.get('cookie'));
  const raw = cookies[SESSION_COOKIE];
  if (!raw) return null;
  const session = await unsealJson<SealedSession>(raw, secret);
  if (!session || Date.now() > session.exp) return null;
  return session;
}

async function sealSessionCookie(
  session: SealedSession,
  secret: string,
  isHttps: boolean,
): Promise<string> {
  let token = await sealJson(session, secret);
  // Ensure cookie stays safely under the 4096-byte browser limit by omitting avatar URL if needed
  if (token.length > 3600 && session.ua) {
    const compact = { ...session, ua: undefined };
    token = await sealJson(compact, secret);
  }
  return buildCookie(SESSION_COOKIE, token, {
    maxAgeSeconds: SESSION_TTL_SECONDS,
    secure: isHttps,
    sameSite: 'Lax',
  });
}

function encodeBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export async function handleApiRequest(request: Request, env: WorkerEnv): Promise<Response> {
  const url = new URL(request.url);
  const pathname = url.pathname;
  const isHttps = url.protocol === 'https:';
  const appOrigin = getAppOrigin(request, env);
  const redirectUri = getRedirectUri(request, env);
  const clientId = env.ATLASSIAN_CLIENT_ID?.trim() || '';
  const clientSecret = env.ATLASSIAN_CLIENT_SECRET?.trim() || '';
  const oauthConfigured = Boolean(clientId && clientSecret);
  const sessionSecret = getSessionSecret(env, isHttps);

  // GET /api/config
  if (request.method === 'GET' && pathname === '/api/config') {
    return jsonResponse({ oauthConfigured, redirectUri });
  }

  // GET /api/auth/login
  if (request.method === 'GET' && pathname === '/api/auth/login') {
    if (!oauthConfigured || !sessionSecret) {
      return redirectResponse(`${appOrigin}/?authError=oauth_not_configured`);
    }

    const randomBytes = crypto.getRandomValues(new Uint8Array(24));
    const state = Array.from(randomBytes, (b) => b.toString(16).padStart(2, '0')).join('');
    const sealedState = await sealJson<SealedOAuthState>(
      { s: state, exp: Date.now() + OAUTH_STATE_TTL_SECONDS * 1000 },
      sessionSecret,
    );

    const params = new URLSearchParams({
      audience: 'api.atlassian.com',
      client_id: clientId,
      scope: OAUTH_SCOPES,
      redirect_uri: redirectUri,
      state,
      response_type: 'code',
      prompt: 'consent',
    });

    const headers = new Headers();
    headers.append(
      'Set-Cookie',
      buildCookie(OAUTH_STATE_COOKIE, sealedState, {
        maxAgeSeconds: OAUTH_STATE_TTL_SECONDS,
        secure: isHttps,
        sameSite: 'Lax',
      }),
    );

    return redirectResponse(`https://auth.atlassian.com/authorize?${params.toString()}`, headers);
  }

  // GET /api/auth/callback
  if (request.method === 'GET' && pathname === '/api/auth/callback') {
    const error = url.searchParams.get('error') || '';
    if (error) {
      return redirectResponse(`${appOrigin}/?authError=${encodeURIComponent(error)}`);
    }

    const code = url.searchParams.get('code') || '';
    const state = url.searchParams.get('state') || '';
    const cookies = parseCookies(request.headers.get('cookie'));
    const sealedStateCookie = cookies[OAUTH_STATE_COOKIE];

    const clearStateCookie = buildCookie(OAUTH_STATE_COOKIE, '', {
      maxAgeSeconds: 0,
      secure: isHttps,
      sameSite: 'Lax',
    });

    if (!oauthConfigured || !sessionSecret) {
      return redirectResponse(`${appOrigin}/?authError=oauth_not_configured`);
    }

    const parsedState = sealedStateCookie
      ? await unsealJson<SealedOAuthState>(sealedStateCookie, sessionSecret)
      : null;

    if (!code || !state || !parsedState || parsedState.s !== state || Date.now() > parsedState.exp) {
      const headers = new Headers();
      headers.append('Set-Cookie', clearStateCookie);
      return redirectResponse(`${appOrigin}/?authError=invalid_state`, headers);
    }

    try {
      const tokenRes = await fetch('https://auth.atlassian.com/oauth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          grant_type: 'authorization_code',
          client_id: clientId,
          client_secret: clientSecret,
          code,
          redirect_uri: redirectUri,
        }),
      });

      if (!tokenRes.ok) {
        const headers = new Headers();
        headers.append('Set-Cookie', clearStateCookie);
        return redirectResponse(`${appOrigin}/?authError=token_exchange_failed`, headers);
      }

      const tokenJson = (await tokenRes.json()) as { access_token?: string };
      const accessToken = tokenJson.access_token;
      if (!accessToken) {
        const headers = new Headers();
        headers.append('Set-Cookie', clearStateCookie);
        return redirectResponse(`${appOrigin}/?authError=missing_access_token`, headers);
      }

      const jiraSites = await fetchOAuthSites(accessToken);
      if (jiraSites.length === 0) {
        const headers = new Headers();
        headers.append('Set-Cookie', clearStateCookie);
        return redirectResponse(`${appOrigin}/?authError=no_jira_sites`, headers);
      }

      const primarySite = jiraSites[0];
      let user: JiraUserSummary = {
        accountId: 'unknown',
        displayName: 'Jira User',
      };

      const myselfRes = await fetch(
        `https://api.atlassian.com/ex/jira/${encodeURIComponent(primarySite.id)}/rest/api/3/myself`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: 'application/json',
          },
        },
      );

      if (myselfRes.ok) {
        user = toUserSummary((await myselfRes.json()) as AtlassianMyselfPayload);
      } else {
        const meRes = await fetch('https://api.atlassian.com/me', {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: 'application/json',
          },
        });
        if (meRes.ok) {
          const meJson = (await meRes.json()) as {
            account_id?: string;
            name?: string;
            picture?: string;
          };
          user = {
            accountId: meJson.account_id || 'unknown',
            displayName: meJson.name || 'Jira User',
            avatarUrl: meJson.picture,
          };
        }
      }

      const sessionPayload: SealedSession = {
        m: 'oauth',
        t: accessToken,
        sid: primarySite.id,
        sn: primarySite.name,
        su: primarySite.url,
        uid: user.accountId,
        un: user.displayName,
        ua: user.avatarUrl,
        exp: Date.now() + SESSION_TTL_SECONDS * 1000,
      };

      const headers = new Headers();
      headers.append('Set-Cookie', clearStateCookie);
      headers.append('Set-Cookie', await sealSessionCookie(sessionPayload, sessionSecret, isHttps));

      return redirectResponse(`${appOrigin}/`, headers);
    } catch {
      const headers = new Headers();
      headers.append('Set-Cookie', clearStateCookie);
      return redirectResponse(`${appOrigin}/?authError=oauth_callback_exception`, headers);
    }
  }

  // POST /api/auth/token-session
  if (request.method === 'POST' && pathname === '/api/auth/token-session') {
    if (!sessionSecret) {
      return jsonResponse({ error: 'Server SESSION_SECRET is not configured.' }, 500);
    }

    const body = (await request.json().catch(() => ({}))) as {
      siteUrl?: string;
      email?: string;
      apiToken?: string;
    };

    const normalizedUrl = normalizeJiraSiteUrl(body.siteUrl || '');
    const email = (body.email || '').trim();
    const apiToken = (body.apiToken || '').trim();

    if (!normalizedUrl) {
      return jsonResponse(
        { error: 'Please enter a valid Jira Cloud domain (e.g. your-company.atlassian.net).' },
        400,
      );
    }

    if (!email || !apiToken) {
      return jsonResponse({ error: 'Email and API token are required.' }, 400);
    }

    const basicAuthHeader = `Basic ${encodeBase64Utf8(`${email}:${apiToken}`)}`;

    try {
      const myselfRes = await fetch(`${normalizedUrl}/rest/api/3/myself`, {
        headers: {
          Authorization: basicAuthHeader,
          Accept: 'application/json',
        },
      });

      if (myselfRes.status === 401 || myselfRes.status === 403) {
        return jsonResponse(
          { error: 'Authentication failed. Check your Jira email, domain, and API token.' },
          401,
        );
      }

      if (!myselfRes.ok) {
        return jsonResponse(
          { error: `Jira returned status ${myselfRes.status}. Verify your Jira site URL.` },
          502,
        );
      }

      const myselfJson = (await myselfRes.json()) as AtlassianMyselfPayload;
      const user = toUserSummary(myselfJson);
      const hostLabel = new URL(normalizedUrl).hostname.replace(/\.atlassian\.net$/i, '');
      const site: JiraSite = {
        id: normalizedUrl,
        name: hostLabel,
        url: normalizedUrl,
      };

      const sessionPayload: SealedSession = {
        m: 'token',
        t: basicAuthHeader,
        sid: site.id,
        sn: site.name,
        su: site.url,
        uid: user.accountId,
        un: user.displayName,
        ua: user.avatarUrl,
        exp: Date.now() + SESSION_TTL_SECONDS * 1000,
      };

      const headers = new Headers();
      headers.append('Set-Cookie', await sealSessionCookie(sessionPayload, sessionSecret, isHttps));

      return jsonResponse(
        {
          authenticated: true,
          mode: 'token',
          user,
          sites: [site],
          selectedSiteId: site.id,
        },
        200,
        headers,
      );
    } catch {
      return jsonResponse(
        { error: 'Could not reach that Jira Cloud URL. Confirm the domain is spelled correctly.' },
        502,
      );
    }
  }

  // GET /api/session
  if (request.method === 'GET' && pathname === '/api/session') {
    const session = await readSession(request, env, isHttps);
    if (!session) {
      return jsonResponse({ authenticated: false });
    }

    const sites: JiraSite[] =
      session.m === 'oauth'
        ? await fetchOAuthSites(session.t)
        : [{ id: session.sid, name: session.sn, url: session.su }];

    const effectiveSites =
      sites.length > 0 ? sites : [{ id: session.sid, name: session.sn, url: session.su }];

    return jsonResponse({
      authenticated: true,
      mode: session.m,
      user: {
        accountId: session.uid,
        displayName: session.un,
        avatarUrl: session.ua,
      },
      sites: effectiveSites,
      selectedSiteId: session.sid,
    });
  }

  // POST /api/session/site
  if (request.method === 'POST' && pathname === '/api/session/site') {
    if (!sessionSecret) {
      return jsonResponse({ error: 'Server configuration error' }, 500);
    }
    const session = await readSession(request, env, isHttps);
    if (!session) {
      return jsonResponse({ error: 'Not authenticated' }, 401);
    }

    const { siteId } = (await request.json().catch(() => ({}))) as { siteId?: string };
    const sites =
      session.m === 'oauth'
        ? await fetchOAuthSites(session.t)
        : [{ id: session.sid, name: session.sn, url: session.su }];

    const target = sites.find((s) => s.id === siteId);
    if (!target) {
      return jsonResponse({ error: 'Unknown siteId' }, 400);
    }

    let updatedUser: JiraUserSummary = {
      accountId: session.uid,
      displayName: session.un,
      avatarUrl: session.ua,
    };

    try {
      const myselfRes = await fetch(`${getJiraApiBase(session, target.id)}/myself`, {
        headers: getJiraAuthHeaders(session),
      });
      if (myselfRes.ok) {
        updatedUser = toUserSummary((await myselfRes.json()) as AtlassianMyselfPayload);
      }
    } catch {
      // Keep existing user summary
    }

    const updatedSession: SealedSession = {
      ...session,
      sid: target.id,
      sn: target.name,
      su: target.url,
      uid: updatedUser.accountId,
      un: updatedUser.displayName,
      ua: updatedUser.avatarUrl,
    };

    const headers = new Headers();
    headers.append('Set-Cookie', await sealSessionCookie(updatedSession, sessionSecret, isHttps));

    return jsonResponse(
      {
        authenticated: true,
        mode: updatedSession.m,
        user: updatedUser,
        sites,
        selectedSiteId: updatedSession.sid,
      },
      200,
      headers,
    );
  }

  // POST /api/jira/search
  if (request.method === 'POST' && pathname === '/api/jira/search') {
    const session = await readSession(request, env, isHttps);
    if (!session) {
      return jsonResponse({ error: 'Session expired. Please reconnect your Jira account.' }, 401);
    }

    const body = (await request.json().catch(() => ({}))) as {
      jql?: string;
      nextPageToken?: string | null;
      maxResults?: number;
    };

    if (!body.jql || typeof body.jql !== 'string') {
      return jsonResponse({ error: 'Missing JQL query string.' }, 400);
    }

    const maxResults = Math.min(Math.max(Number(body.maxResults) || 50, 1), 100);
    const payload: Record<string, unknown> = {
      jql: body.jql,
      maxResults,
      fields: WRAPPED_FIELDS,
    };

    if (body.nextPageToken) {
      payload.nextPageToken = body.nextPageToken;
    }

    try {
      const jiraRes = await fetch(`${getJiraApiBase(session)}/search/jql`, {
        method: 'POST',
        headers: {
          ...getJiraAuthHeaders(session),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!jiraRes.ok) {
        const errText = await jiraRes.text();
        let message = `Jira API returned ${jiraRes.status}`;
        try {
          const parsed = JSON.parse(errText) as { errorMessages?: string[]; message?: string };
          message = parsed.errorMessages?.[0] || parsed.message || message;
        } catch {
          // Ignore parse failure
        }
        const errHeaders = new Headers();
        const retryAfter = jiraRes.headers.get('Retry-After');
        if (retryAfter) {
          errHeaders.set('Retry-After', retryAfter);
        }
        return jsonResponse({ error: message }, jiraRes.status, errHeaders);
      }

      const data = (await jiraRes.json()) as {
        issues?: unknown[];
        nextPageToken?: string;
        isLast?: boolean;
      };

      return jsonResponse({
        issues: data.issues || [],
        nextPageToken: data.nextPageToken || null,
        isLast: Boolean(data.isLast ?? !data.nextPageToken),
      });
    } catch {
      return jsonResponse({ error: 'Failed to communicate with Jira Cloud API.' }, 502);
    }
  }

  // POST /api/auth/logout
  if (request.method === 'POST' && pathname === '/api/auth/logout') {
    const headers = new Headers();
    headers.append(
      'Set-Cookie',
      buildCookie(SESSION_COOKIE, '', {
        maxAgeSeconds: 0,
        secure: isHttps,
        sameSite: 'Lax',
      }),
    );
    headers.set('Clear-Site-Data', '"cookies", "storage"');
    return jsonResponse({ ok: true }, 200, headers);
  }

  return jsonResponse({ error: 'Not found' }, 404);
}
