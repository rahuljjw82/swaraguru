import { WESTERN_NOTES } from './sargam';

export interface CtxToneItem {
  number: string;
  name: string;
  category: 'Indian' | 'Piano & Keys' | 'Guitar & Strings';
  bestFor: string;
}

export interface CtxRhythmItem {
  number: string;
  name: string;
  taalBeats: string;
  category: 'Tanpura + Tabla' | 'Indian Taal' | 'Folk & Pop';
  bestFor: string;
}

export interface CtxChordModeItem {
  value: number;
  display: string;
  title: string;
  recommended?: boolean;
  howItWorks: string;
}

export interface CtxPanelFunction {
  button: string;
  whatItDoes: string;
  steps: string;
}

export interface SongCtxPreset {
  tone: string;
  layerTone?: string;
  rhythm: string;
  tempo: number;
  chordMode: string;
  leftHandChords: string[]; // relative to C scale; dynamically transposed for display!
  playingTip: string;
}

export const CTX_TONES: CtxToneItem[] = [
  { number: '337', name: 'Harmonium 1', category: 'Indian', bestFor: 'Alankars, Bhajans, Raag Bilawal & Kafi practice' },
  { number: '338', name: 'Harmonium 2', category: 'Indian', bestFor: 'Warm fuller classical Harmonium tone' },
  { number: '333', name: 'Sitar 1', category: 'Indian', bestFor: 'Raag Yaman, Bhupali, Bhairav (use Pitch Bend wheel for Meend!)' },
  { number: '336', name: 'Sitar Pad', category: 'Indian', bestFor: 'Ambient devotional & atmospheric Raga intros' },
  { number: '363', name: 'Bansuri 1', category: 'Indian', bestFor: 'Soulful Raag Shivranjani, Bhupali & Bollywood melodies' },
  { number: 'Indian Bank', name: 'Santoor / Sarod / Shehnai', category: 'Indian', bestFor: 'Festive melodies, Kashmiri/folk riffs & expressive leads' },
  { number: 'Indian Bank', name: 'Tanpura / Shruti Box', category: 'Indian', bestFor: 'Dedicated drone layer for pure pitch & Sur training' },
  { number: '001', name: 'Stage Piano', category: 'Piano & Keys', bestFor: 'Clean Western + Sargam note clarity, Happy Birthday & Pop' },
  { number: 'Piano Bank', name: 'Warm Electric Piano', category: 'Piano & Keys', bestFor: 'Bollywood unplugged ballads & chord progressions' },
  { number: 'Strings Bank', name: 'Warm Strings (Layer)', category: 'Guitar & Strings', bestFor: 'Press LAYER with Piano or Harmonium for concert fullness' },
  { number: 'Guitar Bank', name: 'Nylon / Steel Guitar', category: 'Guitar & Strings', bestFor: 'Matching tone when practicing alongside acoustic guitar' },
];

export const CTX_RHYTHMS: CtxRhythmItem[] = [
  { number: '205', name: 'Keharwa Tanpura & Tabla', taalBeats: '8 Beats (4+4)', category: 'Tanpura + Tabla', bestFor: 'BEST for daily Sargam, Alankars, Raag Kafi & Bollywood songs!' },
  { number: '206', name: 'Dadra Tanpura & Tabla', taalBeats: '6 Beats (3+3)', category: 'Tanpura + Tabla', bestFor: 'Light classical, ghazals, waltz & flowing melodies' },
  { number: '207', name: 'Teen Taal Tanpura & Tabla', taalBeats: '16 Beats (4+4+4+4)', category: 'Tanpura + Tabla', bestFor: 'Classical Ragas (Yaman, Bhupali, Bhairav, Bilawal)!' },
  { number: '208', name: 'Rupak Tanpura & Tabla', taalBeats: '7 Beats (3+2+2)', category: 'Tanpura + Tabla', bestFor: 'Intermediate classical phrasing & devotional songs' },
  { number: '209', name: 'Deepchandi Tanpura & Tabla', taalBeats: '14 Beats (3+4+3+4)', category: 'Tanpura + Tabla', bestFor: 'Thumri, expressive semi-classical practice' },
  { number: '177', name: 'Keharwa 1', taalBeats: '8 beats', category: 'Indian Taal', bestFor: 'Hindi songs and patriotic melodies' },
  { number: '183', name: 'Bhajan 1', taalBeats: '8 beats', category: 'Indian Taal', bestFor: 'Bhajans and aarti' },
  { number: '189', name: 'Indian Pop 1', taalBeats: '4/4', category: 'Folk & Pop', bestFor: 'Bollywood chord progressions' },
  { number: '171', name: 'Bhangra 1', taalBeats: '4/4', category: 'Folk & Pop', bestFor: 'Punjabi folk and dance music' },
];

