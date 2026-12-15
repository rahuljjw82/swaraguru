import { useState } from 'react';
import { ChevronLeft, ChevronRight, Check, Play, Volume2 } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import type { InstrumentMode } from '../music/sargam';

const levels = ['First steps', 'Chord families', 'Playing songs', 'Advanced harmony', 'Expert workshop'];

// Guitar shapes run from the lowest string to the highest. Piano notes use scientific pitch notation.
const examples: Record<string, [string, string]> = {
  C: ['C4 E4 G4', 'x32010'],
  Cm: ['C4 Eb4 G4', 'x35543'],
  C5: ['C4 G4 C5', 'x355xx'],
  Csus2: ['C4 D4 G4', 'x30013'],
  Csus4: ['C4 F4 G4', 'x33011'],
  Cdim: ['C4 Eb4 Gb4', 'x3454x'],
  'C+': ['C4 E4 G#4', 'x3211x'],
  Cmaj7: ['C4 E4 G4 B4', 'x32000'],
  C7: ['C4 E4 G4 Bb4', 'x32310'],
  Cm7: ['C4 Eb4 G4 Bb4', 'x35343'],
  G7: ['G3 B3 D4 F4', '320001'],
  F: ['F3 A3 C4', 'xx3211'],
  G: ['G3 B3 D4', '320003'],
  Am: ['A3 C4 E4', 'x02210'],
  'C/E': ['E3 G3 C4', '032010'],
  'C/G': ['G3 C4 E4', '332010'],
  D: ['D4 F#4 A4', 'xx0232'],
  A: ['A3 C#4 E4', 'x02220'],
  Bm: ['B3 D4 F#4', 'x24432'],
  Dm7: ['D3 F3 A3 C4', 'xx0211'],
  Dm: ['D4 F4 A4', 'xx0231'],
  Cadd9: ['C4 E4 G4 D5', 'x32033'],
  C9: ['C3 E3 G3 Bb3 D4', 'x32333'],
  C6: ['C4 E4 G4 A4', 'x32210'],
  G13: ['G2 F3 B3 E4', '3x345x'],
  G11: ['G2 F3 A3 C4', '3x321x'],
  A7: ['A3 C#4 E4 G4', 'x02020'],
  Fm: ['F3 Ab3 C4', 'xx3111'],
  Bm7b5: ['B3 D4 F4 A4', 'x2323x'],
  Bdim7: ['B3 D4 F4 Ab4', 'x2313x'],
  'G7b9': ['G2 F3 B3 D4 Ab4', '3x3434'],
  Db7: ['Db3 F3 Ab3 Cb4', 'x4342x'],
  'Dm9': ['D3 F3 C4 E4', 'x5355x'],
  'G7alt': ['G2 F3 Ab3 B3 Eb4', '3x3444'],
  Cmaj9: ['C3 E3 B3 D4', 'x3243x'],
};

type Lesson = {
  title: string;
  chords: string[];
  idea: string;
  practice: string;
  question: string;
  options: string[];
  answer: number;
  why: string;
};

