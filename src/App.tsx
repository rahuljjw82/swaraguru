import {Courses} from './components/MusicLab';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CURRICULUM,
  type Lesson,
  createMistakeDrillLesson,
} from './music/curriculum';
import {
  type InstrumentMode,
  type LabelMode,
  SA_OPTIONS,
  WESTERN_NOTES,
  getSwaraInfo,
} from './music/sargam';
import { evaluatePlayedNote, type GuruFeedback } from './music/mistakeCoach';
import { getCtx9000PresetForLesson } from './music/casioCtx9000';
import { getChordMidis, type ChordQualityId } from './music/chords';
import {
  LivePitchMonitor,
  type PitchReading,
  connectWebMidi,
} from './audio/pitchDetector';
import { soundEngine, type SynthVoice } from './audio/soundEngine';
import {
  loadProgress,
  recordLessonCompletion,
  recordSwaraAttempt,
  resetProgress,
  type StudentProgress,
} from './music/progressStore';
import {
  addOfflinePracticeEntry,
  addPracticeSeconds,
  formatDurationShort,
  getDayTotalSeconds,
  getTodayKey,
  loadPracticeDiary,
  savePracticeDiary,
  type PracticeDiaryState,
} from './music/practiceLog';
import { ChordCourse } from './components/ChordCourse';
import { PitchGauge } from './components/PitchGauge';
import { GuitarFretboard } from './components/GuitarFretboard';
import { StudioKeyboard } from './components/StudioKeyboard';
import { SwaraPitchRibbon } from './components/SwaraPitchRibbon';
import { CurriculumView } from './components/CurriculumView';
import { TunerAndProgressView } from './components/TunerAndProgressView';
import { ChordsAndCasioView } from './components/ChordsAndCasioView';
import { SongPlaylistView } from './components/SongPlaylistView';
import { PERSONAL_MEMORIES } from './music/gallery';
import { assetUrl } from './utils/assetUrl';
import {
  type NoteAttemptRecord,
  SessionSummaryModal,
} from './components/SessionSummaryModal';
import {
  Images,
  Mic,
  MicOff,
  BookOpen,
  Gauge,
  Volume2,
  Play,
  Square,
  RotateCcw,
  SkipForward,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Radio,
  SlidersHorizontal,
  Activity,
  Usb,
  Layers,
  Clock,
  ChevronDown,
  ChevronUp,
  ListMusic,
  Palette,
  Settings2,
} from 'lucide-react';

type TabId = 'course' | 'practice' | 'songs' | 'chords' | 'studio';
type ThemeChoice =
  | 'auto'
  | 'guitar-sunburst'
  | 'keyboard-ctx'
  | 'royal-indigo'
  | 'emerald-raag'
  | 'daylight';
type ResolvedTheme = Exclude<ThemeChoice, 'auto'>;

const THEME_OPTIONS: { id: ThemeChoice; label: string }[] = [
  { id: 'auto', label: 'Auto (By Instrument)' },
  { id: 'guitar-sunburst', label: 'Acoustic Sunburst (Guitar)' },
  { id: 'keyboard-ctx', label: 'CT-X9000IN Cyber (Keyboard)' },
  { id: 'royal-indigo', label: 'Royal Saffron & Indigo' },
  { id: 'emerald-raag', label: 'Moonlit Emerald Raag' },
  { id: 'daylight', label: 'Daylight Studio (Light)' },
];

const PC_KEY_OFFSETS: Record<string, number> = {
  a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7,
  y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14, p: 15, ';': 16,
};

