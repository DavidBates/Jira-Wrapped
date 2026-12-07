export interface TrackInfo {
  id: string;
  title: string;
  url: string;
  vibe: string;
}

export const TRACK_CATALOG: TrackInfo[] = [
  {
    id: 'sprint-victory',
    title: 'Sprint Victory',
    url: '/audio/sprint-victory.mp3',
    vibe: 'Blitz & Velocity Closers',
  },
  {
    id: 'year-in-motion',
    title: 'Year In Motion',
    url: '/audio/year-in-motion.mp3',
    vibe: 'Dawn Patrol & Steady Shippers',
  },
  {
    id: 'midnight-relief',
    title: 'Midnight Relief',
    url: '/audio/midnight-relief.mp3',
    vibe: 'Incident Commanders & Bug Hunters',
  },
  {
    id: 'midnight-protocol',
    title: 'Midnight Protocol',
    url: '/audio/midnight-protocol.mp3',
    vibe: 'Twilight Shippers & Backlog Titans',
  },
  {
    id: 'afternoon-loop',
    title: 'Afternoon Loop',
    url: '/audio/afternoon-loop.mp3',
    vibe: 'Triage & Scope Sculptors',
  },
  {
    id: 'focused-in-the-dark',
    title: 'Focused in the Dark',
    url: '/audio/focused-in-the-dark.mp3',
    vibe: 'Deep Builders & Silent Specialists',
  },
  {
    id: 'gratitude-glow',
    title: 'Gratitude Glow',
    url: '/audio/gratitude-glow.mp3',
    vibe: 'Thread Architects & Connectors',
  },
  {
    id: 'year-end-glow',
    title: 'Year-End Glow',
    url: '/audio/year-end-glow.mp3',
    vibe: 'Cross-Project Nomads & Explorers',
  },
];

const PERSONA_TRACK_MAP: Record<string, string> = {
  blitz_closer: 'sprint-victory',
  velocity_closer: 'sprint-victory',
  dawn_patrol: 'year-in-motion',
  steady_shipper: 'year-in-motion',

  incident_commander: 'midnight-relief',
  bug_exterminator: 'midnight-relief',
  after_hours_maverick: 'midnight-protocol',
  backlog_titan: 'midnight-protocol',

  triage_orchestrator: 'afternoon-loop',
  scope_sculptor: 'afternoon-loop',
  deep_dive_builder: 'focused-in-the-dark',
  silent_assassin: 'focused-in-the-dark',
  selective_specialist: 'focused-in-the-dark',

  thread_architect: 'gratitude-glow',
  squad_connector: 'gratitude-glow',
  cross_project_nomad: 'year-end-glow',
  ghost: 'year-end-glow',
};

export function getTrackForPersona(personaId: string): TrackInfo {
  const trackId = PERSONA_TRACK_MAP[personaId] || 'year-end-glow';
  return TRACK_CATALOG.find((t) => t.id === trackId) || TRACK_CATALOG[0];
}

export type SfxKind =
  | 'banter'
  | 'reveal'
  | 'badge'
  | 'gasp'
  | 'cheer'
  | 'whoa'
  | 'wow'
  | 'why'
  | 'finale';

const SFX_URLS: Record<SfxKind, string> = {
  banter: '/audio/sfx/banter-pop.mp3',
  reveal: '/audio/sfx/reveal.mp3',
  badge: '/audio/sfx/badge-sparkle.mp3',
  gasp: '/audio/sfx/gasp.mp3',
  cheer: '/audio/sfx/cheer.mp3',
  whoa: '/audio/sfx/whoa.mp3',
  wow: '/audio/sfx/wow.mp3',
  why: '/audio/sfx/why.mp3',
  finale: '/audio/sfx/finale.mp3',
};

const TYPING_LOOPS = [
  '/audio/sfx/typing-loop-1.mp3',
  '/audio/sfx/typing-loop-2.mp3',
];

const BASE_MUSIC_VOLUME = 0.45;
const DUCKED_MUSIC_VOLUME = 0.14;

class WrappedAudioEngine {
  private ctx: AudioContext | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private activeSfxEl: HTMLAudioElement | null = null;
  private activeSfxSource: AudioBufferSourceNode | null = null;
  private sfxBuffers = new Map<string, AudioBuffer>();
  private preloadStarted = false;
  private typingEl: HTMLAudioElement | null = null;
  private typingLoopIndex = 0;
  private typingSessionId = 0;
  private duckTimer: number | null = null;
  private fadeTimer: number | null = null;
  private synthTimer: number | null = null;
  private synthMaster: GainNode | null = null;
  private playing = false;
  private mode: 'none' | 'file' | 'synth' = 'none';
  private currentUrl: string | null = null;
  private step = 0;
  private playSessionId = 0;

