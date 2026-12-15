import { WESTERN_NOTES } from './sargam';

export type ChordQualityId = 'maj' | 'min' | '7' | 'maj7' | 'm7' | 'sus2' | 'sus4' | '5';

export interface ChordQualityDef {
  id: ChordQualityId;
  label: string;
  suffix: string;
  intervals: number[]; // semitones from root
  sargamFormula: string;
  mood: string;
  casioChordRule: string;
}

export const CHORD_QUALITIES: ChordQualityDef[] = [
  {
    id: 'maj',
    label: 'Major',
    suffix: '',
    intervals: [0, 4, 7],
    sargamFormula: 'Sa + Shuddha Ga + Pa',
    mood: 'Bright, happy, strong foundation',
    casioChordRule: 'CASIO CHORD mode: Press just the 1 Root key (left zone). FINGERED 1: Press all 3 notes.',
  },
  {
    id: 'min',
    label: 'Minor',
    suffix: 'm',
    intervals: [0, 3, 7],
    sargamFormula: 'Sa + Komal ga + Pa',
    mood: 'Emotional, soulful, Bollywood romantic',
    casioChordRule: 'CASIO CHORD mode: Press Root + 1 white/black key to its right. FINGERED 1: Press all 3 notes.',
  },
  {
    id: '7',
    label: 'Dominant 7th',
    suffix: '7',
    intervals: [0, 4, 7, 10],
    sargamFormula: 'Sa + Ga + Pa + Komal ni',
    mood: 'Bluesy tension that resolves back home',
    casioChordRule: 'CASIO CHORD mode: Press Root + any 2 keys to its right. FINGERED 1: Press all 4 notes.',
  },
  {
    id: 'maj7',
    label: 'Major 7th',
    suffix: 'maj7',
    intervals: [0, 4, 7, 11],
    sargamFormula: 'Sa + Ga + Pa + Shuddha Ni',
    mood: 'Dreamy, lo-fi, acoustic sunset vibe',
    casioChordRule: 'Use FINGERED 1 or FULL RANGE mode and play all 4 notes.',
  },
  {
    id: 'm7',
    label: 'Minor 7th',
    suffix: 'm7',
    intervals: [0, 3, 7, 10],
    sargamFormula: 'Sa + Komal ga + Pa + Komal ni',
    mood: 'Smooth, jazzy, mellow Bollywood groove',
    casioChordRule: 'CASIO CHORD mode: Press Root + 3 keys to its right. FINGERED 1: Press all 4 notes.',
  },
  {
    id: 'sus2',
    label: 'Suspended 2',
    suffix: 'sus2',
    intervals: [0, 2, 7],
    sargamFormula: 'Sa + Shuddha Re + Pa',
    mood: 'Open, airy, modern acoustic guitar ring',
    casioChordRule: 'Use FINGERED 1 or FINGERED 2 mode and play Root + 2nd + 5th.',
  },
  {
    id: 'sus4',
    label: 'Suspended 4',
    suffix: 'sus4',
    intervals: [0, 5, 7],
    sargamFormula: 'Sa + Shuddha Ma + Pa',
    mood: 'Uplifting suspense before resolving to Major',
    casioChordRule: 'Use FINGERED 1 mode and play Root + 4th + 5th.',
  },
  {
    id: '5',
    label: 'Power Chord (5)',
    suffix: '5',
    intervals: [0, 7],
    sargamFormula: 'Sa + Pa (Achal Power)',
    mood: 'Bold rock & Bollywood guitar rhythm punch',
    casioChordRule: 'Best on Guitar (2–3 strings); on keyboard use Layer + Octaves.',
  },
];

export interface GuitarChordDiagram {
  /** 6 strings from Low E (String 6) to High e (String 1). -1 = muted (X), 0 = open (O), >0 = fret */
  frets: [number, number, number, number, number, number];
  /** Finger number 0=open/muted, 1=index, 2=middle, 3=ring, 4=pinky */
  fingers: [number, number, number, number, number, number];
  baseFret: number; // 1 for open chords, or starting fret for barre chords
  barre?: { fret: number; fromString: number; toString: number }; // string 6..1 index 0..5
  difficulty: 'Open (Easy)' | 'Barre' | 'Power';
}

