import { freqToMidiFloat } from '../music/sargam';

export interface PitchReading {
  frequency: number;
  midiFloat: number;
  midi: number;
  cents: number; // -50..+50
  clarity: number; // 0..1
  rms: number; // 0..1
  source: 'mic' | 'midi' | 'virtual';
  timestamp: number;
}

/**
 * High-accuracy YIN pitch detection algorithm with parabolic interpolation.
 * Designed specifically for musical instruments (Acoustic/Electric Guitar & Keyboard).
 */
export function detectPitchYIN(
  buffer: Float32Array,
  sampleRate: number,
  minFreq = 72,
  maxFreq = 1400,
  threshold = 0.14
): { frequency: number; clarity: number; rms: number } | null {
  const n = buffer.length;
  let sumSq = 0;
  for (let i = 0; i < n; i++) {
    sumSq += buffer[i] * buffer[i];
  }
  const rms = Math.sqrt(sumSq / n);
  if (rms < 0.003) {
    return null;
  }

  const maxTau = Math.min(Math.floor(sampleRate / minFreq), Math.floor(n / 2));
  const minTau = Math.max(2, Math.floor(sampleRate / maxFreq));
  if (maxTau <= minTau) return null;

  const halfN = Math.floor(n / 2);
  const diff = new Float32Array(maxTau + 1);
  const cmnd = new Float32Array(maxTau + 1);

  // Step 1 & 2: Difference function
  for (let tau = 1; tau <= maxTau; tau++) {
    let sum = 0;
    for (let i = 0; i < halfN; i++) {
      const d = buffer[i] - buffer[i + tau];
      sum += d * d;
    }
    diff[tau] = sum;
  }

  // Step 3: Cumulative mean normalized difference
  cmnd[0] = 1;
  let runningSum = 0;
  for (let tau = 1; tau <= maxTau; tau++) {
    runningSum += diff[tau];
    cmnd[tau] = runningSum > 0 ? (diff[tau] * tau) / runningSum : 1;
  }

  // Step 4: Absolute threshold search for first local minimum below threshold
  let tauEstimate = -1;
  for (let tau = minTau; tau < maxTau; tau++) {
    if (cmnd[tau] < threshold) {
      while (tau + 1 < maxTau && cmnd[tau + 1] < cmnd[tau]) {
        tau++;
      }
      tauEstimate = tau;
      break;
    }
  }

  if (tauEstimate === -1) {
    return null;
  }

  // A strong second harmonic can make half a period look like the first trough.
  const twice = tauEstimate * 2;
  if (twice + 2 < maxTau && cmnd[tauEstimate] > .012) {
    for (let t = twice - 2; t <= twice + 2; t++) {
      if (cmnd[t] < cmnd[tauEstimate] * .25) tauEstimate = t;
    }
  }

  // Step 5: Parabolic interpolation for sub-sample precision
  let betterTau = tauEstimate;
  if (tauEstimate > 1 && tauEstimate < maxTau) {
    const s0 = cmnd[tauEstimate - 1];
    const s1 = cmnd[tauEstimate];
    const s2 = cmnd[tauEstimate + 1];
    const denom = 2 * (2 * s1 - s2 - s0);
    if (Math.abs(denom) > 1e-6) {
      betterTau = tauEstimate + (s2 - s0) / denom;
    }
  }

  const frequency = sampleRate / betterTau;
  const clarity = Math.max(0, Math.min(1, 1 - cmnd[tauEstimate]));

  if (!Number.isFinite(frequency) || frequency < minFreq || frequency > maxFreq) {
    return null;
  }

  return { frequency, clarity, rms };
}

export class LivePitchMonitor {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private mediaStream: MediaStream | null = null;
  private rafId: number | null = null;
  private buffer: Float32Array<ArrayBuffer> = new Float32Array(new ArrayBuffer(4096 * 4));
  private noiseGate = 0.004;
  private running = false;
  private recentMidis: number[] = [];

  setNoiseGate(val: number) {
    this.noiseGate = val;
  }

  isRunning() {
    return this.running;
  }