// CT-X9000IN appendix, Rhythm List. Prefer the first style in a song's preset.
const rhythmStyles: [RegExp, string][] = [
  [/bhajan 2/i, '#184 Bhajan 2'],
  [/bhajan|devotional|aarti|spiritual|भजन|आरती/i, '#183 Bhajan 1'],
  [/bhangra 2/i, '#172 Bhangra 2'],
  [/bhangra|punjabi/i, '#171 Bhangra 1'],
  [/garba|dandiya/i, '#175 Garba 1'],
  [/rajasthani/i, '#198 Rajasthani'],
  [/qawwali/i, '#200 Qawwali'],
  [/keh[ae]rwa|keherwa|ghazal/i, '#177 Keharwa 1'],
  [/dadra/i, '#173 Dadra 1'],
  [/indian pop 2/i, '#190 Indian Pop 2'],
  [/indian pop 3/i, '#191 Indian Pop 3'],
  [/indian pop 4/i, '#192 Indian Pop 4'],
  [/indian pop 5/i, '#193 Indian Pop 5'],
  [/indian pop|bollywood|hindi/i, '#189 Indian Pop 1'],
  [/waltz/i, '#077 Waltz 1'],
  [/6\/8 slow rock/i, '#265 6/8 Slow Rock'],
  [/6\/8.*ballad/i, '#226 6/8 Ballad'],
  [/6\/8/i, '#010 6/8 Pop'],
  [/8.beat ballad/i, '#268 8 Beat Ballad'],
  [/slow ballad/i, '#220 Slow Ballad 1'],
  [/ballad/i, '#224 Pop Ballad'],
  [/60s pop/i, '#019 60’s Pop'],
  [/80s pop|synth pop/i, '#008 80’s Synth Pop'],
  [/8.beat chill/i, '#025 Mellow 8 Beat'],
  [/country/i, '#164 Country Pop'],
  [/shuffle|blues/i, '#041 Shuffle Blues'],
  [/acoustic|folk/i, '#022 Acoustic Guitar 8 Beat'],
  [/rock/i, '#035 80’s Pop Rock'],
  [/jazz|swing/i, '#072 Swing'],
  [/reggae/i, '#102 Reggae'],
  [/latin|rumba/i, '#096 Pop Rhumba'],
  [/dance|electronic/i, '#056 Chart Dance'],
  [/hip.hop/i, '#059 Hip-Hop'],
  [/march/i, '#085 March 1'],
];

export function suggestRhythm(style: string): string {
  const preset = CTX_RHYTHMS.find((item) => style.startsWith('#' + item.number));
  if (preset) return '#' + preset.number + ' ' + preset.name;
  return rhythmStyles.find(([pattern]) => pattern.test(style))?.[1] ?? '#023 Straight 8 Beat';
}