// Handcrafted open guitar shapes for common chords
const OPEN_GUITAR_SHAPES: Record<string, GuitarChordDiagram> = {
  'C':     { frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0], baseFret: 1, difficulty: 'Open (Easy)' },
  'Cm':    { frets: [-1, 3, 5, 5, 4, 3], fingers: [0, 1, 3, 4, 2, 1], baseFret: 3, barre: { fret: 3, fromString: 1, toString: 5 }, difficulty: 'Barre' },
  'C7':    { frets: [-1, 3, 2, 3, 1, 0], fingers: [0, 3, 2, 4, 1, 0], baseFret: 1, difficulty: 'Open (Easy)' },
  'Cmaj7': { frets: [-1, 3, 2, 0, 0, 0], fingers: [0, 3, 2, 0, 0, 0], baseFret: 1, difficulty: 'Open (Easy)' },
  'Csus4': { frets: [-1, 3, 3, 0, 1, 1], fingers: [0, 3, 4, 0, 1, 1], baseFret: 1, difficulty: 'Open (Easy)' },
  'D':     { frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2], baseFret: 1, difficulty: 'Open (Easy)' },
  'Dm':    { frets: [-1, -1, 0, 2, 3, 1], fingers: [0, 0, 0, 2, 3, 1], baseFret: 1, difficulty: 'Open (Easy)' },
  'D7':    { frets: [-1, -1, 0, 2, 1, 2], fingers: [0, 0, 0, 2, 1, 3], baseFret: 1, difficulty: 'Open (Easy)' },
  'Dmaj7': { frets: [-1, -1, 0, 2, 2, 2], fingers: [0, 0, 0, 1, 2, 3], baseFret: 1, difficulty: 'Open (Easy)' },
  'Dm7':   { frets: [-1, -1, 0, 2, 1, 1], fingers: [0, 0, 0, 2, 1, 1], baseFret: 1, difficulty: 'Open (Easy)' },
  'Dsus2': { frets: [-1, -1, 0, 2, 3, 0], fingers: [0, 0, 0, 1, 3, 0], baseFret: 1, difficulty: 'Open (Easy)' },
  'Dsus4': { frets: [-1, -1, 0, 2, 3, 3], fingers: [0, 0, 0, 1, 3, 4], baseFret: 1, difficulty: 'Open (Easy)' },
  'E':     { frets: [0, 2, 2, 1, 0, 0], fingers: [0, 2, 3, 1, 0, 0], baseFret: 1, difficulty: 'Open (Easy)' },
  'Emaj7': { frets: [0, 2, 1, 1, 0, 0], fingers: [0, 3, 1, 2, 0, 0], baseFret: 1, difficulty: 'Open (Easy)' },
  'Esus2': { frets: [0, 2, 4, 4, 0, 0], fingers: [0, 1, 3, 4, 0, 0], baseFret: 1, difficulty: 'Open (Easy)' },
  'Em':    { frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0], baseFret: 1, difficulty: 'Open (Easy)' },
  'E7':    { frets: [0, 2, 0, 1, 0, 0], fingers: [0, 2, 0, 1, 0, 0], baseFret: 1, difficulty: 'Open (Easy)' },
  'Em7':   { frets: [0, 2, 0, 0, 0, 0], fingers: [0, 2, 0, 0, 0, 0], baseFret: 1, difficulty: 'Open (Easy)' },
  'Esus4': { frets: [0, 2, 2, 2, 0, 0], fingers: [0, 2, 3, 4, 0, 0], baseFret: 1, difficulty: 'Open (Easy)' },
  'F':     { frets: [1, 3, 3, 2, 1, 1], fingers: [1, 3, 4, 2, 1, 1], baseFret: 1, barre: { fret: 1, fromString: 0, toString: 5 }, difficulty: 'Barre' },
  'Fmaj7': { frets: [-1, -1, 3, 2, 1, 0], fingers: [0, 0, 3, 2, 1, 0], baseFret: 1, difficulty: 'Open (Easy)' },
  'G':     { frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, 0, 0, 0, 3], baseFret: 1, difficulty: 'Open (Easy)' },
  'G7':    { frets: [3, 2, 0, 0, 0, 1], fingers: [3, 2, 0, 0, 0, 1], baseFret: 1, difficulty: 'Open (Easy)' },
  'A':     { frets: [-1, 0, 2, 2, 2, 0], fingers: [0, 0, 1, 2, 3, 0], baseFret: 1, difficulty: 'Open (Easy)' },
  'Am':    { frets: [-1, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0], baseFret: 1, difficulty: 'Open (Easy)' },
  'A7':    { frets: [-1, 0, 2, 0, 2, 0], fingers: [0, 0, 2, 0, 3, 0], baseFret: 1, difficulty: 'Open (Easy)' },
  'Amaj7': { frets: [-1, 0, 2, 1, 2, 0], fingers: [0, 0, 2, 1, 3, 0], baseFret: 1, difficulty: 'Open (Easy)' },
  'Am7':   { frets: [-1, 0, 2, 0, 1, 0], fingers: [0, 0, 2, 0, 1, 0], baseFret: 1, difficulty: 'Open (Easy)' },
  'Asus2': { frets: [-1, 0, 2, 2, 0, 0], fingers: [0, 0, 2, 3, 0, 0], baseFret: 1, difficulty: 'Open (Easy)' },
  'Asus4': { frets: [-1, 0, 2, 2, 3, 0], fingers: [0, 0, 1, 2, 3, 0], baseFret: 1, difficulty: 'Open (Easy)' },
  'B7':    { frets: [-1, 2, 1, 2, 0, 2], fingers: [0, 2, 1, 3, 0, 4], baseFret: 1, difficulty: 'Open (Easy)' },
  'Bm':    { frets: [-1, 2, 4, 4, 3, 2], fingers: [0, 1, 3, 4, 2, 1], baseFret: 2, barre: { fret: 2, fromString: 1, toString: 5 }, difficulty: 'Barre' },
};