  async start(
    onPitch: (reading: PitchReading | null, rms: number) => void,
    onError?: (msg: string) => void
  ): Promise<boolean> {
    if (this.running) return true;
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        onError?.('Microphone API is not available in this browser context. You can still use Virtual Guitar/Keyboard or USB MIDI!');
        return false;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      this.mediaStream = stream;
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      this.audioCtx = ctx;
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = ctx.sampleRate > 64000 ? 8192 : 4096;
      analyser.smoothingTimeConstant = 0;
      source.connect(analyser);


      this.analyser = analyser;
      this.buffer = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
      this.running = true;
      this.recentMidis = [];

      let last = -Infinity;
      const loop = (time: number) => {
        if (!this.running || !this.analyser || !this.audioCtx) return;
        if (time - last < 30) { this.rafId = requestAnimationFrame(loop); return; }
        last = time;
        this.analyser.getFloatTimeDomainData(this.buffer);

        // Quick RMS check for level meter
        let sumSq = 0;
        for (let i = 0; i < this.buffer.length; i++) {
          sumSq += this.buffer[i] * this.buffer[i];
        }
        const rms = Math.sqrt(sumSq / this.buffer.length);

        if (rms >= this.noiseGate) {
          const result = detectPitchYIN(this.buffer, this.audioCtx.sampleRate, 60, 1450, 0.14);
          if (result && result.clarity >= 0.82) {
            const raw = freqToMidiFloat(result.frequency);
            this.recentMidis.push(raw);
            if (this.recentMidis.length > 5) this.recentMidis.shift();
            const sorted = [...this.recentMidis].sort((a,b) => a-b);
            const midiFloat = sorted[Math.floor(sorted.length / 2)];
            const midi = Math.round(midiFloat);
            const cents = (midiFloat - midi) * 100;

            if (Math.abs(raw - midiFloat) < 0.6 && sorted.length >= 3) {
              onPitch(
                {
                  frequency: 440 * 2 ** ((midiFloat - 69) / 12),
                  midiFloat,
                  midi,
                  cents,
                  clarity: result.clarity,
                  rms,
                  source: 'mic',
                  timestamp: performance.now(),
                },
                rms
              );
            } else {
              onPitch(null, rms);
            }
          } else {
            this.recentMidis = [];
            onPitch(null, rms);
          }
        } else {
          this.recentMidis = [];
          onPitch(null, rms);
        }

        this.rafId = requestAnimationFrame(loop);
      };

      this.rafId = requestAnimationFrame(loop);
      return true;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.name === 'NotAllowedError'
            ? 'Microphone access was blocked. Allow microphone permission in your browser bar to enable Auto-Listen!'
            : err.message
          : 'Could not access microphone.';
      onError?.(msg);
      this.stop();
      return false;
    }
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => t.stop());
      this.mediaStream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.analyser = null;
    this.recentMidis = [];
  }
}

/**
 * Optional Web MIDI Keyboard Auto-Connect (zero-latency note detection for USB MIDI keyboards)
 */
export async function connectWebMidi(
  onNoteOn: (midi: number, velocity: number) => void,
  onStatus?: (deviceNames: string[]) => void
): Promise<() => void> {
  const nav = navigator as unknown as {
    requestMIDIAccess?: () => Promise<{
      inputs: Map<string, { name?: string; onmidimessage: ((e: { data: Uint8Array }) => void) | null }>;
      onstatechange: (() => void) | null;
    }>;
  };
  if (!nav.requestMIDIAccess) {
    onStatus?.([]);
    return () => {};
  }

  try {
    const access = await nav.requestMIDIAccess();
    const bindInputs = () => {
      const names: string[] = [];
      access.inputs.forEach((input) => {
        if (input.name) names.push(input.name);
        input.onmidimessage = (event) => {
          const [status, note, velocity] = event.data;
          const cmd = status & 0xf0;
          if (cmd === 0x90 && velocity > 0) {
            onNoteOn(note, velocity / 127);
          }
        };
      });
      onStatus?.(names);
    };

    bindInputs();
    access.onstatechange = bindInputs;

    return () => {
      access.inputs.forEach((input) => {
        input.onmidimessage = null;
      });
    };
  } catch {
    onStatus?.([]);
    return () => {};
  }
}
