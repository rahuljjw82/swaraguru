import React, { useState } from 'react';
import {
  exportPracticeDiaryCSV,
  formatDurationShort,
  getDayTotalSeconds,
  getTodayKey,
  type PracticeDiaryState,
} from '../music/practiceLog';
import { assetUrl } from '../utils/assetUrl';
import {
  Calendar,
  Clock,
  Download,
  Plus,
  CheckCircle2,
  Edit3,
  Sparkles,
  Guitar,
  Keyboard,
} from 'lucide-react';

interface PracticeDiaryViewProps {
  diary: PracticeDiaryState;
  hasSecondSketch: boolean;
  onUpdateStudentName: (name: string) => void;
  onUpdateGoal: (minutes: number) => void;
  onAddOfflineEntry: (
    date: string,
    instrument: 'guitar' | 'keyboard',
    minutes: number,
    note: string
  ) => void;
}

export const PracticeDiaryView: React.FC<PracticeDiaryViewProps> = ({
  diary,
  hasSecondSketch,
  onUpdateStudentName,
  onUpdateGoal,
  onAddOfflineEntry,
}) => {
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(diary.studentName);

  // Offline practice entry form state
  const [logDate, setLogDate] = useState(getTodayKey());
  const [logInstrument, setLogInstrument] = useState<'guitar' | 'keyboard'>('guitar');
  const [logMinutes, setLogMinutes] = useState(20);
  const [logNote, setLogNote] = useState('');
  const [savedToast, setSavedToast] = useState(false);

  const todayKey = getTodayKey();
  const todayEntry = diary.days[todayKey];
  const todaySec = getDayTotalSeconds(todayEntry);
  const goalSec = diary.dailyGoalMinutes * 60;
  const goalPct = Math.min(100, Math.round((todaySec / Math.max(1, goalSec)) * 100));

  // Build last 7 days for visual bar chart
  const last7Days: { key: string; shortLabel: string; gMin: number; kMin: number; bMin: number; totalMin: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = getTodayKey(d);
    const entry = diary.days[key];
    const gMin = entry ? entry.guitarSeconds / 60 : 0;
    const kMin = entry ? entry.keyboardSeconds / 60 : 0;
    const bMin = entry ? entry.bothSeconds / 60 : 0;
    last7Days.push({
      key,
      shortLabel: d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' }),
      gMin,
      kMin,
      bMin,
      totalMin: gMin + kMin + bMin,
    });
  }

  const maxDayMin = Math.max(diary.dailyGoalMinutes, ...last7Days.map((d) => d.totalMin), 15);
  const allDatesSorted = Object.keys(diary.days).sort((a, b) => b.localeCompare(a));

  const totalGuitarSec = Object.values(diary.days).reduce((s, d) => s + d.guitarSeconds, 0);
  const totalKeyboardSec = Object.values(diary.days).reduce((s, d) => s + d.keyboardSeconds, 0);
  const totalBothSec = Object.values(diary.days).reduce((s, d) => s + d.bothSeconds, 0);
  const totalAllSec = totalGuitarSec + totalKeyboardSec + totalBothSec;

  const handleOfflineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (logMinutes <= 0) return;
    onAddOfflineEntry(logDate, logInstrument, logMinutes, logNote);
    setLogNote('');
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2200);
  };

  return (
    <div className="diary-section-stack">
      {/* Motivational Custom Sketch Banner */}
      <section className="studio-card hero-sketch-banner">
        <div className="sketch-avatar-frame">
          <img
            src={assetUrl('sketches/guitar-hero-sketch.jpg')}
            alt={`${diary.studentName} Guitar Musician Sketch`}
            className="sketch-avatar-img"
          />
        </div>

        <div className="sketch-banner-content">
          <span className="coach-badge">
            <Sparkles size={14} /> RISING SWARA ROCKSTAR · PERSONAL MUSIC DIARY
          </span>

          <div className="student-name-row">
            {editingName ? (
              <form
                className="name-edit-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  onUpdateStudentName(nameInput.trim() || 'Young Maestro');
                  setEditingName(false);
                }}
              >
                <input
                  type="text"
                  className="studio-text-input"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Enter student name…"
                  autoFocus
                />
                <button type="submit" className="btn-primary btn-sm">
                  Save
                </button>
              </form>
            ) : (
              <>
                <h2 className="student-hero-name">{diary.studentName}&apos;s Practice Record</h2>
                <button
                  className="mini-link-btn"
                  onClick={() => {
                    setNameInput(diary.studentName);
                    setEditingName(true);
                  }}
                  title="Edit student name"
                >
                  <Edit3 size={14} /> Edit Name
                </button>
              </>
            )}
          </div>

          <p className="sketch-quote">
            “Every 15 minutes of daily Riyaaz builds magic in your fingers — keep strumming, keep playing!”
          </p>

          <div className="daily-goal-box">
            <div className="daily-goal-top">
              <span>
                Today&apos;s Practice: <strong>{formatDurationShort(todaySec)}</strong> / {diary.dailyGoalMinutes} min goal
              </span>
              <label className="goal-select-wrap">
                <span>Daily Goal:</span>
                <select
                  className="studio-select compact-select"
                  value={diary.dailyGoalMinutes}
                  onChange={(e) => onUpdateGoal(Number(e.target.value))}
                >
                  <option value={15}>15 min</option>
                  <option value={20}>20 min</option>
                  <option value={30}>30 min</option>
                  <option value={45}>45 min</option>
                  <option value={60}>60 min</option>
                </select>
              </label>
            </div>
            <div className="goal-bar-track">
              <div className="goal-bar-fill" style={{ width: `${goalPct}%` }} />
            </div>
          </div>

          <div className="totals-pills-row">
            <span className="tot-pill guitar">
              <Guitar size={14} /> Guitar: <strong>{formatDurationShort(totalGuitarSec)}</strong>
            </span>
            <span className="tot-pill keyboard">
              <Keyboard size={14} /> CT-X9000IN: <strong>{formatDurationShort(totalKeyboardSec)}</strong>
            </span>
            <span className="tot-pill total">
              <Clock size={14} /> All-Time: <strong>{formatDurationShort(totalAllSec)}</strong>
            </span>
          </div>
        </div>

        {hasSecondSketch && (
          <div className="sketch-studio-side">
            <img
              src={assetUrl('sketches/studio-jam-sketch.jpg')}
              alt="Keyboard and Guitar Studio Sketch"
              className="sketch-studio-img"
            />
          </div>
        )}
      </section>

      {/* 7-Day Visual Chart + Log Offline Practice Form */}
      <div className="diary-two-col">
        <section className="studio-card">
          <div className="section-top-bar">
            <div>
              <h3 className="sub-heading">Last 7 Days Practice Chart</h3>
              <p className="section-sub">Automatic live timer + manually logged sessions</p>
            </div>
            <div className="chart-legend">
              <span className="leg-dot guitar">Guitar</span>
              <span className="leg-dot keyboard">Keyboard</span>
              <span className="leg-dot both">Both</span>
            </div>
          </div>

          <div className="weekly-bars-grid">
            {last7Days.map((day) => {
              const gPct = (day.gMin / maxDayMin) * 100;
              const kPct = (day.kMin / maxDayMin) * 100;
              const bPct = (day.bMin / maxDayMin) * 100;
              const isToday = day.key === todayKey;
              return (
                <div key={day.key} className={`day-bar-col ${isToday ? 'today' : ''}`}>
                  <div className="day-bar-val">
                    {day.totalMin >= 1 ? `${Math.round(day.totalMin)}m` : day.totalMin > 0 ? '<1m' : '—'}
                  </div>
                  <div className="day-bar-well">
                    <div className="day-bar-stack" style={{ height: `${Math.min(100, gPct + kPct + bPct)}%` }}>
                      {bPct > 0 && <div className="seg-fill both" style={{ flex: bPct }} />}
                      {kPct > 0 && <div className="seg-fill keyboard" style={{ flex: kPct }} />}
                      {gPct > 0 && <div className="seg-fill guitar" style={{ flex: gPct }} />}
                    </div>
                  </div>
                  <div className="day-bar-lbl">{day.shortLabel}</div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Manual Offline Practice Logger */}
        <section className="studio-card">
          <h3 className="sub-heading">Log Offline Practice (Without Laptop)</h3>
          <p className="section-sub" style={{ marginBottom: 12 }}>
            Practiced on your acoustic guitar or Casio CT-X9000IN offline? Add it to your date-wise record!
          </p>

          <form className="offline-form" onSubmit={handleOfflineSubmit}>
            <div className="offline-form-row">
              <label className="form-field">
                <span>Date</span>
                <input
                  type="date"
                  className="studio-text-input"
                  value={logDate}
                  max={todayKey}
                  onChange={(e) => setLogDate(e.target.value)}
                  required
                />
              </label>

              <label className="form-field">
                <span>Instrument</span>
                <select
                  className="studio-select"
                  value={logInstrument}
                  onChange={(e) => setLogInstrument(e.target.value as 'guitar' | 'keyboard')}
                >
                  <option value="guitar">Guitar</option>
                  <option value="keyboard">Keyboard (CT-X9000IN)</option>
                </select>
              </label>

              <label className="form-field">
                <span>Minutes</span>
                <input
                  type="number"
                  min={1}
                  max={300}
                  className="studio-text-input"
                  value={logMinutes}
                  onChange={(e) => setLogMinutes(Number(e.target.value))}
                  required
                />
              </label>
            </div>

            <label className="form-field">
              <span>What did you practice? (Optional)</span>
              <input
                type="text"
                className="studio-text-input"
                placeholder="e.g., Raag Yaman on Bansuri #363, C-G-Am-F guitar strumming…"
                value={logNote}
                onChange={(e) => setLogNote(e.target.value)}
              />
            </label>

            <div className="offline-submit-row">
              <button type="submit" className="btn-emerald btn-sm">
                <Plus size={15} /> Save to Record
              </button>
              {savedToast && (
                <span className="saved-toast">
                  <CheckCircle2 size={15} /> Saved to {logDate}!
                </span>
              )}
            </div>
          </form>
        </section>
      </div>

      {/* Date-Wise Practice Records List + CSV Export */}
      <section className="studio-card">
        <div className="section-top-bar">
          <div>
            <h3 className="sub-heading">
              <Calendar size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              Date-Wise Instrument Practice Records
            </h3>
            <p className="section-sub">
              Full day-by-day history of time spent on Guitar & Keyboard (saved automatically on this device)
            </p>
          </div>
          <button
            className="btn-amber btn-sm"
            onClick={() => exportPracticeDiaryCSV(diary)}
            disabled={allDatesSorted.length === 0}
          >
            <Download size={14} /> Export CSV Report
          </button>
        </div>

        {allDatesSorted.length === 0 ? (
          <div className="empty-records-box">
            Your practice timer starts recording automatically as soon as you play! You can also log an offline session above.
          </div>
        ) : (
          <div className="date-records-list">
            {allDatesSorted.map((dateKey) => {
              const d = diary.days[dateKey];
              const total = getDayTotalSeconds(d);
              const hitGoal = total >= diary.dailyGoalMinutes * 60;
              return (
                <div key={dateKey} className={`date-record-row ${hitGoal ? 'goal-met' : ''}`}>
                  <div className="rec-date-col">
                    <strong>{dateKey}</strong>
                    {dateKey === todayKey && <span className="meta-chip">Today</span>}
                    {hitGoal && (
                      <span className="goal-hit-chip">
                        <CheckCircle2 size={12} /> Goal Met
                      </span>
                    )}
                  </div>

                  <div className="rec-times-col">
                    <span className="rec-badge guitar">🎸 {formatDurationShort(d.guitarSeconds)}</span>
                    <span className="rec-badge keyboard">🎹 {formatDurationShort(d.keyboardSeconds)}</span>
                    {d.bothSeconds > 0 && (
                      <span className="rec-badge both">✨ Both: {formatDurationShort(d.bothSeconds)}</span>
                    )}
                    <span className="rec-badge total">Total: {formatDurationShort(total)}</span>
                  </div>

                  <div className="rec-notes-col">
                    {d.lessons.length > 0 && (
                      <span className="rec-detail-text">Lessons: {d.lessons.join(', ')}</span>
                    )}
                    {d.manualEntries.map((m) => (
                      <span key={m.id} className="rec-detail-text">
                        • {m.instrument === 'guitar' ? 'Guitar' : 'CT-X9000IN'} ({m.minutes}m): {m.note}
                      </span>
                    ))}
                    {d.lessons.length === 0 && d.manualEntries.length === 0 && (
                      <span className="rec-detail-text">Active studio session ({d.notesPlayed} notes)</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