const lessons: Lesson[] = [
  {
    title: 'Your first chord', chords: ['C'],
    idea: 'Play C, E and G one at a time. Now play them together. You hear a C major chord. C is the root, the note that gives the chord its name. E is the third and G is the fifth. With C as Sa, these notes are Sa, Ga and Pa.',
    practice: 'Find C just to the left of a pair of black keys. Use your right thumb, middle finger and little finger. On guitar, start on the fifth string. Pick each string slowly, fix any buzz, then strum once and count to four.',
    question: 'Which notes make C major?', options: ['C D E', 'C E G', 'C F A'], answer: 1,
    why: 'Count C as 1 in C D E F G A B. Take 1, 3 and 5.',
  },
  {
    title: 'Distances and the power chord', chords: ['C5', 'C'],
    idea: 'A semitone is one fret or the very next piano key, including black keys. E to F is one semitone. A perfect fifth is seven semitones above the root. A power chord uses that pair and often repeats the root an octave higher, 12 semitones up.',
    practice: 'Play C and G. Count seven small steps up from C, starting at zero. Add a higher C, then compare with C major. On guitar, let only the strings marked with numbers ring.',
    question: 'What does C5 leave out of C major?', options: ['The root', 'The fifth', 'The third'], answer: 2,
    why: 'Without E or E♭, the sound leaves major or minor open.',
  },
  {
    title: 'Major and minor', chords: ['C', 'Cm'],
    idea: 'Measure from the root. Major uses 0, 4, 7 semitones. Minor uses 0, 3, 7. The ♭ sign lowers a note by one semitone and ♯ raises it by one. The letter m means minor. Cm is C, E♭, G.',
    practice: 'Hold C and G steady. Alternate E and E♭ every four counts. On guitar, compare the two shapes by picking the second string. Hum the note that changes before you play it.',
    question: 'How do you turn a major triad into minor?', options: ['Lower its third one semitone', 'Lower its root', 'Raise its fifth'], answer: 0,
    why: 'Only the third changes. A triad is a three-note chord built in thirds.',
  },
  {
    title: 'Suspended sounds', chords: ['Csus2', 'Csus4', 'C'],
    idea: 'Sus means suspended. Replace the third with the second for sus2 or the fourth for sus4. D or F takes the place of E. The two outside notes C and G can stay still.',
    practice: 'Count 1, 2, 3, 4. Play Csus4 for two beats and C for two. Listen to F moving down to E. Repeat with Csus2 and listen to D moving up.',
    question: 'Which note replaces E in Csus4?', options: ['D', 'F', 'A'], answer: 1,
    why: 'F is degree 4 of C major. D is degree 2.',
  },
  {
    title: 'Diminished and augmented', chords: ['Cdim', 'Cm', 'C', 'C+'],
    idea: 'A diminished triad stacks two minor thirds, three semitones each. Its formula is 1, ♭3, ♭5. An augmented triad stacks two major thirds, four semitones each. Its formula is 1, 3, ♯5. The plus sign means augmented.',
    practice: 'Compare Cm with Cdim. Listen for G falling to G♭. Then compare C with C+ and hear G rise to G♯. Pick the changed note separately before sounding the whole chord.',
    question: 'Which distances form a diminished triad?', options: ['0, 4, 8', '0, 3, 7', '0, 3, 6'], answer: 2,
    why: 'Three plus three makes six semitones from root to diminished fifth.',
  },
  {
    title: 'Three kinds of seventh', chords: ['Cmaj7', 'C7', 'Cm7'],
    idea: 'Add a fourth note above a triad. Cmaj7 has B, eleven semitones above C. C7 has B♭, ten semitones above C. This is a dominant seventh. Cm7 also has B♭ and lowers E to E♭.',
    practice: 'Alternate Cmaj7 and C7. Sing B, then B♭. Next keep B♭ and change E to E♭. A guitar shape may leave out the fifth to make room for the third and seventh.',
    question: 'Which symbol means C E G B♭?', options: ['C7', 'Cmaj7', 'Cm7'], answer: 0,
    why: 'A plain 7 means a major triad with a minor seventh.',
  },
  {
    title: 'Tension and release', chords: ['G7', 'C'],
    idea: 'In C major, G is scale step 5. Its dominant seventh chord, G7, often leads home to C. B and F inside G7 are six semitones apart. This tense interval is called a tritone.',
    practice: 'Play B and F together, then move B up to C and F down to E. On guitar, use the open B and first fret of the thin E string, then fret B at 1 and release E. Play both full chords.',
    question: 'Where does F usually move in G7 to C?', options: ['G♯', 'E', 'B'], answer: 1,
    why: 'F falls one semitone to E while B rises one semitone to C.',
  },
  {
    title: 'Inversions and slash chords', chords: ['C', 'C/E', 'C/G'],
    idea: 'The bass is the lowest sounding note. Put the third in the bass for first inversion or the fifth for second inversion. A slash tells you which bass to use. C/E means C major with E underneath.',
    practice: 'Play C E G, then E G C, then G C E. Sing the lowest sound each time. On guitar, notice which thick string starts each shape. Keep a slow, even pulse.',
    question: 'What is the bass of C/G?', options: ['C', 'E', 'G'], answer: 2,
    why: 'The note after the slash is the bass. The root stays C.',
  },
  {
    title: 'Find chords in a key', chords: ['C', 'Dm', 'F', 'G', 'Am'],
    idea: 'Start on each note of C D E F G A B and take every other note. You get C, Dm, Em, F, G, Am and Bdim. Roman numerals show their positions. Capitals mean major, lowercase means minor and ° means diminished.',
    practice: 'Write I, ii, iii, IV, V, vi, vii°. Say the matching chord names aloud. Play I, IV, V, I for four beats each. Then start on vi and listen for the change.',
    question: 'What is vi in C major?', options: ['Am', 'F', 'A major'], answer: 0,
    why: 'A is step six. A, C and E make A minor.',
  },
  {
    title: 'Keep a song moving', chords: ['C', 'G', 'Am', 'F'],
    idea: 'A progression is a sequence of chords. I–V–vi–IV is common in pop. In 4/4, each bar has four quarter-note beats. Start with one chord per bar at 60 beats per minute.',
    practice: 'Count aloud. Play on beat 1 and prepare the next shape on beat 4. On guitar, use slow downstrokes. On keys, play the root with your left hand and the chord with your right. Aim for three loops without pausing.',
    question: 'How many beats are in this four-bar loop?', options: ['4', '16', '12'], answer: 1,
    why: 'Four bars times four beats gives 16 beats.',
  },
  {
    title: 'Move a song to another key', chords: ['D', 'A', 'Bm', 'G'],
    idea: 'Transposing moves every note by the same distance. C to D is two semitones. C–G–Am–F becomes D–A–Bm–G. The major and minor qualities stay the same.',
    practice: 'Play the new loop. Find F♯ in D major. On guitar you can also put a capo at fret 2 and use C, G, Am and F shapes. Use the displayed D shapes without a capo.',
    question: 'Move Am up two semitones. What do you get?', options: ['B major', 'Gm', 'Bm'], answer: 2,
    why: 'A moves to B and the minor quality stays.',
  },
  {
    title: 'The ii–V–I turnaround', chords: ['Dm7', 'G7', 'Cmaj7'],
    idea: 'In C major, ii–V–I gives Dm7, G7 and Cmaj7. Thirds and sevenths are guide tones. They tell your ear which chord is sounding, even when the fifth is missing.',
    practice: 'Play F and C, then F and B, then E and B. Only one voice changes each time. Add D, G and C below. On guitar, play the shapes for two, two and four beats.',
    question: 'Which pair defines G7 here?', options: ['B and F', 'G and D', 'E and B'], answer: 0,
    why: 'B is the third and F is the minor seventh of G7.',
  },
  {
    title: 'Sixths, add9 and ninths', chords: ['C6', 'Cadd9', 'C9'],
    idea: 'C6 adds A to C major. The ninth is the second one octave higher. Cadd9 adds D without a seventh. C9 includes the dominant seventh B♭ and D. The fifth may be left out.',
    practice: 'Play a C triad. Add A, then replace A with a high D. Finally include B♭ and listen for the pull toward F. Split wide chords between your hands.',
    question: 'What does C9 add to the sound of Cadd9?', options: ['B', 'B♭', 'F♯'], answer: 1,
    why: 'A plain 9 implies a minor seventh. A major seventh needs the symbol maj9.',
  },
  {
    title: 'Elevenths and thirteenths', chords: ['G11', 'G13', 'Cmaj7'],
    idea: 'Keep stacking thirds above the seventh. The 9th, 11th and 13th are higher forms of 2, 4 and 6. On G these are A, C and E. Voicing means choosing which notes to play and where to put them.',
    practice: 'Try G, F, A, C for G11, leaving out B to avoid the close B–C clash. For G13 keep G and F, include B and add E on top. Resolve to Cmaj7. On guitar, mute the strings marked ×.',
    question: 'Which note gives G13 its thirteenth?', options: ['C', 'A', 'E'], answer: 2,
    why: 'Count six steps from G in G major. E is degree 6, also called 13 an octave up.',
  },
  {
    title: 'Secondary dominants', chords: ['C', 'A7', 'Dm', 'G7'],
    idea: 'A chord can briefly make another chord feel like home. A7 points to Dm because A is the fifth of D. In C major this is V7/ii, read as five-seven of two.',
    practice: 'Play C–A7–Dm–G7–C. Hum C, C♯, D across the first three chords. Repeat with Am instead of A7 and compare how strongly Dm arrives.',
    question: 'Why does C♯ work in A7?', options: ['It leads up to D', 'It belongs to C major', 'It is the fifth of A'], answer: 0,
    why: 'C♯ is the third of A7 and sits a semitone below the temporary target D.',
  },
  {
    title: 'Borrow a minor chord', chords: ['F', 'Fm', 'C'],
    idea: 'C major and C minor share a root. They are parallel keys. Borrowing Fm from C minor changes IV to iv. This technique is called modal interchange.',
    practice: 'Play F–Fm–C. Bring out A, A♭ and G above the chords. On guitar, follow the G string from fret 2 to 1 to open. Try this at the end of a familiar song in C.',
    question: 'Which note changes F into Fm?', options: ['C to B', 'A to A♭', 'F to E'], answer: 1,
    why: 'The third falls one semitone. The root and fifth stay the same.',
  },
  {
    title: 'Two diminished sevenths', chords: ['Bm7b5', 'Bdim7', 'C'],
    idea: 'B half-diminished, written Bø7 or Bm7♭5, is B D F A. Fully diminished B°7 lowers A to A♭. Four equal minor thirds divide an octave, so the fully diminished shape repeats every three frets.',
    practice: 'Hold B, D and F. Move A down to A♭. Resolve B up to C and A♭ down to G. On guitar, slide the Bdim7 shape up three frets and compare its note names.',
    question: 'How far apart are adjacent notes in a closed diminished seventh?', options: ['Four semitones', 'Two semitones', 'Three semitones'], answer: 2,
    why: 'Four equal gaps of three semitones fill 12 semitones including the return to the octave.',
  },
  {
    title: 'Altered dominant colours', chords: ['G7', 'G7b9', 'G7alt', 'Cmaj7'],
    idea: 'Altered dominants keep the third and seventh while changing the fifth or ninth. Here G7♭9 adds A♭. Our G7alt uses A♭ and E♭, the flat ninth and flat thirteenth. Other altered voicings are possible.',
    practice: 'Play G7♭9 to Cmaj7. Hear A♭ fall to G. Add E♭ in G7alt and resolve it up to E. Practise the two lines alone, then restore the bass and guide tones.',
    question: 'Which note is the flat ninth of G?', options: ['A♭', 'A', 'B♭'], answer: 0,
    why: 'The normal ninth is A. Lower it by one semitone.',
  },
  {
    title: 'Tritone substitution', chords: ['Dm7', 'G7', 'Db7', 'Cmaj7'],
    idea: 'Replace a dominant seventh with one whose root is six semitones away. G7 has B and F as guide tones. D♭7 has F and C♭. On the instrument C♭ sounds like B, so both chords share the same tension.',
    practice: 'Compare Dm7–G7–Cmaj7 with Dm7–D♭7–Cmaj7. Play the new bass alone, D–D♭–C. Then add the guide tones. Keep the bass softer than the melody.',
    question: 'Which dominant seventh can replace G7 here?', options: ['D7', 'D♭7', 'Gmaj7'], answer: 1,
    why: 'D♭ is a tritone from G and the guide tones exchange roles.',
  },
  {
    title: 'Arrange your own ending', chords: ['Dm9', 'G13', 'G7alt', 'Cmaj9'],
    idea: 'Start with ii–V–I. Pick a top line first, then add the bass, guide tones and colour notes. Try E–E–E♭–D. On piano, keep the low register open. On guitar, let common notes ring while other fingers move.',
    practice: 'Record yourself playing Dm9 for four beats, G13 for two, G7alt for two and Cmaj9 for eight. Listen for an even pulse and the top line. Repeat in F using Gm9–C13–C7alt–Fmaj9. Finally create your own four-bar ending.',
    question: 'Which top line matches the displayed piano examples?', options: ['D G G C', 'F B B E', 'E E E♭ D'], answer: 2,
    why: 'The highest note shapes the melody. Compare that line alone with the complete arrangement.',
  },
];

