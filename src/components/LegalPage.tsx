import { ArrowLeft, ShieldCheck } from 'lucide-react';

interface LegalPageProps {
  kind: 'privacy' | 'terms';
  onBack: () => void;
}

export function LegalPage({ kind, onBack }: LegalPageProps) {
  const isPrivacy = kind === 'privacy';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-6 py-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Jira Wrapped
        </button>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          Zero Data Stored
        </span>
      </header>

      <main className="mx-auto max-w-3xl px-6 pt-4 pb-20">
        {isPrivacy ? (
          <article className="space-y-6 rounded-3xl border border-white/15 bg-slate-900/70 p-8">
            <h1 className="text-3xl font-extrabold text-white">Privacy Policy</h1>
            <p className="text-sm text-slate-400">
              Applies to Jira Wrapped (stateless year-in-review presentation tool).
            </p>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-white">1. Zero Storage of Jira Ticket Data</h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Jira Wrapped does not use a database, object store, or analytics tracker, and never stores
                your Jira issues, comments, project details, or user profile on disk or in persistent server
                storage. All ticket records fetched from the Jira Cloud REST API are streamed straight to your
                browser, analyzed strictly in browser memory, and discarded when you close the tab or click
                Sign Out.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-white">2. Ephemeral Session Credentials</h2>
              <p className="text-sm leading-relaxed text-slate-300">
                When you sign in via Atlassian OAuth 2.0 (3LO) or supply a Personal API Token, your short-lived
                credential is sealed with AES-256-GCM inside an <code className="text-sky-300">HttpOnly</code>{' '}
                cookie scoped only to this origin for up to 2 hours. No credentials are written to{' '}
                <code>localStorage</code> or server logs. Clicking <strong>Sign out / Wipe</strong> clears the
                cookie and sends a <code>Clear-Site-Data</code> directive.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-white">3. Read-Only Scopes &amp; Anonymous Funnel Metrics</h2>
              <p className="text-sm leading-relaxed text-slate-300">
                The app requests only read-only Atlassian permissions (<code>read:jira-work</code>,{' '}
                <code>read:jira-user</code>, and <code>read:me</code>). We only emit coarse, zero-PII funnel
                events (page visit, demo start, authenticated start, completion, and PNG card download) via
                Google Tag Manager, never emails, account IDs, Jira domains, or ticket data.
              </p>
            </section>
          </article>
        ) : (
          <article className="space-y-6 rounded-3xl border border-white/15 bg-slate-900/70 p-8">
            <h1 className="text-3xl font-extrabold text-white">Terms of Service</h1>
            <p className="text-sm text-slate-400">
              Applies to Jira Wrapped (stateless year-in-review presentation tool).
            </p>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-white">1. Purpose &amp; Acceptable Use</h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Jira Wrapped generates an ephemeral year-in-review summary from Jira Cloud tickets you already
                have permission to view. You must only connect accounts and Jira Cloud workspaces you are
                authorized to access.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-white">2. No Warranty &amp; Revocation</h2>
              <p className="text-sm leading-relaxed text-slate-300">
                This tool is provided &ldquo;as is&rdquo; without warranties of any kind. You may revoke
                OAuth access at any time from your Atlassian account&rsquo;s{' '}
                <strong>Connected Apps</strong> settings or by clicking <strong>Sign out</strong> inside the
                app.
              </p>
            </section>
          </article>
        )}
      </main>
    </div>
  );
}
