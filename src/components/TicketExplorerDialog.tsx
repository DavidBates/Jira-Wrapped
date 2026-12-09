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
      className="ticket-explorer m-auto w-full max-w-5xl p-6 sm:p-8"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[#5720ca] uppercase">
            Your ticket collection
          </p>
          <h2 id="ticket-explorer-title" className="mt-1 text-2xl font-bold text-[#272130]">
            All Tickets ({filtered.length} of {tickets.length})
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close ticket explorer"
          className="rounded-xl border border-[#272130]/20 bg-[#e9f866] p-2 text-[#51465b] transition hover:bg-[#b7a2ef] hover:text-[#272130]"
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
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#65596e]"
            aria-hidden="true"
          />
          <input
            id="ticket-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by key, summary, or project..."
            className="w-full rounded-xl border border-[#272130]/30 bg-[#fff3df] py-2.5 pr-4 pl-10 text-sm text-[#272130] placeholder:text-[#65596e] focus:border-[#5720ca] focus:outline-none"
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
            className="rounded-xl border border-[#272130]/30 bg-[#fff3df] px-3 py-2.5 text-sm text-[#272130] focus:border-[#5720ca] focus:outline-none"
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
            className="rounded-xl border border-[#272130]/30 bg-[#fff3df] px-3 py-2.5 text-sm text-[#272130] focus:border-[#5720ca] focus:outline-none"
          >
            <option value="age">Longest Open / Age</option>
            <option value="comments">Most Comments</option>
            <option value="updated">Recently Updated</option>
          </select>
        </div>
      </div>

      <div className="mt-5 max-h-[55vh] overflow-auto rounded-2xl border border-[#272130]/20 bg-[#fff3df]">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="visually-hidden">
            Jira tickets analyzed during this wrapped session
          </caption>
          <thead className="sticky top-0 bg-[#b7a2ef] text-xs font-semibold tracking-wider text-[#65596e] uppercase">
            <tr className="border-b border-[#272130]/20">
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
          <tbody className="divide-y divide-[#272130]/15">
            {filtered.slice(0, 250).map((t) => (
              <tr key={t.key} className="hover:bg-[#e9f866]/30">
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-[#5720ca]">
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
                <td className="max-w-md px-4 py-3 text-[#272130]">
                  <div className="line-clamp-2">{t.summary}</div>
                  <div className="mt-0.5 text-xs text-[#65596e]">
                    {t.projectName} &bull; {t.issueType}
                  </div>
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      t.isClosed
                        ? 'bg-[#e9f866] text-[#272130]'
                        : 'bg-[#ff9279] text-[#272130]'
                    }`}
                  >
                    {t.statusName}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-[#51465b]">
                  {t.ageDays}d
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-[#51465b]">
                  {t.commentCount}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-[#65596e]">
                  No tickets match your current filter.
                </td>
              </tr>
            )}
            {filtered.length > 250 && (
              <tr>
                <td colSpan={5} className="px-4 py-3 text-center text-xs text-[#65596e]">
                  Showing top 250 of {filtered.length.toLocaleString()} matching tickets. Use search or sort above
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
