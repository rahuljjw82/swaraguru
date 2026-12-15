import React, { useState } from 'react';
import type { PitchReading } from '../audio/pitchDetector';
import {
  GUITAR_STRINGS,
  getSwaraInfo,
  midiToFreq,
  SWARAS,
  type InstrumentMode,
  type LabelMode,
} from '../music/sargam';
import { soundEngine, type SynthVoice } from '../audio/soundEngine';
import type { StudentProgress } from '../music/progressStore';
import type { PracticeDiaryState } from '../music/practiceLog';
import { PracticeDiaryView } from './PracticeDiaryView';
import { RockstarGallery } from './RockstarGallery';
import { EarLabView } from './EarLabView';
import { Volume2, Wrench, Trophy, Flame, Target, RotateCcw } from 'lucide-react';

type StudioSubTab = 'diary' | 'gallery' | 'tuner' | 'ear';

interface TunerAndProgressViewProps {
  reading: PitchReading | null;
  rms: number;
  saMidi: number;
  labelMode: LabelMode;
  instrument: InstrumentMode;
  synthVoice: SynthVoice;
  micActive: boolean;
  progress: StudentProgress;
  diary: PracticeDiaryState;
  activeAvatarSrc: string;
  onSelectAvatar: (src: string) => void;
  onToggleMic: () => void;
  onVirtualPlay: (midi: number) => void;
  onStartWeakDrill: (offsets: number[]) => void;
  onResetProgress: () => void;
  onUpdateStudentName: (name: string) => void;
  onUpdateGoal: (minutes: number) => void;
  onAddOfflineEntry: (
    date: string,
    instrument: 'guitar' | 'keyboard',
    minutes: number,
    note: string
  ) => void;
}

