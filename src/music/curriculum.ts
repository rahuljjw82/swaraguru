export type LessonCategory = 'basics' | 'alankar' | 'raga' | 'melody' | 'custom';
export type Difficulty = 'Beginner' | 'Intermediate' | 'Challenge';

export interface LessonNote {
  /** Semitone offset relative to Madhya Sa (0 = Sa, 2 = Re, 4 = Ga, 5 = Ma, 7 = Pa, 9 = Dha, 11 = Ni, 12 = Taar Sa, -1 = Mandra Ni) */
  offset: number;
  /** Beat length for demo playback and rhythm mode (1 = quarter beat, 2 = held note, 0.5 = quick note) */
  beats?: number;
  /** Optional phrase break marker for visual grouping */
  groupEnd?: boolean;
  /** Optional lyrical or musical hint */
  hint?: string;
}

export interface Lesson {
  id: string;
  title: string;
  subtitle: string;
  category: LessonCategory;
  difficulty: Difficulty;
  bpm: number;
  /** Scale swaras used (semitones 0..11) — highlighted gently on fretboard & keyboard */
  scaleSemitones: number[];
  /** Optional classical metadata */
  thaat?: string;
  timeOfDay?: string;
  vadiSamvadi?: string;
  guruTip: string;
  notes: LessonNote[];
}

function n(offsets: number[], groupSize?: number): LessonNote[] {
  return offsets.map((offset, i) => ({
    offset,
    beats: 1,
    groupEnd: groupSize ? (i + 1) % groupSize === 0 && i !== offsets.length - 1 : false,
  }));
}

