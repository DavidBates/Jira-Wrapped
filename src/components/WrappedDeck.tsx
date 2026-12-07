import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  Award,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Flame,
  FolderKanban,
  Home,
  LogOut,
  MessageSquareText,
  Pause,
  Play,
  RotateCcw,
  Table2,
  Users,
  Zap,
} from 'lucide-react';
import type { WrappedStats } from '../types/jira';
import { buildSummaryText, downloadSummaryCardPng } from '../lib/exportCard';
import { TicketExplorerDialog } from './TicketExplorerDialog';

interface WrappedDeckProps {
  stats: WrappedStats;
  onBackHome: () => void;
  onLogout: () => Promise<void>;
}

const SLIDE_NAMES = [
  'Persona',
  'Tickets Closed',
  'Longest Open',
  'Most Commented',
  'Peak Rhythm',
  'Projects & Mix',
  'Milestones',
  'Summary Card',
];

const SLIDE_BACKGROUNDS = [
  'from-indigo-950 via-slate-950 to-fuchsia-950',
  'from-emerald-950 via-slate-950 to-teal-950',
  'from-orange-950 via-slate-950 to-rose-950',
  'from-fuchsia-950 via-slate-950 to-violet-950',
  'from-sky-950 via-slate-950 to-indigo-950',
  'from-violet-950 via-slate-950 to-slate-950',
  'from-amber-950 via-slate-950 to-rose-950',
  'from-slate-950 via-indigo-950 to-slate-950',
];

const AUTO_ADVANCE_MS = 8500;

