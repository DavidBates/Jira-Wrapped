import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  Music,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  Table2,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { UnlockedBadge, WrappedStats } from '../types/jira';
import {
  audioEngine,
  getTrackForPersona,
  TRACK_CATALOG,
  type SfxKind,
  type TrackInfo,
} from '../lib/audioEngine';
import { buildBanterCards } from '../lib/banterBuilder';
import { trackEvent } from '../lib/analytics';
import { buildSummaryText, downloadSummaryCardPng } from '../lib/exportCard';
import { AnimatedNumber } from './AnimatedNumber';
import { ConfettiBurst } from './ConfettiBurst';
import { EmojiBurst, type ReactionKind } from './EmojiBurst';
import { TicketExplorerDialog } from './TicketExplorerDialog';
import { TypewriterBanter } from './TypewriterBanter';

interface WrappedDeckProps {
  stats: WrappedStats;
  onBackHome: () => void;
  onLogout: () => Promise<void>;
}

const SLIDE_NAMES = [
  'Year at a Glance',
  'Tickets Closed',
  'Longest Open',
  'Most Commented',
  'Peak Rhythm',
  'Projects & Mix',
  'Milestones',
  'Your Persona',
  'Summary Card',
];

const SLIDE_BACKGROUNDS = [
  'from-sky-950 via-slate-950 to-indigo-950',
  'from-emerald-950 via-slate-950 to-teal-950',
  'from-orange-950 via-slate-950 to-rose-950',
  'from-fuchsia-950 via-slate-950 to-violet-950',
  'from-cyan-950 via-slate-950 to-indigo-950',
  'from-violet-950 via-slate-950 to-slate-950',
  'from-amber-950 via-slate-950 to-rose-950',
  'from-indigo-950 via-purple-950 to-fuchsia-950',
  'from-slate-950 via-indigo-950 to-slate-950',
];

const BADGE_STYLES: Record<UnlockedBadge['tone'], string> = {
  sky: 'border-sky-400/30 bg-sky-500/15 text-sky-200',
  emerald: 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200',
  amber: 'border-amber-400/30 bg-amber-500/15 text-amber-200',
  fuchsia: 'border-fuchsia-400/30 bg-fuchsia-500/15 text-fuchsia-200',
  rose: 'border-rose-400/30 bg-rose-500/15 text-rose-200',
  violet: 'border-violet-400/30 bg-violet-500/15 text-violet-200',
};

const AUTO_ADVANCE_REVEAL_MS = 8500;
const AUTO_ADVANCE_BANTER_PAUSE_MS = 1900;
const REVEAL_SYNC_DELAY_MS = 180;

function getRevealCue(
  slideIndex: number,
  stats: WrappedStats,
): { sfx: SfxKind; emoji: ReactionKind | null } {
  switch (slideIndex) {
    case 0:
      if (stats.totalTickets >= 120) return { sfx: 'whoa', emoji: 'whoa' };
      if (stats.totalTickets > 0) return { sfx: 'wow', emoji: 'wow' };
      return { sfx: 'why', emoji: 'why' };
    case 1:
      if (stats.completionRate >= 75) return { sfx: 'cheer', emoji: 'cheer' };
      if (stats.completionRate < 45 && stats.openTickets > stats.closedTickets) {
        return { sfx: 'why', emoji: 'why' };
      }
      return { sfx: 'reveal', emoji: null };
    case 2:
      if (stats.longestOpen && stats.longestOpen.ageDays >= 200) return { sfx: 'why', emoji: 'why' };
      if (stats.longestOpen && stats.longestOpen.ageDays >= 90) return { sfx: 'gasp', emoji: 'gasp' };
      if (!stats.longestOpen && stats.longestLifecycle) return { sfx: 'wow', emoji: 'wow' };
      return { sfx: 'reveal', emoji: null };
    case 3:
      if (stats.mostCommented && stats.mostCommented.commentCount >= 20) {
        return { sfx: 'gasp', emoji: 'gasp' };
      }
      if (stats.mostCommented && stats.mostCommented.commentCount >= 10) {
        return { sfx: 'whoa', emoji: 'whoa' };
      }
      return { sfx: 'reveal', emoji: null };
    case 4:
      if (stats.peakMonth && stats.peakMonth.touched >= 25) return { sfx: 'whoa', emoji: 'whoa' };
      return { sfx: 'reveal', emoji: null };
    case 5:
      if (stats.projects.length >= 4) return { sfx: 'wow', emoji: 'wow' };
      return { sfx: 'reveal', emoji: null };
    case 6:
      return { sfx: 'badge', emoji: 'badge' };
    case 7:
      return stats.totalTickets === 0
        ? { sfx: 'why', emoji: 'why' }
        : { sfx: 'cheer', emoji: 'cheer' };
    case 8:
      return { sfx: 'finale', emoji: 'finale' };
    default:
      return { sfx: 'reveal', emoji: null };
  }
}

