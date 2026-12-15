export interface SwaraStat {
  hits: number;
  misses: number;
  centsErrorSum: number;
}

export interface LessonProgress {
  bestAccuracy: number;
  stars: number; // 0..3
  completions: number;
  lastPlayed: number;
}

export interface StudentProgress {
  xp: number;
  totalNotesHit: number;
  bestStreak: number;
  swaraStats: Record<number, SwaraStat>; // keyed by semitone 0..11
  lessons: Record<string, LessonProgress>;
  recentWeakOffsets: number[];
}

const STORAGE_KEY = 'swaraguru_progress_v1';

export function createEmptyProgress(): StudentProgress {
  const swaraStats: Record<number, SwaraStat> = {};
  for (let i = 0; i < 12; i++) {
    swaraStats[i] = { hits: 0, misses: 0, centsErrorSum: 0 };
  }
  return {
    xp: 0,
    totalNotesHit: 0,
    bestStreak: 0,
    swaraStats,
    lessons: {},
    recentWeakOffsets: [],
  };
}

export function loadProgress(): StudentProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyProgress();
    const parsed = JSON.parse(raw) as Partial<StudentProgress>;
    const base = createEmptyProgress();
    return {
      ...base,
      ...parsed,
      swaraStats: { ...base.swaraStats, ...(parsed.swaraStats || {}) },
      lessons: { ...(parsed.lessons || {}) },
      recentWeakOffsets: parsed.recentWeakOffsets || [],
    };
  } catch {
    return createEmptyProgress();
  }
}

export function saveProgress(progress: StudentProgress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore quota errors
  }
}

export function recordSwaraAttempt(
  prev: StudentProgress,
  semitone: number,
  hit: boolean,
  absCents: number,
  streak: number
): StudentProgress {
  const key = ((semitone % 12) + 12) % 12;
  const cur = prev.swaraStats[key] || { hits: 0, misses: 0, centsErrorSum: 0 };
  const next: StudentProgress = {
    ...prev,
    xp: prev.xp + (hit ? 10 : 0),
    totalNotesHit: prev.totalNotesHit + (hit ? 1 : 0),
    bestStreak: Math.max(prev.bestStreak, streak),
    swaraStats: {
      ...prev.swaraStats,
      [key]: {
        hits: cur.hits + (hit ? 1 : 0),
        misses: cur.misses + (hit ? 0 : 1),
        centsErrorSum: cur.centsErrorSum + (hit ? absCents : 0),
      },
    },
  };
  saveProgress(next);
  return next;
}

export function recordLessonCompletion(
  prev: StudentProgress,
  lessonId: string,
  accuracy: number,
  weakOffsets: number[]
): StudentProgress {
  const stars = accuracy >= 92 ? 3 : accuracy >= 75 ? 2 : accuracy >= 50 ? 1 : 0;
  const old = prev.lessons[lessonId];
  const next: StudentProgress = {
    ...prev,
    xp: prev.xp + Math.round(accuracy * 1.2),
    lessons: {
      ...prev.lessons,
      [lessonId]: {
        bestAccuracy: Math.max(old?.bestAccuracy ?? 0, accuracy),
        stars: Math.max(old?.stars ?? 0, stars),
        completions: (old?.completions ?? 0) + 1,
        lastPlayed: Date.now(),
      },
    },
    recentWeakOffsets:
      weakOffsets.length > 0
        ? Array.from(new Set([...weakOffsets, ...prev.recentWeakOffsets])).slice(0, 8)
        : prev.recentWeakOffsets,
  };
  saveProgress(next);
  return next;
}

export function resetProgress(): StudentProgress {
  const empty = createEmptyProgress();
  saveProgress(empty);
  return empty;
}