export function WrappedDeck({ stats, onBackHome, onLogout }: WrappedDeckProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [explorerOpen, setExplorerOpen] = useState(false);

  const totalSlides = SLIDE_NAMES.length;

  const goToSlide = useCallback(
    (nextIdx: number) => {
      const clamped = Math.max(0, Math.min(totalSlides - 1, nextIdx));
      if (clamped === slideIndex) return;

      const direction = clamped > slideIndex ? 'forward' : 'backward';
      const applyUpdate = () => {
        flushSync(() => {
          setSlideIndex(clamped);
        });
      };

      const docWithVT = document as Document & {
        startViewTransition?: (opts: { update: () => void; types?: string[] }) => void;
      };

      if (typeof docWithVT.startViewTransition === 'function') {
        try {
          docWithVT.startViewTransition({
            update: applyUpdate,
            types: [direction],
          });
          return;
        } catch {
          // Fallback if browser supports startViewTransition without options object
        }
      }

      setSlideIndex(clamped);
    },
    [slideIndex, totalSlides],
  );

  // Update document title dynamically per slide
  useEffect(() => {
    document.title = `${SLIDE_NAMES[slideIndex]} | Jira Wrapped`;
    return () => {
      document.title = 'Jira Wrapped | Your Year in Tickets';
    };
  }, [slideIndex]);

  // Optional auto-advance timer (respects user pause control)
  useEffect(() => {
    if (!autoPlay || explorerOpen) return;
    if (slideIndex >= totalSlides - 1) {
      setAutoPlay(false);
      return;
    }
    const timer = window.setTimeout(() => {
      goToSlide(slideIndex + 1);
    }, AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timer);
  }, [autoPlay, explorerOpen, slideIndex, totalSlides, goToSlide]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (explorerOpen) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button' || tag === 'a') {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToSlide(slideIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToSlide(slideIndex - 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        setAutoPlay((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [explorerOpen, slideIndex, goToSlide]);

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildSummaryText(stats));
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const maxMonthlyCount = Math.max(
    1,
    ...stats.monthlyActivity.map((m) => Math.max(m.touched, m.created, m.closed)),
  );
  const maxWeekdayCount = Math.max(1, ...stats.weekdayDistribution.map((w) => w.count));

  const slowBurnTicket = stats.longestOpen || stats.longestLifecycle;

  return (
    <div
      className={`relative flex min-h-screen flex-col bg-gradient-to-br ${SLIDE_BACKGROUNDS[slideIndex]} text-slate-50 transition-colors duration-500`}
    >
      {/* Top Story Bar & Controls */}
      <header className="mx-auto w-full max-w-5xl px-4 pt-5 sm:px-6">
        {/* Progress Segments */}
        <nav aria-label="Presentation slides" className="grid grid-cols-8 gap-1.5">
          {SLIDE_NAMES.map((name, idx) => {
            const active = idx === slideIndex;
            const past = idx < slideIndex;
            return (
              <button
                key={name}
                type="button"
                onClick={() => goToSlide(idx)}
                aria-label={`Slide ${idx + 1} of ${totalSlides}: ${name}`}
                aria-current={active ? 'step' : undefined}
                className="group py-2 focus:outline-none"
              >
                <span
                  className={`block h-1.5 w-full rounded-full transition-all ${
                    active
                      ? 'bg-white shadow-sm shadow-white/50'
                      : past
                        ? 'bg-white/60 group-hover:bg-white/80'
                        : 'bg-white/20 group-hover:bg-white/40'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-slate-300">
            <span className="font-semibold text-white">{stats.siteName}</span>
            <span aria-hidden="true">&bull;</span>
            <span>{stats.timeframeLabel}</span>
            {stats.isDemo && (
              <span className="rounded-full border border-fuchsia-400/30 bg-fuchsia-500/15 px-2 py-0.5 text-[11px] font-semibold text-fuchsia-200">
                Demo Data
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoPlay((p) => !p)}
              aria-label={autoPlay ? 'Pause auto-advance' : 'Play auto-advance'}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/10"
            >
              {autoPlay ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  Auto-play
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/10"
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              Setup
            </button>

            {!stats.isDemo && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Wipe &amp; Sign Out
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Slide Stage */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-8 sm:px-6">
        <div
          key={slideIndex}
          className="slide-stage rounded-3xl border border-white/15 bg-slate-950/45 p-6 shadow-2xl backdrop-blur-xl sm:p-10"
        >
          {/* Slide 1: Persona & Welcome */}
          {slideIndex === 0 && (
            <div className="flex flex-col items-start gap-6">
              <div className="flex items-center gap-4">
                {stats.user.avatarUrl ? (
                  <img
                    src={stats.user.avatarUrl}
                    alt=""
                    className="h-16 w-16 rounded-2xl border border-white/20 object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-fuchsia-500 text-xl font-extrabold text-white">
                    {stats.user.displayName.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="text-xs font-bold tracking-widest text-sky-400 uppercase">
                    {stats.timeframeLabel}
                  </p>
                  <p className="text-xl font-bold text-white">{stats.user.displayName}</p>
                </div>
              </div>

              <div>
                <p className="text-sm font-semibold text-fuchsia-300">
                  You were involved in {stats.totalTickets} Jira tickets across {stats.projects.length}{' '}
                  {stats.projects.length === 1 ? 'project' : 'projects'}.
                </p>
                <h1 className="mt-3 text-4xl font-black tracking-tight text-white sm:text-6xl">
                  {stats.persona.title}
                </h1>
                <p
                  className={`mt-3 inline-block bg-gradient-to-r ${stats.persona.accentGradient} bg-clip-text text-xl font-bold text-transparent sm:text-2xl`}
                >
                  &ldquo;{stats.persona.tagline}&rdquo;
                </p>
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
                  {stats.persona.description}
                </p>
              </div>

              {stats.truncatedAtLimit && (
                <p className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
                  Showing your most recent 2,000 updated tickets from this window for fast in-browser analysis.
                </p>
              )}

              <div className="grid w-full gap-4 pt-2 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <p className="text-xs text-slate-400">Assigned to you</p>
                  <p className="mt-1 text-3xl font-extrabold text-white">{stats.assignedCount}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <p className="text-xs text-slate-400">Reported / Created</p>
                  <p className="mt-1 text-3xl font-extrabold text-white">{stats.reportedCount}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <p className="text-xs text-slate-400">Total comments logged</p>
                  <p className="mt-1 text-3xl font-extrabold text-white">{stats.totalComments}</p>
                </div>
              </div>
            </div>
          )}

          {/* Slide 2: Tickets Closed & Velocity */}
          {slideIndex === 1 && (
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold tracking-wider text-emerald-300 uppercase">
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                Closure &amp; Velocity
              </div>

              <h1 className="mt-4 text-5xl font-black tracking-tight text-white sm:text-7xl">
                {stats.closedTickets}{' '}
                <span className="text-2xl font-bold text-emerald-300 sm:text-4xl">tickets closed</span>
              </h1>
              <p className="mt-3 max-w-2xl text-base text-slate-300">
                Out of {stats.totalTickets} tickets you touched,{' '}
                <strong className="text-white">{stats.completionRate}%</strong> reached Done ({stats.openTickets}{' '}
                still active).
              </p>

              {/* Progress Bar */}
              <div className="mt-6">
                <div className="flex justify-between text-xs font-semibold text-slate-300">
                  <span>Completion Rate</span>
                  <span>{stats.completionRate}%</span>
                </div>
                <div className="mt-2 h-3.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300"
                    style={{ width: `${stats.completionRate}%` }}
                  />
                </div>
              </div>

              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                  <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                    Median Turnaround
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-emerald-300">
                    {stats.medianDaysToClose !== null ? `${stats.medianDaysToClose}d` : '—'}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">Created to resolved</p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                  <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                    Average Turnaround
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-white">
                    {stats.avgDaysToClose !== null ? `${stats.avgDaysToClose}d` : '—'}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">Across closed tickets</p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                  <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                    Fastest Ticket Closed
                  </p>
                  {stats.fastestClosed ? (
                    <>
                      <p className="mt-2 text-3xl font-extrabold text-sky-300">
                        {stats.fastestClosed.daysToClose}d
                      </p>
                      <p className="mt-1 truncate text-xs text-slate-300" title={stats.fastestClosed.summary}>
                        <span className="font-mono font-semibold text-sky-200">
                          {stats.fastestClosed.key}
                        </span>{' '}
                        &bull; {stats.fastestClosed.summary}
                      </p>
                    </>
                  ) : (
                    <p className="mt-2 text-2xl font-bold text-slate-400">—</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Slide 3: Longest Ticket Open */}
          {slideIndex === 2 && (
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-orange-500/15 px-3 py-1 text-xs font-bold tracking-wider text-orange-300 uppercase">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {stats.longestOpen ? 'Longest Ticket Still Open' : 'Longest Ticket Lifecycle'}
              </div>

              {slowBurnTicket ? (
                <>
                  <h1 className="mt-4 text-5xl font-black tracking-tight text-white sm:text-7xl">
                    {slowBurnTicket.ageDays}{' '}
                    <span className="text-2xl font-bold text-orange-300 sm:text-4xl">days</span>
                  </h1>
                  <p className="mt-3 text-base text-slate-300">
                    {stats.longestOpen
                      ? 'Your oldest open survivor still hanging on the board.'
                      : 'You closed every ticket you touched! Here is the marathon ticket that took the longest.'}
                  </p>

                  <div className="mt-7 rounded-3xl border border-orange-400/25 bg-gradient-to-br from-orange-500/10 to-rose-500/10 p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-orange-400/20 px-2.5 py-1 font-mono text-sm font-bold text-orange-200">
                          {slowBurnTicket.key}
                        </span>
                        <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-xs text-slate-200">
                          {slowBurnTicket.statusName}
                        </span>
                        <span className="text-xs text-slate-400">{slowBurnTicket.projectName}</span>
                      </div>

                      {!stats.isDemo && (
                        <a
                          href={slowBurnTicket.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-orange-300 hover:underline"
                        >
                          Open in Jira
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>

                    <p className="mt-4 text-xl font-bold text-white sm:text-2xl">
                      {slowBurnTicket.summary}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-6 text-xs text-slate-300">
                      <span>
                        Created:{' '}
                        <strong className="text-white">
                          {new Date(slowBurnTicket.createdAt).toLocaleDateString()}
                        </strong>
                      </span>
                      <span>
                        Comments: <strong className="text-white">{slowBurnTicket.commentCount}</strong>
                      </span>
                      <span>
                        Priority: <strong className="text-white">{slowBurnTicket.priority}</strong>
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <div className="mt-6">
                  <h1 className="text-4xl font-black text-white">No open backlog found</h1>
                  <p className="mt-2 text-slate-300">No tickets were available to calculate duration.</p>
                </div>
              )}
            </div>
          )}

          {/* Slide 4: Most Commented & Collaborators */}
          {slideIndex === 3 && (
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-fuchsia-500/15 px-3 py-1 text-xs font-bold tracking-wider text-fuchsia-300 uppercase">
                <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                Discussion Magnet
              </div>

              <div className="mt-4 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                <div>
                  {stats.mostCommented ? (
                    <>
                      <h1 className="text-5xl font-black tracking-tight text-white sm:text-6xl">
                        {stats.mostCommented.commentCount}{' '}
                        <span className="text-2xl font-bold text-fuchsia-300 sm:text-3xl">comments</span>
                      </h1>
                      <p className="mt-2 text-sm text-slate-300">
                        Your hottest async thread out of {stats.totalComments} total comments across your
                        tickets.
                      </p>

                      <div className="mt-5 rounded-3xl border border-fuchsia-400/25 bg-fuchsia-500/10 p-5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-lg bg-fuchsia-400/20 px-2.5 py-1 font-mono text-xs font-bold text-fuchsia-200">
                            {stats.mostCommented.key}
                          </span>
                          {!stats.isDemo && (
                            <a
                              href={stats.mostCommented.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-fuchsia-300 hover:underline"
                            >
                              View thread
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                        <p className="mt-3 text-lg font-bold text-white">{stats.mostCommented.summary}</p>
                        <p className="mt-2 text-xs text-slate-300">
                          {stats.mostCommented.projectName} &bull; {stats.mostCommented.statusName}
                        </p>
                      </div>
                    </>
                  ) : (
                    <>
                      <h1 className="text-4xl font-black text-white">Quiet Focus</h1>
                      <p className="mt-2 text-slate-300">
                        None of your tickets in this window accumulated comments—clean execution, zero bikeshedding.
                      </p>
                    </>
                  )}
                </div>

                <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
                  <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-slate-300 uppercase">
                    <Users className="h-4 w-4 text-sky-400" aria-hidden="true" />
                    Top Collaborators
                  </div>

                  {stats.topCollaborators.length > 0 ? (
                    <ul className="mt-4 space-y-3">
                      {stats.topCollaborators.map((collab, idx) => (
                        <li
                          key={collab.accountId}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/50 px-3.5 py-2.5"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="w-4 text-xs font-bold text-slate-500">#{idx + 1}</span>
                            {collab.avatarUrl ? (
                              <img
                                src={collab.avatarUrl}
                                alt=""
                                className="h-8 w-8 rounded-full object-cover"
                              />
                            ) : (
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-xs font-bold text-sky-200">
                                {collab.displayName.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <span className="truncate text-sm font-medium text-white">
                              {collab.displayName}
                            </span>
                          </div>
                          <span className="shrink-0 font-mono text-xs text-slate-400">
                            {collab.interactions} touchpoints
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 text-sm text-slate-400">
                      No co-commenters or shared assignees recorded in this window.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Slide 5: Peak Month & Weekday Rhythm */}
          {slideIndex === 4 && (
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-sky-500/15 px-3 py-1 text-xs font-bold tracking-wider text-sky-300 uppercase">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                Monthly Rhythm
              </div>

              <h1 className="mt-4 text-4xl font-black tracking-tight text-white sm:text-6xl">
                {stats.peakMonth ? stats.peakMonth.fullLabel : 'Year Activity'}
              </h1>
              <p className="mt-2 text-base text-slate-300">
                {stats.peakMonth
                  ? `Was your busiest month with ${stats.peakMonth.touched} ticket updates and ${stats.peakMonth.closed} tickets closed.`
                  : 'Your monthly cadence across the window.'}
              </p>

              {/* Monthly Bar Chart */}
              <figure className="mt-7 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
                <div className="flex h-44 items-end gap-2">
                  {stats.monthlyActivity.map((m) => {
                    const heightPct = Math.max(8, Math.round((m.touched / maxMonthlyCount) * 100));
                    const isPeak = stats.peakMonth?.key === m.key && m.touched > 0;
                    return (
                      <div key={m.key} className="flex flex-1 flex-col items-center gap-2">
                        <span className="font-mono text-[11px] text-slate-400">{m.touched}</span>
                        <div className="flex h-32 w-full items-end">
                          <div
                            className={`w-full rounded-t-lg transition-all ${
                              isPeak
                                ? 'bg-gradient-to-t from-sky-400 to-fuchsia-400'
                                : 'bg-sky-500/45 hover:bg-sky-400/70'
                            }`}
                            style={{ height: `${heightPct}%` }}
                            title={`${m.fullLabel}: ${m.touched} updated, ${m.closed} closed`}
                          />
                        </div>
                        <span className="text-[11px] font-medium text-slate-400">{m.label}</span>
                      </div>
                    );
                  })}
                </div>
                <figcaption className="mt-3 text-xs text-slate-400">
                  Monthly ticket activity across {stats.timeframeLabel}. Peak month:{' '}
                  {stats.peakMonth?.fullLabel ?? 'N/A'}.
                </figcaption>
              </figure>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <p className="text-xs font-semibold text-slate-400 uppercase">Busiest Day of Week</p>
                  <p className="mt-1 text-2xl font-extrabold text-sky-300">{stats.busiestWeekday.day}</p>
                  <div className="mt-3 flex items-end gap-1.5">
                    {stats.weekdayDistribution.map((w) => (
                      <div key={w.day} className="flex flex-1 flex-col items-center gap-1">
                        <div className="flex h-8 w-full items-end">
                          <div
                            className={`w-full rounded-t ${
                              w.day === stats.busiestWeekday.day ? 'bg-sky-400' : 'bg-white/20'
                            }`}
                            style={{ height: `${Math.max(15, Math.round((w.count / maxWeekdayCount) * 100))}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-slate-400">{w.short}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <p className="text-xs font-semibold text-slate-400 uppercase">Clock Signature</p>
                  <p className="mt-1 text-2xl font-extrabold text-white">{stats.timeStyle.label}</p>
                  <p className="mt-2 text-sm text-slate-300">{stats.timeStyle.detail}</p>
                </div>
              </div>
            </div>
          )}

          {/* Slide 6: Projects & Issue Type Mix */}
          {slideIndex === 5 && (
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-violet-500/15 px-3 py-1 text-xs font-bold tracking-wider text-violet-300 uppercase">
                <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
                Projects &amp; Ticket Mix
              </div>

              <h1 className="mt-4 text-4xl font-black tracking-tight text-white sm:text-5xl">
                {stats.projects[0]
                  ? `Home Base: ${stats.projects[0].name}`
                  : 'Your Project Footprint'}
              </h1>

              <div className="mt-7 grid gap-6 md:grid-cols-2">
                <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
                  <h2 className="text-sm font-bold tracking-wider text-slate-300 uppercase">
                    Top Projects
                  </h2>
                  <ul className="mt-4 space-y-3.5">
                    {stats.projects.slice(0, 5).map((proj) => (
                      <li key={proj.name}>
                        <div className="flex justify-between text-sm">
                          <span className="font-semibold text-white">
                            {proj.name}{' '}
                            {proj.key && (
                              <span className="font-mono text-xs text-slate-400">({proj.key})</span>
                            )}
                          </span>
                          <span className="font-mono text-slate-300">
                            {proj.count} ({proj.percent}%)
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-violet-400 to-fuchsia-400"
                            style={{ width: `${proj.percent}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-5">
                  <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
                    <h2 className="text-sm font-bold tracking-wider text-slate-300 uppercase">
                      Issue Types
                    </h2>
                    <ul className="mt-4 space-y-3">
                      {stats.issueTypes.slice(0, 5).map((t) => (
                        <li key={t.name} className="flex items-center justify-between text-sm">
                          <span className="text-slate-200">{t.name}</span>
                          <span className="rounded-lg bg-white/10 px-2.5 py-0.5 font-mono text-xs text-white">
                            {t.count} &bull; {t.percent}%
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
                    <h2 className="text-sm font-bold tracking-wider text-slate-300 uppercase">
                      Priority Breakdown
                    </h2>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {stats.priorities.map((p) => (
                        <span
                          key={p.name}
                          className="rounded-xl border border-white/15 bg-slate-950/60 px-3 py-1.5 text-xs font-medium text-slate-200"
                        >
                          {p.name}: <strong className="text-white">{p.count}</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Slide 7: Milestones & Records */}
          {slideIndex === 6 && (
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold tracking-wider text-amber-300 uppercase">
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                Records &amp; Signatures
              </div>

              <h1 className="mt-4 text-4xl font-black tracking-tight text-white sm:text-6xl">
                {stats.peakDay ? `${stats.peakDay.count} tickets in a day` : 'Your Milestones'}
              </h1>
              <p className="mt-2 text-base text-slate-300">
                {stats.peakDay
                  ? `Your biggest single-day Jira burst landed on ${stats.peakDay.dateLabel}.`
                  : 'Highlights from across your tickets.'}
              </p>

              <div className="mt-7 grid gap-4 sm:grid-cols-2">
                <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
                  <p className="text-xs font-semibold text-slate-400 uppercase">Your Top Labels</p>
                  {stats.topLabels.length > 0 ? (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {stats.topLabels.map((lbl) => (
                        <span
                          key={lbl.name}
                          className="rounded-full border border-amber-400/25 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-200"
                        >
                          #{lbl.name} ({lbl.count})
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-slate-400">No labels were attached to these tickets.</p>
                  )}
                </div>

                <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
                  <p className="text-xs font-semibold text-slate-400 uppercase">Ownership Split</p>
                  <div className="mt-4 space-y-2 text-sm text-slate-200">
                    <p className="flex justify-between">
                      <span>Tickets you were assigned</span>
                      <strong className="font-mono text-white">{stats.assignedCount}</strong>
                    </p>
                    <p className="flex justify-between">
                      <span>Tickets you filed / created</span>
                      <strong className="font-mono text-white">{stats.reportedCount}</strong>
                    </p>
                    <p className="flex justify-between">
                      <span>Still in flight right now</span>
                      <strong className="font-mono text-amber-300">{stats.openTickets}</strong>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Slide 8: Shareable Bento Summary */}
          {slideIndex === 7 && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-bold tracking-wider text-indigo-200 uppercase">
                    <Award className="h-3.5 w-3.5" aria-hidden="true" />
                    Your {stats.timeframeLabel} Summary
                  </div>
                  <h1 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-5xl">
                    {stats.user.displayName} &bull; {stats.persona.title}
                  </h1>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15"
                  >
                    {copiedSummary ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" aria-hidden="true" />
                        Copy Text
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => downloadSummaryCardPng(stats)}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-fuchsia-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:brightness-110"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Download PNG
                  </button>
                </div>
              </div>

              <div className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <p className="text-xs text-slate-400">Tickets Involved</p>
                  <p className="mt-1 text-3xl font-black text-sky-300">{stats.totalTickets}</p>
                  <p className="mt-1 text-xs text-slate-400">{stats.projects.length} projects</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <p className="text-xs text-slate-400">Tickets Closed</p>
                  <p className="mt-1 text-3xl font-black text-emerald-300">{stats.closedTickets}</p>
                  <p className="mt-1 text-xs text-slate-400">{stats.completionRate}% close rate</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <p className="text-xs text-slate-400">Longest Open</p>
                  <p className="mt-1 text-3xl font-black text-orange-300">
                    {slowBurnTicket ? `${slowBurnTicket.ageDays}d` : '—'}
                  </p>
                  <p className="mt-1 truncate text-xs text-slate-400">{slowBurnTicket?.key || 'None'}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <p className="text-xs text-slate-400">Most Commented</p>
                  <p className="mt-1 text-3xl font-black text-fuchsia-300">
                    {stats.mostCommented ? stats.mostCommented.commentCount : stats.totalComments}
                  </p>
                  <p className="mt-1 truncate text-xs text-slate-400">
                    {stats.mostCommented ? stats.mostCommented.key : 'Total comments'}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid gap-3.5 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <p className="text-xs text-slate-400">Median Close Speed</p>
                  <p className="mt-1 text-lg font-bold text-white">
                    {stats.medianDaysToClose !== null ? `${stats.medianDaysToClose} days` : '—'}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <p className="text-xs text-slate-400">Peak Month</p>
                  <p className="mt-1 text-lg font-bold text-white">
                    {stats.peakMonth ? stats.peakMonth.fullLabel : '—'}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <p className="text-xs text-slate-400">Top Collaborator</p>
                  <p className="mt-1 truncate text-lg font-bold text-white">
                    {stats.topCollaborators[0]?.displayName || 'Solo builder'}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => setExplorerOpen(true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-100 transition hover:bg-white/10"
                  >
                    <Table2 className="h-4 w-4 text-sky-400" aria-hidden="true" />
                    Browse All {stats.totalTickets} Tickets
                  </button>

                  <button
                    type="button"
                    onClick={() => goToSlide(0)}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-100 transition hover:bg-white/10"
                  >
                    <RotateCcw className="h-4 w-4 text-fuchsia-400" aria-hidden="true" />
                    Replay
                  </button>
                </div>

                <p className="text-xs text-slate-400">
                  All ticket data lives only in browser memory and vanishes on tab close.
                </p>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Bottom Prev / Next Navigation */}
      <footer className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 pb-6 sm:px-6">
        <button
          type="button"
          onClick={() => goToSlide(slideIndex - 1)}
          disabled={slideIndex === 0}
          className="inline-flex items-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10 disabled:opacity-35"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Previous
        </button>

        <span aria-live="polite" className="text-xs font-medium text-slate-300">
          {slideIndex + 1} / {totalSlides} &bull; {SLIDE_NAMES[slideIndex]}
        </span>

        <button
          type="button"
          onClick={() => goToSlide(slideIndex + 1)}
          disabled={slideIndex === totalSlides - 1}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-white px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-slate-200 disabled:opacity-35"
        >
          Next
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </footer>

      <TicketExplorerDialog
        open={explorerOpen}
        onClose={() => setExplorerOpen(false)}
        tickets={stats.tickets}
        isDemo={stats.isDemo}
      />
    </div>
  );
}
