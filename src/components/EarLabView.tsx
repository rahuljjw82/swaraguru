import React, { useEffect, useState } from 'react';
import type { PitchReading } from '../audio/pitchDetector';
import {
  getSwaraInfo,
  type InstrumentMode,
  type LabelMode,
  SWARAS,
} from '../music/sargam';
import { soundEngine, type SynthVoice } from '../audio/soundEngine';
import { PitchGauge } from './PitchGauge';
import { SwaraPitchRibbon } from './SwaraPitchRibbon';
import { GuitarFretboard } from './GuitarFretboard';
import { StudioKeyboard } from './StudioKeyboard';
import { assetUrl } from '../utils/assetUrl';
import { Ear, Volume2, CheckCircle2, XCircle, Sparkles } from 'lucide-react';

interface EarLabViewProps {
  reading: PitchReading | null;
  rms: number;
  saMidi: number;
  labelMode: LabelMode;
  instrument: InstrumentMode;
  micActive: boolean;
  synthVoice: SynthVoice;
  onVirtualPlay: (midi: number) => void;
}

const EAR_SCALES = [
  { id: 'shuddha', name: '7 Shuddha Swaras (Bilawal)', semis: [0, 2, 4, 5, 7, 9, 11] },
  { id: 'bhupali', name: '5 Pentatonic (Bhupali)', semis: [0, 2, 4, 7, 9] },
  { id: 'yaman', name: 'Raag Yaman (with Tivra Ma)', semis: [0, 2, 4, 6, 7, 9, 11] },
  { id: 'all12', name: 'All 12 Swaras (Pro Ear)', semis: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
];

export const EarLabView: React.FC<EarLabViewProps> = ({
  reading,
  rms,
  saMidi,
  labelMode,
  instrument,
  micActive,
  synthVoice,
  onVirtualPlay,
}) => {
  const [scaleId, setScaleId] = useState('shuddha');
  const [earActive, setEarActive] = useState(false);
  const [mysterySemi, setMysterySemi] = useState<number | null>(null);
  const [earResult, setEarResult] = useState<{
    correct: boolean;
    message: string;
  } | null>(null);
  const [earStreak, setEarStreak] = useState(0);

  const activeScale = EAR_SCALES.find((s) => s.id === scaleId) || EAR_SCALES[0];

  const startNextChallenge = (pool = activeScale.semis) => {
    const next = pool[Math.floor(Math.random() * pool.length)];
    setMysterySemi(next);
    setEarActive(true);
    setEarResult(null);

    // Anchor ear on Sa first, then play the mystery Swara!
    soundEngine.playNote(saMidi, synthVoice, 0.55, 0.28);
    setTimeout(() => {
      soundEngine.playNote(saMidi + next, synthVoice, 1.0, 0.36);
    }, 520);
  };

  const replayMystery = () => {
    if (mysterySemi == null) return;
    soundEngine.playNote(saMidi, synthVoice, 0.45, 0.25);
    setTimeout(() => {
      soundEngine.playNote(saMidi + mysterySemi, synthVoice, 1.0, 0.36);
    }, 450);
  };

  const submitAnswer = (guessedSemi: number) => {
    if (!earActive || mysterySemi == null) return;
    const targetSw = SWARAS[mysterySemi];
    const guessSw = SWARAS[guessedSemi];

    if (guessedSemi === mysterySemi) {
      soundEngine.playSuccessChime(false);
      setEarStreak((s) => s + 1);
      setEarResult({
        correct: true,
        message: `Spot on! That was ${targetSw.name} (${targetSw.display} · ${targetSw.hindi}).`,
      });
      setTimeout(() => startNextChallenge(), 1300);
    } else {
      setEarStreak(0);
      const diff = guessedSemi - mysterySemi;
      setEarResult({
        correct: false,
        message: `You guessed ${guessSw.display}, but it was ${targetSw.name} (${targetSw.display}) — ${
          Math.abs(diff)
        } semitone${Math.abs(diff) > 1 ? 's' : ''} ${diff > 0 ? 'lower' : 'higher'}. Try listening again!`,
      });
    }
  };

  // Also allow answering the Ear Trainer by playing the real instrument via Auto-Mic!
  useEffect(() => {
    if (!earActive || mysterySemi == null || !reading || earResult?.correct) return;
    if (reading.clarity < 0.86) return;
    const playedSemi = getSwaraInfo(reading.midi, saMidi).swara.semitone;
    if (playedSemi === mysterySemi) {
      const timer = setTimeout(() => {
        submitAnswer(playedSemi);
      }, 220);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reading?.midi, earActive, mysterySemi]);

  return (
    <div className="ear-lab-view">
      <div className="tab-sketch-banner compact">
        <img
          src={assetUrl('sketches/classical-raag-sketch.jpg')}
          alt="Moonlit Classical Raag Ear Training Sketch"
          className="tab-sketch-thumb compact"
        />
        <div className="tab-sketch-copy">
          <h2 className="section-heading">Free Play &amp; Ear Lab</h2>
          <p className="section-sub">
            Play freely to identify every Swara live, or test your ears with Guru&apos;s mystery note challenge
          </p>
        </div>
      </div>

      <div className="ear-top-grid">
        <PitchGauge
          reading={reading}
          rms={rms}
          saMidi={saMidi}
          labelMode={labelMode}
          micActive={micActive}
        />

        <SwaraPitchRibbon
          reading={reading}
          saMidi={saMidi}
          scaleSemitones={activeScale.semis}
        />
      </div>

      {/* Ear Trainer Mini-Game Card */}
      <div className="ear-game-card">
        <div className="ear-game-header">
          <div className="ear-game-title-wrap">
            <span className="ear-badge">
              <Ear size={15} /> SWARA EAR TRAINER
            </span>
            <p className="ear-sub">
              Guru plays <strong>Sa</strong> followed by a mystery Swara — identify it by tapping below or playing it on your guitar/keyboard!
            </p>
          </div>
          <div className="ear-controls-row">
            <select
              className="studio-select"
              value={scaleId}
              onChange={(e) => {
                setScaleId(e.target.value);
                setEarActive(false);
                setEarResult(null);
              }}
              aria-label="Ear trainer scale"
            >
              {EAR_SCALES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            {earStreak > 0 && (
              <span className="streak-pill">
                <Sparkles size={14} /> {earStreak} Streak
              </span>
            )}

            {!earActive ? (
              <button className="btn-primary" onClick={() => startNextChallenge()}>
                Start Ear Challenge
              </button>
            ) : (
              <button className="btn-ghost" onClick={replayMystery}>
                <Volume2 size={16} /> Replay Note
              </button>
            )}
          </div>
        </div>

        {earActive && (
          <div className="ear-answer-strip">
            {activeScale.semis.map((semi) => {
              const sw = SWARAS[semi];
              return (
                <button
                  key={semi}
                  className="ear-swara-btn"
                  style={{ '--sw-color': sw.color } as React.CSSProperties}
                  onClick={() => submitAnswer(semi)}
                >
                  <span className="ear-sw-main">{sw.display}</span>
                  <span className="ear-sw-hindi">{sw.hindi}</span>
                </button>
              );
            })}
          </div>
        )}

        {earResult && (
          <div className={`ear-result-banner ${earResult.correct ? 'ok' : 'err'}`}>
            {earResult.correct ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
            <span>{earResult.message}</span>
          </div>
        )}
      </div>

      {/* Live Visual Instrument Identifier */}
      <div className="instruments-stack">
        {(instrument === 'guitar' || instrument === 'both') && (
          <GuitarFretboard
            saMidi={saMidi}
            labelMode={labelMode}
            scaleSemitones={activeScale.semis}
            detectedMidi={reading?.midi ?? null}
            onPlayNote={onVirtualPlay}
          />
        )}
        {(instrument === 'keyboard' || instrument === 'both') && (
          <StudioKeyboard
            saMidi={saMidi}
            labelMode={labelMode}
            scaleSemitones={activeScale.semis}
            detectedMidi={reading?.midi ?? null}
            onPlayNote={onVirtualPlay}
          />
        )}
      </div>
    </div>
  );
};
