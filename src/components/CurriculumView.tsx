import React, { useState } from 'react';
import { CURRICULUM, type Lesson, type LessonCategory } from '../music/curriculum';
import { SWARAS } from '../music/sargam';
import type { StudentProgress } from '../music/progressStore';
import { assetUrl } from '../utils/assetUrl';
import { Sparkles, Star, Play, Wrench, Clock, Music2 } from 'lucide-react';

interface CurriculumViewProps {
  currentLessonId: string;
  progress: StudentProgress;
  onSelectLesson: (lesson: Lesson) => void;
  onStartWeakSpotDrill: () => void;
}

const CATEGORIES: { id: LessonCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All Lessons' },
  { id: 'basics', label: 'Basics' },
  { id: 'alankar', label: 'Alankars' },
  { id: 'raga', label: 'Ragas' },
  { id: 'melody', label: 'Melodies' },
];

export const CurriculumView: React.FC<CurriculumViewProps> = ({
  currentLessonId,
  progress,
  onSelectLesson,
  onStartWeakSpotDrill,
}) => {
  const [filter, setFilter] = useState<LessonCategory | 'all'>('all');

  const filtered =
    filter === 'all' ? CURRICULUM : CURRICULUM.filter((l) => l.category === filter);

  const hasWeakSpots = progress.recentWeakOffsets.length > 0;

  return (
    <div className="curriculum-view">
      <div className="tab-sketch-banner compact">
        <img
          src={assetUrl('sketches/stage-rockstar-sketch.jpg')}
          alt="Stage Concert Rockstar Sketch"
          className="tab-sketch-thumb compact"
        />
        <div className="tab-sketch-copy">
          <h2 className="section-heading">All Lessons &amp; Ragas</h2>
          <p className="section-sub">Pick any Alankar, Raga, or Melody to practice with Guru Auto-Check</p>
        </div>

        <button className="btn-amber btn-sm" onClick={onStartWeakSpotDrill}>
          <Wrench size={14} />
          <span>{hasWeakSpots ? 'Fix Weak Swaras' : 'Quick Drill'}</span>
        </button>
      </div>

      <div className="filter-pills">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            className={`filter-pill ${filter === c.id ? 'active' : ''}`}
            onClick={() => setFilter(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="lesson-grid">
        {filtered.map((lesson) => {
          const stat = progress.lessons[lesson.id];
          const isCurrent = lesson.id === currentLessonId;

          return (
            <div
              key={lesson.id}
              className={`lesson-card ${isCurrent ? 'is-current' : ''}`}
            >
              <div className="lesson-card-top">
                <span className={`diff-badge diff-${lesson.difficulty.toLowerCase()}`}>
                  {lesson.difficulty}
                </span>
                <div className="stars-row" aria-label={`${stat?.stars ?? 0} of 3 stars`}>
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      size={15}
                      className={stat && stat.stars >= s ? 'star-filled' : 'star-empty'}
                    />
                  ))}
                </div>
              </div>

              <h3 className="lesson-card-title">{lesson.title}</h3>
              <p className="lesson-card-sub">{lesson.subtitle}</p>

              {/* Swaras used */}
              <div className="lesson-swara-chips">
                {lesson.scaleSemitones.map((semi) => (
                  <span
                    key={semi}
                    className="mini-swara-chip"
                    style={{ borderColor: SWARAS[semi].color }}
                  >
                    {SWARAS[semi].display}
                  </span>
                ))}
              </div>

              {(lesson.thaat || lesson.timeOfDay) && (
                <div className="lesson-meta-row">
                  {lesson.thaat && (
                    <span>
                      <Music2 size={12} /> {lesson.thaat}
                    </span>
                  )}
                  {lesson.timeOfDay && (
                    <span>
                      <Clock size={12} /> {lesson.timeOfDay}
                    </span>
                  )}
                </div>
              )}

              <div className="lesson-card-footer">
                <div className="lesson-stat-text">
                  {stat ? (
                    <>
                      <Sparkles size={13} className="text-emerald" /> Best: {stat.bestAccuracy}% ·{' '}
                      {lesson.notes.length} notes
                    </>
                  ) : (
                    <span>{lesson.notes.length} notes · {lesson.bpm} BPM</span>
                  )}
                </div>
                <button
                  className="btn-primary btn-sm"
                  onClick={() => onSelectLesson(lesson)}
                >
                  <Play size={14} />
                  <span>{isCurrent ? 'Resume' : 'Practice'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
