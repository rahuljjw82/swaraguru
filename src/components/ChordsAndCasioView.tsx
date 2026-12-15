import {Pair,shapes} from './MusicLab';
import React, { useEffect, useRef, useState } from 'react';
import {
  progressionsInKey,
  CHORD_QUALITIES,
  type ChordQualityId,
  getChordMidis,
  getChordNoteNames,

} from '../music/chords';
import {
  CTX_CHORD_MODES,
  CTX_PANEL_FUNCTIONS,
  CTX_RHYTHMS,
  CTX_TONES,
} from '../music/casioCtx9000';
import { getSwaraInfo, isBlackKey, WESTERN_NOTES } from '../music/sargam';
import { soundEngine } from '../audio/soundEngine';
import { assetUrl } from '../utils/assetUrl';
import {
  Guitar,
  Keyboard,
  Volume2,
  Play,
  Square,
  Search,
  Sliders,
  Sparkles,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';

interface ChordsAndCasioViewProps {
  saMidi: number;
}



export const ChordsAndCasioView: React.FC<ChordsAndCasioViewProps> = ({ saMidi }) => {
  const [subTab, setSubTab] = useState<'chords' | 'ctx9000'>('chords');
  const [keyIndex, setKeyIndex] = useState(saMidi % 12);
  const [rootIndex, setRootIndex] = useState(saMidi % 12);
  const progressions = progressionsInKey(keyIndex);
  const [quality, setQuality] = useState<ChordQualityId>('maj');
  const [searchQuery, setSearchQuery] = useState('');

  // Chord progression playback state
  const [playingProgId, setPlayingProgId] = useState<string | null>(null);
  const [activeProgStep, setActiveProgStep] = useState<number>(-1);
  const progTimersRef = useRef<number[]>([]);

  const stopProg = () => {
    progTimersRef.current.forEach((id) => window.clearTimeout(id));
    progTimersRef.current = [];
    setPlayingProgId(null);
    setActiveProgStep(-1);
  };

  useEffect(() => {
    return () => {
      progTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const qDef = CHORD_QUALITIES.find((q) => q.id === quality) || CHORD_QUALITIES[0];
  const rootName = WESTERN_NOTES[rootIndex];
  const chordSymbol = `${rootName}${qDef.suffix}`;
  const noteNames = getChordNoteNames(rootIndex, quality);
  const keyboardMidis = getChordMidis(rootIndex, quality, 60); // C4 base
  const playProgression = (progId: string) => {
    if (playingProgId === progId) {
      stopProg();
      return;
    }
    stopProg();
    const prog = progressions.find((p) => p.id === progId);
    if (!prog) return;
    setPlayingProgId(progId);

    let elapsed = 50;
    const stepMs = 1500;
    prog.chords.forEach((ch, idx) => {
      const tId = window.setTimeout(() => {
        setActiveProgStep(idx);
        setRootIndex(ch.rootIndex);
        setQuality(ch.quality);
        const midis = getChordMidis(ch.rootIndex, ch.quality, 48);
        soundEngine.playChord(midis, 'keyboard', 'block');
        const strumTimer = window.setTimeout(() => {
          const symbol = WESTERN_NOTES[ch.rootIndex]+CHORD_QUALITIES.find(q=>q.id===ch.quality)!.suffix;
          const gMidis = shapes(symbol)![0].notes;
          soundEngine.playChord(gMidis, 'guitar', 'strum');
        }, 420);
        progTimersRef.current.push(strumTimer);
      }, elapsed);
      progTimersRef.current.push(tId);
      elapsed += stepMs;
    });

    const endId = window.setTimeout(() => {
      setPlayingProgId(null);
      setActiveProgStep(-1);
    }, elapsed + 300);
    progTimersRef.current.push(endId);
  };

  // Filtered CT-X9000IN Tones & Rhythms
  const q = searchQuery.trim().toLowerCase();
  const filteredTones = CTX_TONES.filter(
    (t) =>
      !q ||
      t.name.toLowerCase().includes(q) ||
      t.number.toLowerCase().includes(q) ||
      t.bestFor.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q)
  );
  const filteredRhythms = CTX_RHYTHMS.filter(
    (r) =>
      !q ||
      r.name.toLowerCase().includes(q) ||
      r.number.toLowerCase().includes(q) ||
      r.bestFor.toLowerCase().includes(q) ||
      r.taalBeats.toLowerCase().includes(q)
  );

  // Mini 2-octave keyboard for chord visualizer (C4=60 .. B5=83)
  const chordKeysWhite: number[] = [];
  const chordKeysBlack: { midi: number; leftWhiteIdx: number }[] = [];
  for (let m = 60; m <= 83; m++) {
    if (!isBlackKey(m)) chordKeysWhite.push(m);
    else chordKeysBlack.push({ midi: m, leftWhiteIdx: chordKeysWhite.length - 1 });
  }
  const wkW = 36;
  const wkH = 122;
  const bkW = 22;
  const bkH = 74;

  return (
    <div className="chords-casio-view">
      {/* Compact Chord Master Strip */}
      <div className="tab-sketch-banner compact">
        <img
          src={assetUrl('sketches/chord-master-sketch.jpg')}
          alt="Chord Master Sketch"
          className="tab-sketch-thumb compact"
        />
        <div className="tab-sketch-copy">
          <h2 className="section-heading">Chords &amp; Casio CT-X9000IN</h2>
          <p className="section-sub">Guitar &amp; Keyboard chords + CT-X9000IN Tones, Rhythms &amp; Chord Modes</p>
        </div>

        <div className="seg-group" role="tablist">
          <button
            className={`seg-btn ${subTab === 'chords' ? 'active' : ''}`}
            onClick={() => setSubTab('chords')}
          >
            All Chords
          </button>
          <button
            className={`seg-btn ${subTab === 'ctx9000' ? 'active' : ''}`}
            onClick={() => setSubTab('ctx9000')}
          >
            CT-X9000IN Manual
          </button>
        </div>
      </div>

      {subTab === 'chords' && (
        <>
          {/* Root & Chord Quality Selectors */}
          <section className="studio-card">
            <div className="chord-picker-block">
              <form style={{display:'flex',gap:8,flexWrap:'wrap'}} onSubmit={e=>{
                e.preventDefault();
                const field=e.currentTarget.elements.namedItem('symbol') as HTMLInputElement;
                const name=field.value.trim().replace(/^./,c=>c.toUpperCase());
                const note=shapes(name)?.[0].notes[0];
                const q=CHORD_QUALITIES.find(q=>q.suffix===name.replace(/^[A-G][#♯b♭]?/,''));
                if(!note||!q){field.setCustomValidity('Use a chord from the families below, such as Bb, F#m or Cmaj7.');field.reportValidity();return}
                stopProg();setKeyIndex(note%12);setRootIndex(note%12);setQuality(q.id);
              }}>
                <input className="studio-text-input" style={{flex:'1 1 145px',minWidth:0}} name="symbol" placeholder="Try Am, B♭ or Cmaj7" aria-label="Chord symbol" onInput={e=>e.currentTarget.setCustomValidity('')}/>
                <button className="btn-amber btn-sm">Show shapes</button>
              </form>
              <div className="picker-label">1. Choose a key for chords and progressions</div>
              <div className="root-pills-grid">
                {WESTERN_NOTES.map((note, idx) => {
                  const isSharp = note.includes('#');
                  return (
                    <button
                      key={note}
                      aria-pressed={keyIndex === idx}
                      className={`root-pill ${keyIndex === idx ? 'active' : ''} ${isSharp ? 'sharp' : ''}`}
                      onClick={() => {
                        stopProg();
                        setKeyIndex(idx);
                        setRootIndex(idx);
                        soundEngine.playChord(getChordMidis(idx, quality, 60), 'keyboard', 'block');
                      }}
                    >
                      {note}
                      {isSharp && <small> / {WESTERN_NOTES[idx + 1]}♭</small>}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="chord-picker-block">
              <div className="picker-label">2. Select Chord Family</div>
              <div className="quality-pills-row">
                {CHORD_QUALITIES.map((qd) => (
                  <button
                    key={qd.id}
                    className={`filter-pill ${quality === qd.id ? 'active' : ''}`}
                    onClick={() => {
                      stopProg();
                      setQuality(qd.id);
                      soundEngine.playChord(getChordMidis(rootIndex, qd.id, 60), 'keyboard', 'block');
                    }}
                  >
                    {qd.label} ({rootName}{qd.suffix})
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Visual Chord Inspector: Guitar Diagram + Keyboard Diagram + Formula */}
          <div className="chord-visual-grid">
            {/* Left: Chord Identity & Guitar Box Diagram */}
            <section className="studio-card chord-box-card">
              <div className="chord-box-header">
                <div>
                  <span className="instrument-badge guitar-badge">
                    <Guitar size={13} /> GUITAR CHORD
                  </span>
                  <h3 className="chord-hero-name">
                    {chordSymbol} <span className="chord-hero-sub">{qDef.label}</span>
                  </h3>
                </div>
              </div>
              <Pair name={chordSymbol}/>
            </section>

            {/* Right: Keyboard Chord Diagram + Indian Sargam Formula + Casio CT-X9000IN Tip */}
            <section className="studio-card chord-keys-card">
              <div className="chord-box-header">
                <div>
                  <span className="instrument-badge keyboard-badge">
                    <Keyboard size={13} /> KEYBOARD & CT-X9000IN CHORD
                  </span>
                  <h3 className="chord-hero-name">
                    Notes: {noteNames.join(' · ')}
                  </h3>
                </div>
                <div className="chord-action-row">
                  <button
                    className="btn-primary btn-sm"
                    onClick={() => soundEngine.playChord(keyboardMidis, 'keyboard', 'block')}
                  >
                    <Volume2 size={15} /> Play Keys
                  </button>
                  <button
                    className="btn-ghost btn-sm"
                    onClick={() => soundEngine.playChord(keyboardMidis, 'keyboard', 'arpeggio')}
                  >
                    Arpeggio
                  </button>
                </div>
              </div>

              {/* 2-Octave Keyboard Chord Visualizer */}
              <div className="keyboard-scroll">
                <svg
                  viewBox={`0 0 ${chordKeysWhite.length * wkW} ${wkH + 8}`}
                  className="chord-mini-kb-svg"
                  aria-label={`${chordSymbol} keyboard chord diagram`}
                >
                  {chordKeysWhite.map((midi, i) => {
                    const active = keyboardMidis.includes(midi);
                    const isRoot = midi === keyboardMidis[0];
                    const x = i * wkW;
                    const noteLbl = WESTERN_NOTES[midi % 12];
                    const sw = getSwaraInfo(midi, saMidi).swara.display;
                    return (
                      <g
                        key={midi}
                        onClick={() => soundEngine.playNote(midi, 'keyboard', 0.9, 0.34)}
                        style={{ cursor: 'pointer' }}
                      >
                        <rect
                          x={x + 1}
                          y="1"
                          width={wkW - 2}
                          height={wkH}
                          rx="5"
                          fill={isRoot ? '#F59E0B' : active ? '#818CF8' : '#F1F5F9'}
                          stroke={active ? '#312E81' : '#334155'}
                          strokeWidth={active ? 2 : 1}
                        />
                        <text
                          x={x + wkW / 2}
                          y={wkH - 22}
                          textAnchor="middle"
                          fill={active ? '#090D16' : '#334155'}
                          fontSize="11"
                          fontWeight="800"
                        >
                          {noteLbl}
                        </text>
                        <text
                          x={x + wkW / 2}
                          y={wkH - 8}
                          textAnchor="middle"
                          fill={active ? '#1E1B4B' : '#64748B'}
                          fontSize="9"
                          fontWeight="700"
                        >
                          {sw}
                        </text>
                      </g>
                    );
                  })}

                  {chordKeysBlack.map(({ midi, leftWhiteIdx }) => {
                    const active = keyboardMidis.includes(midi);
                    const isRoot = midi === keyboardMidis[0];
                    const x = (leftWhiteIdx + 1) * wkW - bkW / 2;
                    const noteLbl = WESTERN_NOTES[midi % 12];
                    return (
                      <g
                        key={midi}
                        onClick={(e) => {
                          e.stopPropagation();
                          soundEngine.playNote(midi, 'keyboard', 0.9, 0.34);
                        }}
                        style={{ cursor: 'pointer' }}
                      >
                        <rect
                          x={x}
                          y="0"
                          width={bkW}
                          height={bkH}
                          rx="4"
                          fill={isRoot ? '#D97706' : active ? '#4F46E5' : '#0F172A'}
                          stroke={active ? '#E0E7FF' : '#020617'}
                          strokeWidth={active ? 2 : 1}
                        />
                        <text
                          x={x + bkW / 2}
                          y={bkH - 10}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="8.5"
                          fontWeight="800"
                        >
                          {noteLbl}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="chord-theory-grid">
                <div className="theory-pill-box">
                  <span className="tip-tag">INDIAN SARGAM FORMULA</span>
                  <strong>{qDef.sargamFormula}</strong>
                  <span className="theory-sub">{qDef.mood}</span>
                </div>
                <div className="theory-pill-box">
                  <span className="tip-tag">KEYBOARD FINGERING</span>
                  <strong>Left Hand: 5 – 3 – 1 · Right Hand: 1 – 3 – 5</strong>
                  <span className="theory-sub">Root note ({rootName}) is highlighted in gold.</span>
                </div>
              </div>

              <div className="ctx-mini-callout">
                <Sparkles size={15} className="text-amber" />
                <div>
                  <strong>Casio CT-X9000IN Tip:</strong> {qDef.casioChordRule}
                </div>
              </div>
            </section>
          </div>

          {/* Popular Chord Progressions Trainer */}
          <section className="studio-card">
            <div className="section-top-bar">
              <div>
                <h3 className="sub-heading">Progressions in {WESTERN_NOTES[keyIndex]} major</h3>
                <p className="section-sub">
                  Tap any chord to see its notes, or play the whole sequence.
                </p>
              </div>
            </div>

            <div className="prog-grid">
              {progressions.map((prog) => {
                const isPlaying = playingProgId === prog.id;
                return (
                  <div key={prog.id} className={`prog-card ${isPlaying ? 'playing' : ''}`}>
                    <div className="prog-card-top">
                      <div>
                        <h4 className="prog-title">{prog.title}</h4>
                        <p className="prog-vibe">{prog.vibe}</p>
                      </div>
                      <button
                        className={`btn-sm ${isPlaying ? 'btn-amber active-demo' : 'btn-primary'}`}
                        onClick={() => playProgression(prog.id)}
                      >
                        {isPlaying ? <Square size={13} /> : <Play size={13} />}
                        <span>{isPlaying ? 'Stop' : 'Play'}</span>
                      </button>
                    </div>

                    <div className="prog-chords-row">
                      {prog.chords.map((c, idx) => (
                        <button
                          key={idx}
                          className={`prog-chord-chip ${isPlaying && activeProgStep === idx ? 'active' : ''}`}
                          onClick={() => {
                            stopProg();
                            setRootIndex(c.rootIndex);
                            setQuality(c.quality);
                            soundEngine.playChord(getChordMidis(c.rootIndex, c.quality, 48), 'keyboard', 'block');
                          }}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>

                    <div className="prog-meta">
                      <span>🎸 Strum: <strong>{prog.strumPattern}</strong></span>
                      <span>🎹 CT-X9000IN: <strong>{prog.ctxRhythm}</strong></span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      {subTab === 'ctx9000' && (
        <>
          {/* Casio CT-X9000IN Hero Header */}
          <section className="studio-card ctx-hero-card">
            <div className="ctx-hero-top">
              <div>
                <span className="instrument-badge guitar-badge">
                  <Sliders size={13} /> CASIO CT-X9000IN MASTER GUIDE
                </span>
                <h3 className="ctx-hero-title">
                  800 AiX Tones (43 Indian) · 250 Rhythms (39 Indian) · 128 Registrations
                </h3>
                <p className="section-sub">
                  Complete reference for setting up Chord Modes, Indian Tones, Tanpura+Tabla Rhythms, Split/Layer & USB-MIDI right on your CT-X9000IN.
                </p>
              </div>
              <div className="search-box-wrap">
                <Search size={15} className="search-icon" />
                <input
                  type="text"
                  className="studio-search-input"
                  placeholder="Search Harmonium, Sitar, Keharwa, #205…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
          </section>

          {/* 6 Chord Modes on CT-X9000IN */}
          <section className="studio-card">
            <h3 className="sub-heading">
              How to Select Chord Mode on Casio CT-X9000IN: <code>[FUNCTION] → ChordMod → [+] / [-]</code>
            </h3>
            <div className="ctx-chord-modes-grid">
              {CTX_CHORD_MODES.map((m) => (
                <div key={m.value} className={`ctx-mode-card ${m.recommended ? 'recommended' : ''}`}>
                  <div className="ctx-mode-top">
                    <span className="ctx-mode-num">Mode {m.value}</span>
                    <code className="ctx-lcd">{m.display}</code>
                    {m.recommended && (
                      <span className="rec-badge">
                        <CheckCircle2 size={12} /> Best
                      </span>
                    )}
                  </div>
                  <div className="ctx-mode-title">{m.title}</div>
                  <p className="ctx-mode-desc">{m.howItWorks}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Searchable Tones & Indian Rhythms Side-by-Side */}
          <div className="ctx-two-col">
            <section className="studio-card">
              <h3 className="sub-heading">Top Indian & Studio Tones (CT-X9000IN)</h3>
              <div className="ctx-list">
                {filteredTones.map((t, i) => (
                  <div key={i} className="ctx-list-row">
                    <span className="ctx-num-badge">{t.number}</span>
                    <div className="ctx-row-body">
                      <div className="ctx-row-title">
                        <strong>{t.name}</strong>
                        <span className="meta-chip">{t.category}</span>
                      </div>
                      <div className="ctx-row-sub">{t.bestFor}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="studio-card">
              <h3 className="sub-heading">Indian Rhythms & Tanpura+Tabla Loops (#205–#209)</h3>
              <div className="ctx-list">
                {filteredRhythms.map((r, i) => (
                  <div key={i} className="ctx-list-row">
                    <span className="ctx-num-badge amber">{r.number}</span>
                    <div className="ctx-row-body">
                      <div className="ctx-row-title">
                        <strong>{r.name}</strong>
                        <span className="meta-chip">{r.taalBeats}</span>
                      </div>
                      <div className="ctx-row-sub">{r.bestFor}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* All Panel Functions Step-by-Step */}
          <section className="studio-card">
            <h3 className="sub-heading">
              <BookOpen size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              Essential CT-X9000IN Panel Buttons & Step-by-Step Working
            </h3>
            <div className="ctx-fn-grid">
              {CTX_PANEL_FUNCTIONS.map((fn, i) => (
                <div key={i} className="ctx-fn-card">
                  <div className="ctx-fn-btn-label">{fn.button}</div>
                  <div className="ctx-fn-what">{fn.whatItDoes}</div>
                  <div className="ctx-fn-steps">{fn.steps}</div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
