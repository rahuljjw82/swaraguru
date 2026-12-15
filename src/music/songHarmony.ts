import { WESTERN_NOTES } from './sargam';

export interface ChordCue {
  time: number;
  name: string;
}

// A quarter-second hop keeps chord changes close to the audio player's time updates.
const rate = 8000;
const hop = rate / 4;
const frame = 3200;
const windowWeights = Float32Array.from({ length: frame }, (_, i) =>
  0.5 - 0.5 * Math.cos(2 * Math.PI * i / (frame - 1))
);

const pitches = Array.from({ length: 48 }, (_, index) => {
  const midi = 40 + index;
  const frequency = 440 * 2 ** ((midi - 69) / 12);
  return { midi, coefficient: 2 * Math.cos(2 * Math.PI * frequency / rate) };
});

// Score major and minor triads against pitch-class energy, gently favouring the bass.
const triads = WESTERN_NOTES.flatMap((note, root) => [false, true].map(minor => ({
  name: note + (minor ? 'm' : ''),
  root,
  third: (root + (minor ? 3 : 4)) % 12,
  fifth: (root + 7) % 12,
})));

function analyseFrame(samples: Float32Array, offset: number, work: Float32Array) {
  for (let i = 0; i < frame; i++) work[i] = (samples[offset + i] || 0) * windowWeights[i];
  const energy = new Float64Array(12);
  let total = 0;
  for (const { midi, coefficient } of pitches) {
    // Goertzel recurrence evaluates just the frequencies of the piano notes.
    let previous = 0;
    let older = 0;
    for (let i = 0; i < frame; i++) {
      const value = work[i] + coefficient * previous - older;
      older = previous;
      previous = value;
    }
    const power = previous ** 2 + older ** 2 - coefficient * previous * older;
    const amplitude = Math.sqrt(Math.max(0, power)) * (midi < 53 ? 1.15 : 1);
    energy[midi % 12] += amplitude;
    total += amplitude;
  }
  if (total < 1) return null;
  return triads.map(({ root, third, fifth }) => {
    const balance = Math.min(energy[root], energy[third], energy[fifth]);
    if (energy[root] < total * 0.045 || energy[third] < total * 0.045) return 0;
    return (energy[root] + energy[third] * 0.96 + energy[fifth] * 0.88 + balance * 0.5) / total;
  });
}

export async function findChanges(samples: Float32Array, signal: AbortSignal) {
  const work = new Float32Array(frame);
  const cues: ChordCue[] = [];
  let last = -1;
  let pending = -1;
  let run = 0;
  for (let offset = 0; offset < samples.length; offset += hop) {
    if (offset % (hop * 16) === 0) {
      await new Promise(resolve => setTimeout(resolve, 0));
      if (signal.aborted) return [];
    }
    const scores = analyseFrame(samples, offset, work);
    if (!scores) {
      pending = -1;
      run = 0;
      continue;
    }
    const best = scores.indexOf(Math.max(...scores));
    const candidate = scores[best] < 0.36 || (last >= 0 && scores[best] < scores[last] + 0.035) ? last : best;
    run = candidate === pending ? run + 1 : 1;
    pending = candidate;
    if (candidate >= 0 && candidate !== last && run >= 2) {
      cues.push({ name: triads[candidate].name, time: Math.max(0, (offset - hop) / rate) });
      last = candidate;
    }
  }
  return cues;
}

export async function analyseRecording(url: string, signal: AbortSignal) {
  // Decode separately so a blocked cross-origin request never silences the player.
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Audio unavailable');
  const decoder = new OfflineAudioContext(1, 1, rate);
  const buffer = await decoder.decodeAudioData(await response.arrayBuffer());
  if (signal.aborted) return [];
  const mono = buffer.getChannelData(0);
  if (buffer.numberOfChannels > 1) {
    const right = buffer.getChannelData(1);
    for (let i = 0; i < mono.length; i++) mono[i] = (mono[i] + right[i]) / 2;
  }
  return findChanges(mono, signal);
}
