export type LabelMode = 'sargam' | 'both' | 'hindi' | 'western';
export type InstrumentMode = 'guitar' | 'keyboard' | 'both';

export interface SwaraDef {
  semitone: number; // 0..11 relative to Sa
  short: string;    // S, r, R, g, G, m, M, P, d, D, n, N
  name: string;     // Sa, Komal Re, Shuddha Re, etc.
  display: string;  // Sa, re, Re, ga, Ga, Ma, Ma#, Pa, dha, Dha, ni, Ni
  hindi: string;    // सा, रे॒, रे, ग॒, ग, म, म॑, प, ध॒, ध, नि॒, नि
  variant: 'achal' | 'shuddha' | 'komal' | 'tivra';
  color: string;
}

export const SWARAS: SwaraDef[] = [
  { semitone: 0,  short: 'S', name: 'Sa (Shadja)',     display: 'Sa',  hindi: 'सा',  variant: 'achal',   color: '#F59E0B' },
  { semitone: 1,  short: 'r', name: 'Komal Re',        display: 're',  hindi: 'रे॒',  variant: 'komal',   color: '#FB7185' },
  { semitone: 2,  short: 'R', name: 'Shuddha Re',      display: 'Re',  hindi: 'रे',  variant: 'shuddha', color: '#F97316' },
  { semitone: 3,  short: 'g', name: 'Komal Ga',        display: 'ga',  hindi: 'ग॒',  variant: 'komal',   color: '#E879F9' },
  { semitone: 4,  short: 'G', name: 'Shuddha Ga',      display: 'Ga',  hindi: 'ग',   variant: 'shuddha', color: '#EAB308' },
  { semitone: 5,  short: 'm', name: 'Shuddha Ma',      display: 'Ma',  hindi: 'म',   variant: 'shuddha', color: '#22C55E' },
  { semitone: 6,  short: 'M', name: 'Tivra Ma',        display: 'Ma#', hindi: 'म॑',  variant: 'tivra',   color: '#14B8A6' },
  { semitone: 7,  short: 'P', name: 'Pa (Pancham)',    display: 'Pa',  hindi: 'प',   variant: 'achal',   color: '#06B6D4' },
  { semitone: 8,  short: 'd', name: 'Komal Dha',       display: 'dha', hindi: 'ध॒',  variant: 'komal',   color: '#60A5FA' },
  { semitone: 9,  short: 'D', name: 'Shuddha Dha',     display: 'Dha', hindi: 'ध',   variant: 'shuddha', color: '#3B82F6' },
  { semitone: 10, short: 'n', name: 'Komal Ni',        display: 'ni',  hindi: 'नि॒',  variant: 'komal',   color: '#C084FC' },
  { semitone: 11, short: 'N', name: 'Shuddha Ni',      display: 'Ni',  hindi: 'नि',  variant: 'shuddha', color: '#8B5CF6' },
];

export const WESTERN_NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

export interface SaScaleOption {
  id: string;
  label: string;
  indianName: string;
  midi: number; // Anchor MIDI for Madhya Sa so Mandra Pa..Taar Ga fit Guitar & 29-key Keyboard
  noteClass: number; // 0..11
}

export const SA_OPTIONS: SaScaleOption[] = [
  { id: 'C',  label: 'C',  indianName: 'Safed 1 (C)',  midi: 60, noteClass: 0 },
  { id: 'C#', label: 'C#', indianName: 'Kali 1 (C#)',  midi: 61, noteClass: 1 },
  { id: 'D',  label: 'D',  indianName: 'Safed 2 (D)',  midi: 62, noteClass: 2 },
  { id: 'D#', label: 'D#', indianName: 'Kali 2 (D#)',  midi: 63, noteClass: 3 },
  { id: 'E',  label: 'E',  indianName: 'Safed 3 (E)',  midi: 64, noteClass: 4 },
  { id: 'F',  label: 'F',  indianName: 'Safed 4 (F)',  midi: 53, noteClass: 5 },
  { id: 'F#', label: 'F#', indianName: 'Kali 3 (F#)',  midi: 54, noteClass: 6 },
  { id: 'G',  label: 'G',  indianName: 'Safed 5 (G)',  midi: 55, noteClass: 7 },
  { id: 'G#', label: 'G#', indianName: 'Kali 4 (G#)',  midi: 56, noteClass: 8 },
  { id: 'A',  label: 'A',  indianName: 'Safed 6 (A)',  midi: 57, noteClass: 9 },
  { id: 'A#', label: 'A#', indianName: 'Kali 5 (A#)',  midi: 58, noteClass: 10 },
  { id: 'B',  label: 'B',  indianName: 'Safed 7 (B)',  midi: 59, noteClass: 11 },
];

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function freqToMidiFloat(freq: number): number {
  return 69 + 12 * Math.log2(freq / 440);
}

export function midiToWestern(midi: number): string {
  const noteClass = ((Math.round(midi) % 12) + 12) % 12;
  const octave = Math.floor(Math.round(midi) / 12) - 1;
  return `${WESTERN_NOTES[noteClass]}${octave}`;
}

export function isBlackKey(midi: number): boolean {
  const pc = ((midi % 12) + 12) % 12;
  return pc === 1 || pc === 3 || pc === 6 || pc === 8 || pc === 10;
}

