/**
 * All music and sound effects are synthesised with the Web Audio API: there are no audio files.
 * Every method is a no-op until `unlock()` has run inside a user gesture (browser autoplay rules),
 * and where Web Audio is missing (tests).
 */

export type Mood = 'title' | 'practice' | 'rush' | 'panic';

const TEMPO: Record<Mood, number> = { title: 108, practice: 120, rush: 144, panic: 164 };
const MUSIC_VOLUME = 0.34;
const SFX_VOLUME = 0.9;

const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);

// A 16-bar tune in C major (an A section, then a brighter B section), in eighth notes. 0 is a rest.
// prettier-ignore
const MELODY = [
  76, 0, 79, 0, 76, 72, 74, 76,
  74, 0, 71, 0, 74, 0, 79, 0,
  72, 0, 76, 0, 81, 79, 76, 72,
  69, 0, 72, 0, 77, 0, 76, 74,
  76, 0, 79, 0, 84, 0, 79, 76,
  74, 79, 83, 0, 81, 79, 74, 0,
  77, 0, 81, 0, 79, 0, 83, 0,
  84, 0, 79, 0, 72, 0, 67, 72,
  // B section
  81, 0, 77, 0, 81, 84, 81, 77,
  79, 0, 74, 0, 79, 83, 79, 74,
  76, 79, 83, 0, 79, 0, 76, 0,
  81, 0, 0, 79, 76, 0, 72, 0,
  77, 81, 84, 0, 81, 0, 77, 0,
  79, 83, 86, 0, 83, 0, 79, 0,
  84, 0, 79, 76, 79, 0, 84, 0,
  88, 0, 84, 0, 79, 84, 0, 0,
];

interface Chord {
  bass: number;
  notes: number[];
}
const C: Chord = { bass: 48, notes: [60, 64, 67] };
const G: Chord = { bass: 43, notes: [59, 62, 67] };
const Am: Chord = { bass: 45, notes: [60, 64, 69] };
const F: Chord = { bass: 41, notes: [60, 65, 69] };
const Em: Chord = { bass: 40, notes: [59, 64, 67] };
/** Two chords per bar (one per half bar). */
// prettier-ignore
const CHORDS: Chord[] = [
  C, C, G, G, Am, Am, F, F, C, C, G, G, F, G, C, C,
  F, F, G, G, Em, Em, Am, Am, F, F, G, G, C, C, C, G,
];

interface ToneOptions {
  freq: number;
  t: number;
  dur: number;
  gain: number;
  type?: OscillatorType;
  attack?: number;
  slideTo?: number;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private analyser: AnalyserNode | null = null;

  private musicOn = true;
  private sfxOn = true;
  private mood: Mood = 'title';
  private timer: ReturnType<typeof setInterval> | null = null;
  private step = 0;
  private loops = 0;
  private nextTime = 0;

