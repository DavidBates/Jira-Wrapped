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

class WrappedAudioEngine {
  private ctx: AudioContext | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private customObjectUrl: string | null = null;
  private synthTimer: number | null = null;
  private synthMaster: GainNode | null = null;
  private playing = false;
  private mode: 'none' | 'file' | 'synth' = 'none';
  private step = 0;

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

  private async hasHostedTrack(trackUrl: string): Promise<boolean> {
    try {
      const res = await fetch(trackUrl, { method: 'HEAD' });
      const contentType = res.headers.get('content-type') || '';
      return res.ok && (contentType.startsWith('audio/') || contentType.includes('octet-stream'));
    } catch {
      return false;
    }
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
  }

  async startMusic(trackUrl?: string): Promise<'file' | 'synth' | 'blocked'> {
    this.stopMusic();
    this.playing = true;

    if (this.customObjectUrl && !trackUrl) {
      return this.playAudioUrl(this.customObjectUrl);
    }

    const targetUrl = trackUrl || TRACK_CATALOG[0].url;
    if (await this.hasHostedTrack(targetUrl)) {
      return this.playAudioUrl(targetUrl);
    }

    this.startSynthLoop();
    return 'synth';
  }

  async loadCustomFile(file: File): Promise<void> {
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
    }
    this.customObjectUrl = URL.createObjectURL(file);
    await this.startMusic();
  }

  private async playAudioUrl(src: string): Promise<'file' | 'synth' | 'blocked'> {
    const audio = new Audio(src);
    audio.loop = true;
    audio.volume = 0.45;
    this.audioEl = audio;
    this.mode = 'file';
    try {
      await audio.play();
      return 'file';
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      this.audioEl = null;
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

  stopMusic(): void {
    this.playing = false;
    this.mode = 'none';
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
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

  playSlideCue(isFinale = false): void {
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
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
      this.customObjectUrl = null;
    }
  }
}

export const audioEngine = new WrappedAudioEngine();