export const CTX_CHORD_MODES: CtxChordModeItem[] = [
  {
    value: 1,
    display: 'CASIO Cd',
    title: 'CASIO CHORD (1-Finger Beginner)',
    howItWorks: 'Press 1 key on left side for Major, 2 keys for Minor, 3 keys for 7th. Great if you are just starting two-hand play!',
  },
  {
    value: 2,
    display: 'Fingerd1',
    title: 'FINGERED 1 (Standard — Recommended)',
    recommended: true,
    howItWorks: 'Play the real 3-note chord (e.g., C + E + G) on the left accompaniment zone. Builds true musician hand habits!',
  },
  {
    value: 3,
    display: 'Fingerd2',
    title: 'FINGERED 2 (Altered / Jazz)',
    howItWorks: 'Recognizes rootless and advanced chord voicings for intermediate players.',
  },
  {
    value: 4,
    display: 'FgOnBass',
    title: 'FINGERED ON BASS (Slash Chords)',
    howItWorks: 'Lowest note played becomes the bass note (e.g. C/G) — awesome for cinematic Bollywood intros.',
  },
  {
    value: 5,
    display: 'FgAssist',
    title: 'FINGERED ASSIST (Hybrid)',
    howItWorks: 'Bridges 1-finger and full chords — plays Major with 1 finger or Minor with 2 fingers automatically.',
  },
  {
    value: 6,
    display: 'FulRange',
    title: 'FULL RANGE CHORD (Pro 61-Key)',
    howItWorks: 'No split limit! Play melody & chords anywhere across all 61 keys and the CT-X9000IN detects chords automatically.',
  },
];

export const CTX_PANEL_FUNCTIONS: CtxPanelFunction[] = [
  {
    button: 'ACCOMP + SYNCHRO START',
    whatItDoes: 'Turns on Auto-Accompaniment backing band (Bass + Tabla/Drums + Harmony) triggered by your left hand.',
    steps: '1) Pick Rhythm (e.g. #205) → 2) Press [ACCOMP] so screen shows ACCOMP ON → 3) Press [SYNCHRO START] → 4) Play any left-hand chord to start the band instantly!',
  },
  {
    button: 'FUNCTION → ChordMod',
    whatItDoes: 'Switches between 1-finger CASIO CHORD, FINGERED 1, and FULL RANGE chord detection.',
    steps: 'Press [FUNCTION] → use arrows to find "ChordMod" → turn Dial or press [+] / [-] to pick "2: Fingerd1" (recommended) or "1: CASIO Cd".',
  },
  {
    button: 'LAYER (Upper 1 + Upper 2)',
    whatItDoes: 'Stacks 2 instruments together (e.g., Stage Piano + Warm Strings, or Harmonium + Tanpura).',
    steps: 'Select main tone → press [LAYER] → pick second tone using Category/Dial → press [MIXER] if you want to lower Upper 2 volume.',
  },
  {
    button: 'SPLIT (Left + Right)',
    whatItDoes: 'Divides the 61 keys into a Left-Hand Bass/Chord zone and Right-Hand Melody zone.',
    steps: 'Press [SPLIT] → select Lower tone → adjust split key via [FUNCTION] → "SplitPt" (default F#3).',
  },
  {
    button: 'TRANSPOSE',
    whatItDoes: 'Play in easy C-scale white keys while sounding in any singer’s Sa (C#, D, G, etc.)!',
    steps: 'Press [TRANSPOSE - / +] (e.g., +1 shifts C → C# Kali 1; +2 shifts C → D). Remember to reset to 00 when done!',
  },
  {
    button: 'REGISTRATION MEMORY (128 Slots)',
    whatItDoes: 'Saves your complete song setup (Tone + Rhythm + Tempo + Split/Layer) into 16 Banks × 8 Buttons.',
    steps: 'Hold [STORE] + press any Registration button [1–8] to save. Press [BANK] to switch banks 1–16 for instant 1-tap recall!',
  },
  {
    button: 'PITCH BEND WHEEL (Indian Meend)',
    whatItDoes: 'Glides smoothly between Swaras just like Sitar, Bansuri, or Guitar string bends!',
    steps: 'Play a Swara with your right hand (e.g. Bansuri #363 or Sitar #333) and gently roll the left wheel up/down to slide into the next Swara.',
  },
  {
    button: 'USB-MIDI TO SWARAGURU',
    whatItDoes: 'Connects CT-X9000IN directly to this PC/laptop for instant, zero-noise auto-detection!',
    steps: 'Connect a standard USB Type-B (printer-style) cable from CT-X9000IN "USB TO HOST" port to laptop → SwaraGuru automatically displays a green "MIDI" badge in the header!',
  },
];