  /** Call from a click or key press. Creates the audio context and starts the music. */
  unlock(): void {
    if (!this.ctx) {
      const AC: typeof AudioContext | undefined =
        typeof window === 'undefined'
          ? undefined
          : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext);
      if (!AC) return;
      const ctx = new AC();
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.ratio.value = 6;
      const master = ctx.createGain();
      master.gain.value = 0.8;
      this.analyser = ctx.createAnalyser();
      master.connect(limiter).connect(this.analyser).connect(ctx.destination);

      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = this.musicOn ? MUSIC_VOLUME : 0;
      this.musicBus.connect(master);
      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = this.sfxOn ? SFX_VOLUME : 0;
      this.sfxBus.connect(master);

      const length = ctx.sampleRate;
      this.noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      this.ctx = ctx;
    }
    // 'interrupted' is what iOS reports after a phone call or a switch to another app.
    if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
    this.syncLoop();
  }

  configure(settings: { music: boolean; sfx: boolean }): void {
    this.musicOn = settings.music;
    this.sfxOn = settings.sfx;
    if (this.ctx && this.musicBus && this.sfxBus) {
      const t = this.ctx.currentTime;
      this.musicBus.gain.setTargetAtTime(this.musicOn ? MUSIC_VOLUME : 0, t, 0.05);
      this.sfxBus.gain.setTargetAtTime(this.sfxOn ? SFX_VOLUME : 0, t, 0.02);
    }
    this.syncLoop();
  }

  /** Silence everything while the app is in the background, and pick up again when it comes back. */
  setBackgrounded(hidden: boolean): void {
    if (!this.ctx) return;
    if (hidden) void this.ctx.suspend().catch(() => {});
    else void this.ctx.resume().catch(() => {});
  }

  /** The music speeds up for rush hour, and again for the last ten seconds. */
  setMood(mood: Mood): void {
    this.mood = mood;
  }

  /** Peak level of the output right now (0–1). Used to check the mix by hand. */
  peak(): number {
    if (!this.analyser) return 0;
    const buf = new Float32Array(this.analyser.fftSize);
    this.analyser.getFloatTimeDomainData(buf);
    return buf.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  }

  get running(): boolean {
    return this.ctx?.state === 'running';
  }

  // ───────────────────────── music ─────────────────────────

  private syncLoop(): void {
    const shouldPlay = this.ctx !== null && this.musicOn;
    if (shouldPlay && this.timer === null) {
      this.nextTime = this.ctx!.currentTime + 0.06;
      this.timer = setInterval(() => this.schedule(), 25);
    } else if (!shouldPlay && this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    // If the tab was in the background, don't play a burst of catch-up notes.
    if (this.nextTime < ctx.currentTime - 0.2) this.nextTime = ctx.currentTime + 0.05;
    while (this.nextTime < ctx.currentTime + 0.12) {
      const stepDur = 60 / TEMPO[this.mood] / 2;
      const swing = this.step % 2 === 1 ? stepDur * 0.14 : 0;
      this.playStep(this.step, this.nextTime + swing, stepDur);
      this.nextTime += stepDur;
      this.step = (this.step + 1) % MELODY.length;
      if (this.step === 0) this.loops++;
    }
  }

  private playStep(i: number, t: number, stepDur: number): void {
    const pos = i % 8;
    const chord = CHORDS[Math.floor(i / 4)];
    const busy = this.mood === 'rush' || this.mood === 'panic';

    // Bouncing bass: root, octave hop, fifth, and a pickup into the next bar.
    if (pos === 0) this.music({ freq: midi(chord.bass), t, dur: 0.22, gain: 0.55, type: 'triangle' });
    if (busy && pos === 3) this.music({ freq: midi(chord.bass + 12), t, dur: 0.1, gain: 0.3, type: 'triangle' });
    if (pos === 4) this.music({ freq: midi(chord.bass + 7), t, dur: 0.2, gain: 0.45, type: 'triangle' });
    if (pos === 7) this.music({ freq: midi(chord.bass + 7), t, dur: 0.1, gain: 0.32, type: 'triangle' });

    // Plucked chord on beats 2 and 4; rush hour adds light off-beat chords.
    if (pos === 2 || pos === 6 || (busy && pos % 2 === 1)) {
      const g = pos % 2 === 1 ? 0.05 : 0.1;
      for (const n of chord.notes) this.music({ freq: midi(n), t, dur: 0.14, gain: g, type: 'square' });
    }

    // Marimba-style melody: a sine with a quiet octave on top.
    const note = MELODY[i];
    if (note) {
      const dur = Math.min(0.34, stepDur * 1.8);
      this.music({ freq: midi(note), t, dur, gain: 0.34, type: 'sine' });
      this.music({ freq: midi(note + 12), t, dur: dur * 0.5, gain: 0.08, type: 'triangle' });
    }

    // Every other time round, a sparkly arpeggio answers the tune.
    if (this.loops % 2 === 1 && pos % 2 === 1) {
      const n = chord.notes[(pos >> 1) % chord.notes.length] + 24;
      this.music({ freq: midi(n), t, dur: 0.1, gain: 0.05, type: 'triangle' });
    }

    // Drums: kick, clap, shaker.
    if (pos === 0 || pos === 4 || (busy && pos === 3)) {
      this.music({ freq: 150, slideTo: 48, t, dur: 0.14, gain: 0.7, type: 'sine' });
    }
    if (pos === 2 || pos === 6) this.noise(t, 0.09, 0.2, 'bandpass', 1800, this.musicBus);
    if (pos % 2 === 1 || busy) this.noise(t, 0.03, pos % 2 === 1 ? 0.1 : 0.045, 'highpass', 7000, this.musicBus);
    // A drum fill into each new section.
    if (i % 64 >= 60) this.noise(t, 0.07, 0.16 + (i % 4) * 0.03, 'bandpass', 900 + (i % 4) * 500, this.musicBus);
  }

  // ───────────────────────── sound effects ─────────────────────────

  /** Register key press. Each digit has its own pitch. */
  key(digit = 5): void {
    this.sfx({ freq: 520 + digit * 45, t: 0, dur: 0.05, gain: 0.12, type: 'square' });
  }

  back(): void {
    this.sfx({ freq: 300, slideTo: 200, t: 0, dur: 0.07, gain: 0.12, type: 'square' });
  }

  /** UI button click. */
  pop(): void {
    this.sfx({ freq: 420, slideTo: 840, t: 0, dur: 0.08, gain: 0.2, type: 'sine' });
  }

  /** A quick upward zip as the next customer hops in. */
  whoosh(): void {
    this.sfx({ freq: 300, slideTo: 1200, t: 0, dur: 0.12, gain: 0.07, type: 'triangle' });
  }

  /** Shop door bell as a customer walks up. */
  doorbell(): void {
    this.sfx({ freq: midi(88), t: 0, dur: 0.3, gain: 0.1, type: 'sine' });
    this.sfx({ freq: midi(84), t: 0.13, dur: 0.4, gain: 0.1, type: 'sine' });
  }

  /** The classic: drawer thunk, then two bright bells. */
  kaching(): void {
    this.noise(this.at(0), 0.05, 0.3, 'highpass', 5000, this.sfxBus);
    this.sfx({ freq: 130, slideTo: 60, t: 0.03, dur: 0.14, gain: 0.5, type: 'sine' });
    this.sfx({ freq: midi(96), t: 0.08, dur: 0.5, gain: 0.22, type: 'triangle' });
    this.sfx({ freq: midi(100), t: 0.08, dur: 0.5, gain: 0.18, type: 'triangle' });
    this.sfx({ freq: midi(103), t: 0.19, dur: 0.7, gain: 0.2, type: 'triangle' });
    this.sfx({ freq: midi(108), t: 0.19, dur: 0.7, gain: 0.1, type: 'sine' });
  }

  /** Coins dropping one after another as the change is handed over. */
  coins(count: number): void {
    for (let i = 0; i < Math.min(count, 8); i++) {
      this.sfx({ freq: 1900 + ((i * 370) % 900), t: 0.3 + i * 0.07, dur: 0.12, gain: 0.1, type: 'sine' });
    }
  }

  /** A friendly "uh-oh", not a punishment. */
  wrong(): void {
    this.sfx({ freq: midi(63), t: 0, dur: 0.16, gain: 0.22, type: 'triangle' });
    this.sfx({ freq: midi(58), t: 0.15, dur: 0.26, gain: 0.22, type: 'triangle' });
    this.sfx({ freq: midi(51), t: 0.15, dur: 0.26, gain: 0.14, type: 'square' });
  }

  /** Retry was right: a small two-note "there you go". */
  okay(): void {
    this.sfx({ freq: midi(79), t: 0, dur: 0.14, gain: 0.2, type: 'triangle' });
    this.sfx({ freq: midi(84), t: 0.11, dur: 0.3, gain: 0.2, type: 'triangle' });
  }

  /** Streak milestone: quick rising sparkle. */
  streak(level: number): void {
    const start = 84 + Math.min(level, 3) * 2;
    [0, 4, 7, 12].forEach((n, i) => this.sfx({ freq: midi(start + n), t: 0.25 + i * 0.06, dur: 0.2, gain: 0.14, type: 'sine' }));
  }

  levelUp(): void {
    [72, 76, 79, 84, 88].forEach((n, i) => this.sfx({ freq: midi(n), t: 0.35 + i * 0.09, dur: 0.3, gain: 0.2, type: 'triangle' }));
    [84, 88, 91].forEach((n) => this.sfx({ freq: midi(n), t: 0.85, dur: 0.8, gain: 0.12, type: 'sine' }));
  }

  /** Clock tick for the last ten seconds. */
  tick(): void {
    this.sfx({ freq: 1500, t: 0, dur: 0.04, gain: 0.25, type: 'square' });
    this.sfx({ freq: 900, t: 0.04, dur: 0.05, gain: 0.12, type: 'square' });
  }

  /** 3… 2… 1… (n > 0) and GO! (n === 0). */
  countdown(n: number): void {
    if (n > 0) this.sfx({ freq: midi(72), t: 0, dur: 0.16, gain: 0.25, type: 'square' });
    else {
      this.sfx({ freq: midi(84), t: 0, dur: 0.5, gain: 0.25, type: 'square' });
      this.sfx({ freq: midi(88), t: 0, dur: 0.5, gain: 0.15, type: 'square' });
    }
  }

  /** Closing-time bell. */
  timeUp(): void {
    [0, 0.14, 0.28].forEach((d) => this.sfx({ freq: midi(91), t: d, dur: 0.12, gain: 0.25, type: 'triangle' }));
    this.sfx({ freq: midi(84), t: 0.44, dur: 0.9, gain: 0.25, type: 'triangle' });
  }

  /** Ta-da for a new high score. */
  fanfare(): void {
    const tune: [number, number, number][] = [
      [67, 0, 0.14],
      [72, 0.14, 0.14],
      [76, 0.28, 0.14],
      [79, 0.42, 0.3],
      [76, 0.74, 0.12],
      [84, 0.88, 0.9],
    ];
    for (const [n, t, dur] of tune) {
      this.sfx({ freq: midi(n), t: 0.9 + t, dur, gain: 0.2, type: 'square' });
      this.sfx({ freq: midi(n - 12), t: 0.9 + t, dur, gain: 0.12, type: 'triangle' });
    }
  }

  /** One per star on the results screen. */
  star(index: number): void {
    this.sfx({ freq: midi(84 + index * 4), t: 0, dur: 0.35, gain: 0.2, type: 'triangle' });
    this.sfx({ freq: midi(96 + index * 4), t: 0.02, dur: 0.25, gain: 0.08, type: 'sine' });
  }

  // ───────────────────────── plumbing ─────────────────────────

  private at(offset: number): number {
    return (this.ctx?.currentTime ?? 0) + offset;
  }

  private music(o: ToneOptions): void {
    this.tone(o, this.musicBus);
  }

  /** `t` is an offset from now. */
  private sfx(o: ToneOptions): void {
    if (!this.ctx || !this.sfxOn) return;
    this.tone({ ...o, t: this.at(o.t) }, this.sfxBus);
  }

  private tone(o: ToneOptions, bus: GainNode | null): void {
    const ctx = this.ctx;
    if (!ctx || !bus || ctx.state !== 'running') return;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = o.type ?? 'sine';
    osc.frequency.setValueAtTime(o.freq, o.t);
    if (o.slideTo) osc.frequency.exponentialRampToValueAtTime(o.slideTo, o.t + o.dur);
    env.gain.setValueAtTime(0.0001, o.t);
    env.gain.exponentialRampToValueAtTime(o.gain, o.t + (o.attack ?? 0.008));
    env.gain.exponentialRampToValueAtTime(0.0001, o.t + o.dur);
    osc.connect(env).connect(bus);
    osc.start(o.t);
    osc.stop(o.t + o.dur + 0.03);
  }

  private noise(
    t: number,
    dur: number,
    gain: number,
    filterType: BiquadFilterType,
    freq: number,
    bus: GainNode | null,
  ): void {
    const ctx = this.ctx;
    if (!ctx || !bus || !this.noiseBuffer || ctx.state !== 'running') return;
    if (bus === this.sfxBus && !this.sfxOn) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    const env = ctx.createGain();
    env.gain.setValueAtTime(gain, t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(env).connect(bus);
    src.start(t, Math.random() * 0.5, dur + 0.02);
  }
}

export const sound = new SoundEngine();

if (import.meta.env.DEV && typeof window !== 'undefined') {
  (window as unknown as { __sound: SoundEngine }).__sound = sound;
}