const storageKey = 'swaraguru_chord_course_v1';
const pitch: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const tuning = [40, 45, 50, 55, 59, 64];

function loadCourse() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    const done: number[] = lessons.flatMap((_, i) => Array.isArray(saved.done) && saved.done.includes(i) ? [i] : []);
    return { index: Number.isInteger(saved.index) && lessons[saved.index] ? Number(saved.index) : 0, done };
  } catch {
    return { index: 0, done: [] as number[] };
  }
}

function noteMidi(note: string) {
  const accidental = note[1] === 'b' ? -1 : note[1] === '#' ? 1 : 0;
  return 12 * (Number(note.slice(-1)) + 1) + pitch[note[0]] + accidental;
}

function display(name: string) {
  return name.replace(/b/g, '♭').replace(/#/g, '♯');
}

export function ChordCourse({ instrument }: { instrument: InstrumentMode }) {
  const [{ index, done }, setProgress] = useState(loadCourse);
  const [guitar, setGuitar] = useState(instrument === 'guitar');
  const [selected, setSelected] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [warning, setWarning] = useState('');
  const lesson = lessons[index];
  const current = lesson.chords[selected];
  const [keys, frets] = examples[current];
  const notes = guitar ? frets.split('') : keys.split(' ');
  const midis = notes.map((note, i) => guitar ? tuning[i] + Number(note) : noteMidi(note));
  const firstIncomplete = lessons.findIndex((_, i) => !done.includes(i));
  const level = Math.floor(index / 4);
  const chordTones = keys.split(' ').filter(note => !guitar || midis.some(midi => midi % 12 === noteMidi(note) % 12));

  function save(next: number, completed: number[]) {
    const progress = { index: next, done: completed };
    setProgress(progress);
    try {
      localStorage.setItem(storageKey, JSON.stringify(progress));
    } catch {
      setWarning('Progress is available for this session only.');
    }
  }

  function openLesson(next: number) {
    save(next, done);
    setChoice(null);
    setSelected(0);
    window.scrollTo(0, 0);
  }

  function play(numbers: number[], slow = false) {
    try {
      soundEngine.playChord(numbers.filter(Number.isFinite), guitar ? 'guitar' : 'keyboard',
        slow ? 'arpeggio' : guitar ? 'strum' : 'block');
    } catch {
      setWarning('Audio is unavailable here. Use the notes below on your instrument.');
    }
  }

  return (
    <section className="course" aria-label="Chord course">
      <header className="course-head">
        <div>
          <h1>Chord course</h1>
          <div className="course-progress">
            <progress value={done.length} max={lessons.length} />
            {done.length} of {lessons.length} passed
          </div>
        </div>
        <select aria-label="Choose a chord lesson" value={index} onChange={e => openLesson(Number(e.target.value))}>
          {levels.map((name, group) => (
            <optgroup key={name} label={name}>
              {lessons.map((item, i) => Math.floor(i / 4) === group && (
                <option value={i} key={item.title}>{done.includes(i) ? '✓ ' : ''}{i + 1}. {item.title}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </header>
      <div className="course-grid">
        <article>
          <div className="course-label">{levels[level]} · Lesson {index + 1}</div>
          <h2>{lesson.title}</h2>
          <p>{lesson.idea}</p>
          <h3>Try it yourself</h3>
          <p>{lesson.practice}</p>
        </article>
        <section className="sound-lab" aria-label="Play chord examples">
          <div className="course-row">
            <h3>Play along</h3>
            <div className="course-switch">
              {['Guitar', 'Keyboard'].map((name, i) => (
                <button key={name} aria-pressed={guitar === (i === 0)} onClick={() => setGuitar(i === 0)}>{name}</button>
              ))}
            </div>
          </div>
          <div className="chord-choices">
            {lesson.chords.map((name, i) => (
              <button key={name} aria-pressed={i === selected} onClick={() => setSelected(i)}>{display(name)}</button>
            ))}
          </div>
          <div className="note-display" aria-live="polite">
            <strong>{display(current)}</strong>
            <span>{display(chordTones.map(note => note.slice(0, -1)).join(' · '))}</span>
          </div>
          <div className="course-notes">
            {notes.map((note, i) => (
              <button key={i} disabled={note === 'x'} onClick={() => play([midis[i]])}>
                <small>{guitar ? ['E', 'A', 'D', 'G', 'B', 'e'][i] : 'Key'}</small>
                {note === 'x' ? '×' : display(note)}
              </button>
            ))}
          </div>
          <small>{guitar ? 'Thick to thin strings. Numbers are frets. 0 is open, × is silent.' : 'Tap each key from low to high. C4 is middle C. Use both hands for wide chords.'}</small>
          <div className="course-actions">
            <button className="course-primary" onClick={() => play(midis)}><Play size={16}/> Hear chord</button>
            <button onClick={() => play(midis, true)}><Volume2 size={17}/> One by one</button>
          </div>
        </section>
      </div>
      <section className="course-quiz">
        <div className="course-label">Quick check {done.includes(index) && '· Passed'}</div>
        <h3>{lesson.question}</h3>
        <div className="course-options">
          {lesson.options.map((answer, i) => (
            <button key={answer} aria-pressed={choice === i} onClick={() => {
              setChoice(i);
              if (i === lesson.answer && !done.includes(index)) save(index, [...done, index]);
            }}>{choice === i && i === lesson.answer && <Check size={16}/>} {answer}</button>
          ))}
        </div>
        <div role="status">
          {choice !== null && <p>{choice === lesson.answer ? 'Correct! ' : 'Try again. '}{lesson.why}</p>}
          {done.length === lessons.length && <p>You passed every lesson. Try your final arrangement in a new key.</p>}
          {warning && <p>{warning}</p>}
        </div>
      </section>
      <div className="course-row">
        <button disabled={index === 0} onClick={() => openLesson(index - 1)}><ChevronLeft size={16}/> Previous</button>
        {index < lessons.length - 1
          ? <button className="course-primary" onClick={() => openLesson(index + 1)}>Next lesson <ChevronRight size={16}/></button>
          : <button className="course-primary" onClick={() => openLesson(Math.max(0, firstIncomplete))}>Review lessons</button>}
      </div>
    </section>
  );
}