export interface SwaraInfo {
  swara: SwaraDef;
  saptak: -1 | 0 | 1 | 2; // -1 Mandra, 0 Madhya, +1 Taar
  saptakName: string;
  semitoneOffset: number; // relative to Madhya Sa
  midi: number;
  western: string;
  formattedShort: string;   // with dots: Ṣ / S / Ṡ
  formattedDisplay: string; // with dots: Ṣa / Sa / Ṡa
  formattedHindi: string;
}

export function getSwaraInfo(midi: number, saMidi: number): SwaraInfo {
  const rounded = Math.round(midi);
  const diff = rounded - saMidi;
  const semitone = ((diff % 12) + 12) % 12;
  const octaveShift = Math.floor(diff / 12);
  const saptak = (Math.max(-1, Math.min(2, octaveShift))) as -1 | 0 | 1 | 2;
  const swara = SWARAS[semitone];

  const saptakName =
    saptak < 0 ? 'Mandra (Low)' : saptak === 0 ? 'Madhya (Mid)' : 'Taar (High)';

  const prefix = saptak < 0 ? '↓' : saptak > 0 ? '↑' : '';
  const suffixDot = saptak < 0 ? '̣' : saptak > 0 ? '̇' : '';

  const formattedShort = `${swara.short}${suffixDot}`;
  const formattedDisplay = saptak < 0 ? `.${swara.display}` : saptak > 0 ? `${swara.display}'` : swara.display;
  const formattedHindi = `${prefix}${swara.hindi}`;

  return {
    swara,
    saptak,
    saptakName,
    semitoneOffset: diff,
    midi: rounded,
    western: midiToWestern(rounded),
    formattedShort,
    formattedDisplay,
    formattedHindi,
  };
}

export function formatNoteLabel(midi: number, saMidi: number, mode: LabelMode): string {
  const info = getSwaraInfo(midi, saMidi);
  switch (mode) {
    case 'sargam':
      return info.formattedDisplay;
    case 'hindi':
      return info.formattedHindi;
    case 'western':
      return info.western;
    case 'both':
      return `${info.formattedDisplay} · ${WESTERN_NOTES[((midi % 12) + 12) % 12]}`;
  }
}

// Standard 6-String Guitar Tuning (String 1 = High E4 .. String 6 = Low E2)
export interface GuitarStringDef {
  stringNum: number; // 1 (thinnest) to 6 (thickest)
  name: string;
  openMidi: number;
  gauge: number; // visual stroke width
}

export const GUITAR_STRINGS: GuitarStringDef[] = [
  { stringNum: 1, name: 'e (1st)', openMidi: 64, gauge: 1.4 },
  { stringNum: 2, name: 'B (2nd)', openMidi: 59, gauge: 1.8 },
  { stringNum: 3, name: 'G (3rd)', openMidi: 55, gauge: 2.3 },
  { stringNum: 4, name: 'D (4th)', openMidi: 50, gauge: 2.9 },
  { stringNum: 5, name: 'A (5th)', openMidi: 45, gauge: 3.5 },
  { stringNum: 6, name: 'E (6th)', openMidi: 40, gauge: 4.2 },
];

export interface FretPosition {
  stringNum: number; // 1..6
  stringIndex: number; // 0..5 (top to bottom)
  fret: number; // 0..12
  finger: number; // 0 = open, 1..4 = index..pinky
}

export function getAllGuitarPositions(midi: number, maxFret = 12): FretPosition[] {
  const results: FretPosition[] = [];
  GUITAR_STRINGS.forEach((st, idx) => {
    const fret = midi - st.openMidi;
    if (fret >= 0 && fret <= maxFret) {
      const finger = fret === 0 ? 0 : Math.min(4, ((fret - 1) % 4) + 1);
      results.push({ stringNum: st.stringNum, stringIndex: idx, fret, finger });
    }
  });
  return results;
}

/**
 * Picks the most beginner-friendly ergonomic guitar fret position for a given MIDI note,
 * preferring frets 0–7 on treble/middle strings (1–4) and proximity to previous fret.
 */
export function getRecommendedGuitarPosition(
  midi: number,
  preferredFretCenter = 3
): FretPosition | null {
  const all = getAllGuitarPositions(midi, 12);
  if (all.length === 0) return null;

  return all.sort((a, b) => {
    const score = (p: FretPosition) => {
      let s = Math.abs(p.fret - preferredFretCenter) * 1.6;
      if (p.fret === 0) s -= 1.2; // open strings are super easy for beginners
      if (p.fret > 9) s += 5;
      if (p.stringNum >= 5 && p.fret > 5) s += 3;
      return s;
    };
    return score(a) - score(b);
  })[0];
}

/**
 * Suggests a clean right-hand piano finger (1=Thumb .. 5=Pinky) for a semitone offset from Sa.
 */
export function getKeyboardFingerHint(semitoneOffset: number): number {
  const s = ((semitoneOffset % 12) + 12) % 12;
  // Classic Indian / Western C-major style right-hand fingering: 1 2 3 1 2 3 4 5
  if (semitoneOffset >= 12) return 5;
  switch (s) {
    case 0: return 1; // Sa
    case 1: case 2: return 2; // Re
    case 3: case 4: return 3; // Ga
    case 5: case 6: return 1; // Ma (thumb under!)
    case 7: return 2; // Pa
    case 8: case 9: return 3; // Dha
    case 10: case 11: return 4; // Ni
    default: return 1;
  }
}
