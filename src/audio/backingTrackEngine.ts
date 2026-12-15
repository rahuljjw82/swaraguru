import { midiToFreq, WESTERN_NOTES } from '../music/sargam';
import { getChordMidis, type ChordQualityId } from '../music/chords';
import type {
  LeadInstrumentVoice,
  RhythmStyle,
  SongTrack,
} from '../music/songPlaylist';

export interface MixerSettings {
  leadVolume: number; // 0..1 (0 = Instrumental / Minus-One Practice Mode!)
  chordsVolume: number; // 0..1
  drumsVolume: number; // 0..1
  speed: number; // 0.5..1.25
  loop: boolean;
  leadVoiceOverride?: LeadInstrumentVoice;
}

export interface PlaybackStepEvent {
  stepIndex: number;
  activeMidi: number | null;
  activeChord: string;
  nextChord: string | null;
  progressPct: number;
}

function parseChordToMidis(chordInC: string, saShiftSemitones: number): { label: string; midis: number[] } {
  const match = chordInC.match(/^([A-G]#?)(.*)$/);
  if (!match) return { label: chordInC, midis: [48, 52, 55] };
  const [, rawRoot, suffix] = match;
  const baseIdx = WESTERN_NOTES.indexOf(rawRoot as (typeof WESTERN_NOTES)[number]);
  if (baseIdx === -1) return { label: chordInC, midis: [48, 52, 55] };

  const transposedIdx = (baseIdx + saShiftSemitones + 12) % 12;
  let quality: ChordQualityId = 'maj';
  if (suffix === 'm') quality = 'min';
  else if (suffix === '7') quality = '7';
  else if (suffix === 'maj7') quality = 'maj7';
  else if (suffix === 'm7') quality = 'm7';
  else if (suffix === 'sus2') quality = 'sus2';
  else if (suffix === 'sus4') quality = 'sus4';

  return {
    label: `${WESTERN_NOTES[transposedIdx]}${suffix}`,
    midis: getChordMidis(transposedIdx, quality, 48), // warm C3..B3 accompaniment octave
  };
}

class BackingTrackEngine {
  private ctx: AudioContext | null = null;
  private timerId: number | null = null;
  private playing = false;
  private track: SongTrack | null = null;
  private saMidi = 60;
  private stepIdx = 0;
  private currentChord = 'C';
  private beatCounter = 0;
  private mixer: MixerSettings = {
    leadVolume: 0.75,
    chordsVolume: 0.7,
    drumsVolume: 0.65,
    speed: 1,
    loop: true,
  };
  private onStep: ((evt: PlaybackStepEvent) => void) | null = null;
  private onEnded: (() => void) | null = null;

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

  updateMixer(partial: Partial<MixerSettings>) {
    this.mixer = { ...this.mixer, ...partial };
  }

  updateSaMidi(saMidi: number) {
    this.saMidi = saMidi;
  }

  isPlaying() {
    return this.playing;
  }

  start(
    track: SongTrack,
    saMidi: number,
    mixer: MixerSettings,
    onStep: (evt: PlaybackStepEvent) => void,
    onEnded?: () => void,
    startIndex = 0
  ) {
    this.stop();
    this.track = track;
    this.saMidi = saMidi;
    this.mixer = { ...mixer };
    this.onStep = onStep;
    this.onEnded = onEnded ?? null;
    this.stepIdx = Math.max(0, Math.min(startIndex, track.steps.length - 1));
    this.beatCounter = 0;
    this.currentChord = track.chordsSummary[0] || 'C';
    this.playing = true;

    this.ensureContext();
    this.scheduleCurrentStep();
  }

  stop() {
    this.playing = false;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  private scheduleCurrentStep() {
    if (!this.playing || !this.track) return;
    const track = this.track;
    const step = track.steps[this.stepIdx];
    if (!step) {
      if (this.mixer.loop) {
        this.stepIdx = 0;
        this.beatCounter = 0;
        this.scheduleCurrentStep();
      } else {
        this.stop();
        this.onEnded?.();
      }
      return;
    }

    const saShift = ((this.saMidi - 60) % 12 + 12) % 12;
    const effectiveBpm = Math.max(36, track.defaultBpm * this.mixer.speed);
    const beatSec = 60 / effectiveBpm;
    const durSec = beatSec * step.beats;

    // Update & trigger backing chord if present
    if (step.chord) {
      this.currentChord = step.chord;
      if (this.mixer.chordsVolume > 0.02) {
        const parsed = parseChordToMidis(step.chord, saShift);
        this.playBackingChord(parsed.midis, Math.max(durSec * 1.4, beatSec * 1.8), this.mixer.chordsVolume * 0.28);
      }
    }

    // Find next upcoming distinct chord for teleprompter preview
    let nextRawChord: string | null = null;
    for (let j = this.stepIdx + 1; j < track.steps.length; j++) {
      if (track.steps[j].chord && track.steps[j].chord !== this.currentChord) {
        nextRawChord = track.steps[j].chord!;
        break;
      }
    }

    const activeMidi = step.offset != null ? this.saMidi + step.offset : null;
    const voice = this.mixer.leadVoiceOverride ?? track.leadVoice;

    if (activeMidi != null && this.mixer.leadVolume > 0.02) {
      this.playLeadNote(activeMidi, voice, durSec * 0.96, this.mixer.leadVolume * 0.34);
    }

    // Play percussive groove pulse on beats
    if (this.mixer.drumsVolume > 0.02) {
      this.playRhythmPulse(track.rhythmStyle, this.beatCounter, this.mixer.drumsVolume * 0.34);
      if (step.beats >= 2) {
        // Add mid-step percussion beat for held notes so groove stays alive!
        const subBeatIdx = this.beatCounter + 1;
        window.setTimeout(() => {
          if (this.playing && this.mixer.drumsVolume > 0.02) {
            this.playRhythmPulse(track.rhythmStyle, subBeatIdx, this.mixer.drumsVolume * 0.3);
          }
        }, Math.round(beatSec * 1000));
      }
    }

    const currentParsed = parseChordToMidis(this.currentChord, saShift);
    const nextLabel = nextRawChord ? parseChordToMidis(nextRawChord, saShift).label : null;

    this.onStep?.({
      stepIndex: this.stepIdx,
      activeMidi,
      activeChord: currentParsed.label,
      nextChord: nextLabel,
      progressPct: Math.round(((this.stepIdx + 1) / track.steps.length) * 100),
    });

    this.beatCounter += Math.max(1, Math.round(step.beats));
    this.stepIdx += 1;

    this.timerId = window.setTimeout(() => {
      this.scheduleCurrentStep();
    }, Math.round(durSec * 1000));
  }

  private playLeadNote(midi: number, voice: LeadInstrumentVoice, duration: number, volume: number) {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const freq = midiToFreq(midi);

    const master = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';

    if (voice === 'bansuri') {
      // Silky Indian Bamboo Flute with gentle expressive vibrato
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, now);
      const g2 = ctx.createGain();
      g2.gain.value = 0.12;

      const vib = ctx.createOscillator();
      const vibGain = ctx.createGain();
      vib.frequency.value = 5.2;
      vibGain.gain.value = freq * 0.008;
      vib.connect(vibGain);
      vibGain.connect(osc.frequency);

      filter.frequency.value = Math.min(3400, freq * 4.5);
      osc.connect(filter);
      osc2.connect(g2);
      g2.connect(filter);
      filter.connect(master);
      master.connect(ctx.destination);

      master.gain.setValueAtTime(0.001, now);
      master.gain.linearRampToValueAtTime(volume, now + 0.055);
      master.gain.setValueAtTime(volume * 0.88, now + Math.max(0.08, duration - 0.09));
      master.gain.exponentialRampToValueAtTime(0.001, now + duration + 0.04);

      osc.start(now);
      osc2.start(now);
      vib.start(now);
      osc.stop(now + duration + 0.06);
      osc2.stop(now + duration + 0.06);
      vib.stop(now + duration + 0.06);
      return;
    }

    if (voice === 'sitar') {
      // Twangy resonant Sitar Jawari buzz
      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, now);

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, now);
      const g2 = ctx.createGain();
      g2.gain.value = 0.28;

      filter.frequency.setValueAtTime(Math.min(5400, freq * 9), now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(700, freq * 2.4), now + duration);
      filter.Q.value = 3.2;

      osc1.connect(filter);
      osc2.connect(g2);
      g2.connect(filter);
      filter.connect(master);
      master.connect(ctx.destination);

      master.gain.setValueAtTime(0.001, now);
      master.gain.linearRampToValueAtTime(volume * 0.82, now + 0.01);
      master.gain.exponentialRampToValueAtTime(0.001, now + duration + 0.12);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + duration + 0.14);
      osc2.stop(now + duration + 0.14);
      return;
    }

    if (voice === 'harmonium') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 1.003, now);
      filter.frequency.value = Math.min(2600, freq * 4);
      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(master);
      master.connect(ctx.destination);

      master.gain.setValueAtTime(0.001, now);
      master.gain.linearRampToValueAtTime(volume * 0.45, now + 0.04);
      master.gain.exponentialRampToValueAtTime(0.001, now + duration + 0.05);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + duration + 0.06);
      osc2.stop(now + duration + 0.06);
      return;
    }

    // Guitar or Studio Keyboard lead
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = voice === 'guitar' ? 'triangle' : 'sine';
    osc2.type = voice === 'guitar' ? 'sawtooth' : 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(voice === 'guitar' ? freq : freq * 2, now);

    const g2 = ctx.createGain();
    g2.gain.value = voice === 'guitar' ? 0.25 : 0.18;

    filter.frequency.setValueAtTime(Math.min(5000, freq * 7.5), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(480, freq * 2), now + duration);

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(master);
    master.connect(ctx.destination);

    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(volume, now + 0.01);
    master.gain.exponentialRampToValueAtTime(volume * 0.45, now + Math.min(0.22, duration * 0.5));
    master.gain.exponentialRampToValueAtTime(0.001, now + duration + 0.08);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.1);
    osc2.stop(now + duration + 0.1);
  }

  private playBackingChord(midis: number[], duration: number, volume: number) {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const perNote = volume / Math.max(1, midis.length);

    // Warm root bass note one octave down
    if (midis.length > 0) {
      const bassOsc = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bassOsc.type = 'sine';
      bassOsc.frequency.setValueAtTime(midiToFreq(midis[0] - 12), now);
      bassGain.gain.setValueAtTime(0.001, now);
      bassGain.gain.linearRampToValueAtTime(volume * 0.55, now + 0.02);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      bassOsc.connect(bassGain);
      bassGain.connect(ctx.destination);
      bassOsc.start(now);
      bassOsc.stop(now + duration + 0.04);
    }

    // Gentle strummed pad/guitar accompaniment triad
    midis.forEach((m, i) => {
      const start = now + i * 0.025;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(m), start);
      filter.type = 'lowpass';
      filter.frequency.value = 1400;

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(perNote, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.04);
    });
  }

  private playRhythmPulse(style: RhythmStyle, beatIdx: number, volume: number) {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const cycle = style === 'dadra' || style === 'waltz' ? 3 : 4;
    const pos = beatIdx % cycle;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (pos === 0) {
      // Sam / Kick / Tabla Bayan 'Dha'
      osc.type = 'sine';
      osc.frequency.setValueAtTime(style === 'pop' ? 135 : 170, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.14);
      gain.gain.setValueAtTime(volume * 0.95, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    } else if (pos === 2 && cycle === 4) {
      // Khali / Soft Snare or Tabla 'Na/Tin'
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(style === 'pop' ? 260 : 410, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.08);
      gain.gain.setValueAtTime(volume * 0.52, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    } else {
      // Crisp light rim / Tabla 'Ta'
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(360, now + 0.045);
      gain.gain.setValueAtTime(volume * 0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }
}

export const backingTrackEngine = new BackingTrackEngine();
