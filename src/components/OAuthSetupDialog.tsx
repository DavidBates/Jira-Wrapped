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
      className="oauth-setup-dialog m-auto w-full max-w-2xl p-6 sm:p-8"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[#5720ca] uppercase">
            One-Time Atlassian App Setup
          </p>
          <h2 id="oauth-setup-title" className="mt-1 text-2xl font-bold text-[#272130]">
            Enable &ldquo;Sign in with Atlassian&rdquo; (OAuth 2.0 3LO)
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close setup guide"
          className="rounded-xl border border-[#272130]/25 bg-[#e9f866] p-2 text-[#51465b] transition hover:bg-[#b7a2ef]/25 hover:text-[#272130]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-[#51465b]">
        You only need to register <strong>one</strong> OAuth 2.0 integration in Atlassian; it works across{' '}
        <code className="rounded bg-[#b7a2ef]/25 px-1.5 py-0.5 text-[#5720ca]">your-company.atlassian.net</code> and any
        other Jira Cloud site without storing any ticket data.
      </p>

      <ol className="mt-5 space-y-3 text-sm text-[#272130]">
        <li className="rounded-2xl border border-[#272130]/25 bg-[#b7a2ef]/15 p-4">
          <span className="font-semibold text-[#272130]">1. Create an OAuth 2.0 integration</span>
          <p className="mt-1 text-[#51465b]">
            Open the{' '}
            <a
              href="https://developer.atlassian.com/console/myapps/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#5720ca] underline underline-offset-2 hover:text-[#5720ca]"
            >
              Atlassian Developer Console
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>{' '}
            and click <strong>Create</strong> &rarr; <strong>OAuth 2.0 integration</strong>.
          </p>
        </li>

        <li className="rounded-2xl border border-[#272130]/25 bg-[#b7a2ef]/15 p-4">
          <span className="font-semibold text-[#272130]">2. Add read-only Permissions</span>
          <p className="mt-1 text-[#51465b]">
            Under <strong>Permissions</strong> &rarr; <strong>Jira API</strong>, add{' '}
            <code className="rounded bg-[#b7a2ef]/25 px-1.5 py-0.5 text-[#5720ca]">read:jira-work</code> and{' '}
            <code className="rounded bg-[#b7a2ef]/25 px-1.5 py-0.5 text-[#5720ca]">read:jira-user</code>. Under{' '}
            <strong>User Identity API</strong>, add{' '}
            <code className="rounded bg-[#b7a2ef]/25 px-1.5 py-0.5 text-[#5720ca]">read:me</code>.
          </p>
        </li>

        <li className="rounded-2xl border border-[#272130]/25 bg-[#b7a2ef]/15 p-4">
          <span className="font-semibold text-[#272130]">3. Set the Authorization Callback URL</span>
          <p className="mt-1 text-[#51465b]">
            Under <strong>Authorization</strong> &rarr; <strong>OAuth 2.0 (3LO)</strong> &rarr;{' '}
            <strong>Configure</strong>, paste this callback URL:
          </p>
          <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-[#272130]/25 bg-[#e9f866]/40 px-3 py-2">
            <code className="truncate text-xs text-[#5720ca]">{redirectUri}</code>
            <button
              type="button"
              onClick={copyUri}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#b7a2ef]/25 px-2.5 py-1 text-xs font-medium text-[#272130] transition hover:bg-[#b7a2ef]/50"
            >
              {copiedUri ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#5720ca]" aria-hidden="true" />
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

        <li className="rounded-2xl border border-[#272130]/25 bg-[#b7a2ef]/15 p-4">
          <span className="font-semibold text-[#272130]">4. Turn on Sharing &amp; add keys to .env</span>
          <p className="mt-1 text-[#51465b]">
            Under <strong>Distribution</strong>, switch status to <strong>Sharing</strong> so teammates can sign
            in. Then copy <strong>Client ID</strong> and <strong>Secret</strong> from <strong>Settings</strong>{' '}
            into <code className="rounded bg-[#b7a2ef]/25 px-1.5 py-0.5 text-[#5720ca]">.env</code> as{' '}
            <code className="rounded bg-[#b7a2ef]/25 px-1.5 py-0.5">ATLASSIAN_CLIENT_ID</code> and{' '}
            <code className="rounded bg-[#b7a2ef]/25 px-1.5 py-0.5">ATLASSIAN_CLIENT_SECRET</code>, and restart the
            server.
          </p>
        </li>
      </ol>

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl bg-[#e9f866] px-5 py-2.5 text-sm font-semibold text-[#272130] transition hover:bg-[#b7a2ef]"
        >
          Got it
        </button>
      </div>
    </dialog>
  );
}