export const TunerAndProgressView: React.FC<TunerAndProgressViewProps> = ({
  reading,
  rms,
  saMidi,
  labelMode,
  instrument,
  synthVoice,
  micActive,
  progress,
  diary,
  activeAvatarSrc,
  onSelectAvatar,
  onToggleMic,
  onVirtualPlay,
  onStartWeakDrill,
  onResetProgress,
  onUpdateStudentName,
  onUpdateGoal,
  onAddOfflineEntry,
}) => {
  const [subTab, setSubTab] = useState<StudioSubTab>('diary');
  const [selectedStringIdx, setSelectedStringIdx] = useState<number | null>(null);

  const [quietUntil, setQuietUntil] = useState(0);
  const pitch = micActive && reading?.source === 'mic' && reading.timestamp > quietUntil ? reading : null;
  const tunerStrings = [...GUITAR_STRINGS].reverse();
  let activeString = selectedStringIdx != null ? tunerStrings[selectedStringIdx] : null;

  if (!activeString && pitch) {
    activeString = [...tunerStrings].sort(
      (a, b) => Math.abs(pitch!.midiFloat - a.openMidi) - Math.abs(pitch!.midiFloat - b.openMidi)
    )[0];
  }

  const centsFromString =
    pitch && activeString ? (pitch!.midiFloat - activeString.openMidi) * 100 : null;
  const clampedMeter =
    centsFromString != null ? Math.max(-50, Math.min(50, centsFromString)) : 0;
  const isTuned = centsFromString != null && Math.abs(centsFromString) <= 5;

  const swaraRanking = SWARAS.map((sw) => {
    const stat = progress.swaraStats[sw.semitone] || { hits: 0, misses: 0, centsErrorSum: 0 };
    const total = stat.hits + stat.misses;
    const accuracy = total > 0 ? Math.round((stat.hits / total) * 100) : null;
    const avgCents = stat.hits > 0 ? Math.round(stat.centsErrorSum / stat.hits) : null;
    return { sw, stat, total, accuracy, avgCents };
  });

  const weakSwaras = swaraRanking
    .filter((x) => x.total > 0 && (x.accuracy ?? 100) < 88)
    .sort((a, b) => (a.accuracy ?? 100) - (b.accuracy ?? 100))
    .slice(0, 4);

  const masteredLessonsCount = Object.values(progress.lessons).filter((l) => l.stars >= 2).length;

  return (
    <div className="tuner-progress-view">
      {/* Clean 4-pill Sub-Nav so only ONE calm section shows at a time */}
      <div className="subtab-bar">
        <div className="seg-group" role="tablist" aria-label="My Studio sections">
          <button
            className={`seg-btn ${subTab === 'diary' ? 'active' : ''}`}
            onClick={() => setSubTab('diary')}
          >
            Diary &amp; Time
          </button>
          <button
            className={`seg-btn ${subTab === 'gallery' ? 'active' : ''}`}
            onClick={() => setSubTab('gallery')}
          >
            Sketches &amp; Wall
          </button>
          <button
            className={`seg-btn ${subTab === 'tuner' ? 'active' : ''}`}
            onClick={() => setSubTab('tuner')}
          >
            Tuner &amp; Stats
          </button>
          <button
            className={`seg-btn ${subTab === 'ear' ? 'active' : ''}`}
            onClick={() => setSubTab('ear')}
          >
            Ear Lab
          </button>
        </div>
      </div>

      {subTab === 'diary' && (
        <PracticeDiaryView
          diary={diary}
          hasSecondSketch={true}
          onUpdateStudentName={onUpdateStudentName}
          onUpdateGoal={onUpdateGoal}
          onAddOfflineEntry={onAddOfflineEntry}
        />
      )}

      {subTab === 'gallery' && (
        <RockstarGallery
          studentName={diary.studentName}
          activeAvatarSrc={activeAvatarSrc}
          onSelectAvatar={onSelectAvatar}
        />
      )}

      {subTab === 'ear' && (
        <EarLabView
          reading={reading}
          rms={rms}
          saMidi={saMidi}
          labelMode={labelMode}
          instrument={instrument}
          micActive={micActive}
          synthVoice={synthVoice}
          onVirtualPlay={onVirtualPlay}
        />
      )}

      {subTab === 'tuner' && (
        <>
          <section className="studio-card tuner-section">
            <div className="section-top-bar">
              <div>
                <h2 className="section-heading">6-String Guitar Tuner</h2>
                <p className="section-sub">
                  A = 440 Hz · Silence other strings. Pluck once and let it ring.
                </p>
              </div>
              {(
                <button className="btn-emerald btn-sm" onClick={onToggleMic}>
                  {micActive ? 'Stop mic' : 'Turn on mic'}
                </button>
              )}
            </div>

            <div className="tuner-strings-grid">
              {tunerStrings.map((st, idx) => {
                const isActive = activeString?.stringNum === st.stringNum;
                const swInfo = getSwaraInfo(st.openMidi, saMidi);
                return (
                  <button
                    key={st.stringNum}
                    className={`tuner-string-btn ${isActive ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedStringIdx(selectedStringIdx === idx ? null : idx);

                    }}
                  >
                    <span className="tuner-str-num">Str {st.stringNum}</span>
                    <span className="tuner-str-note">{st.name.split(' ')[0]}</span>
                    <span className="tuner-str-freq">{midiToFreq(st.openMidi).toFixed(1)} Hz</span>
                    <span className="tuner-str-swara">{swInfo.formattedDisplay}</span>
                    <span className="tuner-pluck-hint">
                      {selectedStringIdx === idx ? 'Locked' : 'Select'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div style={{display:'flex',alignItems:'center',gap:10,flexWrap:'wrap',margin:'12px 0'}}>
              <button className="mini-chip-btn" aria-pressed={selectedStringIdx === null} onClick={()=>setSelectedStringIdx(null)}>Auto {selectedStringIdx === null && '✓'}</button>
              {activeString && <button className="mini-chip-btn" onClick={()=>{
                setSelectedStringIdx(tunerStrings.indexOf(activeString!));
                setQuietUntil(performance.now()+2000);
                soundEngine.playNote(activeString!.openMidi,'guitar',1.25,.28);
              }}><Volume2 size={15}/> Hear string {activeString.stringNum}</button>}
              <span>{pitch ? pitch.frequency.toFixed(1)+' Hz' : micActive ? rms < .004 ? 'Listening · move closer if quiet' : 'Waiting for a steady note' : 'Mic off'}</span>
            </div>
            <div className="tuner-meter-box">
              <div className="tuner-status-line">
                {activeString && centsFromString != null ? (
                  Math.abs(centsFromString)>180 ? <span>Check string {activeString.stringNum} and octave before turning the peg.</span> : isTuned ? (
                    <span className="tuner-verdict tuned">
                      ✓ String {activeString.stringNum} ({activeString.name.split(' ')[0]}) IN TUNE!
                    </span>
                  ) : centsFromString < 0 ? (
                    <span className="tuner-verdict flat">
                      ↑ Flat ({Math.round(centsFromString)}¢) — Tighten peg slowly
                    </span>
                  ) : (
                    <span className="tuner-verdict sharp">
                      ↓ Sharp (+{Math.round(centsFromString)}¢) — Loosen peg slightly
                    </span>
                  )
                ) : (
                  <span className="tuner-verdict idle">
                    Select a string to lock it or use Auto. Aim for ±5¢.
                  </span>
                )}
              </div>

              <div className="linear-tuner-track">
                <div className="linear-tuner-center-zone" />
                <div
                  className={`linear-tuner-thumb ${isTuned ? 'tuned' : ''}`}
                  style={{
                    left: `${50 + (clampedMeter / 50) * 46}%`,
                    opacity: centsFromString != null ? 1 : 0.25,
                  }}
                />
              </div>
              <div className="linear-tuner-labels">
                <span>-50¢ Flat</span>
                <span>0¢ Perfect</span>
                <span>+50¢ Sharp</span>
              </div>
            </div>
          </section>

          <section className="studio-card progress-section">
            <div className="section-top-bar">
              <div>
                <h2 className="section-heading">Swara Accuracy &amp; Mastery</h2>
              </div>
              <div className="progress-actions">
                <button
                  className="btn-amber btn-sm"
                  onClick={() =>
                    onStartWeakDrill(
                      weakSwaras.length > 0
                        ? weakSwaras.map((w) => w.sw.semitone)
                        : [1, 3, 6, 8, 10]
                    )
                  }
                >
                  <Wrench size={14} /> Fix Weak Notes
                </button>
                <button className="btn-ghost btn-sm" onClick={onResetProgress}>
                  <RotateCcw size={13} /> Reset
                </button>
              </div>
            </div>

            <div className="kpi-grid">
              <div className="kpi-card">
                <Trophy size={18} className="text-amber" />
                <div>
                  <div className="kpi-val">{progress.xp} XP</div>
                  <div className="kpi-label">Experience</div>
                </div>
              </div>
              <div className="kpi-card">
                <Target size={18} className="text-emerald" />
                <div>
                  <div className="kpi-val">{progress.totalNotesHit}</div>
                  <div className="kpi-label">Surila Hits</div>
                </div>
              </div>
              <div className="kpi-card">
                <Flame size={18} className="text-rose" />
                <div>
                  <div className="kpi-val">{progress.bestStreak}</div>
                  <div className="kpi-label">Best Streak</div>
                </div>
              </div>
              <div className="kpi-card">
                <Trophy size={18} className="text-indigo" />
                <div>
                  <div className="kpi-val">{masteredLessonsCount}</div>
                  <div className="kpi-label">Mastered</div>
                </div>
              </div>
            </div>

            <div className="swara-heatmap-grid">
              {swaraRanking.map(({ sw, total, accuracy, avgCents }) => {
                const tier =
                  accuracy == null
                    ? 'unplayed'
                    : accuracy >= 88
                    ? 'strong'
                    : accuracy >= 65
                    ? 'mid'
                    : 'weak';
                return (
                  <div key={sw.semitone} className={`swara-heat-card tier-${tier}`}>
                    <div className="heat-top">
                      <span className="heat-swara" style={{ color: sw.color }}>
                        {sw.display}
                      </span>
                      <span className="heat-hindi">{sw.hindi}</span>
                    </div>
                    <div className="heat-acc">{accuracy != null ? `${accuracy}%` : '—'}</div>
                    <div className="heat-meta">
                      {total > 0 ? `${total}× · ±${avgCents ?? 0}¢` : '—'}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
