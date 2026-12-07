import { useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, Search, X } from 'lucide-react';
import type { TicketDigest } from '../types/jira';

interface TicketExplorerDialogProps {
  open: boolean;
  onClose: () => void;
  tickets: TicketDigest[];
  isDemo: boolean;
}

type StatusFilter = 'all' | 'closed' | 'open';
type SortBy = 'age' | 'comments' | 'updated';

export function TicketExplorerDialog({
  open,
  onClose,
  tickets,
  isDemo,
}: TicketExplorerDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortBy>('age');

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tickets
      .filter((t) => {
        if (statusFilter === 'closed' && !t.isClosed) return false;
        if (statusFilter === 'open' && t.isClosed) return false;
        if (!q) return true;
        return (
          t.key.toLowerCase().includes(q) ||
          t.summary.toLowerCase().includes(q) ||
          t.projectName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'comments') return b.commentCount - a.commentCount;
        if (sortBy === 'updated') return b.updatedAt.localeCompare(a.updatedAt);
        return b.ageDays - a.ageDays;
      });
  }, [tickets, query, statusFilter, sortBy]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="ticket-explorer-title"
      className="m-auto w-full max-w-5xl rounded-3xl border border-white/15 bg-slate-900 p-6 text-slate-100 shadow-2xl sm:p-8"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-fuchsia-400 uppercase">
            In-Memory Session Inspector
          </p>
          <h2 id="ticket-explorer-title" className="mt-1 text-2xl font-bold text-white">
            All Tickets ({filtered.length} of {tickets.length})
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close ticket explorer"
          className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <label htmlFor="ticket-search" className="visually-hidden">
            Search tickets by key, summary, or project
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="ticket-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by key, summary, or project..."
            className="w-full rounded-xl border border-white/15 bg-slate-950 py-2.5 pr-4 pl-10 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="status-filter" className="visually-hidden">
            Filter by status
          </label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="rounded-xl border border-white/15 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 focus:border-sky-400 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="closed">Closed Only</option>
            <option value="open">Open Only</option>
          </select>

          <label htmlFor="sort-by" className="visually-hidden">
            Sort tickets by
          </label>
          <select
            id="sort-by"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortBy)}
            className="rounded-xl border border-white/15 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 focus:border-sky-400 focus:outline-none"
          >
            <option value="age">Longest Open / Age</option>
            <option value="comments">Most Comments</option>
            <option value="updated">Recently Updated</option>
          </select>
        </div>
      </div>

      <div className="mt-5 max-h-[55vh] overflow-auto rounded-2xl border border-white/10 bg-slate-950/60">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="visually-hidden">
            Jira tickets analyzed during this wrapped session
          </caption>
          <thead className="sticky top-0 bg-slate-950 text-xs font-semibold tracking-wider text-slate-400 uppercase">
            <tr className="border-b border-white/10">
              <th scope="col" className="px-4 py-3">
                Key
              </th>
              <th scope="col" className="px-4 py-3">
                Summary
              </th>
              <th scope="col" className="px-4 py-3">
                Status
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Age (d)
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Comments
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {filtered.slice(0, 250).map((t) => (
              <tr key={t.key} className="hover:bg-white/[0.03]">
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-sky-300">
                  {isDemo ? (
                    t.key
                  ) : (
                    <a
                      href={t.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      {t.key}
                      <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                    </a>
                  )}
                </td>
                <td className="max-w-md px-4 py-3 text-slate-200">
                  <div className="line-clamp-2">{t.summary}</div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {t.projectName} &bull; {t.issueType}
                  </div>
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      t.isClosed
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {t.statusName}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-slate-300">
                  {t.ageDays}d
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-slate-300">
                  {t.commentCount}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                  No tickets match your current filter.
                </td>
              </tr>
            )}
            {filtered.length > 250 && (
              <tr>
                <td colSpan={5} className="px-4 py-3 text-center text-xs text-slate-400">
                  Showing top 250 of {filtered.length.toLocaleString()} matching tickets — use search or sort above
                  to narrow down.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </dialog>
  );
}