function parseAndPlayChordLabel(chordLabel: string) {
  const match = chordLabel.match(/^([A-G]#?)(.*)$/);
  if (!match) return;
  const [, root, rawSuffix] = match;
  const rootIdx = WESTERN_NOTES.indexOf(root as (typeof WESTERN_NOTES)[number]);
  if (rootIdx === -1) return;
  let quality: ChordQualityId = 'maj';
  if (rawSuffix === 'm') quality = 'min';
  else if (rawSuffix === '7') quality = '7';
  else if (rawSuffix === 'maj7') quality = 'maj7';
  else if (rawSuffix === 'm7') quality = 'm7';
  else if (rawSuffix === 'sus2') quality = 'sus2';
  else if (rawSuffix === 'sus4') quality = 'sus4';
  soundEngine.playChord(getChordMidis(rootIdx, quality, 48), 'keyboard', 'block');
}

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('practice');
  const [showAllLessons, setShowAllLessons] = useState(false);
  const [instrument, setInstrument] = useState<InstrumentMode>('guitar');
  const [themeChoice, setThemeChoice] = useState<ThemeChoice>(() => {
    try {
      return (localStorage.getItem('swaraguru_theme_v1') as ThemeChoice) || 'auto';
    } catch {
      return 'auto';
    }
  });
  const [saId, setSaId] = useState<string>('C');
  const [labelMode, setLabelMode] = useState<LabelMode>('both');
  const [strictOctave, setStrictOctave] = useState<boolean>(false);
  const [showRibbon, setShowRibbon] = useState<boolean>(false);
  const [showSettingsDrawer, setShowSettingsDrawer] = useState<boolean>(false);
  const [showCtxPanel, setShowCtxPanel] = useState<boolean>(false);

  // Audio controls
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [midiDevices, setMidiDevices] = useState<string[]>([]);
  const [tanpuraOn, setTanpuraOn] = useState(false);
  const [tanpuraVol, setTanpuraVol] = useState(0.16);
  const [metronomeOn, setMetronomeOn] = useState(false);
  const [bpm, setBpm] = useState(76);
  const [beatStep, setBeatStep] = useState(0);
  const [soundChimes, setSoundChimes] = useState(true);

  // Live pitch state
  const [reading, setReading] = useState<PitchReading | null>(null);
  const [rms, setRms] = useState(0);

  // Lesson & Guru evaluation state
  const [lesson, setLesson] = useState<Lesson>(CURRICULUM[0]);
  const [stepIndex, setStepIndex] = useState(0);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState<GuruFeedback | null>(null);
  const [sessionRecords, setSessionRecords] = useState<NoteAttemptRecord[]>([]);
  const [currentStepMistakes, setCurrentStepMistakes] = useState<string[]>([]);
  const [showSummary, setShowSummary] = useState(false);

  // Demo playback state
  const [isDemoPlaying, setIsDemoPlaying] = useState(false);
  const [demoIndex, setDemoIndex] = useState<number | null>(null);
  const demoTimersRef = useRef<number[]>([]);

  // Persistent student progress & date-wise practice diary
  const [progress, setProgress] = useState<StudentProgress>(() => loadProgress());
  const [diary, setDiary] = useState<PracticeDiaryState>(() => {
    const saved = loadPracticeDiary();
    return saved.studentName === 'Young Maestro' ? { ...saved, studentName: 'Umang' } : saved;
  });
  const [photoIndex, setPhotoIndex] = useState(() => {
    try {
      const saved = localStorage.getItem('swaraguru_practice_photo');
      return Math.max(0, PERSONAL_MEMORIES.findIndex(photo => photo.id === saved));
    } catch {
      return 0;
    }
  });
  const photo = PERSONAL_MEMORIES[photoIndex];
  function nextPhoto() {
    const next = (photoIndex + 1) % PERSONAL_MEMORIES.length;
    setPhotoIndex(next);
    try {
      localStorage.setItem('swaraguru_practice_photo', PERSONAL_MEMORIES[next].id);
    } catch {
      // The selection still works for this session.
    }
  }
  const [activeAvatarSrc, setActiveAvatarSrc] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('swaraguru_avatar_v1');
      if (saved) return saved.startsWith('/') ? assetUrl(saved) : saved;
      return PERSONAL_MEMORIES[0].src;
    } catch {
      return PERSONAL_MEMORIES[0].src;
    }
  });
  const [timerActive, setTimerActive] = useState(false);
  const [playlistJamming, setPlaylistJamming] = useState<{ playing: boolean; title: string }>({
    playing: false,
    title: '',
  });
  const lastActivityAtRef = useRef<number>(Date.now());

  const monitorRef = useRef<LivePitchMonitor | null>(null);
  const lastAdvanceAtRef = useRef<number>(0);
  const holdStartRef = useRef<{ midi: number; startedAt: number } | null>(null);
  const lastLoggedWrongMidiRef = useRef<{ step: number; midi: number; at: number } | null>(null);
  const virtualClearTimerRef = useRef<number | null>(null);

  const resolvedTheme: ResolvedTheme = useMemo(() => {
    if (themeChoice !== 'auto') return themeChoice;
    if (instrument === 'guitar') return 'guitar-sunburst';
    if (instrument === 'keyboard') return 'keyboard-ctx';
    return 'royal-indigo';
  }, [themeChoice, instrument]);

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
    document.documentElement.dataset.instrument = instrument;
    try {
      localStorage.setItem('swaraguru_theme_v1', themeChoice);
    } catch {
      // ignore
    }
  }, [resolvedTheme, instrument, themeChoice]);

  const saOption = useMemo(
    () => SA_OPTIONS.find((s) => s.id === saId) || SA_OPTIONS[0],
    [saId]
  );
  const saMidi = saOption.midi;

  const ctxPreset = useMemo(
    () => getCtx9000PresetForLesson(lesson.id, saId),
    [lesson.id, saId]
  );

  const synthVoice: SynthVoice = instrument === 'guitar' ? 'guitar' : 'keyboard';
  const currentNote = lesson.notes[stepIndex] ?? null;
  const targetMidi = currentNote ? saMidi + currentNote.offset : null;
  const demoMidi =
    demoIndex != null && lesson.notes[demoIndex]
      ? saMidi + lesson.notes[demoIndex].offset
      : null;

  const markActivity = useCallback(() => {
    lastActivityAtRef.current = Date.now();
    setTimerActive(true);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      const idleMs = Date.now() - lastActivityAtRef.current;
      const isPracticing =
        micActive || isDemoPlaying || metronomeOn || playlistJamming.playing || idleMs < 75_000;
      if (isPracticing && !document.hidden) {
        setTimerActive(true);
        const activeLabel = playlistJamming.playing
          ? `Jam: ${playlistJamming.title}`
          : lesson.title;
        setDiary((prev) => addPracticeSeconds(prev, instrument, 5, activeLabel, 0));
      } else {
        setTimerActive(false);
      }
    }, 5000);
    return () => window.clearInterval(id);
  }, [instrument, lesson.title, micActive, isDemoPlaying, metronomeOn, playlistJamming]);

  const stopDemo = useCallback(() => {
    demoTimersRef.current.forEach((id) => window.clearTimeout(id));
    demoTimersRef.current = [];
    setIsDemoPlaying(false);
    setDemoIndex(null);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (activeTab !== 'practice') {
      stopDemo();
      setMetronomeOn(false);
    }
    if (activeTab === 'course' || activeTab === 'studio') setTanpuraOn(false);
  }, [activeTab, stopDemo]);

  const trackRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = trackRef.current;
    const target = row?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!row || !target) return;
    const rect = target.getBoundingClientRect();
    const bounds = row.getBoundingClientRect();
    if (rect.right > bounds.right || rect.left < bounds.left) {
      row.scrollLeft += rect.left - bounds.left - (bounds.width - rect.width) / 2;
    }
  }, [stepIndex, demoIndex, activeTab, showAllLessons, lesson]);

  const restartLesson = useCallback(
    (targetLesson: Lesson = lesson) => {
      stopDemo();
      setLesson(targetLesson);
      setBpm(targetLesson.bpm);
      setStepIndex(0);
      setStreak(0);
      setFeedback(null);
      setSessionRecords([]);
      setCurrentStepMistakes([]);
      setShowSummary(false);
      setShowAllLessons(false);
      holdStartRef.current = null;
      lastLoggedWrongMidiRef.current = null;
    },
    [lesson, stopDemo]
  );

  const processNoteEvaluation = useCallback(
    (playedMidi: number, cents: number, isDiscreteTrigger: boolean) => {
      markActivity();
      if (activeTab !== 'practice' || showAllLessons || showSummary || isDemoPlaying) return;
      const note = lesson.notes[stepIndex];
      if (!note) return;

      const tgtMidi = saMidi + note.offset;
      const now = performance.now();

      if (!isDiscreteTrigger && now - lastAdvanceAtRef.current < 380) {
        return;
      }

      const result = evaluatePlayedNote({
        detectedMidi: playedMidi,
        detectedCents: cents,
        targetMidi: tgtMidi,
        saMidi,
        instrument,
        strictOctave,
      });

      setFeedback(result);

      if (result.status === 'perfect' || result.status === 'close') {
        lastAdvanceAtRef.current = now;
        holdStartRef.current = null;

        if (soundChimes) {
          soundEngine.playSuccessChime(stepIndex === lesson.notes.length - 1);
        }

        const nextStreak = currentStepMistakes.length === 0 ? streak + 1 : 1;
        setStreak(nextStreak);

        const swSemi = ((note.offset % 12) + 12) % 12;
        setProgress((prev) =>
          recordSwaraAttempt(prev, swSemi, true, Math.abs(cents), nextStreak)
        );
        setDiary((prev) => addPracticeSeconds(prev, instrument, 0, lesson.title, 1));

        const rec: NoteAttemptRecord = {
          index: stepIndex,
          offset: note.offset,
          mistakesBeforeHit: currentStepMistakes.length,
          mistakeNotes: [...currentStepMistakes],
          centsOff: cents,
        };

        const updatedRecords = [...sessionRecords, rec];
        setSessionRecords(updatedRecords);
        setCurrentStepMistakes([]);

        if (stepIndex + 1 >= lesson.notes.length) {
          const clean = updatedRecords.filter((r) => r.mistakesBeforeHit === 0).length;
          const acc = Math.round((clean / updatedRecords.length) * 100);
          const weak = Array.from(
            new Set(updatedRecords.filter((r) => r.mistakesBeforeHit > 0).map((r) => r.offset))
          );
          setProgress((prev) => recordLessonCompletion(prev, lesson.id, acc, weak));
          setTimeout(() => setShowSummary(true), 420);
        } else {
          setStepIndex((i) => i + 1);
        }
      } else {
        const lastWrong = lastLoggedWrongMidiRef.current;
        const shouldRecord =
          isDiscreteTrigger ||
          !lastWrong ||
          lastWrong.step !== stepIndex ||
          lastWrong.midi !== playedMidi ||
          now - lastWrong.at > 1500;

        if (shouldRecord) {
          lastLoggedWrongMidiRef.current = { step: stepIndex, midi: playedMidi, at: now };
          const detInfo = getSwaraInfo(playedMidi, saMidi);
          setCurrentStepMistakes((prev) => [...prev, `${detInfo.formattedDisplay} (${detInfo.western})`]);
          setStreak(0);
          const swSemi = ((note.offset % 12) + 12) % 12;
          setProgress((prev) => recordSwaraAttempt(prev, swSemi, false, Math.abs(cents), 0));
        }
      }
    },
    [
      markActivity,
      activeTab,
      showAllLessons,
      showSummary,
      isDemoPlaying,
      lesson,
      stepIndex,
      saMidi,
      instrument,
      strictOctave,
      soundChimes,
      currentStepMistakes,
      streak,
      sessionRecords,
    ]
  );

  const evalRef = useRef(processNoteEvaluation);
  useEffect(() => {
    evalRef.current = processNoteEvaluation;
  }, [processNoteEvaluation]);

  const handleMicPitch = useCallback((r: PitchReading | null, level: number) => {
    setRms(level);
    if (!r) {
      setReading((prev) => (prev?.source === 'mic' ? null : prev));
      holdStartRef.current = null;
      return;
    }
    setReading(r);

    const now = r.timestamp;
    if (!holdStartRef.current || holdStartRef.current.midi !== r.midi) {
      holdStartRef.current = { midi: r.midi, startedAt: now };
      return;
    }

    if (now - holdStartRef.current.startedAt >= 135) {
      evalRef.current(r.midi, r.cents, false);
    }
  }, []);

  const toggleMic = useCallback(async () => {
    setMicError(null);
    if (micActive) {
      monitorRef.current?.stop();
      setMicActive(false);
      setReading(null);
      setRms(0);
      return;
    }

    if (!monitorRef.current) {
      monitorRef.current = new LivePitchMonitor();
    }
    const ok = await monitorRef.current.start(handleMicPitch, (err) => {
      setMicError(err);
      setMicActive(false);
    });
    if (ok) {
      setMicActive(true);
      markActivity();
    }
  }, [micActive, handleMicPitch, markActivity]);

  useEffect(() => {
    return () => {
      monitorRef.current?.stop();
      soundEngine.stopTanpura();
      demoTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const handleVirtualOrMidiPlay = useCallback(
    (midi: number, source: 'virtual' | 'midi' = 'virtual', voiceOverride?: SynthVoice) => {
      markActivity();
      soundEngine.playNote(midi, voiceOverride ?? synthVoice, 1.05, 0.34);

      const syntheticReading: PitchReading = {
        frequency: 440 * Math.pow(2, (midi - 69) / 12),
        midiFloat: midi,
        midi,
        cents: 0,
        clarity: 1,
        rms: 0.28,
        source,
        timestamp: performance.now(),
      };
      setReading(syntheticReading);

      if (virtualClearTimerRef.current) {
        window.clearTimeout(virtualClearTimerRef.current);
      }
      virtualClearTimerRef.current = window.setTimeout(() => {
        setReading((cur) => (cur?.source !== 'mic' ? null : cur));
      }, 900);

      evalRef.current(midi, 0, true);
    },
    [synthVoice, markActivity]
  );

  useEffect(() => {
    let cleanup = () => {};
    connectWebMidi(
      (midi) => handleVirtualOrMidiPlay(midi, 'midi', 'keyboard'),
      (names) => setMidiDevices(names)
    ).then((fn) => {
      cleanup = fn;
    });
    return () => cleanup();
  }, [handleVirtualOrMidiPlay]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      const key = e.key.toLowerCase();
      if (key in PC_KEY_OFFSETS) {
        handleVirtualOrMidiPlay(saMidi + PC_KEY_OFFSETS[key], 'virtual', synthVoice);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [saMidi, synthVoice, handleVirtualOrMidiPlay]);

  useEffect(() => {
    if (tanpuraOn) {
      soundEngine.startTanpura(saMidi, tanpuraVol);
    } else {
      soundEngine.stopTanpura();
    }
  }, [tanpuraOn, saMidi]);

  useEffect(() => {
    if (tanpuraOn) {
      soundEngine.setTanpuraVolume(tanpuraVol);
    }
  }, [tanpuraVol, tanpuraOn]);

  useEffect(() => {
    if (!metronomeOn) {
      setBeatStep(0);
      return;
    }
    const intervalMs = Math.round((60 / bpm) * 1000);
    let step = 0;
    soundEngine.playBeat(true);
    setBeatStep(1);

    const id = window.setInterval(() => {
      step = (step + 1) % 4;
      soundEngine.playBeat(step === 0);
      setBeatStep(step + 1);
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [metronomeOn, bpm]);

  const toggleDemo = () => {
    markActivity();
    if (isDemoPlaying) {
      stopDemo();
      return;
    }
    setIsDemoPlaying(true);
    const beatMs = Math.round((60 / bpm) * 1000);
    let elapsed = 80;

    lesson.notes.forEach((ln, idx) => {
      const tId = window.setTimeout(() => {
        setDemoIndex(idx);
        soundEngine.playNote(saMidi + ln.offset, synthVoice, (beatMs / 1000) * 1.1, 0.34);
      }, elapsed);
      demoTimersRef.current.push(tId);
      elapsed += Math.round(beatMs * (ln.beats ?? 1));
    });

    const endId = window.setTimeout(() => {
      setIsDemoPlaying(false);
      setDemoIndex(null);
    }, elapsed + 220);
    demoTimersRef.current.push(endId);
  };

  const hearTargetNote = () => {
    markActivity();
    if (targetMidi != null) {
      soundEngine.playNote(targetMidi, synthVoice, 1.2, 0.38);
    }
  };

  const skipCurrentNote = () => {
    const note = lesson.notes[stepIndex];
    if (!note) return;
    const rec: NoteAttemptRecord = {
      index: stepIndex,
      offset: note.offset,
      mistakesBeforeHit: Math.max(1, currentStepMistakes.length),
      mistakeNotes: [...currentStepMistakes, 'Skipped'],
      centsOff: 0,
    };
    const nextRecords = [...sessionRecords, rec];
    setSessionRecords(nextRecords);
    setCurrentStepMistakes([]);
    setStreak(0);

    if (stepIndex + 1 >= lesson.notes.length) {
      const clean = nextRecords.filter((r) => r.mistakesBeforeHit === 0).length;
      const acc = Math.round((clean / nextRecords.length) * 100);
      const weak = Array.from(
        new Set(nextRecords.filter((r) => r.mistakesBeforeHit > 0).map((r) => r.offset))
      );
      setProgress((prev) => recordLessonCompletion(prev, lesson.id, acc, weak));
      setShowSummary(true);
    } else {
      setStepIndex((i) => i + 1);
    }
  };

  const goToNextLesson = () => {
    const idx = CURRICULUM.findIndex((l) => l.id === lesson.id);
    const next = CURRICULUM[(idx + 1) % CURRICULUM.length];
    restartLesson(next);
  };

  const launchWeakDrill = (offsets?: number[]) => {
    const targetOffsets =
      offsets && offsets.length > 0
        ? offsets
        : progress.recentWeakOffsets.length > 0
        ? progress.recentWeakOffsets
        : [1, 3, 6, 8, 10];
    const drill = createMistakeDrillLesson(targetOffsets);
    restartLesson(drill);
    setActiveTab('practice');
  };

  const handleUpdateName = (name: string) => {
    setDiary((prev) => {
      const next = { ...prev, studentName: name };
      savePracticeDiary(next);
      return next;
    });
  };

  const handleUpdateGoal = (minutes: number) => {
    setDiary((prev) => {
      const next = { ...prev, dailyGoalMinutes: minutes };
      savePracticeDiary(next);
      return next;
    });
  };

  const handleAddOffline = (
    date: string,
    inst: 'guitar' | 'keyboard',
    minutes: number,
    note: string
  ) => {
    setDiary((prev) => addOfflinePracticeEntry(prev, date, inst, minutes, note));
  };

  const handlePlaylistStateChange = useCallback(
    (playing: boolean, title: string) => {
      setPlaylistJamming({ playing, title });
      if (playing) markActivity();
    },
    [markActivity]
  );

  const handleSelectAvatar = (src: string) => {
    setActiveAvatarSrc(src);
    try {
      localStorage.setItem('swaraguru_avatar_v1', src);
    } catch {
      // ignore
    }
  };

  const targetInfo = targetMidi != null ? getSwaraInfo(targetMidi, saMidi) : null;
  const todaySeconds = getDayTotalSeconds(diary.days[getTodayKey()]);
  const goalSeconds = Math.max(1, diary.dailyGoalMinutes * 60);
  const reachedGoal = todaySeconds >= goalSeconds;
  const stageArt = reachedGoal || streak >= 5
    ? 'stage-rockstar'
    : lesson.category === 'raga'
    ? 'classical-raag'
    : instrument === 'guitar' ? 'chord-master' : 'studio-jam';
  const practiceTip = isDemoPlaying
    ? 'Listen for the spaces between the notes.'
    : currentStepMistakes.length
    ? 'Take it slowly. Hear the note, then try it again.'
    : streak >= 5
    ? `${streak} notes in a row! Keep that steady beat.`
    : reachedGoal
    ? 'Daily goal reached! Finish with a song you love.'
    : streak > 0
    ? 'Good start! Keep the next note just as clear.'
    : instrument === 'guitar'
    ? 'Pick each string gently. Let every note ring.'
    : 'Keep your hands relaxed and play one note at a time.';
  const dynamicCoachSketch =
    streak >= 3
      ? assetUrl('sketches/stage-rockstar-sketch.jpg')
      : streak >= 1
      ? assetUrl('sketches/chord-master-sketch.jpg')
      : instrument === 'guitar'
      ? assetUrl('sketches/guitar-hero-sketch.jpg')
      : assetUrl('sketches/studio-jam-sketch.jpg');

  return (
    <div className="app-shell">
      {/* Slim, Single-Line, Clutter-Free Studio Header (4 Clean Tabs!) */}
      <header className="studio-header">
        <div className="header-inner">
          <div
            className="brand-block"
            onClick={() => {
              setActiveTab('practice');
              setShowAllLessons(false);
            }}
            style={{ cursor: 'pointer' }}
            title="SwaraGuru Home"
          >
            <img
              src={assetUrl('swaraguru-logo.jpg')}
              alt="SwaraGuru Logo"
              className="brand-logo-img"
            />
            <div className="brand-text-wrap">
              <h1 className="brand-name">
                Swara<span>Guru</span>
              </h1>
              <div className="brand-tagline">
                <span className={`mode-pill-inline mode-${instrument}`}>
                  {instrument === 'guitar'
                    ? '🎸 Guitar'
                    : instrument === 'keyboard'
                    ? '🎹 CT-X9000IN'
                    : '✨ Dual Mode'}
                </span>
              </div>
            </div>
          </div>

          <nav className="desktop-nav" aria-label="Main navigation">
            <button
              className={`nav-tab ${activeTab === 'practice' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('practice');
                setShowAllLessons(false);
              }}
            >
              <Sparkles size={15} />
              <span>Practice</span>
            </button>
            <button
              className={`nav-tab ${activeTab === 'songs' ? 'active' : ''}`}
              onClick={() => setActiveTab('songs')}
            >
              <ListMusic size={15} />
              <span>Songs &amp; Jam</span>
            </button>
            <button
              className={`nav-tab ${activeTab === 'chords' ? 'active' : ''}`}
              onClick={() => setActiveTab('chords')}
            >
              <Layers size={15} />
              <span>Chords &amp; CT-X</span>
            </button>
            <button
              className={`nav-tab ${activeTab === 'course' ? 'active' : ''}`}
              onClick={() => setActiveTab('course')}
            >
              <BookOpen size={16} />
              <span>Courses</span>
            </button>
            <button
              className={`nav-tab ${activeTab === 'studio' ? 'active' : ''}`}
              onClick={() => setActiveTab('studio')}
            >
              <Gauge size={15} />
              <span>Studio</span>
            </button>
          </nav>

          <div className="header-right">
            <button
              className={`today-timer-pill ${timerActive ? 'recording' : ''}`}
              onClick={() => setActiveTab('studio')}
              title={`${diary.studentName}'s Practice Diary & Sketches — Today: ${formatDurationShort(todaySeconds)}`}
            >
              <img
                src={activeAvatarSrc}
                alt={diary.studentName}
                className="timer-mini-avatar"
              />
              <span className="timer-dot" />
              <Clock size={12} />
              <span>{formatDurationShort(todaySeconds)}</span>
            </button>

            {midiDevices.length > 0 && (
              <span className="midi-pill" title={`USB MIDI: ${midiDevices.join(', ')}`}>
                <Usb size={13} /> MIDI
              </span>
            )}

            <button
              className={`mic-hero-btn ${micActive ? 'listening' : ''}`}
              onClick={toggleMic}
            >
              {micActive ? <Mic size={15} /> : <MicOff size={15} />}
              <span>{micActive ? 'Mic ON' : 'Auto-Mic'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Ultra-Clean Control Bar: Only 3 Essential Choices + Collapsible Settings */}
      <div className="control-ribbon" hidden={activeTab === 'course'}>
        <div className="control-ribbon-inner">
          <div className="seg-group instrument-seg-group" role="group" aria-label="Instrument mode">
            {(['guitar', 'keyboard', 'both'] as InstrumentMode[]).map((mode) => (
              <button
                key={mode}
                className={`seg-btn mode-${mode} ${instrument === mode ? 'active' : ''}`}
                onClick={() => setInstrument(mode)}
              >
                {mode === 'guitar'
                  ? '🎸 Guitar'
                  : mode === 'keyboard'
                  ? '🎹 Keyboard'
                  : '✨ Both'}
              </button>
            ))}
          </div>

          <label className="ctrl-field">
            <span className="ctrl-lbl">Sa</span>
            <select
              className="studio-select compact-select"
              value={saId}
              onChange={(e) => setSaId(e.target.value)}
              aria-label="Sa Tonic Scale"
            >
              {SA_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.indianName}
                </option>
              ))}
            </select>
          </label>

          <button
            className={`pill-toggle compact-pill ${tanpuraOn ? 'on-amber' : ''}`}
            onClick={() => setTanpuraOn((v) => !v)}
            title="Toggle continuous Sa-Pa Tanpura drone"
          >
            <Radio size={13} />
            <span>Tanpura</span>
          </button>

          <button
            className={`pill-toggle compact-pill ${showSettingsDrawer ? 'on-indigo' : ''}`}
            onClick={() => setShowSettingsDrawer((v) => !v)}
            aria-expanded={showSettingsDrawer}
          >
            <Settings2 size={14} />
            <span>Settings</span>
            {showSettingsDrawer ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        </div>

        {/* Progressive-Disclosure Settings Tray (Hidden by default for zero clutter!) */}
        {showSettingsDrawer && (
          <div className="settings-drawer-row">
            <label className="ctrl-field">
              <span className="ctrl-lbl">
                <Palette size={12} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                Theme
              </span>
              <select
                className="studio-select compact-select"
                value={themeChoice}
                onChange={(e) => setThemeChoice(e.target.value as ThemeChoice)}
                aria-label="Studio theme selector"
              >
                {THEME_OPTIONS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="ctrl-field">
              <span className="ctrl-lbl">Labels</span>
              <select
                className="studio-select compact-select"
                value={labelMode}
                onChange={(e) => setLabelMode(e.target.value as LabelMode)}
              >
                <option value="both">Sa + C D E F#</option>
                <option value="sargam">Sargam + C#</option>
                <option value="hindi">Hindi (सा रे) + C#</option>
                <option value="western">Western (C D E F#)</option>
              </select>
            </label>

            <button
              className={`pill-toggle compact-pill ${strictOctave ? 'on-indigo' : ''}`}
              onClick={() => setStrictOctave((v) => !v)}
            >
              <SlidersHorizontal size={13} />
              <span>{strictOctave ? 'Exact Saptak' : 'Any Octave'}</span>
            </button>

            <button
              className={`pill-toggle compact-pill ${showRibbon ? 'on-indigo' : ''}`}
              onClick={() => setShowRibbon((v) => !v)}
            >
              <Activity size={13} />
              <span>Pitch Contour</span>
            </button>

            <button
              className={`pill-toggle compact-pill ${soundChimes ? 'on-amber' : ''}`}
              onClick={() => setSoundChimes((v) => !v)}
            >
              <span>Chimes: {soundChimes ? 'ON' : 'OFF'}</span>
            </button>

            {tanpuraOn && (
              <label className="ctrl-field">
                <span className="ctrl-lbl">Drone Vol</span>
                <input
                  type="range"
                  min={0.04}
                  max={0.32}
                  step={0.02}
                  value={tanpuraVol}
                  onChange={(e) => setTanpuraVol(parseFloat(e.target.value))}
                  className="mini-slider"
                />
              </label>
            )}
          </div>
        )}
      </div>

      {micError && (
        <div className="mic-error-banner">
          <AlertCircle size={16} />
          <span>{micError}</span>
          <button className="btn-ghost btn-sm" onClick={() => setMicError(null)}>
            Dismiss
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <main className="studio-main">
        {activeTab === 'course' && <Courses><ChordCourse instrument={instrument} /></Courses>}
        {activeTab === 'practice' && !showAllLessons && (
          <div className="practice-view">
            <section className="riyaaz" aria-label="Daily practice">
              <button type="button" className="riyaaz-photo" onClick={nextPhoto}
                title="Show next photo" aria-label="Show next practice photo">
                <img src={photo.src} alt={photo.title} data-photo={photo.id} />
                <span><Images size={15} /> {photoIndex + 1}/{PERSONAL_MEMORIES.length}</span>
              </button>
              <div className="riyaaz-message">
                <h2>{diary.studentName}’s <em>riyaaz</em></h2>
                <p>{practiceTip}</p>
                <button className="riyaaz-goal" onClick={() => setActiveTab('studio')}
                  title="Open practice diary and daily goal">
                  <span>{reachedGoal ? 'Goal reached' : 'Today'} · {formatDurationShort(todaySeconds)} / {diary.dailyGoalMinutes} min</span>
                  <span className="riyaaz-bar" aria-hidden="true">
                    <span style={{ width: Math.min(100, todaySeconds / goalSeconds * 100) + '%' }} />
                  </span>
                </button>
              </div>
              <img className="riyaaz-art" src={assetUrl(`sketches/${stageArt}-sketch.jpg`)} alt="" />
            </section>

            {/* Compact Lesson Bar + Swara Sequence */}
            <section className="lesson-stage-card compact-card">
              <div className="practice-top-row">
                <div className="lesson-picker-inline">
                  <select
                    className="studio-select lesson-title-select"
                    value={CURRICULUM.some((l) => l.id === lesson.id) ? lesson.id : '__custom__'}
                    onChange={(e) => {
                      const found = CURRICULUM.find((l) => l.id === e.target.value);
                      if (found) restartLesson(found);
                    }}
                    aria-label="Choose Lesson or Raag"
                  >
                    {!CURRICULUM.some((l) => l.id === lesson.id) && (
                      <option value="__custom__">✨ {lesson.title}</option>
                    )}
                    <optgroup label="Basics & Alankars">
                      {CURRICULUM.filter((l) => l.category === 'basics' || l.category === 'alankar').map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.title}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Core Ragas">
                      {CURRICULUM.filter((l) => l.category === 'raga').map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.title}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Iconic Melodies">
                      {CURRICULUM.filter((l) => l.category === 'melody').map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.title}
                        </option>
                      ))}
                    </optgroup>
                  </select>

                  <button
                    className="btn-ghost btn-sm"
                    onClick={() => setShowAllLessons(true)}
                    title="Browse all 15 Lessons & Ragas with difficulty & stars"
                  >
                    <BookOpen size={14} /> Lessons
                  </button>
                </div>

                <div className="stage-controls">
                  <button
                    className={`btn-amber btn-sm ${isDemoPlaying ? 'active-demo' : ''}`}
                    onClick={toggleDemo}
                  >
                    {isDemoPlaying ? <Square size={13} /> : <Play size={13} />}
                    <span>{isDemoPlaying ? 'Stop' : 'Demo'}</span>
                  </button>

                  <button className="btn-ghost btn-sm" onClick={hearTargetNote} title="Hear current target note">
                    <Volume2 size={14} />
                  </button>

                  <button
                    className={`btn-ghost btn-sm ${metronomeOn ? 'active-beat' : ''}`}
                    aria-pressed={metronomeOn}
                    aria-label="Metronome"
                    onClick={() => setMetronomeOn((v) => !v)}
                  >
                    <span className={`beat-dot ${beatStep === 1 ? 'sam' : beatStep > 0 ? 'tick' : ''}`} />
                    <span>Beat</span>
                  </button>

                  <button className="btn-ghost btn-sm" onClick={skipCurrentNote} title="Skip note">
                    <SkipForward size={14} />
                  </button>

                  <button className="btn-ghost btn-sm" onClick={() => restartLesson(lesson)} title="Restart">
                    <RotateCcw size={14} />
                  </button>
                </div>
              </div>

              <label className="tempo-adjust">
                <span>Speed</span>
                <input type="range" min="35" max="180" value={bpm}
                  aria-label="Practice tempo in beats per minute"
                  onChange={e => { stopDemo(); setBpm(Number(e.target.value)); }} />
                <output>{bpm} BPM</output>
              </label>

              {/* Clean 2-Line Swara + C D E F# Strip */}
              <div className="swara-track-wrap compact">
                <div className="swara-pills-row" ref={trackRef}>
                  {lesson.notes.map((ln, idx) => {
                    const midi = saMidi + ln.offset;
                    const info = getSwaraInfo(midi, saMidi);
                    const hasSharp = info.western.includes('#');
                    const rec = sessionRecords[idx];
                    const isCurrent = idx === stepIndex && !isDemoPlaying;
                    const isDemoNow = idx === demoIndex;
                    const stateCls = isDemoNow
                      ? 'demo'
                      : isCurrent
                      ? 'current'
                      : rec
                      ? rec.mistakesBeforeHit === 0
                        ? 'done-clean'
                        : 'done-warn'
                      : 'upcoming';

                    return (
                      <React.Fragment key={idx}>
                        <button
                          aria-current={isCurrent || isDemoNow ? 'step' : undefined}
                          className={`swara-step-pill compact ${stateCls} ${hasSharp ? 'has-sharp' : ''}`}
                          onClick={() => soundEngine.playNote(midi, synthVoice, 0.9, 0.34)}
                          title={`${info.swara.name} (${info.western})${ln.hint ? ` · ${ln.hint}` : ''}`}
                        >
                          <span className="step-swara">
                            {labelMode === 'hindi'
                              ? info.formattedHindi
                              : labelMode === 'western'
                              ? info.western
                              : info.formattedDisplay}
                          </span>
                          <span className={`step-western ${hasSharp ? 'sharp-note' : ''}`}>
                            {labelMode === 'western' ? info.formattedDisplay : info.western}
                          </span>
                        </button>
                        {ln.groupEnd && <span className="phrase-divider" aria-hidden="true" />}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>

              {instrument !== 'guitar' && (
              <div className="ctx-song-bar compact">
                <div
                  className="ctx-song-bar-head"
                  onClick={() => setShowCtxPanel((v) => !v)}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="ctx-song-title-wrap">
                    <span className="ctx-mini-tag">CT-X9000IN</span>
                    <span className="ctx-song-summary">
                      <strong>{ctxPreset.rhythm}</strong> · {bpm} BPM · 
                      <strong>{ctxPreset.leftHandChords.join(' – ')}</strong>
                    </span>
                  </div>
                  <span className="mini-link-btn">
                    {showCtxPanel ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  </span>
                </div>

                {showCtxPanel && (
                  <div className="ctx-song-bar-body">
                    <div className="ctx-song-chords-wrap">
                      <span className="ctx-sub-lbl">Tap chord to hear:</span>
                      <div className="ctx-chord-chips">
                        {ctxPreset.leftHandChords.map((ch, i) => (
                          <button
                            key={i}
                            className="ctx-chord-pill"
                            onClick={() => parseAndPlayChordLabel(ch)}
                          >
                            {ch}
                          </button>
                        ))}
                      </div>
                      <button
                        className="mini-link-btn"
                        onClick={() => setActiveTab('chords')}
                      >
                        Full CT-X9000IN Guide →
                      </button>
                    </div>
                    <div className="ctx-song-details-row">
                      <span><strong>Tone:</strong> {ctxPreset.tone}</span>
                      <span><strong>Chord Mode:</strong> {ctxPreset.chordMode}</span>
                      <span>Play the displayed chords with transpose at 0.</span>
                      <span>{ctxPreset.playingTip}</span>
                    </div>
                  </div>
                )}
              </div>
              )}
            </section>

            {/* Hero Interactive Instrument Stage */}
            <div className="instruments-stack">
              {(instrument === 'guitar' || instrument === 'both') && (
                <GuitarFretboard
                  saMidi={saMidi}
                  labelMode={labelMode}
                  scaleSemitones={lesson.scaleSemitones}
                  targetMidi={targetMidi}
                  detectedMidi={reading?.midi ?? null}
                  evalStatus={feedback?.status ?? null}
                  demoMidi={demoMidi}
                  onPlayNote={(m) => handleVirtualOrMidiPlay(m, 'virtual', 'guitar')}
                />
              )}

              {(instrument === 'keyboard' || instrument === 'both') && (
                <StudioKeyboard
                  saMidi={saMidi}
                  labelMode={labelMode}
                  scaleSemitones={lesson.scaleSemitones}
                  targetMidi={targetMidi}
                  detectedMidi={reading?.midi ?? null}
                  evalStatus={feedback?.status ?? null}
                  demoMidi={demoMidi}
                  onPlayNote={(m) => handleVirtualOrMidiPlay(m, 'virtual', 'keyboard')}
                />
              )}
            </div>

            {/* Compact Live Pitch + Guru Coaching Strip */}
            <div className="guru-hud-grid compact">
              <PitchGauge
                reading={reading}
                rms={rms}
                saMidi={saMidi}
                labelMode={labelMode}
                targetMidi={targetMidi}
                status={feedback?.status ?? null}
                micActive={micActive}
              />

              <div
                className={`guru-coach-card compact ${
                  feedback?.status === 'perfect'
                    ? 'state-perfect'
                    : feedback?.status === 'close'
                    ? 'state-close'
                    : feedback?.status === 'wrong_note' || feedback?.status === 'octave_error'
                    ? 'state-wrong'
                    : 'state-idle'
                }`}
              >
                <div className="coach-header">
                  <span className="coach-badge">
                    {feedback?.status === 'perfect' ? (
                      <CheckCircle2 size={14} />
                    ) : feedback?.status === 'wrong_note' || feedback?.status === 'octave_error' ? (
                      <AlertCircle size={14} />
                    ) : (
                      <Sparkles size={14} />
                    )}
                    <span>
                      Note {Math.min(stepIndex + 1, lesson.notes.length)}/{lesson.notes.length}
                      {streak > 0 ? ` · 🔥 ${streak}` : ''}
                    </span>
                  </span>

                  {targetInfo && (
                    <span className="target-chip">
                      Target: <strong>{targetInfo.formattedDisplay}</strong> ({targetInfo.western})
                    </span>
                  )}
                </div>

                {feedback ? (
                  <div className="coach-body">
                    <h3 className="coach-headline compact">{feedback.headline}</h3>
                    <div className="coach-tips-grid">
                      {(instrument === 'guitar' || instrument === 'both') && (
                        <div className="coach-tip-box guitar">
                          <span className="tip-tag">🎸 GUITAR</span>
                          <span>{feedback.guitarTip}</span>
                        </div>
                      )}
                      {(instrument === 'keyboard' || instrument === 'both') && (
                        <div className="coach-tip-box keyboard">
                          <span className="tip-tag">🎹 KEYBOARD</span>
                          <span>{feedback.keyboardTip}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="coach-body coach-idle-with-sketch">
                    <div className="coach-idle-text">
                      <h3 className="coach-headline compact">
                        {targetInfo
                          ? `Play ${targetInfo.swara.name} (${targetInfo.formattedDisplay} · ${targetInfo.western})`
                          : 'Ready!'}
                      </h3>
                      <p className="coach-detail compact">{lesson.id === 'shuddha-saptak' && instrument !== 'both'
                          ? instrument === 'guitar'
                            ? 'Press just behind the fret wire and pluck the highlighted string.'
                            : 'Play the highlighted key. Tuck your thumb under after Ga on the way up.'
                          : lesson.guruTip}</p>
                    </div>
                    <img
                      src={dynamicCoachSketch}
                      alt="Personal Musician Sketch"
                      className="coach-mini-sketch compact"
                      onClick={() => setActiveTab('studio')}
                      title="Open My Studio Sketches & Diary"
                    />
                  </div>
                )}
              </div>
            </div>

            {showRibbon && (
              <SwaraPitchRibbon
                reading={reading}
                saMidi={saMidi}
                scaleSemitones={lesson.scaleSemitones}
                targetMidi={targetMidi}
              />
            )}


          </div>
        )}

        {activeTab === 'practice' && showAllLessons && (
          <div>
            <div style={{ marginBottom: 10 }}>
              <button className="btn-ghost btn-sm" onClick={() => setShowAllLessons(false)}>
                ← Back to Practice Studio
              </button>
            </div>
            <CurriculumView
              currentLessonId={lesson.id}
              progress={progress}
              onSelectLesson={(selected) => {
                restartLesson(selected);
              }}
              onStartWeakSpotDrill={() => launchWeakDrill()}
            />
          </div>
        )}

        {activeTab === 'songs' && (
          <SongPlaylistView
            saMidi={saMidi}
            labelMode={labelMode}
            instrument={instrument}
            reading={reading}
            micActive={micActive}
            onToggleMic={toggleMic}
            onVirtualPlay={(m, v) => handleVirtualOrMidiPlay(m, 'virtual', v ?? synthVoice)}
            onPlayingStateChange={handlePlaylistStateChange}
          />
        )}

        {activeTab === 'chords' && <ChordsAndCasioView saMidi={saMidi} key={saId} />}

        {activeTab === 'studio' && (
          <TunerAndProgressView
            reading={reading}
            rms={rms}
            saMidi={saMidi}
            labelMode={labelMode}
            instrument={instrument}
            synthVoice={synthVoice}
            micActive={micActive}
            progress={progress}
            diary={diary}
            activeAvatarSrc={activeAvatarSrc}
            onSelectAvatar={handleSelectAvatar}
            onToggleMic={toggleMic}
            onVirtualPlay={(m) => handleVirtualOrMidiPlay(m, 'virtual', synthVoice)}
            onStartWeakDrill={(offs) => launchWeakDrill(offs)}
            onResetProgress={() => setProgress(resetProgress())}
            onUpdateStudentName={handleUpdateName}
            onUpdateGoal={handleUpdateGoal}
            onAddOfflineEntry={handleAddOffline}
          />
        )}
      </main>

      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <button
          className={`mob-nav-btn ${activeTab === 'practice' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('practice');
            setShowAllLessons(false);
          }}
        >
          <Sparkles size={19} />
          <span>Practice</span>
        </button>
        <button
          className={`mob-nav-btn ${activeTab === 'songs' ? 'active' : ''}`}
          onClick={() => setActiveTab('songs')}
        >
          <ListMusic size={19} />
          <span>Songs</span>
        </button>
        <button
          className={`mob-nav-btn ${activeTab === 'chords' ? 'active' : ''}`}
          onClick={() => setActiveTab('chords')}
        >
          <Layers size={19} />
          <span>Chords</span>
        </button>
        <button
          className={`mob-nav-btn ${activeTab === 'course' ? 'active' : ''}`}
          onClick={() => setActiveTab('course')}
        >
          <BookOpen size={19} />
          <span>Courses</span>
        </button>
        <button
          className={`mob-nav-btn ${activeTab === 'studio' ? 'active' : ''}`}
          onClick={() => setActiveTab('studio')}
        >
          <Gauge size={19} />
          <span>Studio</span>
        </button>
      </nav>

      {/* Session Report Card Modal */}
      {showSummary && (
        <SessionSummaryModal
          lesson={lesson}
          saMidi={saMidi}
          studentName={diary.studentName}
          records={sessionRecords}
          onRetry={() => restartLesson(lesson)}
          onNextLesson={goToNextLesson}
          onPracticeMistakes={(weak) => launchWeakDrill(weak)}
          onClose={() => setShowSummary(false)}
        />
      )}
    </div>
  );
}

export default App;
