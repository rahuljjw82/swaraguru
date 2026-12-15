export interface DailyPracticeEntry {
  date: string; // YYYY-MM-DD (local date)
  guitarSeconds: number;
  keyboardSeconds: number;
  bothSeconds: number;
  notesPlayed: number;
  lessons: string[];
  manualEntries: {
    id: string;
    instrument: 'guitar' | 'keyboard';
    minutes: number;
    note: string;
    addedAt: number;
  }[];
}

export interface PracticeDiaryState {
  studentName: string;
  dailyGoalMinutes: number;
  days: Record<string, DailyPracticeEntry>;
}

const LOG_STORAGE_KEY = 'swaraguru_practice_log_v1';

export function getTodayKey(d = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createEmptyDay(date: string): DailyPracticeEntry {
  return {
    date,
    guitarSeconds: 0,
    keyboardSeconds: 0,
    bothSeconds: 0,
    notesPlayed: 0,
    lessons: [],
    manualEntries: [],
  };
}

export function loadPracticeDiary(): PracticeDiaryState {
  try {
    const raw = localStorage.getItem(LOG_STORAGE_KEY);
    if (!raw) {
      return {
        studentName: 'Young Maestro',
        dailyGoalMinutes: 30,
        days: {},
      };
    }
    const parsed = JSON.parse(raw) as Partial<PracticeDiaryState>;
    return {
      studentName: parsed.studentName || 'Young Maestro',
      dailyGoalMinutes: parsed.dailyGoalMinutes || 30,
      days: parsed.days || {},
    };
  } catch {
    return {
      studentName: 'Young Maestro',
      dailyGoalMinutes: 30,
      days: {},
    };
  }
}

export function savePracticeDiary(state: PracticeDiaryState) {
  try {
    localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function addPracticeSeconds(
  prev: PracticeDiaryState,
  instrument: 'guitar' | 'keyboard' | 'both',
  seconds: number,
  lessonTitle?: string,
  extraNotes = 0
): PracticeDiaryState {
  const today = getTodayKey();
  const cur = prev.days[today] || createEmptyDay(today);
  const lessons =
    lessonTitle && !cur.lessons.includes(lessonTitle)
      ? [...cur.lessons, lessonTitle]
      : cur.lessons;

  const updated: DailyPracticeEntry = {
    ...cur,
    guitarSeconds: cur.guitarSeconds + (instrument === 'guitar' ? seconds : 0),
    keyboardSeconds: cur.keyboardSeconds + (instrument === 'keyboard' ? seconds : 0),
    bothSeconds: cur.bothSeconds + (instrument === 'both' ? seconds : 0),
    notesPlayed: cur.notesPlayed + extraNotes,
    lessons,
  };

  const next: PracticeDiaryState = {
    ...prev,
    days: {
      ...prev.days,
      [today]: updated,
    },
  };
  savePracticeDiary(next);
  return next;
}

export function addOfflinePracticeEntry(
  prev: PracticeDiaryState,
  date: string,
  instrument: 'guitar' | 'keyboard',
  minutes: number,
  note: string
): PracticeDiaryState {
  const cur = prev.days[date] || createEmptyDay(date);
  const secs = Math.max(1, Math.round(minutes)) * 60;
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    instrument,
    minutes: Math.max(1, Math.round(minutes)),
    note: note.trim() || (instrument === 'guitar' ? 'Offline Guitar Practice' : 'Offline CT-X9000IN Practice'),
    addedAt: Date.now(),
  };

  const updated: DailyPracticeEntry = {
    ...cur,
    guitarSeconds: cur.guitarSeconds + (instrument === 'guitar' ? secs : 0),
    keyboardSeconds: cur.keyboardSeconds + (instrument === 'keyboard' ? secs : 0),
    manualEntries: [entry, ...cur.manualEntries],
  };

  const next: PracticeDiaryState = {
    ...prev,
    days: {
      ...prev.days,
      [date]: updated,
    },
  };
  savePracticeDiary(next);
  return next;
}

export function getDayTotalSeconds(day?: DailyPracticeEntry): number {
  if (!day) return 0;
  return day.guitarSeconds + day.keyboardSeconds + day.bothSeconds;
}

export function formatDurationShort(totalSeconds: number): string {
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const mins = Math.floor(totalSeconds / 60);
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hrs > 0) return `${hrs}h ${remMins}m`;
  return `${mins}m`;
}

export function exportPracticeDiaryCSV(diary: PracticeDiaryState) {
  const rows = [
    ['Date', 'Guitar (min)', 'Keyboard (min)', 'Combined/Both (min)', 'Total (min)', 'Notes Played', 'Lessons & Practice Notes'],
  ];

  const sortedDates = Object.keys(diary.days).sort((a, b) => b.localeCompare(a));
  sortedDates.forEach((date) => {
    const d = diary.days[date];
    const gMin = (d.guitarSeconds / 60).toFixed(1);
    const kMin = (d.keyboardSeconds / 60).toFixed(1);
    const bMin = (d.bothSeconds / 60).toFixed(1);
    const tot = (getDayTotalSeconds(d) / 60).toFixed(1);
    const notesSummary = [
      ...d.lessons,
      ...d.manualEntries.map((m) => `${m.instrument}: ${m.note} (${m.minutes}m)`),
    ]
      .join(' | ')
      .replace(/"/g, '""');

    rows.push([date, gMin, kMin, bMin, tot, String(d.notesPlayed), `"${notesSummary}"`]);
  });

  const csvContent = rows.map((r) => r.join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `SwaraGuru_${diary.studentName.replace(/\s+/g, '_')}_Practice_Log.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
