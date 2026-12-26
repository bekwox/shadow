/**
 * Procedural Web Audio synthesizer for Shadow Legends: The Last Warrior.
 * Separate live GainNode buses for background music and combat sound effects,
 * with distinct Menu, Fight, and Boss themes, cinematic Boss Intro sting,
 * metallic blade clashes, taiko percussion, and smooth mute/pause ducking.
 */

export type MusicMode =
  | 'menu'
  | 'fight'
  | 'boss'
  | 'boss_zen'
  | 'boss_fire'
  | 'boss_frost'
  | 'boss_war'
  | 'boss_void';

const MENU_ZEN_TRACK_URL =
  '/assets/aistudio/Your_Dream_Music_Place_-_Relaxing_Japanese_Zen_Music_19bd26a8.mp3';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private paused = false;
  private musicVolume = 0.7;
  private sfxVolume = 0.85;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicActive = false;
  private musicIntensity: MusicMode = 'menu';
  private menuAudio: HTMLAudioElement | null = null;
  private menuAudioFailed = false;

  private syncGains(): void {
    const musicTarget = this.muted ? 0 : this.musicVolume * (this.paused ? 0.28 : 1);
    if (this.menuAudio) {
      this.menuAudio.volume = Math.max(0, Math.min(1, musicTarget));
    }
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const sfxTarget = this.muted ? 0 : this.sfxVolume;
    if (this.musicGain) {
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(musicTarget, now, 0.045);
    }
    if (this.sfxGain) {
      this.sfxGain.gain.cancelScheduledValues(now);
      this.sfxGain.gain.setTargetAtTime(sfxTarget, now, 0.025);
    }
  }

  private ensureMenuAudio(): HTMLAudioElement | null {
    if (this.menuAudioFailed || typeof window === 'undefined' || typeof Audio === 'undefined') {
      return null;
    }
    if (!this.menuAudio) {
      const audio = new Audio(MENU_ZEN_TRACK_URL);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = this.muted ? 0 : Math.max(0, Math.min(1, this.musicVolume * (this.paused ? 0.28 : 1)));
      audio.onerror = () => {
        // Do not retry broken audio URL in a loop; fall back cleanly to procedural Zen synth
        this.menuAudioFailed = true;
        this.menuAudio = null;
        if (this.musicActive && this.musicIntensity === 'menu' && !this.muted && this.musicVolume > 0 && this.ctx) {
          this.startMusicLoop();
        }
      };
      this.menuAudio = audio;
    }
    return this.menuAudio;
  }

  private startMenuTrack(): boolean {
    const audio = this.ensureMenuAudio();
    if (!audio) return false;
    const target = this.muted ? 0 : this.musicVolume * (this.paused ? 0.28 : 1);
    audio.volume = Math.max(0, Math.min(1, target));
    if (audio.paused) {
      audio.play().catch(() => {
        // Autoplay blocked until next user gesture; unlock() will retry
      });
    }
    return true;
  }

  private pauseMenuTrack(): void {
    if (this.menuAudio && !this.menuAudio.paused) {
      this.menuAudio.pause();
    }
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    this.syncGains();
    if (mute) {
      this.stopMusic();
    } else if (this.musicActive) {
      if (this.musicIntensity === 'menu' && this.musicVolume > 0 && this.startMenuTrack()) {
        return;
      }
      if (this.ctx) {
        this.startMusicLoop();
      }
    }
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    this.syncGains();
  }

  public setMusicVolume(volume: number): void {
    this.musicVolume = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0.7));
    this.syncGains();
    if (this.musicVolume > 0 && !this.muted && this.musicActive) {
      if (this.musicIntensity === 'menu') {
        if (this.startMenuTrack()) return;
      }
      if (this.ctx && this.musicTimer === null) {
        this.startMusicLoop();
      }
    } else if (this.musicVolume <= 0.001) {
      this.pauseMenuTrack();
    }
  }

  public setSfxVolume(volume: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0.85));
    this.syncGains();
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.muted ? 0 : this.musicVolume * (this.paused ? 0.28 : 1);
      this.musicGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.muted ? 0 : this.sfxVolume;
      this.sfxGain.connect(this.ctx.destination);

      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.musicActive && !this.muted && this.musicVolume > 0) {
      if (this.musicIntensity === 'menu' && this.startMenuTrack()) {
        this.stopProceduralTimer();
        return;
      }
      if (this.musicTimer === null) {
        this.startMusicLoop();
      }
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 1.8;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private readySfx(): { ctx: AudioContext; out: AudioNode } | null {
    if (this.muted || this.sfxVolume <= 0.001) return null;
    if (!this.ctx || !this.sfxGain) return null;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return { ctx: this.ctx, out: this.sfxGain };
  }

  private readyMusic(): { ctx: AudioContext; out: AudioNode } | null {
    if (this.muted || this.musicVolume <= 0.001) return null;
    if (!this.ctx || !this.musicGain) return null;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return { ctx: this.ctx, out: this.musicGain };
  }

  public setMusicMode(mode: MusicMode): void {
    const changed = this.musicIntensity !== mode;
    this.musicIntensity = mode;
    this.musicActive = true;
    if (changed) this.musicStep = 0;

    if (this.muted || this.musicVolume <= 0.001) {
      this.stopMusic();
      return;
    }

    if (mode === 'menu') {
      this.stopProceduralTimer();
      if (this.startMenuTrack()) return;
    } else {
      this.pauseMenuTrack();
    }

    if (this.ctx && (changed || this.musicTimer === null)) {
      this.startMusicLoop();
    }
  }

  public getMusicMode(): MusicMode {
    return this.musicIntensity;
  }

  private stopProceduralTimer(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public stopMusic(): void {
    this.stopProceduralTimer();
    this.pauseMenuTrack();
  }

  private playTaiko(ctx: AudioContext, out: AudioNode, now: number, freqStart: number, amp: number, dur = 0.24): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + dur * 0.78);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(amp, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + dur + 0.02);

    if (this.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(620, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(amp * 0.2, now);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.06);
      n.connect(f);
      f.connect(ng);
      ng.connect(out);
      n.start(now);
      n.stop(now + 0.07);
    }
  }

  /**
   * Original Shakuhachi-inspired bamboo flute with gentle breath onset,
   * subtle pitch scoop, warm tone, and expressive vibrato.
   */
  private playShakuhachi(
    ctx: AudioContext,
    out: AudioNode,
    now: number,
    freq: number,
    amp: number,
    dur = 1.45
  ): void {
    const osc = ctx.createOscillator();
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    // Classic Japanese upward scoop into target pitch
    osc.frequency.setValueAtTime(freq * 0.945, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.14);

    vib.type = 'sine';
    vib.frequency.setValueAtTime(4.6, now);
    vibGain.gain.setValueAtTime(0.001, now);
    vibGain.gain.linearRampToValueAtTime(freq * 0.011, now + 0.35);
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    filter.type = 'bandpass';
    filter.Q.setValueAtTime(1.6, now);
    filter.frequency.setValueAtTime(freq * 1.45, now);

    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(amp, now + 0.18);
    gain.gain.setValueAtTime(amp * 0.88, now + dur * 0.62);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    osc.start(now);
    vib.start(now);
    osc.stop(now + dur + 0.04);
    vib.stop(now + dur + 0.04);

    // Subtle airy bamboo breath layer
    if (this.noiseBuffer) {
      const breath = ctx.createBufferSource();
      breath.buffer = this.noiseBuffer;
      const bf = ctx.createBiquadFilter();
      bf.type = 'bandpass';
      bf.Q.setValueAtTime(5.2, now);
      bf.frequency.setValueAtTime(freq * 2.0, now);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0006, now);
      bg.gain.linearRampToValueAtTime(amp * 0.16, now + 0.12);
      bg.gain.exponentialRampToValueAtTime(0.0005, now + Math.min(dur, 1.3));
      breath.connect(bf);
      bf.connect(bg);
      bg.connect(out);
      breath.start(now);
      breath.stop(now + Math.min(dur, 1.35));
    }
  }

  /**
   * Gentle Japanese temple rin bell with shimmering inharmonic overtones.
   */
  private playTempleBell(ctx: AudioContext, out: AudioNode, now: number, baseFreq = 587.33, amp = 0.026, dur = 2.6): void {
    [1, 2.756, 5.404].forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * ratio, now);
      gain.gain.setValueAtTime(0.0008, now);
      gain.gain.linearRampToValueAtTime(amp / (idx * 1.45 + 1), now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0004, now + dur / (idx * 0.45 + 1));
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    });
  }

  /**
   * Soft bamboo garden clack (shishi-odoshi) for authentic zen ambiance.
   */
  private playBambooClack(ctx: AudioContext, out: AudioNode, now: number, amp = 0.025): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.048);
    gain.gain.setValueAtTime(amp, now);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.075);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  private playKotoPluck(
    ctx: AudioContext,
    out: AudioNode,
    now: number,
    freq: number,
    amp: number,
    cutoffStart = 1850,
    dur = 0.56
  ): void {
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 1.008, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.04);
    osc2.frequency.setValueAtTime(freq * 1.002, now);
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(2.6, now);
    filter.frequency.setValueAtTime(cutoffStart, now);
    filter.frequency.exponentialRampToValueAtTime(310, now + dur * 0.85);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(amp, now + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + dur);
    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + dur + 0.02);
    osc2.stop(now + dur + 0.02);
  }

  private startMusicLoop(): void {
    this.stopProceduralTimer();
    const mode = this.musicIntensity;
    if (mode === 'menu' && this.startMenuTrack()) {
      return;
    }
    this.pauseMenuTrack();
    const isBoss = mode.startsWith('boss');

    // Original Japanese scales:
    // Menu (D Yo/Hirajoshi Zen): D4, E4, G4, A4, B4, D5
    const kotoMenu = [
      293.66, 0, 440.0, 0, 392.0, 0, 329.63, 0,
      293.66, 0, 261.63, 0, 329.63, 0, 440.0, 0,
    ];
    const fluteMenu = [
      587.33, 0, 0, 0, 0, 0, 493.88, 0,
      440.0, 0, 0, 0, 392.0, 0, 0, 0,
    ];

    // Battle (D Hirajoshi instrumental pulse)
    const kotoFight = [
      293.66, 0, 329.63, 349.23, 440.0, 0, 349.23, 329.63,
      293.66, 0, 466.16, 440.0, 349.23, 329.63, 293.66, 233.08,
    ];
    const fluteFight = [
      587.33, 0, 0, 0, 698.46, 0, 0, 0,
      659.25, 0, 0, 0, 440.0, 0, 0, 0,
    ];

    // Boss Themes (unique scale transposition & motif per boss flavor!)
    const transpose =
      mode === 'boss_fire' ? 1.122 : // E minor/In-Sen fiery
      mode === 'boss_frost' ? 1.26 : // F# crystalline Hirajoshi
      mode === 'boss_zen' ? 0.891 :  // C serene-dark monastery
      mode === 'boss_void' ? 0.841 : // B abyssal tritone
      1.0;

    const kotoBoss = [
      293.66, 311.13, 0, 440.0, 466.16, 440.0, 349.23, 311.13,
      293.66, 349.23, 466.16, 587.33, 466.16, 440.0, 311.13, 293.66,
    ].map((f) => f * transpose);
    const fluteBoss = [
      587.33, 0, 0, 0, 622.25, 0, 0, 0,
      880.0, 0, 0, 0, 698.46, 0, 622.25, 0,
    ].map((f) => f * transpose);

    const bassZen = [73.42, 73.42, 65.41, 55.0, 73.42, 87.31, 65.41, 73.42];
    const bassBoss = [73.42, 77.78, 73.42, 58.27, 65.41, 77.78, 87.31, 73.42].map((f) => f * transpose);

    const stepMs =
      mode === 'boss_void' || mode === 'boss_fire' ? 205 :
      mode === 'boss_zen' ? 265 :
      isBoss ? 220 :
      mode === 'fight' ? 260 :
      540;

    this.musicTimer = window.setInterval(() => {
      const m = this.readyMusic();
      if (!m) return;
      const { ctx, out } = m;
      const now = ctx.currentTime;
      const idx = this.musicStep % 16;
      const bar = Math.floor(this.musicStep / 16) % 2;

      // Ambient bamboo forest wind bed (soft continuous zen breath)
      if (idx === 0 && this.noiseBuffer) {
        const w = ctx.createBufferSource();
        w.buffer = this.noiseBuffer;
        const wf = ctx.createBiquadFilter();
        wf.type = 'bandpass';
        wf.Q.setValueAtTime(1.5, now);
        wf.frequency.setValueAtTime(isBoss ? 380 : mode === 'menu' ? 290 : 340, now);
        wf.frequency.linearRampToValueAtTime(isBoss ? 200 : 540, now + 1.6);
        const wg = ctx.createGain();
        wg.gain.setValueAtTime(0.0008, now);
        wg.gain.linearRampToValueAtTime(mode === 'menu' ? 0.024 : 0.018, now + 0.55);
        wg.gain.exponentialRampToValueAtTime(0.0006, now + 1.72);
        w.connect(wf);
        wf.connect(wg);
        wg.connect(out);
        w.start(now);
        w.stop(now + 1.75);
      }

      // Traditional percussion (soft bamboo clack on Zen menu; taiko war cadence in combat/boss)
      if (mode === 'menu') {
        if (idx === 0) this.playTempleBell(ctx, out, now, bar === 0 ? 587.33 : 440.0, 0.028, 3.2);
        if (idx === 6 || idx === 14) this.playBambooClack(ctx, out, now, 0.018);
        if (idx === 8) this.playTaiko(ctx, out, now, 72, 0.045, 0.55);
      } else if (mode === 'fight') {
        if (idx === 0 || idx === 8) this.playTaiko(ctx, out, now, 96, 0.125, 0.28);
        else if (idx === 6 || idx === 14) this.playTaiko(ctx, out, now, 132, 0.07, 0.17);
        else if (idx === 4 || idx === 12) this.playBambooClack(ctx, out, now, 0.022);
      } else {
        if (idx === 0 || idx === 6 || idx === 8 || idx === 12) this.playTaiko(ctx, out, now, mode === 'boss_zen' ? 84 : 92, 0.155, 0.26);
        else if (idx === 3 || idx === 10 || idx === 14 || idx === 15) this.playTaiko(ctx, out, now, 140, 0.085, 0.15);
        if (idx === 0 && bar === 0) this.playTempleBell(ctx, out, now, 293.66 * transpose, 0.032, 2.5);
      }

      // Deep resonant bass bed
      if (idx % 4 === 0) {
        const bassArr = isBoss ? bassBoss : bassZen;
        const note = bassArr[Math.floor(this.musicStep / 4) % bassArr.length];
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = isBoss ? 'sawtooth' : 'sine';
        osc.frequency.setValueAtTime(note, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(isBoss ? 310 : 210, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(isBoss ? 0.068 : mode === 'fight' ? 0.058 : 0.042, now + 0.09);
        gain.gain.exponentialRampToValueAtTime(0.0007, now + (isBoss ? 0.85 : 1.55));
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(now);
        osc.stop(now + 1.6);
      }

      // Plucked Koto arpeggio / melody
      const kotoFreq = isBoss ? kotoBoss[idx] : mode === 'fight' ? kotoFight[idx] : kotoMenu[idx];
      if (kotoFreq > 0) {
        this.playKotoPluck(
          ctx,
          out,
          now,
          kotoFreq,
          isBoss ? 0.042 : mode === 'fight' ? 0.036 : 0.032,
          isBoss ? 2250 : mode === 'fight' ? 1750 : 1450,
          mode === 'menu' ? 0.92 : isBoss ? 0.34 : 0.44
        );
      }

      // Expressive Shakuhachi bamboo flute melody
      const fluteFreq = isBoss ? fluteBoss[idx] : mode === 'fight' ? fluteFight[idx] : fluteMenu[idx];
      if (fluteFreq > 0) {
        this.playShakuhachi(
          ctx,
          out,
          now,
          fluteFreq,
          mode === 'menu' ? 0.034 : isBoss ? 0.038 : 0.032,
          mode === 'menu' ? 2.2 : isBoss ? 1.1 : 1.25
        );
      }

      this.musicStep++;
    }, stepMs);
  }

  public playUiClick(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(290, now + 0.055);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playSwing(heavy = false): void {
    const s = this.readySfx();
    if (!s || !this.noiseBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(heavy ? 1.8 : 2.9, now);
    filter.frequency.setValueAtTime(heavy ? 420 : 880, now);
    filter.frequency.exponentialRampToValueAtTime(heavy ? 115 : 220, now + (heavy ? 0.25 : 0.14));

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(heavy ? 0.24 : 0.15, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.27 : 0.15));

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + (heavy ? 0.29 : 0.16));
  }

  public playHit(heavy = false): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;

    // Sub punch body
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 185 : 240, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 36 : 62, now + (heavy ? 0.24 : 0.13));
    gain.gain.setValueAtTime(heavy ? 0.4 : 0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.26 : 0.14));
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + (heavy ? 0.28 : 0.15));

    // Steel bite crack
    if (this.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const f = ctx.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.setValueAtTime(heavy ? 900 : 1450, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(heavy ? 0.24 : 0.15, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.14 : 0.08));
      n.connect(f);
      f.connect(ng);
      ng.connect(out);
      n.start(now);
      n.stop(now + 0.16);
    }
  }

  public playBlock(perfect = false): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;

    const freqs = perfect ? [980, 1520, 2240, 3120] : [640, 1020];
    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * (perfect ? 0.88 : 0.72), now + (perfect ? 0.46 : 0.15));
      gain.gain.setValueAtTime((perfect ? 0.12 : 0.085) / (i === 3 ? 2 : 1), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (perfect ? 0.48 : 0.17));
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + (perfect ? 0.5 : 0.19));
    });
  }

  public playSwordClash(): void {
    this.playBlock(true);
  }

  public playJump(): void {
    const s = this.readySfx();
    if (!s || !this.noiseBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(240, now);
    filter.frequency.exponentialRampToValueAtTime(560, now + 0.12);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + 0.15);
  }

  public playLand(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.1);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playSpecial(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(130, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(86, now + 0.58);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(3.2, now);
    filter.frequency.setValueAtTime(2100, now);
    filter.frequency.exponentialRampToValueAtTime(260, now + 0.58);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.64);

    if (this.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const nf = ctx.createBiquadFilter();
      nf.type = 'bandpass';
      nf.frequency.setValueAtTime(1100, now + 0.04);
      nf.frequency.exponentialRampToValueAtTime(180, now + 0.55);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.18, now + 0.04);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
      n.connect(nf);
      nf.connect(ng);
      ng.connect(out);
      n.start(now + 0.04);
      n.stop(now + 0.58);
    }
  }

  public playGong(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    [130.81, 196.0, 261.63, 392.0, 523.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.955, now + 1.45);
      gain.gain.setValueAtTime(0.15 / (i + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.55);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 1.6);
    });
  }

  /**
   * Dramatic cinematic Boss Entrance audio cue:
   * Sub-bass drop + war gong + metallic unsheathe shimmer.
   */
  public playBossIntro(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;

    // Massive war-taiko sub boom
    this.playTaiko(ctx, out, now, 118, 0.36, 0.85);
    this.playTaiko(ctx, out, now + 0.42, 92, 0.28, 0.65);

    // Dark brassy chord drone (D + Eb + A minor tension)
    [73.42, 110.0, 146.83, 155.56].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(680, now);
      filter.frequency.exponentialRampToValueAtTime(190, now + 2.1);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(i === 3 ? 0.045 : 0.068, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0006, now + 2.2);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 2.25);
    });

    // Metallic katana unsheathe ring
    const shing = ctx.createOscillator();
    const sg = ctx.createGain();
    shing.type = 'triangle';
    shing.frequency.setValueAtTime(1650, now + 0.18);
    shing.frequency.exponentialRampToValueAtTime(3420, now + 0.56);
    sg.gain.setValueAtTime(0.001, now + 0.18);
    sg.gain.linearRampToValueAtTime(0.065, now + 0.24);
    sg.gain.exponentialRampToValueAtTime(0.0006, now + 0.92);
    shing.connect(sg);
    sg.connect(out);
    shing.start(now + 0.18);
    shing.stop(now + 0.96);
  }

  public playVictory(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    const notes = [293.66, 369.99, 440.0, 587.33, 739.99];
    notes.forEach((f, idx) => {
      const start = now + idx * 0.13;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx >= 3 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(0.13, start);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 1.25);
      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + 1.3);
    });
    this.playTaiko(ctx, out, now, 110, 0.2, 0.55);
  }

  public playDefeat(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    const notes = [220.0, 196.0, 164.81, 110.0];
    notes.forEach((f, idx) => {
      const start = now + idx * 0.2;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(480, start);
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(0.09, start);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 1.1);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + 1.15);
    });
  }

  public playDodge(): void {
    const s = this.readySfx();
    if (!s || !this.noiseBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + 0.19);
    filter.Q.value = 1.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + 0.24);
  }

  public playTransform(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    // Deep awakened sub boom
    this.playTaiko(ctx, out, now, 72, 0.34, 0.85);
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(58, now);
    sub.frequency.exponentialRampToValueAtTime(146.8, now + 0.45);
    const sf = ctx.createBiquadFilter();
    sf.type = 'lowpass';
    sf.frequency.setValueAtTime(420, now);
    sf.frequency.exponentialRampToValueAtTime(1800, now + 0.42);
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(0.18, now + 0.06);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
    sub.connect(sf);
    sf.connect(sg);
    sg.connect(out);
    sub.start(now);
    sub.stop(now + 0.8);
    // Shimmering spirit harmonic chord
    [293.66, 440, 587.33, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, now + 0.7);
      g.gain.setValueAtTime(0.001, now + idx * 0.045);
      g.gain.linearRampToValueAtTime(0.08, now + idx * 0.045 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.85);
      osc.connect(g);
      g.connect(out);
      osc.start(now + idx * 0.045);
      osc.stop(now + 0.88);
    });
  }

  public playComboTier(hits: number): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    const base = hits >= 10 ? 784 : hits >= 8 ? 659.25 : hits >= 6 ? 587.33 : 493.88;
    [base, base * 1.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.095, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.28);
      osc.connect(g);
      g.connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.3);
    });
  }
}

export const soundEngine = new SoundEngine();