export const CURRICULUM: Lesson[] = [
  // ================= BASICS & ALANKARS =================
  {
    id: 'shuddha-saptak',
    title: 'First Steps: Sa Re Ga Ma Pa Dha Ni Sa',
    subtitle: 'Master all 7 Shuddha Swaras going up (Aaroh) and coming back down (Avroh)',
    category: 'basics',
    difficulty: 'Beginner',
    bpm: 72,
    scaleSemitones: [0, 2, 4, 5, 7, 9, 11],
    thaat: 'Bilawal Thaat',
    guruTip: 'Keep your eyes on the glowing green pitch arc. On guitar, press just behind the metal fret wire; on keyboard, tuck your thumb under on Ma!',
    notes: [
      ...n([0, 2, 4, 5, 7, 9, 11, 12], 8).map((x, idx) => (idx === 7 ? { ...x, groupEnd: true } : x)),
      ...n([12, 11, 9, 7, 5, 4, 2, 0]),
    ],
  },
  {
    id: 'alankar-double',
    title: 'Alankar 1: Double-Note Control',
    subtitle: 'Play every Swara twice cleanly to build steady rhythm and finger precision',
    category: 'alankar',
    difficulty: 'Beginner',
    bpm: 80,
    scaleSemitones: [0, 2, 4, 5, 7, 9, 11],
    thaat: 'Bilawal Thaat',
    guruTip: 'Both hits of each note should sound identical in volume and pitch. Guitar: try alternate picking (Down-Up)!',
    notes: n([0, 0, 2, 2, 4, 4, 5, 5, 7, 7, 9, 9, 11, 11, 12, 12], 2),
  },
  {
    id: 'alankar-triplets',
    title: 'Alankar 2: 3-Note Wave (Sa Re Ga)',
    subtitle: 'Classic Indian finger-agility pattern moving in waves of 3 notes',
    category: 'alankar',
    difficulty: 'Beginner',
    bpm: 84,
    scaleSemitones: [0, 2, 4, 5, 7, 9, 11],
    thaat: 'Bilawal Thaat',
    guruTip: 'Notice how each group starts one Swara higher: S-R-G, then R-G-m, then G-m-P. Don’t rush the jump!',
    notes: n([
      0, 2, 4,
      2, 4, 5,
      4, 5, 7,
      5, 7, 9,
      7, 9, 11,
      9, 11, 12,
    ], 3),
  },
  {
    id: 'alankar-four',
    title: 'Alankar 3: 4-Note Speed Ladder',
    subtitle: 'Smooth four-swara runs to train finger independence on guitar & keys',
    category: 'alankar',
    difficulty: 'Intermediate',
    bpm: 88,
    scaleSemitones: [0, 2, 4, 5, 7, 9, 11],
    thaat: 'Bilawal Thaat',
    guruTip: 'Look one note ahead while playing. Keep your fingers relaxed and close to the fretboard or keys.',
    notes: n([
      0, 2, 4, 5,
      2, 4, 5, 7,
      4, 5, 7, 9,
      5, 7, 9, 11,
      7, 9, 11, 12,
    ], 4),
  },
  {
    id: 'alankar-jumps',
    title: 'Alankar 4: Skipping Swaras (S-G, R-m)',
    subtitle: 'Train your ear and fingers to skip a Swara cleanly without sliding',
    category: 'alankar',
    difficulty: 'Intermediate',
    bpm: 78,
    scaleSemitones: [0, 2, 4, 5, 7, 9, 11],
    thaat: 'Bilawal Thaat',
    guruTip: 'Skipping a note builds true Sargam fluency! Hear the target note in your head before your finger lands.',
    notes: n([
      0, 4,
      2, 5,
      4, 7,
      5, 9,
      7, 11,
      9, 12,
      12, 9,
      11, 7,
      9, 5,
      7, 4,
      5, 2,
      4, 0,
    ], 2),
  },
  {
    id: 'komal-tivra-lab',
    title: 'Komal & Tivra Lab (All 12 Swaras)',
    subtitle: 'Learn the exact 1-fret / 1-key difference between Shuddha, Komal, and Tivra notes',
    category: 'basics',
    difficulty: 'Intermediate',
    bpm: 68,
    scaleSemitones: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    thaat: 'All 12 Swaras',
    guruTip: 'Komal (re, ga, dha, ni) = 1 step LOWER than Shuddha. Tivra Ma (Ma#) = 1 step HIGHER than Shuddha Ma. Sa & Pa never change!',
    notes: [
      { offset: 0, hint: 'Sa (Fixed)' },
      { offset: 1, hint: 'Komal re' },
      { offset: 2, hint: 'Shuddha Re', groupEnd: true },
      { offset: 3, hint: 'Komal ga' },
      { offset: 4, hint: 'Shuddha Ga', groupEnd: true },
      { offset: 5, hint: 'Shuddha Ma' },
      { offset: 6, hint: 'Tivra Ma#', groupEnd: true },
      { offset: 7, hint: 'Pa (Fixed)', groupEnd: true },
      { offset: 8, hint: 'Komal dha' },
      { offset: 9, hint: 'Shuddha Dha', groupEnd: true },
      { offset: 10, hint: 'Komal ni' },
      { offset: 11, hint: 'Shuddha Ni' },
      { offset: 12, hint: 'Taar Sa' },
    ],
  },

  // ================= CORE RAGAS =================
  {
    id: 'raag-bhupali',
    title: 'Raag Bhupali (Peaceful Pentatonic)',
    subtitle: '5 joyful Swaras (Sa Re Ga Pa Dha) — skips Ma and Ni completely!',
    category: 'raga',
    difficulty: 'Beginner',
    bpm: 76,
    scaleSemitones: [0, 2, 4, 7, 9],
    thaat: 'Kalyan Thaat',
    timeOfDay: 'Early Evening',
    vadiSamvadi: 'Vadi: Ga · Samvadi: Dha',
    guruTip: 'Bhupali has NO Ma and NO Ni! Notice the big jump between Ga and Pa. Let Ga ring warmly — it is the king note (Vadi).',
    notes: [
      // Aaroh
      { offset: 0 }, { offset: 2 }, { offset: 4 }, { offset: 7 }, { offset: 9 }, { offset: 12, groupEnd: true },
      // Avroh
      { offset: 12 }, { offset: 9 }, { offset: 7 }, { offset: 4 }, { offset: 2 }, { offset: 0, groupEnd: true },
      // Pakad: G R S Ḍ S R G, P G D P G R S
      { offset: 4 }, { offset: 2 }, { offset: 0 }, { offset: -3 }, { offset: 0 }, { offset: 2 }, { offset: 4, groupEnd: true },
      { offset: 7 }, { offset: 4 }, { offset: 2 }, { offset: 0 },
    ],
  },
  {
    id: 'raag-yaman',
    title: 'Raag Yaman (Evening Majesty)',
    subtitle: 'The crown jewel of Indian music — featuring luminous Tivra Ma (Ma#)',
    category: 'raga',
    difficulty: 'Intermediate',
    bpm: 72,
    scaleSemitones: [0, 2, 4, 6, 7, 9, 11],
    thaat: 'Kalyan Thaat',
    timeOfDay: 'Evening (6–9 PM)',
    vadiSamvadi: 'Vadi: Ga · Samvadi: Ni',
    guruTip: 'Watch out for Tivra Ma (Ma#)! It is 1 fret / 1 key higher than regular Ma. Yaman famously begins on Mandra Ni (↓Ni) leading to Re!',
    notes: [
      // Classic Yaman Aaroh: Ṇ R G M D N Ṡ
      { offset: -1, hint: 'Mandra Ni' }, { offset: 2 }, { offset: 4 }, { offset: 6, hint: 'Tivra Ma!' }, { offset: 9 }, { offset: 11 }, { offset: 12, groupEnd: true },
      // Avroh: Ṡ N D P M G R S
      { offset: 12 }, { offset: 11 }, { offset: 9 }, { offset: 7 }, { offset: 6, hint: 'Tivra Ma!' }, { offset: 4 }, { offset: 2 }, { offset: 0, groupEnd: true },
      // Pakad: Ṇ R G R, P M G R, Ṇ R S
      { offset: -1 }, { offset: 2 }, { offset: 4 }, { offset: 2, groupEnd: true },
      { offset: 7 }, { offset: 6 }, { offset: 4 }, { offset: 2 }, { offset: 0 },
    ],
  },
  {
    id: 'raag-kafi',
    title: 'Raag Kafi (Folk & Bollywood Vibe)',
    subtitle: 'Expressive & groovy with Komal Ga (ga) and Komal Ni (ni)',
    category: 'raga',
    difficulty: 'Intermediate',
    bpm: 82,
    scaleSemitones: [0, 2, 3, 5, 7, 9, 10],
    thaat: 'Kafi Thaat (Dorian)',
    timeOfDay: 'Late Evening / Anytime',
    vadiSamvadi: 'Vadi: Pa · Samvadi: Sa',
    guruTip: 'Both Ga and Ni are Komal (flat by 1 semitone). Tons of Bollywood and Sufi songs use Raag Kafi!',
    notes: [
      { offset: 0 }, { offset: 2 }, { offset: 3, hint: 'Komal ga' }, { offset: 5 }, { offset: 7 }, { offset: 9 }, { offset: 10, hint: 'Komal ni' }, { offset: 12, groupEnd: true },
      { offset: 12 }, { offset: 10 }, { offset: 9 }, { offset: 7 }, { offset: 5 }, { offset: 3 }, { offset: 2 }, { offset: 0, groupEnd: true },
      // Pakad: S S R R g g m m P
      { offset: 0 }, { offset: 2 }, { offset: 3 }, { offset: 5 }, { offset: 7 }, { offset: 5 }, { offset: 3 }, { offset: 2 }, { offset: 0 },
    ],
  },
  {
    id: 'raag-shivranjani',
    title: 'Raag Shivranjani (Soulful Emotion)',
    subtitle: '5-note Bhupali transformed by Komal Ga (ga) — haunting and unforgettable',
    category: 'raga',
    difficulty: 'Beginner',
    bpm: 72,
    scaleSemitones: [0, 2, 3, 7, 9],
    thaat: 'Kafi Thaat',
    timeOfDay: 'Midnight',
    vadiSamvadi: 'Vadi: Pa · Samvadi: Sa',
    guruTip: 'Compare this with Bhupali: just lowering Ga by 1 semitone to Komal ga completely changes the emotion from happy to deeply soulful!',
    notes: [
      { offset: 0 }, { offset: 2 }, { offset: 3, hint: 'Komal ga!' }, { offset: 7 }, { offset: 9 }, { offset: 12, groupEnd: true },
      { offset: 12 }, { offset: 9 }, { offset: 7 }, { offset: 3 }, { offset: 2 }, { offset: 0, groupEnd: true },
      // Signature melodic phrase
      { offset: 7 }, { offset: 9 }, { offset: 7 }, { offset: 3 }, { offset: 2 }, { offset: 0 },
    ],
  },
  {
    id: 'raag-bhairav',
    title: 'Raag Bhairav (Majestic Dawn)',
    subtitle: 'Powerful ancient morning raga using Komal Re (re) and Komal Dha (dha)',
    category: 'raga',
    difficulty: 'Challenge',
    bpm: 66,
    scaleSemitones: [0, 1, 4, 5, 7, 8, 11],
    thaat: 'Bhairav Thaat',
    timeOfDay: 'Early Morning (Dawn)',
    vadiSamvadi: 'Vadi: dha · Samvadi: re',
    guruTip: 'Feel the wide dramatic gap between Komal re and Shuddha Ga (3 frets / 3 keys!) and between Komal dha and Shuddha Ni.',
    notes: [
      { offset: 0 }, { offset: 1, hint: 'Komal re' }, { offset: 4 }, { offset: 5 }, { offset: 7 }, { offset: 8, hint: 'Komal dha' }, { offset: 11 }, { offset: 12, groupEnd: true },
      { offset: 12 }, { offset: 11 }, { offset: 8 }, { offset: 7 }, { offset: 5 }, { offset: 4 }, { offset: 1 }, { offset: 0, groupEnd: true },
      // Pakad: G m d P, G m r S
      { offset: 4 }, { offset: 5 }, { offset: 8 }, { offset: 7, groupEnd: true },
      { offset: 4 }, { offset: 5 }, { offset: 1 }, { offset: 0 },
    ],
  },
  {
    id: 'raag-bilawal-pakad',
    title: 'Raag Bilawal (Morning Sunshine)',
    subtitle: 'Classic zig-zag Bilawal phrasing with bright Shuddha Swaras',
    category: 'raga',
    difficulty: 'Beginner',
    bpm: 78,
    scaleSemitones: [0, 2, 4, 5, 7, 9, 11],
    thaat: 'Bilawal Thaat',
    timeOfDay: 'Morning (6–9 AM)',
    vadiSamvadi: 'Vadi: Dha · Samvadi: Ga',
    guruTip: 'Bilawal loves the graceful turn G-R-G-P-D-N-Ṡ. Keep your transitions smooth without rushing!',
    notes: [
      { offset: 0 }, { offset: 2 }, { offset: 4 }, { offset: 2 }, { offset: 4 }, { offset: 7 }, { offset: 9 }, { offset: 11 }, { offset: 12, groupEnd: true },
      { offset: 12 }, { offset: 11 }, { offset: 9 }, { offset: 7 }, { offset: 5 }, { offset: 4 }, { offset: 2 }, { offset: 0 },
    ],
  },

  // ================= ICONIC MELODIES =================
  {
    id: 'melody-saare-jahan',
    title: 'Saare Jahan Se Accha',
    subtitle: 'Play the iconic patriotic melody in pure Sargam on Guitar or Keyboard',
    category: 'melody',
    difficulty: 'Beginner',
    bpm: 76,
    scaleSemitones: [0, 2, 4, 5, 7, 9, 11],
    guruTip: 'Phrase 1 ("Saare jahan se accha"): G R S Ṇ S R G m G R S. Phrase 2 ("Hindustaan hamaara"): S R G P m G R S!',
    notes: [
      // Saa-re ja-haan se ac-cha
      { offset: 4, hint: 'Saa-' }, { offset: 2, hint: 're' }, { offset: 0, hint: 'ja-' }, { offset: -1, hint: 'haan' },
      { offset: 0, hint: 'se' }, { offset: 2, hint: 'ac-' }, { offset: 4, hint: 'chaa', groupEnd: true },
      // Hin-du-si-taan ha-maa-raa
      { offset: 5, hint: 'Hin-' }, { offset: 4, hint: 'du-' }, { offset: 2, hint: 'si-' }, { offset: 0, hint: 'taan' },
      { offset: 2, hint: 'ha-' }, { offset: 4, hint: 'maa-' }, { offset: 2, hint: 'raa', groupEnd: true },
      // Hum bul-bu-lein hain is-ki
      { offset: 4 }, { offset: 7 }, { offset: 7 }, { offset: 9 }, { offset: 7 }, { offset: 5 }, { offset: 4, groupEnd: true },
      // Ye gul-si-taan ha-maa-raa
      { offset: 5 }, { offset: 4 }, { offset: 2 }, { offset: 0 }, { offset: 2 }, { offset: 0 },
    ],
  },
  {
    id: 'melody-jana-gana',
    title: 'Jana Gana Mana (Opening)',
    subtitle: 'Set in Raag Alhaiya Bilawal — clean Shuddha Swaras with gentle leaps',
    category: 'melody',
    difficulty: 'Beginner',
    bpm: 72,
    scaleSemitones: [0, 2, 4, 5, 7, 9, 11],
    guruTip: 'Keep the repeated Ga notes steady and even, then lift cleanly into Ma on "Jaya Hey"!',
    notes: [
      // Ja-na Ga-na Ma-na A-dhi-naa-ya-ka
      { offset: 0, hint: 'Ja-' }, { offset: 2, hint: 'na' }, { offset: 4, hint: 'Ga-' }, { offset: 4, hint: 'na' },
      { offset: 4, hint: 'Ma-' }, { offset: 4, hint: 'na' }, { offset: 4, hint: 'A-' }, { offset: 4, hint: 'dhi-' },
      { offset: 4, hint: 'naa-' }, { offset: 2, hint: 'ya-' }, { offset: 4, hint: 'ka', groupEnd: true },
      // Ja-ya Hey
      { offset: 5, hint: 'Ja-' }, { offset: 4, hint: 'ya' }, { offset: 2, hint: 'Hey', groupEnd: true },
      // Bhaa-ra-ta Bhaa-gya Vi-dhaa-taa
      { offset: 4 }, { offset: 4 }, { offset: 4 }, { offset: 2 }, { offset: 2 }, { offset: 2 }, { offset: -1 }, { offset: 2 }, { offset: 0 },
    ],
  },
  {
    id: 'melody-happy-birthday',
    title: 'Happy Birthday in Sargam',
    subtitle: 'Fun crowd-pleaser using Mandra Pa up to Madhya Pa — great jump practice!',
    category: 'melody',
    difficulty: 'Beginner',
    bpm: 84,
    scaleSemitones: [0, 2, 4, 5, 7, 9, 11],
    guruTip: 'Starts on Mandra Pa (↓Pa) and leaps up to Sa and Taar Pa! Nail that octave jump on line 3.',
    notes: [
      // Hap-py Birth-day to you
      { offset: -5, hint: '↓Pa' }, { offset: -5 }, { offset: -3, hint: '↓Dha' }, { offset: -5 }, { offset: 0, hint: 'Sa' }, { offset: -1, hint: '↓Ni', groupEnd: true },
      // Hap-py Birth-day to you
      { offset: -5 }, { offset: -5 }, { offset: -3 }, { offset: -5 }, { offset: 2, hint: 'Re' }, { offset: 0, hint: 'Sa', groupEnd: true },
      // Hap-py Birth-day dear friend
      { offset: -5 }, { offset: -5 }, { offset: 7, hint: 'Pa!' }, { offset: 4, hint: 'Ga' }, { offset: 0, hint: 'Sa' }, { offset: -1, hint: '↓Ni' }, { offset: -3, hint: '↓Dha', groupEnd: true },
      // Hap-py Birth-day to you
      { offset: 5, hint: 'Ma' }, { offset: 5 }, { offset: 4, hint: 'Ga' }, { offset: 0, hint: 'Sa' }, { offset: 2, hint: 'Re' }, { offset: 0, hint: 'Sa' },
    ],
  },
];

