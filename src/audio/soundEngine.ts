import { midiToFreq } from '../music/sargam';

export type SynthVoice = 'guitar' | 'keyboard' | 'harmonium';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private tanpuraNodes: {
    oscs: OscillatorNode[];
    lfo: OscillatorNode;
    master: GainNode;
  } | null = null;
  private tanpuraVolume = 0.16;

  private ensureContext(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /**
   * Plays an expressive synthesized note tailored to Guitar, Keyboard, or Harmonium.
   */
  playNote(midi: number, voice: SynthVoice = 'guitar', duration = 1.0, volume = 0.34) {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const freq = midiToFreq(midi);

    if (voice === 'guitar') {
      this.playGuitarPluck(ctx, freq, now, duration, volume);
    } else if (voice === 'harmonium') {
      this.playHarmoniumTone(ctx, freq, now, duration, volume);
    } else {
      this.playKeyboardTone(ctx, freq, now, duration, volume);
    }
  }

  /**
   * Plays a polyphonic Guitar strum or Keyboard block/arpeggio chord!
   */
  playChord(
    midis: number[],
    voice: SynthVoice = 'guitar',
    style: 'strum' | 'block' | 'arpeggio' = 'strum'
  ) {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const perNoteVol = Math.min(0.24, 0.56 / Math.max(1, midis.length));
    const spacing = style === 'strum' ? 0.042 : style === 'arpeggio' ? 0.16 : 0;

    midis.forEach((m, idx) => {
      const start = now + idx * spacing;
      const freq = midiToFreq(m);
      if (voice === 'guitar') {
        this.playGuitarPluck(ctx, freq, start, 1.55, perNoteVol);
      } else if (voice === 'harmonium') {
        this.playHarmoniumTone(ctx, freq, start, 1.5, perNoteVol);
      } else {
        this.playKeyboardTone(ctx, freq, start, 1.55, perNoteVol);
      }
    });
  }

  private playGuitarPluck(
    ctx: AudioContext,
    freq: number,
    now: number,
    duration: number,
    volume: number
  ) {
    const master = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(5200, freq * 8), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.9), now + duration * 0.85);
    filter.Q.value = 1.2;

    // Warm acoustic string harmonics: triangle fundamental + bright sawtooth pluck + subtle 2nd harmonic
    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(freq, now);

    const g1 = ctx.createGain();
    g1.gain.value = 0.72;
    const g2 = ctx.createGain();
    g2.gain.value = 0.28;

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(filter);
    g2.connect(filter);
    filter.connect(master);
    master.connect(ctx.destination);

    // Crisp guitar pluck ADSR
    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(volume, now + 0.009);
    master.gain.exponentialRampToValueAtTime(volume * 0.42, now + 0.16);
    master.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.04);
    osc2.stop(now + duration + 0.04);
  }

  private playKeyboardTone(
    ctx: AudioContext,
    freq: number,
    now: number,
    duration: number,
    volume: number
  ) {
    const master = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(6000, freq * 9), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(600, freq * 2.6), now + duration);

    // Studio Electric Piano / Warm Acoustic Piano hybrid
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 3, now);

    const g1 = ctx.createGain();
    g1.gain.value = 0.75;
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.24, now);
    g2.gain.exponentialRampToValueAtTime(0.03, now + duration * 0.6);
    const g3 = ctx.createGain();
    g3.gain.setValueAtTime(0.08, now);
    g3.gain.exponentialRampToValueAtTime(0.005, now + 0.2);

    osc1.connect(g1);
    osc2.connect(g2);
    osc3.connect(g3);
    g1.connect(filter);
    g2.connect(filter);
    g3.connect(filter);
    filter.connect(master);
    master.connect(ctx.destination);

    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(volume, now + 0.012);
    master.gain.exponentialRampToValueAtTime(volume * 0.55, now + 0.25);
    master.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc1.start(now);
    osc2.start(now);
    osc3.start(now);
    osc1.stop(now + duration + 0.04);
    osc2.stop(now + duration + 0.04);
    osc3.stop(now + duration + 0.04);
  }

  private playHarmoniumTone(
    ctx: AudioContext,
    freq: number,
    now: number,
    duration: number,
    volume: number
  ) {
    const master = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = Math.min(2800, freq * 4.5);

    // Classic Indian reed harmonium: dual slightly detuned sawtooth/triangle reeds
    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(freq * 1.003, now);

    const g1 = ctx.createGain();
    g1.gain.value = 0.28;
    const g2 = ctx.createGain();
    g2.gain.value = 0.22;

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(filter);
    g2.connect(filter);
    filter.connect(master);
    master.connect(ctx.destination);

    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(volume * 0.7, now + 0.05);
    master.gain.setValueAtTime(volume * 0.65, now + Math.max(0.1, duration - 0.12));
    master.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.04);
    osc2.stop(now + duration + 0.04);
  }

  /**
   * Warm synthesized Indian Tanpura Drone (Mandra Pa + Madhya Sa + warm shimmering overtones).
   */
  startTanpura(saMidi: number, volume = this.tanpuraVolume) {
    this.stopTanpura();
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    this.tanpuraVolume = volume;

    // Anchor Tanpura an octave lower than Madhya Sa for rich warm foundation
    const baseSaFreq = midiToFreq(saMidi - 12);
    const paFreq = midiToFreq(saMidi - 5); // Mandra Pa
    const midSaFreq = midiToFreq(saMidi);

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(volume, now + 0.6);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1150;
    filter.Q.value = 1.6;

    // Gentle Jawari shimmer LFO modulating filter cutoff
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.28;
    lfoGain.gain.value = 320;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const freqs = [
      { f: baseSaFreq, type: 'sawtooth' as OscillatorType, g: 0.22 },
      { f: baseSaFreq * 1.0018, type: 'triangle' as OscillatorType, g: 0.26 },
      { f: paFreq, type: 'triangle' as OscillatorType, g: 0.2 },
      { f: midSaFreq, type: 'sine' as OscillatorType, g: 0.22 },
    ];

    const oscs: OscillatorNode[] = [];
    freqs.forEach(({ f, type, g }) => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(f, now);
      const gain = ctx.createGain();
      gain.gain.value = g;
      osc.connect(gain);
      gain.connect(filter);
      osc.start(now);
      oscs.push(osc);
    });

    filter.connect(master);
    master.connect(ctx.destination);
    lfo.start(now);

    this.tanpuraNodes = { oscs, lfo, master };
  }

  setTanpuraVolume(volume: number) {
    this.tanpuraVolume = volume;
    if (this.tanpuraNodes && this.ctx) {
      this.tanpuraNodes.master.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.08);
    }
  }

  stopTanpura() {
    if (!this.tanpuraNodes || !this.ctx) return;
    const { oscs, lfo, master } = this.tanpuraNodes;
    const now = this.ctx.currentTime;
    try {
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(0.0001, now, 0.06);
      setTimeout(() => {
        oscs.forEach((o) => {
          try {
            o.stop();
          } catch {
            // ignore
          }
        });
        try {
          lfo.stop();
        } catch {
          // ignore
        }
      }, 250);
    } catch {
      // ignore
    }
    this.tanpuraNodes = null;
  }

  /**
   * Tabla-inspired rhythm pulse (Sam beat 1 has deep resonant 'Dha', other beats crisp 'Tin/Na')
   */
  playBeat(isSam: boolean) {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (isSam) {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(72, now + 0.14);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.06);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /**
   * Subtle celebratory chime when a student nails a note or completes a lesson.
   */
  playSuccessChime(big = false) {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const freqs = big ? [523.25, 659.25, 783.99, 1046.5] : [880, 1174.66];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.06);
      gain.gain.setValueAtTime(0.001, now + i * 0.06);
      gain.gain.linearRampToValueAtTime(big ? 0.14 : 0.07, now + i * 0.06 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.06 + (big ? 0.45 : 0.18));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + (big ? 0.5 : 0.22));
    });
  }
}

export const soundEngine = new SoundEngine();