// Helper to transpose chord labels from C-base to the currently selected Sa scale
function transposeChordLabel(chordInC: string, semitoneShift: number): string {
  const match = chordInC.match(/^([A-G]#?)(.*)$/);
  if (!match) return chordInC;
  const [, root, suffix] = match;
  const idx = WESTERN_NOTES.indexOf(root as (typeof WESTERN_NOTES)[number]);
  if (idx === -1) return chordInC;
  return `${WESTERN_NOTES[(idx + semitoneShift + 12) % 12]}${suffix}`;
}

export function getCtx9000PresetForLesson(lessonId: string, saId: string): SongCtxPreset {
  const saIdx = Math.max(0, WESTERN_NOTES.indexOf(saId as (typeof WESTERN_NOTES)[number]));

  const basePresets: Record<string, SongCtxPreset> = {
    'shuddha-saptak': {
      tone: '#337 Harmonium 1 (or #001 Stage Piano)',
      rhythm: '#205 Keharwa Tanpura & Tabla',
      tempo: 72,
      chordMode: 'Fingerd1 (ACCOMP ON)',
      leftHandChords: ['C', 'G', 'F', 'C'],
      playingTip: 'Keep Left Hand holding C Major (Sa-Ga-Pa) on beats 1–4 while Right Hand climbs Sa Re Ga Ma Pa Dha Ni Sa.',
    },
    'alankar-double': {
      tone: '#001 Stage Piano (or #337 Harmonium 1)',
      rhythm: '#205 Keharwa Tanpura & Tabla',
      tempo: 80,
      chordMode: 'Fingerd1',
      leftHandChords: ['C', 'F', 'G', 'C'],
      playingTip: 'Turn on CT-X9000IN [METRONOME] or Rhythm #205 Variation 1 for crisp steady double-strokes.',
    },
    'alankar-triplets': {
      tone: '#337 Harmonium 1',
      rhythm: '#207 Teen Taal Tanpura & Tabla',
      tempo: 84,
      chordMode: 'Fingerd1',
      leftHandChords: ['C', 'Am', 'F', 'G'],
      playingTip: 'Use Variation 1 first, then hit [FILL-IN] → Variation 2 once your 3-note waves feel smooth!',
    },
    'alankar-four': {
      tone: '#001 Stage Piano',
      rhythm: '#207 Teen Taal Tanpura & Tabla',
      tempo: 88,
      chordMode: 'Fingerd1',
      leftHandChords: ['C', 'G', 'Am', 'G'],
      playingTip: 'Every 4 notes fit cleanly inside one 4-beat Vibhag of Teen Taal (#207)!',
    },
    'alankar-jumps': {
      tone: '#333 Sitar 1 (or #001 Stage Piano)',
      rhythm: '#205 Keharwa Tanpura & Tabla',
      tempo: 78,
      chordMode: 'Fingerd1',
      leftHandChords: ['C', 'F', 'G7', 'C'],
      playingTip: 'Sitar 1 (#333) makes third-jumps (Sa-Ga, Re-Ma) sparkle clearly!',
    },
    'komal-tivra-lab': {
      tone: '#337 Harmonium 1',
      rhythm: '#205 Keharwa Tanpura & Tabla (or Tanpura Only)',
      tempo: 68,
      chordMode: 'ACCOMP OFF (Focus on pure ears)',
      leftHandChords: ['C', 'Cm', 'C'],
      playingTip: 'Switch between C Major (Shuddha Ga) and C Minor (Komal ga) to hear the Komal difference!',
    },
    'raag-bhupali': {
      tone: '#363 Bansuri 1 (or #333 Sitar 1)',
      layerTone: 'Warm Strings (soft via MIXER)',
      rhythm: '#207 Teen Taal Tanpura & Tabla',
      tempo: 76,
      chordMode: 'Fingerd1',
      leftHandChords: ['C', 'Am', 'G', 'C'],
      playingTip: 'Try gently touching the Pitch Bend wheel on Ga (Vadi) for an authentic flute glide!',
    },
    'raag-yaman': {
      tone: '#333 Sitar 1 (or #363 Bansuri 1)',
      layerTone: 'Sitar Pad (#336)',
      rhythm: '#207 Teen Taal Tanpura & Tabla',
      tempo: 72,
      chordMode: 'Fingerd1',
      leftHandChords: ['C', 'D', 'G', 'C'],
      playingTip: 'Notice D Major uses F# (Tivra Ma!) — playing D Major in your left hand brings Raag Yaman alive!',
    },
    'raag-kafi': {
      tone: '#337 Harmonium 1 (or Santoor)',
      rhythm: '#205 Keharwa Tanpura & Tabla',
      tempo: 82,
      chordMode: 'Fingerd1',
      leftHandChords: ['Cm', 'Bb', 'F', 'Cm'],
      playingTip: 'Use Minor root chord (Komal Ga!) + Keharwa beat for an instant Sufi/Bollywood vibe.',
    },
    'raag-shivranjani': {
      tone: '#363 Bansuri 1',
      layerTone: 'Warm Strings',
      rhythm: '#206 Dadra Tanpura & Tabla',
      tempo: 72,
      chordMode: 'Fingerd1',
      leftHandChords: ['Cm', 'G', 'Cm'],
      playingTip: 'Dadra (#206) 6-beat sway + Bansuri 1 (#363) is magical for Raag Shivranjani!',
    },
    'raag-bhairav': {
      tone: '#333 Sitar 1 (or Shehnai)',
      rhythm: '#207 Teen Taal Tanpura & Tabla',
      tempo: 66,
      chordMode: 'ACCOMP ON (Drone focus)',
      leftHandChords: ['C', 'C#', 'Fm', 'C'],
      playingTip: 'Play slow & majestic — save this dawn setup into Registration Bank 1 Button [5]!',
    },
    'raag-bilawal-pakad': {
      tone: '#337 Harmonium 1',
      rhythm: '#207 Teen Taal Tanpura & Tabla',
      tempo: 78,
      chordMode: 'Fingerd1',
      leftHandChords: ['C', 'F', 'G', 'C'],
      playingTip: 'Bright morning scale — try pressing [AHar/Arp] (Auto Harmonize) to hear automatic 2-part harmony!',
    },
    'melody-saare-jahan': {
      tone: '#363 Bansuri 1 or #001 Stage Piano',
      layerTone: 'Warm Strings',
      rhythm: '#177 Keharwa 1',
      tempo: 76,
      chordMode: 'Fingerd1 (ACCOMP ON + SYNCHRO START)',
      leftHandChords: ['C', 'G', 'F', 'C'],
      playingTip: 'Press [INTRO] before playing "Saare Jahan" for a grand stage opening, then [ENDING] on the final Sa!',
    },
    'melody-jana-gana': {
      tone: '#001 Stage Piano + LAYER Warm Strings',
      rhythm: '#177 Keharwa 1',
      tempo: 72,
      chordMode: 'Fingerd1 (ACCOMP ON)',
      leftHandChords: ['C', 'F', 'G7', 'C'],
      playingTip: 'Layering Stage Piano + Warm Strings gives a full patriotic orchestra sound on CT-X9000IN!',
    },
    'melody-happy-birthday': {
      tone: '#001 Stage Piano (or Electric Piano)',
      rhythm: '#077 Waltz 1',
      tempo: 84,
      chordMode: 'CASIO Cd or Fingerd1',
      leftHandChords: ['C', 'G7', 'F', 'C'],
      playingTip: 'Switch chord to G7 on "to you", back to C on line 2, and lift to F Major on "dear friend"!',
    },
  };

  const chosen = basePresets[lessonId] || {
    tone: '#337 Harmonium 1 or #001 Stage Piano',
    rhythm: '#205 Keharwa Tanpura & Tabla',
    tempo: 74,
    chordMode: 'Fingerd1',
    leftHandChords: ['C', 'F', 'G', 'C'],
    playingTip: 'Use Registration Memory [STORE] + [1] once your Tone & Rhythm feel comfortable!',
  };

  return {
    ...chosen,
    playingTip: chosen.playingTip.replace(/\b[A-G](?:#|7)?(?!\w)/g, (note) => transposeChordLabel(note, saIdx)),
    leftHandChords: chosen.leftHandChords.map((c) => {
      // Handle flat Bb cleanly as A#
      const normalized = c.startsWith('Bb') ? `A#${c.slice(2)}` : c;
      return transposeChordLabel(normalized, saIdx);
    }),
  };
}