  isPlaying(): boolean {
    return this.playing;
  }

  getCurrentUrl(): string | null {
    return this.currentUrl;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  async unlock(): Promise<void> {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Ignore resume errors before user gesture
      }
    }
    this.preloadSfx();
  }

  preloadSfx(): void {
    if (this.preloadStarted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.preloadStarted = true;

    const allUrls = [...Object.values(SFX_URLS), ...TYPING_LOOPS];
    for (const url of allUrls) {
      void fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((buf) => (buf ? ctx.decodeAudioData(buf) : null))
        .then((decoded) => {
          if (decoded) this.sfxBuffers.set(url, decoded);
        })
        .catch(() => {
          // Fallback to HTMLAudioElement on demand
        });
    }
  }

  async startMusic(trackUrl?: string): Promise<'file' | 'synth' | 'blocked'> {
    this.stopMusic();
    const sessionId = this.playSessionId;
    this.playing = true;
    this.preloadSfx();

    const targetUrl = trackUrl || TRACK_CATALOG[0].url;
    return this.playAudioUrl(targetUrl, sessionId);
  }

  private async playAudioUrl(
    src: string,
    sessionId: number,
  ): Promise<'file' | 'synth' | 'blocked'> {
    const audio = new Audio(src);
    audio.loop = true;
    audio.volume = BASE_MUSIC_VOLUME;
    this.audioEl = audio;
    this.currentUrl = src;
    this.mode = 'file';
    try {
      await audio.play();
      if (sessionId !== this.playSessionId || !this.playing) {
        audio.pause();
        audio.currentTime = 0;
        audio.src = '';
        if (this.audioEl === audio) {
          this.audioEl = null;
          this.currentUrl = null;
        }
        return 'blocked';
      }
      return 'file';
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (this.audioEl === audio) {
        this.audioEl = null;
        this.currentUrl = null;
      }
      if (sessionId !== this.playSessionId || !this.playing) {
        return 'blocked';
      }
      if (name === 'NotAllowedError') {
        this.playing = false;
        this.mode = 'none';
        return 'blocked';
      }
      this.startSynthLoop();
      return 'synth';
    }
  }

  private startSynthLoop(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 0.6);
    master.connect(ctx.destination);
    this.synthMaster = master;
    this.mode = 'synth';
    this.step = 0;

    const chords = [
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 329.63],
      [164.81, 196.0, 246.94, 293.66],
      [220.0, 261.63, 329.63, 392.0],
    ];
    const arpNotes = [523.25, 659.25, 783.99, 659.25, 587.33, 659.25, 783.99, 880.0];

    const triggerStep = () => {
      if (!this.playing || !this.ctx || !this.synthMaster) return;
      const now = this.ctx.currentTime;
      const barStep = this.step % 16;
      const chord = chords[Math.floor(this.step / 16) % chords.length];

      if (barStep === 0 || barStep === 8) {
        for (const freq of chord) {
          const osc = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const env = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1100, now);
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.11, now + 0.12);
          env.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
          osc.connect(filter);
          filter.connect(env);
          env.connect(this.synthMaster);
          osc.start(now);
          osc.stop(now + 1.55);
        }
      }

      if (barStep % 4 === 0) {
        const bass = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        bass.type = 'sine';
        bass.frequency.setValueAtTime(chord[0] / 2, now);
        env.gain.setValueAtTime(0.001, now);
        env.gain.linearRampToValueAtTime(0.28, now + 0.03);
        env.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
        bass.connect(env);
        env.connect(this.synthMaster);
        bass.start(now);
        bass.stop(now + 0.38);
      }

      if (barStep % 2 === 0) {
        const note = arpNotes[(barStep / 2) % arpNotes.length];
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(note, now);
        env.gain.setValueAtTime(0.001, now);
        env.gain.linearRampToValueAtTime(0.06, now + 0.015);
        env.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(env);
        env.connect(this.synthMaster);
        osc.start(now);
        osc.stop(now + 0.24);
      }

      this.step += 1;
    };

    triggerStep();
    this.synthTimer = window.setInterval(triggerStep, 134);
  }

  private stopActiveSfx(): void {
    if (this.activeSfxSource) {
      try {
        this.activeSfxSource.stop();
        this.activeSfxSource.disconnect();
      } catch {
        // Ignore already-stopped source
      }
      this.activeSfxSource = null;
    }
    if (this.activeSfxEl) {
      this.activeSfxEl.pause();
      this.activeSfxEl.currentTime = 0;
      this.activeSfxEl.src = '';
      this.activeSfxEl = null;
    }
  }

  private clearDuckTimers(): void {
    if (this.duckTimer !== null) {
      window.clearTimeout(this.duckTimer);
      this.duckTimer = null;
    }
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  private duckMusic(holdMs: number): void {
    if (!this.playing) return;
    this.clearDuckTimers();

    if (this.audioEl) {
      this.audioEl.volume = DUCKED_MUSIC_VOLUME;
    }

    this.duckTimer = window.setTimeout(() => {
      this.duckTimer = null;
      if (!this.playing || !this.audioEl) return;

      const startVol = this.audioEl.volume;
      const steps = 12;
      let step = 0;
      this.fadeTimer = window.setInterval(() => {
        if (!this.playing || !this.audioEl) {
          this.clearDuckTimers();
          return;
        }
        step += 1;
        const t = Math.min(1, step / steps);
        this.audioEl.volume = Math.min(
          1,
          Math.max(0, startVol + (BASE_MUSIC_VOLUME - startVol) * t),
        );
        if (step >= steps) {
          this.clearDuckTimers();
        }
      }, 45);
    }, holdMs);
  }

  startTypingLoop(): void {
    if (!this.playing) return;
    this.stopTypingLoop();

    const sessionId = this.typingSessionId;
    const src = TYPING_LOOPS[this.typingLoopIndex % TYPING_LOOPS.length];
    this.typingLoopIndex = (this.typingLoopIndex + 1) % TYPING_LOOPS.length;

    const el = new Audio(src);
    el.loop = true;
    el.volume = 0.24;
    this.typingEl = el;

    void el
      .play()
      .then(() => {
        if (sessionId !== this.typingSessionId || !this.playing) {
          el.pause();
          el.currentTime = 0;
          el.src = '';
          if (this.typingEl === el) this.typingEl = null;
        }
      })
      .catch(() => {
        if (this.typingEl === el) this.typingEl = null;
      });
  }

  stopTypingLoop(): void {
    this.typingSessionId += 1;
    if (this.typingEl) {
      this.typingEl.pause();
      this.typingEl.currentTime = 0;
      this.typingEl.src = '';
      this.typingEl = null;
    }
  }

  stopMusic(): void {
    this.playSessionId += 1;
    this.playing = false;
    this.mode = 'none';
    this.currentUrl = null;
    this.clearDuckTimers();
    this.stopTypingLoop();
    this.stopActiveSfx();
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
      this.audioEl.src = '';
      this.audioEl = null;
    }
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
    if (this.synthMaster && this.ctx) {
      try {
        this.synthMaster.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      this.synthMaster = null;
    }
  }

  playSfx(kind: SfxKind): void {
    if (!this.playing) return;
    this.stopActiveSfx();

    const isBigReaction =
      kind === 'cheer' || kind === 'gasp' || kind === 'whoa' || kind === 'wow' || kind === 'why';

    if (kind === 'finale') {
      this.duckMusic(2200);
    } else if (isBigReaction) {
      this.duckMusic(1300);
    }

    const volume = kind === 'finale' ? 0.74 : isBigReaction ? 0.64 : 0.34;
    const sfxUrl = SFX_URLS[kind];

    // Prefer pre-decoded Web Audio buffer for sample-accurate zero-latency sync
    const buffer = this.sfxBuffers.get(sfxUrl);
    const ctx = this.ensureContext();
    if (buffer && ctx && ctx.state === 'running') {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer;
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      source.connect(gain);
      gain.connect(ctx.destination);
      this.activeSfxSource = source;
      source.onended = () => {
        if (this.activeSfxSource === source) {
          this.activeSfxSource = null;
        }
      };
      source.start(0);
      return;
    }

    const sfx = new Audio(sfxUrl);
    sfx.volume = volume;
    this.activeSfxEl = sfx;

    sfx.addEventListener('ended', () => {
      if (this.activeSfxEl === sfx) {
        this.activeSfxEl = null;
      }
    });

    void sfx.play().catch((err) => {
      if (this.activeSfxEl === sfx) {
        this.activeSfxEl = null;
      }
      const name = err instanceof Error ? err.name : '';
      if (name !== 'NotAllowedError') {
        this.playSynthCue(kind === 'finale' || kind === 'badge' || kind === 'cheer');
      }
    });
  }

  private playSynthCue(isFinale = false): void {
    if (!this.playing) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = isFinale ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 880.0];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      const start = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, start);
      env.gain.setValueAtTime(0.001, start);
      env.gain.linearRampToValueAtTime(0.07, start + 0.015);
      env.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(env);
      env.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  getMode(): 'none' | 'file' | 'synth' {
    return this.mode;
  }

  dispose(): void {
    this.stopMusic();
  }
}

export const audioEngine = new WrappedAudioEngine();
