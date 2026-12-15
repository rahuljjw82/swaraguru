import React from 'react';
import type { Lesson } from '../music/curriculum';
import { getSwaraInfo } from '../music/sargam';
import { assetUrl } from '../utils/assetUrl';
import { Star, Wrench, RotateCcw, ArrowRight, CheckCircle2, AlertTriangle } from 'lucide-react';

export interface NoteAttemptRecord {
  index: number;
  offset: number;
  mistakesBeforeHit: number;
  mistakeNotes: string[];
  centsOff: number;
}

interface SessionSummaryModalProps {
  lesson: Lesson;
  saMidi: number;
  studentName: string;
  records: NoteAttemptRecord[];
  onRetry: () => void;
  onNextLesson: () => void;
  onPracticeMistakes: (weakOffsets: number[]) => void;
  onClose: () => void;
}

export const SessionSummaryModal: React.FC<SessionSummaryModalProps> = ({
  lesson,
  saMidi,
  studentName,
  records,
  onRetry,
  onNextLesson,
  onPracticeMistakes,
  onClose,
}) => {
  const cleanHits = records.filter((r) => r.mistakesBeforeHit === 0).length;
  const accuracy = records.length > 0 ? Math.round((cleanHits / records.length) * 100) : 100;
  const stars = accuracy >= 92 ? 3 : accuracy >= 75 ? 2 : accuracy >= 50 ? 1 : 0;

  const stumbled = records.filter((r) => r.mistakesBeforeHit > 0);
  const weakOffsets = Array.from(new Set(stumbled.map((r) => r.offset)));

  const guruMessage =
    accuracy >= 95
      ? 'Outstanding! Pure Surila playing — your ears and fingers are locked in!'
      : accuracy >= 80
      ? 'Great work! Just a couple of minor slips — try bumping the tempo up or running a quick fix drill.'
      : 'Good progress! Practice is how muscle memory forms. Tap "Fix My Mistakes" below to drill the exact Swaras you stumbled on!';

  const milestoneSketch =
    stars >= 3
      ? assetUrl('sketches/stage-rockstar-sketch.jpg')
      : stars >= 2
      ? assetUrl('sketches/chord-master-sketch.jpg')
      : assetUrl('sketches/guitar-hero-sketch.jpg');

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Session Report Card">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <span className="modal-eyebrow">GURU SESSION REPORT</span>
            <h2 className="modal-title">{lesson.title}</h2>
          </div>
          <button className="btn-ghost btn-sm" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="summary-hero">
          <div className="summary-sketch-banner">
            <img
              src={milestoneSketch}
              alt={`${studentName} milestone sketch`}
              className="summary-sketch-banner-img"
            />
          </div>
          <div className="summary-stars">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                size={32}
                className={stars >= s ? 'star-filled' : 'star-empty'}
              />
            ))}
          </div>
          <div className="summary-score">{accuracy}% Accuracy · Way to go, {studentName}!</div>
          <p className="summary-guru-msg">{guruMessage}</p>
        </div>

        <div className="summary-breakdown">
          <div className="summary-label">Note-by-Note Review</div>
          <div className="summary-note-strip">
            {records.map((rec) => {
              const info = getSwaraInfo(saMidi + rec.offset, saMidi);
              const cls =
                rec.mistakesBeforeHit === 0
                  ? 'clean'
                  : rec.mistakesBeforeHit === 1
                  ? 'warn'
                  : 'miss';
              return (
                <div
                  key={rec.index}
                  className={`summary-note-pill ${cls}`}
                  title={
                    rec.mistakesBeforeHit === 0
                      ? `${info.formattedDisplay}: Spot on first try!`
                      : `${info.formattedDisplay}: ${rec.mistakesBeforeHit} mistake(s) before locking in`
                  }
                >
                  <span>{info.formattedDisplay}</span>
                  {rec.mistakesBeforeHit > 0 && (
                    <span className="summary-err-badge">×{rec.mistakesBeforeHit}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {stumbled.length > 0 ? (
          <div className="summary-mistakes-box">
            <div className="mistakes-box-title">
              <AlertTriangle size={16} className="text-amber" />
              <span>Swaras to Double-Check ({weakOffsets.length})</span>
            </div>
            <div className="mistakes-list">
              {weakOffsets.map((off) => {
                const info = getSwaraInfo(saMidi + off, saMidi);
                return (
                  <span key={off} className="weak-swara-tag">
                    {info.swara.name} ({info.formattedDisplay} · {info.western})
                  </span>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="summary-perfect-box">
            <CheckCircle2 size={18} className="text-emerald" />
            <span>Zero mistakes across all {records.length} notes!</span>
          </div>
        )}

        <div className="modal-footer">
          {weakOffsets.length > 0 && (
            <button
              className="btn-amber"
              onClick={() => onPracticeMistakes(weakOffsets)}
            >
              <Wrench size={16} />
              <span>Fix My Mistakes</span>
            </button>
          )}
          <button className="btn-ghost" onClick={onRetry}>
            <RotateCcw size={15} />
            <span>Retry</span>
          </button>
          <button className="btn-primary" onClick={onNextLesson}>
            <span>Next Lesson</span>
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
};