/**
 * Computes an accurate playable Guitar Chord diagram for ANY of the 12 roots × 8 qualities
 * (open shape if available, else movable E-shape or A-shape barre / power chord!).
 */
export function getGuitarChordDiagram(rootIndex: number, quality: ChordQualityId): GuitarChordDiagram {
  const rootName = WESTERN_NOTES[rootIndex];
  const qDef = CHORD_QUALITIES.find((q) => q.id === quality) || CHORD_QUALITIES[0];
  const key = `${rootName}${qDef.suffix}`;

  if (OPEN_GUITAR_SHAPES[key]) {
    return OPEN_GUITAR_SHAPES[key];
  }

  // E-string root fret (E=4 => fret 0, F=5 => 1, F#=6 => 2, G=7 => 3, G#=8 => 4, A=9 => 5...)
  const eFret = ((rootIndex - 4) + 12) % 12;
  // A-string root fret (A=9 => 0, A#=10 => 1, B=11 => 2, C=0 => 3, C#=1 => 4, D=2 => 5...)
  const aFret = ((rootIndex - 9) + 12) % 12;

  if (quality === '5') {
    if (eFret <= 7) {
      const f = eFret;
      return {
        frets: [f, f + 2, f + 2, -1, -1, -1],
        fingers: [f === 0 ? 0 : 1, 3, 4, 0, 0, 0],
        baseFret: Math.max(1, f),
        difficulty: 'Power',
      };
    }
    const f = aFret;
    return {
      frets: [-1, f, f + 2, f + 2, -1, -1],
      fingers: [0, f === 0 ? 0 : 1, 3, 4, 0, 0],
      baseFret: Math.max(1, f),
      difficulty: 'Power',
    };
  }

  // Choose lower neck barre position (E-shape vs A-shape)
  const useAShape = aFret >= 1 && aFret <= 6 && (eFret === 0 || aFret < eFret);
  if (useAShape) {
    const f = aFret;
    switch (quality) {
      case 'min':
        return { frets: [-1, f, f + 2, f + 2, f + 1, f], fingers: [0, 1, 3, 4, 2, 1], baseFret: f, barre: { fret: f, fromString: 1, toString: 5 }, difficulty: 'Barre' };
      case '7':
        return { frets: [-1, f, f + 2, f, f + 2, f], fingers: [0, 1, 3, 1, 4, 1], baseFret: f, barre: { fret: f, fromString: 1, toString: 5 }, difficulty: 'Barre' };
      case 'maj7':
        return { frets: [-1, f, f + 2, f + 1, f + 2, f], fingers: [0, 1, 3, 2, 4, 1], baseFret: f, barre: { fret: f, fromString: 1, toString: 5 }, difficulty: 'Barre' };
      case 'm7':
        return { frets: [-1, f, f + 2, f, f + 1, f], fingers: [0, 1, 3, 1, 2, 1], baseFret: f, barre: { fret: f, fromString: 1, toString: 5 }, difficulty: 'Barre' };
      case 'sus2':
        return { frets: [-1, f, f + 2, f + 2, f, f], fingers: [0, 1, 3, 4, 1, 1], baseFret: f, barre: { fret: f, fromString: 1, toString: 5 }, difficulty: 'Barre' };
      case 'sus4':
        return { frets: [-1, f, f + 2, f + 2, f + 3, f], fingers: [0, 1, 2, 3, 4, 1], baseFret: f, barre: { fret: f, fromString: 1, toString: 5 }, difficulty: 'Barre' };
      default: // Major A-shape barre
        return { frets: [-1, f, f + 2, f + 2, f + 2, f], fingers: [0, 1, 2, 3, 4, 1], baseFret: f, barre: { fret: f, fromString: 1, toString: 5 }, difficulty: 'Barre' };
    }
  } else {
    const f = Math.max(1, eFret);
    switch (quality) {
      case 'min':
        return { frets: [f, f + 2, f + 2, f, f, f], fingers: [1, 3, 4, 1, 1, 1], baseFret: f, barre: { fret: f, fromString: 0, toString: 5 }, difficulty: 'Barre' };
      case '7':
        return { frets: [f, f + 2, f, f + 1, f, f], fingers: [1, 3, 1, 2, 1, 1], baseFret: f, barre: { fret: f, fromString: 0, toString: 5 }, difficulty: 'Barre' };
      case 'maj7':
        return { frets: [f, -1, f + 1, f + 1, f, -1], fingers: [1, 0, 3, 4, 2, 0], baseFret: f, difficulty: 'Barre' };
      case 'm7':
        return { frets: [f, f + 2, f, f, f, f], fingers: [1, 3, 1, 1, 1, 1], baseFret: f, barre: { fret: f, fromString: 0, toString: 5 }, difficulty: 'Barre' };
      case 'sus2':
        return { frets: [f, f + 2, f + 4, -1, -1, -1], fingers: [1, 2, 4, 0, 0, 0], baseFret: Math.max(1, f), difficulty: 'Barre' };
      case 'sus4':
        return { frets: [f, f + 2, f + 2, f + 2, f, f], fingers: [1, 2, 3, 4, 1, 1], baseFret: f, barre: { fret: f, fromString: 0, toString: 5 }, difficulty: 'Barre' };
      default: // Major E-shape barre
        return { frets: [f, f + 2, f + 2, f + 1, f, f], fingers: [1, 3, 4, 2, 1, 1], baseFret: f, barre: { fret: f, fromString: 0, toString: 5 }, difficulty: 'Barre' };
    }
  }
}

