import { useEffect, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';

interface OAuthSetupDialogProps {
  open: boolean;
  onClose: () => void;
  redirectUri: string;
}

export function OAuthSetupDialog({ open, onClose, redirectUri }: OAuthSetupDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [copiedUri, setCopiedUri] = useState(false);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  const copyUri = async () => {
    try {
      await navigator.clipboard.writeText(redirectUri);
      setCopiedUri(true);
      setTimeout(() => setCopiedUri(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="oauth-setup-title"
      className="m-auto w-full max-w-2xl rounded-3xl border border-white/15 bg-slate-900 p-6 text-slate-100 shadow-2xl sm:p-8"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-sky-400 uppercase">
            One-Time Atlassian App Setup
          </p>
          <h2 id="oauth-setup-title" className="mt-1 text-2xl font-bold text-white">
            Enable &ldquo;Sign in with Atlassian&rdquo; (OAuth 2.0 3LO)
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close setup guide"
          className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-slate-300">
        You only need to register <strong>one</strong> OAuth 2.0 integration in Atlassian — it works across{' '}
        <code className="rounded bg-white/10 px-1.5 py-0.5 text-sky-300">your-company.atlassian.net</code> and any
        other Jira Cloud site without storing any ticket data.
      </p>

      <ol className="mt-5 space-y-3 text-sm text-slate-200">
        <li className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <span className="font-semibold text-white">1. Create an OAuth 2.0 integration</span>
          <p className="mt-1 text-slate-300">
            Open the{' '}
            <a
              href="https://developer.atlassian.com/console/myapps/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-sky-400 underline underline-offset-2 hover:text-sky-300"
            >
              Atlassian Developer Console
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>{' '}
            and click <strong>Create</strong> &rarr; <strong>OAuth 2.0 integration</strong>.
          </p>
        </li>

        <li className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <span className="font-semibold text-white">2. Add read-only Permissions</span>
          <p className="mt-1 text-slate-300">
            Under <strong>Permissions</strong> &rarr; <strong>Jira API</strong>, add{' '}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-emerald-300">read:jira-work</code> and{' '}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-emerald-300">read:jira-user</code>. Under{' '}
            <strong>User Identity API</strong>, add{' '}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-emerald-300">read:me</code>.
          </p>
        </li>

        <li className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <span className="font-semibold text-white">3. Set the Authorization Callback URL</span>
          <p className="mt-1 text-slate-300">
            Under <strong>Authorization</strong> &rarr; <strong>OAuth 2.0 (3LO)</strong> &rarr;{' '}
            <strong>Configure</strong>, paste this callback URL:
          </p>
          <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-950 px-3 py-2">
            <code className="truncate text-xs text-sky-300">{redirectUri}</code>
            <button
              type="button"
              onClick={copyUri}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-white/20"
            >
              {copiedUri ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy
                </>
              )}
            </button>
          </div>
        </li>

        <li className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <span className="font-semibold text-white">4. Turn on Sharing &amp; add keys to .env</span>
          <p className="mt-1 text-slate-300">
            Under <strong>Distribution</strong>, switch status to <strong>Sharing</strong> so teammates can sign
            in. Then copy <strong>Client ID</strong> and <strong>Secret</strong> from <strong>Settings</strong>{' '}
            into <code className="rounded bg-white/10 px-1.5 py-0.5 text-amber-300">.env</code> as{' '}
            <code className="rounded bg-white/10 px-1.5 py-0.5">ATLASSIAN_CLIENT_ID</code> and{' '}
            <code className="rounded bg-white/10 px-1.5 py-0.5">ATLASSIAN_CLIENT_SECRET</code>, and restart the
            server.
          </p>
        </li>
      </ol>

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
        >
          Got it
        </button>
      </div>
    </dialog>
  );
}