export function WrappedDeck({ stats, onBackHome, onLogout }: WrappedDeckProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [phase, setPhase] = useState<'banter' | 'reveal'>('banter');
  const [banterTypingDone, setBanterTypingDone] = useState(false);
  const [revealSyncKey, setRevealSyncKey] = useState<string | null>(null);
  const [autoPlay, setAutoPlay] = useState(true);
  const [musicOn, setMusicOn] = useState(false);
  const [musicMode, setMusicMode] = useState<'none' | 'file' | 'synth'>('none');
  const [activeTrack, setActiveTrack] = useState<TrackInfo>(() =>
    getTrackForPersona(stats.persona.id),
  );
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [explorerOpen, setExplorerOpen] = useState(false);

  const userMutedRef = useRef(false);
  const completedTrackedRef = useRef(false);
  const totalSlides = SLIDE_NAMES.length;
  const banterCards = useMemo(() => buildBanterCards(stats), [stats]);

  useEffect(() => {
    const initialTrack = getTrackForPersona(stats.persona.id);
    setActiveTrack(initialTrack);
    userMutedRef.current = false;

    let cancelled = false;
    let cleanupGesture: (() => void) | null = null;

    const tryAutoStart = async () => {
      if (cancelled || userMutedRef.current) return;
      if (audioEngine.isPlaying() && audioEngine.getCurrentUrl() === initialTrack.url) {
        const currentMode = audioEngine.getMode();
        setMusicOn(true);
        setMusicMode(currentMode === 'none' ? 'file' : currentMode);
        return;
      }
      const mode = await audioEngine.startMusic(initialTrack.url);
      if (cancelled || userMutedRef.current) {
        audioEngine.stopMusic();
        return;
      }
      if (mode === 'blocked') {
        const resumeOnGesture = (ev: Event) => {
          const target = ev.target as HTMLElement | null;
          if (target?.closest('[data-music-control="true"]')) return;
          cleanupGesture?.();
          cleanupGesture = null;
          void tryAutoStart();
        };
        window.addEventListener('pointerdown', resumeOnGesture);
        window.addEventListener('keydown', resumeOnGesture, { once: true });
        cleanupGesture = () => {
          window.removeEventListener('pointerdown', resumeOnGesture);
          window.removeEventListener('keydown', resumeOnGesture);
        };
        return;
      }
      setMusicOn(true);
      setMusicMode(mode);
    };

    void tryAutoStart();

    return () => {
      cancelled = true;
      cleanupGesture?.();
    };
  }, [stats.persona.id]);

  useEffect(() => {
    return () => {
      audioEngine.dispose();
    };
  }, []);

  const toggleMusic = async () => {
    if (musicOn) {
      userMutedRef.current = true;
      audioEngine.stopMusic();
      setMusicOn(false);
      setMusicMode('none');
    } else {
      userMutedRef.current = false;
      const mode = await audioEngine.startMusic(activeTrack.url);
      if (mode !== 'blocked') {
        setMusicOn(true);
        setMusicMode(mode);
      }
    }
  };

  const cycleTrack = async () => {
    userMutedRef.current = false;
    const idx = TRACK_CATALOG.findIndex((t) => t.id === activeTrack.id);
    const nextTrack = TRACK_CATALOG[(idx + 1) % TRACK_CATALOG.length];
    setActiveTrack(nextTrack);
    const mode = await audioEngine.startMusic(nextTrack.url);
    if (mode !== 'blocked') {
      setMusicOn(true);
      setMusicMode(mode);
    }
  };

  const transitionTo = useCallback(
    (nextIdx: number, nextPhase: 'banter' | 'reveal', direction: 'forward' | 'backward') => {
      const clamped = Math.max(0, Math.min(totalSlides - 1, nextIdx));
      if (clamped === slideIndex && nextPhase === phase) return;

      const applyUpdate = () => {
        flushSync(() => {
          setSlideIndex(clamped);
          setPhase(nextPhase);
          setRevealSyncKey(null);
          if (nextPhase === 'banter') {
            setBanterTypingDone(false);
          }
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
      setPhase(nextPhase);
      setRevealSyncKey(null);
      if (nextPhase === 'banter') {
        setBanterTypingDone(false);
      }
    },
    [slideIndex, phase, totalSlides],
  );

  // Synchronize reveal SFX + visual explosion exactly when the card lands
  useEffect(() => {
    if (phase === 'banter') {
      setRevealSyncKey(null);
      if (slideIndex > 0) {
        const timer = window.setTimeout(() => {
          audioEngine.playSfx('banter');
        }, 120);
        return () => window.clearTimeout(timer);
      }
      return undefined;
    }

    const cue = getRevealCue(slideIndex, stats);
    const timer = window.setTimeout(() => {
      audioEngine.playSfx(cue.sfx);
      setRevealSyncKey(`reveal-${slideIndex}-${stats.totalTickets}`);
      if (slideIndex === totalSlides - 1 && !completedTrackedRef.current) {
        completedTrackedRef.current = true;
        trackEvent('wrapped_completed', { mode: stats.isDemo ? 'demo' : 'live' });
      }
    }, REVEAL_SYNC_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [phase, slideIndex, stats]);

  const goForward = useCallback(() => {
    if (phase === 'banter') {
      transitionTo(slideIndex, 'reveal', 'forward');
      return;
    }
    if (slideIndex < totalSlides - 1) {
      transitionTo(slideIndex + 1, 'banter', 'forward');
    }
  }, [phase, slideIndex, totalSlides, transitionTo]);

  const goBackward = useCallback(() => {
    if (phase === 'reveal' && slideIndex === 0) {
      transitionTo(0, 'banter', 'backward');
      return;
    }
    if (slideIndex > 0) {
      transitionTo(slideIndex - 1, 'reveal', 'backward');
    }
  }, [phase, slideIndex, transitionTo]);

  const jumpToChapter = useCallback(
    (idx: number) => {
      if (idx === slideIndex) {
        if (phase === 'banter') {
          transitionTo(idx, 'reveal', 'forward');
        }
        return;
      }
      const direction = idx > slideIndex ? 'forward' : 'backward';
      transitionTo(idx, 'banter', direction);
    },
    [slideIndex, phase, transitionTo],
  );

  const handleTypingComplete = useCallback(() => {
    setBanterTypingDone(true);
  }, []);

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

    if (phase === 'banter') {
      if (!banterTypingDone) return;
      const timer = window.setTimeout(() => {
        goForward();
      }, AUTO_ADVANCE_BANTER_PAUSE_MS);
      return () => window.clearTimeout(timer);
    }

    if (slideIndex >= totalSlides - 1) {
      setAutoPlay(false);
      return;
    }
    const timer = window.setTimeout(() => {
      goForward();
    }, AUTO_ADVANCE_REVEAL_MS);
    return () => window.clearTimeout(timer);
  }, [autoPlay, explorerOpen, phase, banterTypingDone, slideIndex, totalSlides, goForward]);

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
        goForward();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goBackward();
      } else if (e.key === ' ') {
        e.preventDefault();
        setAutoPlay((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [explorerOpen, goForward, goBackward]);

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
  const activeRevealCue = phase === 'reveal' ? getRevealCue(slideIndex, stats) : null;

  return (
    <div
      className={`relative flex min-h-screen flex-col overflow-hidden bg-gradient-to-br ${SLIDE_BACKGROUNDS[slideIndex]} text-slate-50 transition-colors duration-700`}
    >
      {/* Ambient floating gradient orbs */}
      <div
        aria-hidden="true"
        className="orb-motion pointer-events-none fixed -top-32 -left-24 h-96 w-96 rounded-full bg-fuchsia-500/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="orb-motion pointer-events-none fixed -right-24 -bottom-32 h-[28rem] w-[28rem] rounded-full bg-sky-500/15 blur-3xl"
      />

      {/* Synchronized Confetti + Emoji Explosions on Stat Reveal Cards */}
      {phase === 'reveal' && revealSyncKey && slideIndex === totalSlides - 1 && (
        <ConfettiBurst triggerKey={revealSyncKey} />
      )}
      {phase === 'reveal' && revealSyncKey && activeRevealCue?.emoji && (
        <EmojiBurst
          triggerKey={revealSyncKey}
          kind={activeRevealCue.emoji}
          count={activeRevealCue.emoji === 'finale' ? 28 : 40}
        />
      )}

      {/* Top Story Bar & Controls */}
      <header className="relative z-10 mx-auto w-full max-w-5xl px-4 pt-5 sm:px-6">
        {/* Progress Segments */}
        <nav aria-label="Presentation slides" className="grid grid-cols-9 gap-1.5">
          {SLIDE_NAMES.map((name, idx) => {
            const active = idx === slideIndex;
            const past = idx < slideIndex;
            return (
              <button
                key={name}
                type="button"
                onClick={() => jumpToChapter(idx)}
                aria-label={`Chapter ${idx + 1} of ${totalSlides}: ${name}`}
                aria-current={active ? 'step' : undefined}
                className="group py-2 focus:outline-none"
              >
                <span className="block h-1.5 w-full overflow-hidden rounded-full bg-white/20 transition-all duration-300 group-hover:bg-white/35">
                  <span
                    className={`block h-full rounded-full transition-all duration-500 ${
                      past
                        ? 'w-full bg-white/65'
                        : active && phase === 'reveal'
                          ? 'w-full bg-white shadow-sm shadow-white/50'
                          : active && phase === 'banter'
                            ? 'w-1/2 bg-sky-300'
                            : 'w-0'
                    }`}
                  />
                </span>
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

          <div className="flex flex-wrap items-center gap-2">
            {/* Music Toggle + Track Name + Equalizer */}
            <div
              data-music-control="true"
              className="inline-flex items-center overflow-hidden rounded-xl border border-white/15 bg-white/5"
            >
              <button
                type="button"
                onClick={toggleMusic}
                aria-label={musicOn ? 'Mute soundtrack' : `Play ${activeTrack.title}`}
                className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium transition ${
                  musicOn
                    ? 'bg-fuchsia-500/20 text-fuchsia-100'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                {musicOn ? (
                  <>
                    <Volume2 className="h-3.5 w-3.5 text-fuchsia-300" aria-hidden="true" />
                    <span className="max-w-[9rem] truncate">
                      {musicMode === 'synth' ? 'Synth Fallback' : activeTrack.title}
                    </span>
                    <span className="flex h-3 items-end gap-0.5" aria-hidden="true">
                      <span className="eq-bar w-0.5 rounded-full bg-fuchsia-300" style={{ height: '100%' }} />
                      <span
                        className="eq-bar w-0.5 rounded-full bg-sky-300"
                        style={{ height: '100%', animationDelay: '180ms' }}
                      />
                      <span
                        className="eq-bar w-0.5 rounded-full bg-emerald-300"
                        style={{ height: '100%', animationDelay: '340ms' }}
                      />
                    </span>
                  </>
                ) : (
                  <>
                    <VolumeX className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    <span className="max-w-[9rem] truncate">{activeTrack.title}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={cycleTrack}
                title="Switch chillhop track"
                aria-label="Next soundtrack"
                className="border-l border-white/15 px-2 py-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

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
              onClick={() => {
                audioEngine.stopMusic();
                onBackHome();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/10"
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              Setup
            </button>

            {!stats.isDemo && (
              <button
                type="button"
                onClick={() => {
                  audioEngine.stopMusic();
                  void onLogout();
                }}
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
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-8 sm:px-6">
        <div
          key={`${slideIndex}-${phase}`}
          className="slide-stage rounded-3xl border border-white/15 bg-slate-950/50 p-6 shadow-2xl backdrop-blur-xl sm:p-10"
        >
          {phase === 'banter' ? (
            <TypewriterBanter
              card={banterCards[slideIndex]}
              autoPlay={autoPlay}
              musicOn={musicOn}
              onTypingComplete={handleTypingComplete}
              onContinue={goForward}
            />
          ) : (
            <>
              {/* Slide 1: Year at a Glance (no persona spoiler) */}
          {slideIndex === 0 && (
            <div className="flex flex-col items-start gap-6">
              <div className="anim-reveal flex w-full flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  {stats.user.avatarUrl ? (
                    <img
                      src={stats.user.avatarUrl}
                      alt=""
                      className="h-16 w-16 rounded-2xl border border-white/20 object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-fuchsia-500 text-xl font-extrabold text-white shadow-lg shadow-fuchsia-500/20">
                      {stats.user.displayName.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-bold tracking-widest text-sky-400 uppercase">
                      {stats.timeframeLabel} &bull; {stats.siteName}
                    </p>
                    <p className="text-xl font-bold text-white">{stats.user.displayName}</p>
                  </div>
                </div>

                {!musicOn && (
                  <button
                    type="button"
                    onClick={toggleMusic}
                    className="inline-flex items-center gap-2 rounded-2xl border border-fuchsia-400/30 bg-fuchsia-500/15 px-4 py-2 text-xs font-semibold text-fuchsia-200 transition hover:bg-fuchsia-500/25"
                  >
                    <Music className="h-3.5 w-3.5" aria-hidden="true" />
                    Play &ldquo;{activeTrack.title}&rdquo;
                  </button>
                )}
              </div>

              <div className="anim-reveal" style={{ animationDelay: '90ms' }}>
                <p className="text-sm font-semibold tracking-wider text-sky-300 uppercase">
                  Your Year at a Glance
                </p>
                <h1 className="mt-3 text-5xl font-black tracking-tight text-white sm:text-7xl">
                  <AnimatedNumber value={stats.totalTickets} />{' '}
                  <span className="text-2xl font-bold text-sky-300 sm:text-4xl">tickets touched</span>
                </h1>
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                  Spanning <strong className="text-white">{stats.projects.length}</strong>{' '}
                  {stats.projects.length === 1 ? 'project' : 'projects'} across {stats.timeframeLabel}. Let&rsquo;s
                  see how those tickets actually played out.
                </p>
              </div>

              {stats.truncatedAtLimit && (
                <p className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
                  Showing your most recent 25,000 updated tickets from this window for fast in-browser analysis.
                </p>
              )}

              <div className="grid w-full gap-4 pt-2 sm:grid-cols-3">
                {[
                  ['Assigned to you', stats.assignedCount],
                  ['Reported / Created', stats.reportedCount],
                  ['Total comments logged', stats.totalComments],
                ].map(([label, val], idx) => (
                  <div
                    key={String(label)}
                    className="anim-pop rounded-2xl border border-white/10 bg-white/[0.04] p-4"
                    style={{ animationDelay: `${220 + idx * 90}ms` }}
                  >
                    <p className="text-xs text-slate-400">{label}</p>
                    <p className="mt-1 text-3xl font-extrabold text-white">
                      <AnimatedNumber value={Number(val)} />
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Slide 2: Tickets Closed & Velocity */}
          {slideIndex === 1 && (
            <div>
              <div className="anim-reveal inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold tracking-wider text-emerald-300 uppercase">
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                Closure &amp; Velocity
              </div>

              <h1
                className="anim-reveal mt-4 text-5xl font-black tracking-tight text-white sm:text-7xl"
                style={{ animationDelay: '70ms' }}
              >
                <AnimatedNumber value={stats.closedTickets} />{' '}
                <span className="text-2xl font-bold text-emerald-300 sm:text-4xl">tickets closed</span>
              </h1>
              <p
                className="anim-reveal mt-3 max-w-2xl text-base text-slate-300"
                style={{ animationDelay: '130ms' }}
              >
                {stats.insights.velocityNote}
              </p>

              {/* Progress Bar */}
              <div className="anim-reveal mt-6" style={{ animationDelay: '180ms' }}>
                <div className="flex justify-between text-xs font-semibold text-slate-300">
                  <span>Completion Rate</span>
                  <span>
                    <AnimatedNumber value={stats.completionRate} suffix="%" />
                  </span>
                </div>
                <div className="mt-2 h-3.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="anim-bar-x h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300"
                    style={{ width: `${stats.completionRate}%`, animationDelay: '220ms' }}
                  />
                </div>
              </div>

              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                <div
                  className="anim-pop rounded-2xl border border-white/10 bg-white/[0.04] p-5"
                  style={{ animationDelay: '240ms' }}
                >
                  <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                    Median Turnaround
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-emerald-300">
                    {stats.medianDaysToClose !== null ? (
                      <AnimatedNumber value={stats.medianDaysToClose} decimals={1} suffix="d" />
                    ) : (
                      '—'
                    )}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">Created to resolved</p>
                </div>

                <div
                  className="anim-pop rounded-2xl border border-white/10 bg-white/[0.04] p-5"
                  style={{ animationDelay: '330ms' }}
                >
                  <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                    Average Turnaround
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-white">
                    {stats.avgDaysToClose !== null ? (
                      <AnimatedNumber value={stats.avgDaysToClose} decimals={1} suffix="d" />
                    ) : (
                      '—'
                    )}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">Across closed tickets</p>
                </div>

                <div
                  className="anim-pop rounded-2xl border border-white/10 bg-white/[0.04] p-5"
                  style={{ animationDelay: '420ms' }}
                >
                  <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                    Fastest Ticket Closed
                  </p>
                  {stats.fastestClosed ? (
                    <>
                      <p className="mt-2 text-3xl font-extrabold text-sky-300">
                        <AnimatedNumber
                          value={stats.fastestClosed.daysToClose ?? 0}
                          decimals={1}
                          suffix="d"
                        />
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
              <div className="anim-reveal inline-flex items-center gap-2 rounded-full bg-orange-500/15 px-3 py-1 text-xs font-bold tracking-wider text-orange-300 uppercase">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {stats.longestOpen ? 'Longest Ticket Still Open' : 'Longest Ticket Lifecycle'}
              </div>

              {slowBurnTicket ? (
                <>
                  <h1
                    className="anim-reveal mt-4 text-5xl font-black tracking-tight text-white sm:text-7xl"
                    style={{ animationDelay: '80ms' }}
                  >
                    <AnimatedNumber value={slowBurnTicket.ageDays} />{' '}
                    <span className="text-2xl font-bold text-orange-300 sm:text-4xl">days</span>
                  </h1>
                  <p className="anim-reveal mt-3 text-base text-slate-300" style={{ animationDelay: '140ms' }}>
                    {stats.insights.slowBurnNote}
                  </p>

                  <div
                    className="anim-pop mt-7 rounded-3xl border border-orange-400/25 bg-gradient-to-br from-orange-500/10 to-rose-500/10 p-6"
                    style={{ animationDelay: '220ms' }}
                  >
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
                  <p className="mt-2 text-slate-300">{stats.insights.slowBurnNote}</p>
                </div>
              )}
            </div>
          )}

          {/* Slide 4: Most Commented & Collaborators */}
          {slideIndex === 3 && (
            <div>
              <div className="anim-reveal inline-flex items-center gap-2 rounded-full bg-fuchsia-500/15 px-3 py-1 text-xs font-bold tracking-wider text-fuchsia-300 uppercase">
                <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                Discussion Magnet
              </div>

              <div className="mt-4 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                <div>
                  {stats.mostCommented ? (
                    <>
                      <h1
                        className="anim-reveal text-5xl font-black tracking-tight text-white sm:text-6xl"
                        style={{ animationDelay: '70ms' }}
                      >
                        <AnimatedNumber value={stats.mostCommented.commentCount} />{' '}
                        <span className="text-2xl font-bold text-fuchsia-300 sm:text-3xl">comments</span>
                      </h1>
                      <p
                        className="anim-reveal mt-2 text-sm text-slate-300"
                        style={{ animationDelay: '130ms' }}
                      >
                        {stats.insights.commentNote}
                      </p>

                      <div
                        className="anim-pop mt-5 rounded-3xl border border-fuchsia-400/25 bg-fuchsia-500/10 p-5"
                        style={{ animationDelay: '200ms' }}
                      >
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
                      <h1 className="anim-reveal text-4xl font-black text-white">Quiet Focus</h1>
                      <p className="anim-reveal mt-2 text-slate-300" style={{ animationDelay: '90ms' }}>
                        {stats.insights.commentNote}
                      </p>
                    </>
                  )}
                </div>

                <div
                  className="anim-reveal rounded-3xl border border-white/10 bg-white/[0.04] p-5"
                  style={{ animationDelay: '160ms' }}
                >
                  <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-slate-300 uppercase">
                    <Users className="h-4 w-4 text-sky-400" aria-hidden="true" />
                    Top Collaborators
                  </div>

                  {stats.topCollaborators.length > 0 ? (
                    <ul className="mt-4 space-y-3">
                      {stats.topCollaborators.map((collab, idx) => (
                        <li
                          key={collab.accountId}
                          className="anim-pop flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/50 px-3.5 py-2.5"
                          style={{ animationDelay: `${220 + idx * 75}ms` }}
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
              <div className="anim-reveal inline-flex items-center gap-2 rounded-full bg-sky-500/15 px-3 py-1 text-xs font-bold tracking-wider text-sky-300 uppercase">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                Monthly Rhythm
              </div>

              <h1
                className="anim-reveal mt-4 text-4xl font-black tracking-tight text-white sm:text-6xl"
                style={{ animationDelay: '70ms' }}
              >
                {stats.peakMonth ? stats.peakMonth.fullLabel : 'Year Activity'}
              </h1>
              <p className="anim-reveal mt-2 text-base text-slate-300" style={{ animationDelay: '130ms' }}>
                {stats.insights.rhythmNote}
              </p>

              {/* Monthly Bar Chart */}
              <figure
                className="anim-reveal mt-7 rounded-3xl border border-white/10 bg-white/[0.03] p-5"
                style={{ animationDelay: '180ms' }}
              >
                <div className="flex h-44 items-end gap-2">
                  {stats.monthlyActivity.map((m, idx) => {
                    const heightPct = Math.max(8, Math.round((m.touched / maxMonthlyCount) * 100));
                    const isPeak = stats.peakMonth?.key === m.key && m.touched > 0;
                    return (
                      <div key={m.key} className="flex flex-1 flex-col items-center gap-2">
                        <span className="font-mono text-[11px] text-slate-400">{m.touched}</span>
                        <div className="flex h-32 w-full items-end">
                          <div
                            className={`anim-bar-y w-full rounded-t-lg transition-colors ${
                              isPeak
                                ? 'bg-gradient-to-t from-sky-400 to-fuchsia-400 shadow-lg shadow-fuchsia-500/20'
                                : 'bg-sky-500/45 hover:bg-sky-400/70'
                            }`}
                            style={{
                              height: `${heightPct}%`,
                              animationDelay: `${200 + idx * 35}ms`,
                            }}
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
                <div
                  className="anim-pop rounded-2xl border border-white/10 bg-white/[0.04] p-4"
                  style={{ animationDelay: '300ms' }}
                >
                  <p className="text-xs font-semibold text-slate-400 uppercase">Busiest Day of Week</p>
                  <p className="mt-1 text-2xl font-extrabold text-sky-300">{stats.busiestWeekday.day}</p>
                  <div className="mt-3 flex items-end gap-1.5">
                    {stats.weekdayDistribution.map((w, idx) => (
                      <div key={w.day} className="flex flex-1 flex-col items-center gap-1">
                        <div className="flex h-8 w-full items-end">
                          <div
                            className={`anim-bar-y w-full rounded-t ${
                              w.day === stats.busiestWeekday.day ? 'bg-sky-400' : 'bg-white/20'
                            }`}
                            style={{
                              height: `${Math.max(15, Math.round((w.count / maxWeekdayCount) * 100))}%`,
                              animationDelay: `${340 + idx * 35}ms`,
                            }}
                          />
                        </div>
                        <span className="text-[10px] text-slate-400">{w.short}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className="anim-pop rounded-2xl border border-white/10 bg-white/[0.04] p-4"
                  style={{ animationDelay: '380ms' }}
                >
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
              <div className="anim-reveal inline-flex items-center gap-2 rounded-full bg-violet-500/15 px-3 py-1 text-xs font-bold tracking-wider text-violet-300 uppercase">
                <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
                Projects &amp; Ticket Mix
              </div>

              <h1
                className="anim-reveal mt-4 text-4xl font-black tracking-tight text-white sm:text-5xl"
                style={{ animationDelay: '70ms' }}
              >
                {stats.projects[0]
                  ? `Home Base: ${stats.projects[0].name}`
                  : 'Your Project Footprint'}
              </h1>
              <p className="anim-reveal mt-2 text-sm text-slate-300" style={{ animationDelay: '130ms' }}>
                {stats.insights.footprintNote}
              </p>

              <div className="mt-6 grid gap-6 md:grid-cols-2">
                <div
                  className="anim-pop rounded-3xl border border-white/10 bg-white/[0.04] p-5"
                  style={{ animationDelay: '180ms' }}
                >
                  <h2 className="text-sm font-bold tracking-wider text-slate-300 uppercase">
                    Top Projects
                  </h2>
                  <ul className="mt-4 space-y-3.5">
                    {stats.projects.slice(0, 5).map((proj, idx) => (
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
                            className="anim-bar-x h-full rounded-full bg-gradient-to-r from-violet-400 to-fuchsia-400"
                            style={{ width: `${proj.percent}%`, animationDelay: `${220 + idx * 70}ms` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-5">
                  <div
                    className="anim-pop rounded-3xl border border-white/10 bg-white/[0.04] p-5"
                    style={{ animationDelay: '240ms' }}
                  >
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

                  <div
                    className="anim-pop rounded-3xl border border-white/10 bg-white/[0.04] p-5"
                    style={{ animationDelay: '320ms' }}
                  >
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
              <div className="anim-reveal inline-flex items-center gap-2 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold tracking-wider text-amber-300 uppercase">
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                Records &amp; Unlocked Badges
              </div>

              <h1
                className="anim-reveal mt-4 text-4xl font-black tracking-tight text-white sm:text-6xl"
                style={{ animationDelay: '70ms' }}
              >
                {stats.peakDay ? (
                  <>
                    <AnimatedNumber value={stats.peakDay.count} /> tickets in a day
                  </>
                ) : (
                  'Your Milestones'
                )}
              </h1>
              <p className="anim-reveal mt-2 text-base text-slate-300" style={{ animationDelay: '130ms' }}>
                {stats.peakDay
                  ? `Your biggest single-day Jira burst landed on ${stats.peakDay.dateLabel}.`
                  : 'Highlights from across your tickets.'}
              </p>

              {stats.badges.length > 0 && (
                <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {stats.badges.map((badge, idx) => (
                    <div
                      key={badge.id}
                      className={`anim-pop rounded-2xl border p-4 ${BADGE_STYLES[badge.tone]}`}
                      style={{ animationDelay: `${180 + idx * 75}ms` }}
                    >
                      <p className="text-sm font-bold text-white">{badge.title}</p>
                      <p className="mt-1 text-xs opacity-90">{badge.subtitle}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div
                  className="anim-pop rounded-3xl border border-white/10 bg-white/[0.04] p-5"
                  style={{ animationDelay: '280ms' }}
                >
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

                <div
                  className="anim-pop rounded-3xl border border-white/10 bg-white/[0.04] p-5"
                  style={{ animationDelay: '360ms' }}
                >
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

          {/* Slide 8: The Big Persona Reveal */}
          {slideIndex === 7 && (
            <div className="flex flex-col items-start gap-6 py-2">
              <div className="anim-reveal inline-flex items-center gap-2 rounded-full border border-fuchsia-400/30 bg-fuchsia-500/15 px-3.5 py-1 text-xs font-bold tracking-wider text-fuchsia-200 uppercase">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {stats.persona.archetype} Archetype &bull; Your Jira Persona
              </div>

              <div className="anim-pop" style={{ animationDelay: '90ms' }}>
                <h1 className="flex flex-wrap items-center gap-4 text-4xl font-black tracking-tight text-white sm:text-6xl">
                  <span aria-hidden="true" className="text-5xl sm:text-7xl">
                    {stats.persona.emoji}
                  </span>
                  <span>{stats.persona.title}</span>
                </h1>
                <p
                  className={`mt-4 inline-block bg-gradient-to-r ${stats.persona.accentGradient} bg-clip-text text-xl font-bold text-transparent sm:text-3xl`}
                >
                  &ldquo;{stats.persona.tagline}&rdquo;
                </p>
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
                  {stats.persona.description}
                </p>
              </div>

              {stats.badges.length > 0 && (
                <div className="anim-reveal flex flex-wrap gap-2 pt-1" style={{ animationDelay: '190ms' }}>
                  {stats.badges.map((badge) => (
                    <span
                      key={badge.id}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${BADGE_STYLES[badge.tone]}`}
                    >
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      {badge.title}
                    </span>
                  ))}
                </div>
              )}

              <div className="grid w-full gap-4 pt-2 sm:grid-cols-3">
                {[
                  ['Completion Rate', `${stats.completionRate}%`],
                  ['Peak Month', stats.peakMonth?.fullLabel || '—'],
                  ['Soundtrack Match', activeTrack.title],
                ].map(([label, val], idx) => (
                  <div
                    key={label}
                    className="anim-pop rounded-2xl border border-white/10 bg-white/[0.05] p-4"
                    style={{ animationDelay: `${240 + idx * 80}ms` }}
                  >
                    <p className="text-xs text-slate-400">{label}</p>
                    <p className="mt-1 truncate text-lg font-extrabold text-white">{val}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Slide 9: Shareable Bento Summary */}
          {slideIndex === 8 && (
            <div>
              <div className="anim-reveal flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-bold tracking-wider text-indigo-200 uppercase">
                    <Award className="h-3.5 w-3.5" aria-hidden="true" />
                    Your {stats.timeframeLabel} Summary
                  </div>
                  <h1 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-5xl">
                    {stats.user.displayName} &bull; {stats.persona.emoji} {stats.persona.title}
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
                    onClick={() => {
                      trackEvent('card_downloaded', { mode: stats.isDemo ? 'demo' : 'live' });
                      downloadSummaryCardPng(stats);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-fuchsia-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:brightness-110"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Download PNG
                  </button>
                </div>
              </div>

              <div className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                <div
                  className="anim-pop rounded-2xl border border-white/10 bg-white/[0.04] p-4"
                  style={{ animationDelay: '90ms' }}
                >
                  <p className="text-xs text-slate-400">Tickets Involved</p>
                  <p className="mt-1 text-3xl font-black text-sky-300">
                    <AnimatedNumber value={stats.totalTickets} />
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{stats.projects.length} projects</p>
                </div>
                <div
                  className="anim-pop rounded-2xl border border-white/10 bg-white/[0.04] p-4"
                  style={{ animationDelay: '160ms' }}
                >
                  <p className="text-xs text-slate-400">Tickets Closed</p>
                  <p className="mt-1 text-3xl font-black text-emerald-300">
                    <AnimatedNumber value={stats.closedTickets} />
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{stats.completionRate}% close rate</p>
                </div>
                <div
                  className="anim-pop rounded-2xl border border-white/10 bg-white/[0.04] p-4"
                  style={{ animationDelay: '230ms' }}
                >
                  <p className="text-xs text-slate-400">Longest Open</p>
                  <p className="mt-1 text-3xl font-black text-orange-300">
                    {slowBurnTicket ? <AnimatedNumber value={slowBurnTicket.ageDays} suffix="d" /> : '—'}
                  </p>
                  <p className="mt-1 truncate text-xs text-slate-400">{slowBurnTicket?.key || 'None'}</p>
                </div>
                <div
                  className="anim-pop rounded-2xl border border-white/10 bg-white/[0.04] p-4"
                  style={{ animationDelay: '300ms' }}
                >
                  <p className="text-xs text-slate-400">Most Commented</p>
                  <p className="mt-1 text-3xl font-black text-fuchsia-300">
                    <AnimatedNumber
                      value={stats.mostCommented ? stats.mostCommented.commentCount : stats.totalComments}
                    />
                  </p>
                  <p className="mt-1 truncate text-xs text-slate-400">
                    {stats.mostCommented ? stats.mostCommented.key : 'Total comments'}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid gap-3.5 sm:grid-cols-3">
                <div
                  className="anim-reveal rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                  style={{ animationDelay: '340ms' }}
                >
                  <p className="text-xs text-slate-400">Median Close Speed</p>
                  <p className="mt-1 text-lg font-bold text-white">
                    {stats.medianDaysToClose !== null ? `${stats.medianDaysToClose} days` : '—'}
                  </p>
                </div>
                <div
                  className="anim-reveal rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                  style={{ animationDelay: '390ms' }}
                >
                  <p className="text-xs text-slate-400">Peak Month</p>
                  <p className="mt-1 text-lg font-bold text-white">
                    {stats.peakMonth ? stats.peakMonth.fullLabel : '—'}
                  </p>
                </div>
                <div
                  className="anim-reveal rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                  style={{ animationDelay: '440ms' }}
                >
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
                    onClick={() => {
                      setAutoPlay(true);
                      transitionTo(0, 'banter', 'backward');
                    }}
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
            </>
          )}
        </div>
      </main>

      {/* Bottom Prev / Next Navigation */}
      <footer className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between px-4 pb-6 sm:px-6">
        <button
          type="button"
          onClick={goBackward}
          disabled={slideIndex === 0 && phase === 'banter'}
          className="inline-flex items-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10 disabled:opacity-35"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Previous
        </button>

        <span aria-live="polite" className="text-xs font-medium text-slate-300">
          {slideIndex + 1} / {totalSlides} &bull;{' '}
          {phase === 'banter' ? `${SLIDE_NAMES[slideIndex]} Intro` : SLIDE_NAMES[slideIndex]}
        </span>

        <button
          type="button"
          onClick={goForward}
          disabled={slideIndex === totalSlides - 1 && phase === 'reveal'}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-white px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-slate-200 disabled:opacity-35"
        >
          {phase === 'banter' ? 'Reveal' : 'Next'}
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