export function getChordMidis(rootIndex: number, quality: ChordQualityId, baseOctaveMidi = 48): number[] {
  const qDef = CHORD_QUALITIES.find((q) => q.id === quality) || CHORD_QUALITIES[0];
  const rootMidi = baseOctaveMidi + rootIndex;
  return qDef.intervals.map((i) => rootMidi + i);
}

export function getChordNoteNames(rootIndex: number, quality: ChordQualityId): string[] {
  const qDef = CHORD_QUALITIES.find((q) => q.id === quality) || CHORD_QUALITIES[0];
  return qDef.intervals.map((i) => WESTERN_NOTES[(rootIndex + i) % 12]);
}

export interface ChordProgression {
  id: string;
  title: string;
  vibe: string;
  strumPattern: string;
  ctxRhythm: string;
  chords: { rootIndex: number; quality: ChordQualityId; label: string }[];
}

export const CHORD_PROGRESSIONS: ChordProgression[] = [
  {
    id: 'bollywood-pop',
    title: 'Bollywood & Pop Hit Formula (I–V–vi–IV)',
    vibe: 'Works for 100+ Hindi & English songs',
    strumPattern: 'D · D U · U D U',
    ctxRhythm: '#189 Indian Pop 1 · 92 BPM',
    chords: [
      { rootIndex: 0, quality: 'maj', label: 'C' },
      { rootIndex: 7, quality: 'maj', label: 'G' },
      { rootIndex: 9, quality: 'min', label: 'Am' },
      { rootIndex: 5, quality: 'maj', label: 'F' },
    ],
  },
  {
    id: 'soulful-hindi-minor',
    title: 'Soulful Bollywood Minor (vi–V–IV–III)',
    vibe: 'Emotional Unplugged & Arijit-style feel',
    strumPattern: 'D · D U · D U',
    ctxRhythm: '#177 Keharwa 1 · 78 BPM',
    chords: [
      { rootIndex: 9, quality: 'min', label: 'Am' },
      { rootIndex: 7, quality: 'maj', label: 'G' },
      { rootIndex: 5, quality: 'maj', label: 'F' },
      { rootIndex: 4, quality: 'maj', label: 'E' },
    ],
  },
  {
    id: 'campfire-open',
    title: 'Guitar Loop (V–iii–I–II)',
    vibe: 'Practise switching between major and minor shapes',
    strumPattern: 'D · D U · U D U',
    ctxRhythm: '#022 Acoustic Guitar 8 Beat · 86 BPM',
    chords: [
      { rootIndex: 7, quality: 'maj', label: 'G' },
      { rootIndex: 4, quality: 'min', label: 'Em' },
      { rootIndex: 0, quality: 'maj', label: 'C' },
      { rootIndex: 2, quality: 'maj', label: 'D' },
    ],
  },
  {
    id: 'patriotic-march',
    title: 'Patriotic & Devotional Cadence (I–IV–V7–I)',
    vibe: 'Great for Saare Jahan Se Accha & Bhajans',
    strumPattern: 'D · U D U (4/4)',
    ctxRhythm: '#205 Keharwa Tanpura & Tabla · 76 BPM',
    chords: [
      { rootIndex: 0, quality: 'maj', label: 'C' },
      { rootIndex: 5, quality: 'maj', label: 'F' },
      { rootIndex: 7, quality: '7', label: 'G7' },
      { rootIndex: 0, quality: 'maj', label: 'C' },
    ],
  },
];

export function progressionsInKey(keyIndex: number) {
  return CHORD_PROGRESSIONS.map(progression => ({
    ...progression,
    chords: progression.chords.map(chord => {
      const rootIndex = (chord.rootIndex + keyIndex) % 12;
      const suffix = CHORD_QUALITIES.find(q => q.id === chord.quality)!.suffix;
      return { ...chord, rootIndex, label: WESTERN_NOTES[rootIndex] + suffix };
    }),
  }));
}