/**
 * Generates a custom targeted correction drill from notes the student struggled with!
 */
export function createMistakeDrillLesson(missedOffsets: number[]): Lesson {
  const unique = Array.from(new Set(missedOffsets)).slice(0, 6);
  const pool = unique.length > 0 ? unique : [0, 3, 4, 6];
  const notes: LessonNote[] = [];

  // Interleave Sa (anchor) with each weak Swara so the student hears & corrects the interval from Sa!
  pool.forEach((off, idx) => {
    notes.push({ offset: 0, hint: 'Anchor Sa' });
    notes.push({ offset: off, hint: 'Fix this note!' });
    notes.push({ offset: off, hint: 'Confirm it!', groupEnd: idx !== pool.length - 1 });
  });
  notes.push({ offset: 0, hint: 'Resolve to Sa' });

  const scaleSemitones = Array.from(
    new Set([0, ...pool.map((o) => ((o % 12) + 12) % 12)])
  );

  return {
    id: `mistake-drill-${Date.now()}`,
    title: 'Guru Mistake Fixer Drill',
    subtitle: `Targeted ear & finger repair for ${pool.length} tricky Swara${pool.length > 1 ? 's' : ''}`,
    category: 'custom',
    difficulty: 'Intermediate',
    bpm: 68,
    scaleSemitones,
    guruTip: 'We anchor on Sa first, then land on the Swara you missed twice in a row so your fingers and ears lock it in permanently!',
    notes,
  };
}
