declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown> | unknown[]>;
  }
}

export type FunnelEventName =
  | 'app_visit'
  | 'auth_wrapped_started'
  | 'demo_started'
  | 'wrapped_completed'
  | 'card_downloaded';

export interface SafeAnalyticsParams {
  page_path?: '/' | '/privacy' | '/terms';
  auth_mode?: 'oauth' | 'token';
  mode?: 'demo' | 'live';
}

/**
 * Push strictly anonymous, zero-PII funnel events into Google Tag Manager's dataLayer.
 * Never pass emails, accountIds, Jira domains, ticket keys, or summaries.
 */
export function trackEvent(event: FunnelEventName, params: SafeAnalyticsParams = {}): void {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event,
    ...params,
  });
}
